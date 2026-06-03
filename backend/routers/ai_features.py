import os, json, io, httpx
from routers import code_executor
from datetime import datetime
from fastapi import APIRouter, UploadFile, File, HTTPException, Header
from pydantic import BaseModel
from typing import Optional
from dotenv import load_dotenv

load_dotenv()
router = APIRouter()

# ── Gemini client (primary) ───────────────────────────────────────────────────
_gemini_key = os.environ.get("GEMINI_API_KEY", "")
_gemini = None
if _gemini_key:
    try:
        import google.generativeai as genai
        genai.configure(api_key=_gemini_key)
        _gemini = genai.GenerativeModel("gemini-1.5-flash")
    except Exception as e:
        print(f"[Gemini] Init warning: {e}")

# ── OpenAI client (fallback) ──────────────────────────────────────────────────
_openai_key = os.environ.get("OPENAI_API_KEY", "")
_openai = None
if _openai_key and _openai_key not in ("sk-placeholder", ""):
    try:
        from openai import AsyncOpenAI
        _openai = AsyncOpenAI(api_key=_openai_key)
    except Exception as e:
        print(f"[OpenAI] Init warning: {e}")

# ── Supabase ──────────────────────────────────────────────────────────────────
from supabase import create_client, Client as SupabaseClient
_sb_url = os.environ.get("SUPABASE_URL", "")
_sr = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
_sb_key = _sr if _sr.startswith("eyJ") else os.environ.get("SUPABASE_KEY", "")
_sb: Optional[SupabaseClient] = None
if _sb_url and _sb_key:
    try:
        _sb = create_client(_sb_url, _sb_key)
    except Exception as e:
        print(f"[Supabase] Warning: {e}")


async def get_user_id(authorization: Optional[str]) -> Optional[str]:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.split(" ", 1)[1]
    if not _sb:
        return None
    try:
        user = _sb.auth.get_user(token)
        return user.user.id if user and user.user else None
    except Exception:
        return None

def get_scoped_client(authorization: Optional[str]):
    if not _sb_url or not _sb_key: return None
    # If we have the real service role key, just use the global client
    if _sr and _sr.startswith("eyJ"): return _sb
    # Otherwise use anon key with the user's JWT attached
    client = create_client(_sb_url, _sb_key)
    if authorization and authorization.startswith("Bearer "):
        client.postgrest.auth(authorization.split(" ", 1)[1])
    return client


async def _ask_ai(prompt: str, system: str = "", max_tokens: int = 800) -> str:
    """Try Gemini first, then OpenAI, else raise."""
    full_prompt = f"{system}\n\n{prompt}" if system else prompt
    if _gemini:
        try:
            resp = _gemini.generate_content(full_prompt)
            return resp.text.strip()
        except Exception as e:
            print(f"[Gemini] Error: {e}")
    if _openai:
        try:
            msgs = [{"role": "system", "content": system}, {"role": "user", "content": prompt}] if system else [{"role": "user", "content": prompt}]
            resp = await _openai.chat.completions.create(model="gpt-3.5-turbo", messages=msgs, max_tokens=max_tokens)
            return resp.choices[0].message.content.strip()
        except Exception as e:
            print(f"[OpenAI] Error: {e}")
    raise RuntimeError("No AI client available")


async def _ask_ai_json(prompt: str, system: str = "") -> dict:
    full_prompt = f"{system}\n\nIMPORTANT: Respond ONLY with valid JSON, no markdown.\n\n{prompt}" if system else f"Respond ONLY with valid JSON.\n\n{prompt}"
    if _gemini:
        try:
            resp = _gemini.generate_content(full_prompt)
            text = resp.text.strip()
            # Strip markdown fences if present
            if text.startswith("```"):
                text = text.split("```")[1]
                if text.startswith("json"):
                    text = text[4:]
            return json.loads(text.strip())
        except Exception as e:
            print(f"[Gemini JSON] Error: {e}")
    if _openai:
        try:
            msgs = [{"role": "system", "content": system or "Respond only with valid JSON."}, {"role": "user", "content": prompt}]
            resp = await _openai.chat.completions.create(model="gpt-3.5-turbo", messages=msgs, response_format={"type": "json_object"}, max_tokens=600)
            return json.loads(resp.choices[0].message.content)
        except Exception as e:
            print(f"[OpenAI JSON] Error: {e}")
    raise RuntimeError("No AI client available")


# ══════════════════════════════════════════════════════════════════════════════
# RESUME ANALYZER  (JD-aware, multi-scorer + LLM enrichment)
# ══════════════════════════════════════════════════════════════════════════════
from routers import resume_scorer


def _parse_resume_file(contents: bytes, content_type: str) -> str:
    """Extract plain text from PDF or DOCX bytes."""
    text = ""
    if content_type == "application/pdf":
        try:
            import PyPDF2
            reader = PyPDF2.PdfReader(io.BytesIO(contents))
            text = "\n".join(p.extract_text() or "" for p in reader.pages)
        except Exception:
            pass
    else:
        try:
            import docx
            doc = docx.Document(io.BytesIO(contents))
            text = "\n".join(p.text for p in doc.paragraphs)
        except Exception:
            pass
    return text.strip()


async def _llm_enrich(resume_text: str, jd_text: str, heuristic: dict) -> dict:
    """
    Call Gemini/OpenAI to generate:
      - ai_suggestions (5 actionable items, JD-specific)
      - professional_summary
      - interview_tips
      - ai_feedback (overall paragraph)
    Falls back to heuristic-only if no AI key.
    """
    if not _gemini and not _openai:
        return {}

    system = (
        "You are a senior ATS recruiter and career coach. "
        "Given a resume and a job description, return ONLY a valid JSON object "
        "(no markdown) with these keys: "
        "ai_suggestions (array of 5 specific, actionable improvement strings tailored to the JD), "
        "professional_summary (1 paragraph tailored to this JD), "
        "interview_tips (array of 3 strings), "
        "ai_feedback (1-2 sentence overall assessment). "
        "Be concrete and mention specific skills/keywords from the JD."
    )
    prompt = (
        f"RESUME (first 2500 chars):\n{resume_text[:2500]}\n\n"
        f"JOB DESCRIPTION (first 1500 chars):\n{jd_text[:1500]}\n\n"
        f"Heuristic scores already computed: "
        f"keywords={heuristic.get('keyword_score')}, "
        f"skills={heuristic.get('skills_score')}, "
        f"experience={heuristic.get('experience_score')}. "
        "Now generate the enrichment JSON."
    )
    try:
        return await _ask_ai_json(prompt, system)
    except Exception as e:
        print(f"[LLM Enrich] {e}")
        return {}


@router.post("/analyze")
async def analyze_resume(
    file: UploadFile = File(...),
    jd_text: str = "",
    authorization: Optional[str] = Header(None),
):
    """
    Upload a PDF/DOCX resume + optional job description text.
    Returns JD-aware scores with WHY explanations per section.
    """
    allowed = {
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }
    if file.content_type not in allowed:
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are accepted.")

    contents    = await file.read()
    filename    = file.filename or "resume"
    resume_text = _parse_resume_file(contents, file.content_type)

    if not resume_text:
        raise HTTPException(status_code=422, detail="Could not extract text from file. Try a different PDF/DOCX.")

    # ── Heuristic scoring ──────────────────────────────────────────────────────
    scores = resume_scorer.score_resume(resume_text, jd_text or "")

    # ── LLM enrichment ─────────────────────────────────────────────────────────
    enrichment = await _llm_enrich(resume_text, jd_text or "", scores)

    # ── Merge into final response ──────────────────────────────────────────────
    result = {
        "filename":         filename,
        "jd_provided":      bool(jd_text.strip()),
        # Top-level scores (backward compat)
        "ats_score":        scores["overall_score"],
        "overall_score":    scores["overall_score"],
        "keyword_score":    scores["keyword_score"],
        "skills_score":     scores["skills_score"],
        "experience_score": scores["experience_score"],
        "format_score":     scores["format_score"],
        "education_score":  scores["education_score"],
        # Legacy fields
        "completeness":     scores["format_score"],
        "keyword_match":    scores["keyword_score"],
        "readability_score":scores["format_score"],
        # Detailed sections with WHY explanations
        "sections":         scores["sections"],
        # Keywords
        "matched_keywords": scores["matched_keywords"],
        "missing_keywords": scores["missing_keywords"],
        "matched_skills":   scores["matched_skills"],
        "missing_skills":   scores["missing_skills"],
        "skill_suggestions": scores["missing_skills"][:6],
        # LLM-generated content (with fallbacks)
        "ai_suggestions": enrichment.get("ai_suggestions") or [
            "Tailor your professional summary to match the job title in the JD.",
            f"Add missing keywords to your resume: {', '.join(scores['missing_keywords'][:4])}.",
            "Quantify achievements with numbers (e.g., 'reduced load time by 40%').",
            "Add a Skills section with the technologies listed in the JD.",
            "Use stronger action verbs: Architected, Engineered, Delivered, Optimized.",
        ],
        "professional_summary": enrichment.get("professional_summary") or
            "Motivated professional with relevant experience. Add a tailored summary to stand out.",
        "interview_tips": enrichment.get("interview_tips") or [
            "Prepare STAR-format stories for your top 3 projects.",
            "Research the company's tech stack before the interview.",
            "Be ready to explain every skill listed on your resume.",
        ],
        "ai_feedback": enrichment.get("ai_feedback") or
            f"Resume scored {scores['overall_score']}/100 against this JD. "
            + ("Good alignment overall." if scores["overall_score"] >= 70
               else "Significant gaps detected — tailor your resume to the JD."),
    }

    # ── Persist to Supabase ────────────────────────────────────────────────────
    user_id = await get_user_id(authorization)
    scoped_sb = get_scoped_client(authorization)
    if scoped_sb and user_id:
        try:
            scoped_sb.table("resume_analyses").insert({
                "user_id":        user_id,
                "filename":       filename,
                "ats_score":      result["ats_score"],
                "completeness":   result["completeness"],
                "keyword_match":  result["keyword_match"],
                "readability_score": result["readability_score"],
                "analysis_data":  result,
                "created_at":     datetime.utcnow().isoformat(),
            }).execute()
        except Exception as e:
            print(f"[Supabase] Resume save error: {e}")

    return result


@router.get("/resume-history")
async def get_resume_history(authorization: Optional[str] = Header(None)):
    user_id = await get_user_id(authorization)
    scoped_sb = get_scoped_client(authorization)
    if not user_id or not scoped_sb:
        raise HTTPException(status_code=401, detail="Authentication required.")
    try:
        resp = (
            scoped_sb.table("resume_analyses")
            .select("id, filename, ats_score, completeness, keyword_match, readability_score, created_at")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .limit(20)
            .execute()
        )
        return {"history": resp.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ══════════════════════════════════════════════════════════════════════════════
# CODE EXECUTION
# ══════════════════════════════════════════════════════════════════════════════
# Judge0 language IDs (alternative to Piston)
JUDGE0_LANG_IDS = {
    "python": 71, "javascript": 63, "java": 62, "cpp": 54, "c": 50
}

class CodeRunRequest(BaseModel):
    code: str; language: str; stdin: Optional[str] = ""

class CodeSaveRequest(BaseModel):
    code: str; language: str; title: Optional[str] = "Untitled"
    problem: Optional[str] = ""; output: Optional[str] = ""; status: Optional[str] = "saved"

class AICodeRequest(BaseModel):
    code: str; language: str; action: str; problem: Optional[str] = ""


# Execution delegated to code_executor module (Python/JS/Java local; C/C++ via Piston)


@router.post("/run")
async def run_code(request: CodeRunRequest, authorization: Optional[str] = Header(None)):
    language = request.language.lower()
    if language not in ["python", "javascript", "java", "c", "cpp"]:
        language = "python"

    result = await code_executor.execute(request.code, language, request.stdin or "")

    result = {
        "stdout": result.get("stdout", ""),
        "stderr": result.get("stderr", ""),
        "status": result.get("status", "Error"),
        "time":   result.get("time", "0"),
        "memory": result.get("memory", 0),
    }
    
    # Save to database if user is authenticated
    user_id = await get_user_id(authorization)
    scoped_sb = get_scoped_client(authorization)
    if scoped_sb and user_id:
        try:
            scoped_sb.table("code_submissions").insert({
                "user_id": user_id, "language": request.language, "code": request.code,
                "stdin": request.stdin, "stdout": result.get("stdout", ""), "stderr": result.get("stderr", ""),
                "status": result.get("status", "Unknown"), "exec_time": str(result.get("time", "")),
                "created_at": datetime.utcnow().isoformat(),
            }).execute()
        except Exception as e:
            print(f"[Supabase] Code save error: {e}")
            
    return result


@router.post("/save-code")
async def save_code(request: CodeSaveRequest, authorization: Optional[str] = Header(None)):
    user_id = await get_user_id(authorization)
    scoped_sb = get_scoped_client(authorization)
    if not user_id or not scoped_sb:
        raise HTTPException(status_code=401, detail="Authentication required.")
    try:
        resp = scoped_sb.table("code_submissions").insert({
            "user_id": user_id, "language": request.language, "code": request.code,
            "title": request.title, "problem": request.problem, "stdout": request.output,
            "status": request.status, "created_at": datetime.utcnow().isoformat(),
        }).execute()
        return {"message": "Saved.", "id": resp.data[0]["id"] if resp.data else None}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/code-history")
async def get_code_history(authorization: Optional[str] = Header(None)):
    user_id = await get_user_id(authorization)
    scoped_sb = get_scoped_client(authorization)
    if not user_id or not scoped_sb:
        raise HTTPException(status_code=401, detail="Authentication required.")
    try:
        resp = (scoped_sb.table("code_submissions").select("id, title, language, status, exec_time, created_at, code")
                .eq("user_id", user_id).order("created_at", desc=True).limit(30).execute())
        return {"history": resp.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def _generate_fallback_ai_response(action: str, code: str, language: str, problem: str = "") -> str:
    """Generate intelligent fallback responses when AI API is not available"""
    lines = code.split('\n')
    code_clean = code.strip()
    has_loops = 'for' in code or 'while' in code or 'forEach' in code or 'map(' in code
    has_recursion = 'def ' in code and code.count('return') > 0
    has_comments = '#' in code or '//' in code
    
    responses = {
        "explain": f"""
📚 Code Explanation (Fallback Analysis)

🔍 Overview:
Your {language} code has {len(lines)} lines with the following characteristics:
- Contains {'loops' if has_loops else 'sequential operations'}
- {'Uses recursion' if has_recursion else 'Uses iterative approach'}
- {'Has comments' if has_comments else 'Missing code comments for clarity'}

💡 Key Observations:
1. The code {'appears to' if 'print' in code or 'console.log' in code else 'does not'} produce output
2. Input handling: {'Uses stdin/input()' if 'input(' in code else 'No user input detected'}
3. Data structures: {'Uses collections/arrays' if '[' in code or '{{' in code else 'Primitive data types only'}

📝 Recommendation:
Add comments to explain your logic, especially before complex sections.
Consider edge cases (empty inputs, large numbers, etc.).
        """,
        
        "review": f"""
⭐ Code Review (Automatic Analysis)

✅ Strengths:
- Code is {'concise' if len(code_clean) < 200 else 'moderately detailed'}
- {'Readable structure' if has_comments else 'Needs more comments for readability'}

⚠️ Suggestions for Improvement:
1. **Readability**: {'Add comments to explain logic' if not has_comments else 'Good documentation'}
2. **Error Handling**: {'Consider adding try-catch blocks' if 'try' not in code else 'Error handling present'}
3. **Performance**: {'Optimize by using built-in functions' if len(lines) > 10 else 'Code length is reasonable'}
4. **Testing**: Think about edge cases and boundary conditions

💡 Best Practices:
- Use meaningful variable names
- Keep functions small and focused
- Add input validation
        """,
        
        "debug": f"""
🐛 Debug Analysis (Pattern Detection)

🔍 Potential Issues to Check:
1. **Logic Errors**:
   - Off-by-one errors in loops
   - Incorrect condition operators
   - Missing break/return statements

2. **Common Mistakes**:
   - Undefined variables or functions
   - Incorrect indentation (Python)
   - Missing semicolons (JavaScript/C/C++)
   - Type mismatches

3. **Edge Cases**:
   - Empty input handling
   - Boundary conditions
   - Special characters

🛠️ Debugging Tips:
- Add print statements to trace execution
- Test with sample inputs
- Check variable values at each step
- Use a debugger to step through code

Try running with different test cases to identify issues.
        """,
        
        "hint": f"""
🎯 Problem Solving Hint

💭 Thought Process:
For '{problem or 'this problem'}':

1. **Understand the problem**: 
   - What is the input and expected output?
   - What are the constraints?

2. **Plan your approach**:
   - {'Consider using loops to iterate' if not has_loops else 'You\'re already iterating'}
   - {'Think about recursion or dynamic programming' if len(code_clean) < 50 else 'Your current approach seems reasonable'}
   - Handle edge cases first

3. **Next Steps**:
   - Test with simple examples first
   - Verify your logic step by step
   - Optimize after correctness is achieved

🚀 Suggestion: Try a different approach if stuck. Sometimes simplicity wins!
        """,
    }
    
    return responses.get(action, responses["explain"])


@router.post("/ai-assist")
async def ai_code_assist(request: AICodeRequest):
    prompts = {
        "explain":    f"Explain this {request.language} code step by step in simple English:\n\n```{request.language}\n{request.code}\n```",
        "review":     f"Review this {request.language} code for best practices, performance, readability. Give specific, actionable suggestions:\n\n```{request.language}\n{request.code}\n```",
        "debug":      f"Find ALL bugs and issues in this {request.language} code. Explain each bug and provide specific fixes:\n\n```{request.language}\n{request.code}\n```",
        "hint":       f"Give a helpful hint for solving '{request.problem or 'this problem'}' without revealing the full solution. Keep it concise. Current code:\n\n```{request.language}\n{request.code}\n```",
        "optimize":   f"Analyze time/space complexity and suggest concrete optimizations for this {request.language} code:\n\n```{request.language}\n{request.code}\n```",
        "complexity": f"State the exact time and space complexity of this {request.language} code with brief justification:\n\n```{request.language}\n{request.code}\n```",
    }
    system = "You are an expert software engineer and coding mentor. Be concise, practical, and encouraging. Use emojis where appropriate."
    
    try:
        if _gemini or _openai:
            response = await _ask_ai(prompts.get(request.action, prompts["explain"]), system, max_tokens=700)
            return {"response": response}
        else:
            # Use fallback AI response when no API keys configured
            fallback_response = _generate_fallback_ai_response(request.action, request.code, request.language, request.problem)
            return {"response": fallback_response}
    except Exception as e:
        print(f"[AI Assist Error] {e}")
        # Return fallback even on error
        fallback_response = _generate_fallback_ai_response(request.action, request.code, request.language, request.problem)
        return {"response": fallback_response}



# ══════════════════════════════════════════════════════════════════════════════
# INTERVIEW QUESTIONS + EVALUATION (forwarded here too)
# ══════════════════════════════════════════════════════════════════════════════
class QuestionGenRequest(BaseModel):
    track: str; difficulty: str

class EvaluateAnswerRequest(BaseModel):
    question: str; answer: str; track: str; difficulty: str


@router.post("/generate-questions")
async def generate_questions(request: QuestionGenRequest, authorization: Optional[str] = Header(None)):
    count = {"beginner": 4, "intermediate": 5, "advanced": 6}.get(request.difficulty.lower(), 5)
    try:
        system = "You are a senior technical interviewer. Return only valid JSON."
        prompt = (f"Generate exactly {count} {request.difficulty}-level interview questions for a {request.track} developer. "
                  f'Return JSON: {{"questions": ["q1", "q2", ...]}}')
        result = await _ask_ai_json(prompt, system)
        questions = result.get("questions", [])
        if questions and len(questions) >= count:
            return {"questions": questions[:count], "track": request.track, "difficulty": request.difficulty}
    except Exception:
        pass
    # Fallback
    from routers.interviews import QUESTION_BANK
    import random
    bank = QUESTION_BANK.get(request.track.lower(), QUESTION_BANK["dsa"])
    return {"questions": random.sample(bank, min(count, len(bank))), "track": request.track, "difficulty": request.difficulty}


@router.post("/evaluate-answer")
async def evaluate_answer(request: EvaluateAnswerRequest, authorization: Optional[str] = Header(None)):
    if not request.answer.strip():
        return {"score": 0, "feedback": "No answer provided. Try to give at least a brief response."}
    try:
        system = "You are a senior technical interviewer. Evaluate the answer and return only valid JSON."
        prompt = (f"Question: {request.question}\n\nAnswer: {request.answer}\n\nTrack: {request.track} | Difficulty: {request.difficulty}\n\n"
                  f'Return JSON: {{"score": <0-100 integer>, "feedback": "<2-3 constructive sentences>"}}')
        result = await _ask_ai_json(prompt, system)
        score = max(0, min(100, int(result.get("score", 60))))
        return {"score": score, "feedback": result.get("feedback", "Good attempt. Be more specific next time.")}
    except Exception:
        words = len(request.answer.split())
        base = min(75, 40 + words // 3)
        fb = {"beginner": "Good start! Focus on explaining core concepts clearly.", "intermediate": "Solid answer. Add more technical depth.", "advanced": "Good attempt. Dive deeper into implementation details."}.get(request.difficulty.lower(), "Good attempt.")
        return {"score": base, "feedback": fb}

class MockTestRequest(BaseModel):
    jd: str
    difficulty: str

class SaveTestResultRequest(BaseModel):
    testId: int
    title: str
    score: int
    totalMarks: int
    timeTaken: int

@router.post("/generate-mock-test")
async def generate_mock_test(request: MockTestRequest, authorization: Optional[str] = Header(None)):
    if not request.jd.strip():
        raise HTTPException(status_code=400, detail="Job Description is required")
        
    try:
        system = "You are an expert technical interviewer and test creator. Return only valid JSON."
        prompt = (f"Create a highly tailored mock test based on this Job Description:\n{request.jd}\n\n"
                  f"Difficulty level: {request.difficulty}\n\n"
                  f"The test MUST contain exactly 6 MCQs and 2 Coding Questions.\n"
                  f"Return JSON matching this schema exactly:\n"
                  f"{{\n"
                  f'  "title": "Short title based on JD",\n'
                  f'  "duration": 60,\n'
                  f'  "totalMarks": 100,\n'
                  f'  "difficulty": "{request.difficulty}",\n'
                  f'  "tag": "JD Based",\n'
                  f'  "color": "from-emerald-500 to-teal-600",\n'
                  f'  "questions": [\n'
                  f'    {{ "id": 1, "type": "mcq", "marks": 5, "title": "Concept", "question": "The question?", "options": ["A","B","C","D"], "correct": 0, "explanation": "Why" }},\n'
                  f'    {{ "id": 7, "type": "coding", "marks": 35, "title": "Algorithm", "desc": "Problem statement", "examples": [{{"input": "x", "output": "y"}}], "testCases": [], "starterCode": {{"python": "def solve():\\n    pass\\n"}} }}\n'
                  f"  ]\n"
                  f"}}")
        
        result = await _ask_ai_json(prompt, system)
        return result
    except Exception as e:
        print(f"Mock Test Gen Error: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate mock test via AI.")

@router.post("/save-test-result")
async def save_test_result(request: SaveTestResultRequest, authorization: Optional[str] = Header(None)):
    user_id = await get_user_id(authorization)
    scoped_sb = get_scoped_client(authorization)
    if not user_id or not scoped_sb:
        raise HTTPException(status_code=401, detail="Authentication required.")
    
    try:
        scoped_sb.table("mock_test_results").insert({
            "user_id": user_id,
            "test_id": request.testId,
            "title": request.title,
            "score": request.score,
            "total_marks": request.totalMarks,
            "time_taken": request.timeTaken,
            "created_at": datetime.utcnow().isoformat(),
        }).execute()
        return {"message": "Test result saved successfully"}
    except Exception as e:
        print(f"Supabase save error: {e}")
        # Not throwing 500 so the UI doesn't break if table doesn't exist yet
        return {"message": "Error saving result"}
