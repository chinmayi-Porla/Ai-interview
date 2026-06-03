import os
import json
import random
from datetime import datetime
from fastapi import APIRouter, UploadFile, File, HTTPException, Header
from pydantic import BaseModel
from typing import Optional, List
from dotenv import load_dotenv

load_dotenv()

router = APIRouter()

# ── AI clients ─────────────────────────────────────────────────────────────
_openai_key = os.environ.get("OPENAI_API_KEY", "")
_anthropic_key = os.environ.get("ANTHROPIC_API_KEY", "")
_openai_client = None
_anthropic_client = None

if _anthropic_key:
    try:
        import anthropic
        _anthropic_client = anthropic.AsyncAnthropic(api_key=_anthropic_key)
    except Exception as e:
        print(f"[Anthropic] Warning: {e}")

if _openai_key and _openai_key != "sk-placeholder":
    try:
        from openai import AsyncOpenAI
        _openai_client = AsyncOpenAI(api_key=_openai_key)
    except Exception:
        pass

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
    if _sr and _sr.startswith("eyJ"): return _sb
    client = create_client(_sb_url, _sb_key)
    if authorization and authorization.startswith("Bearer "):
        client.postgrest.auth(authorization.split(" ", 1)[1])
    return client


# ── Fallback question banks ────────────────────────────────────────────────────
QUESTION_BANK = {
    "python": [
        "Explain the difference between `deepcopy` and `shallow copy` in Python.",
        "What are Python decorators? Give a real-world example.",
        "How does Python's GIL affect multi-threaded applications?",
        "Explain generators and the `yield` keyword with an example.",
        "What is the difference between `@staticmethod` and `@classmethod`?",
        "How does Python's memory management work? Explain garbage collection.",
        "Explain list comprehensions vs generator expressions.",
        "What are Python's magic/dunder methods? Give 3 examples.",
    ],
    "javascript": [
        "Explain closure in JavaScript with a practical example.",
        "What is the event loop and how does it handle async operations?",
        "Explain the difference between `null`, `undefined`, and `undeclared`.",
        "What is prototypal inheritance in JavaScript?",
        "Explain `Promise.all`, `Promise.race`, and `Promise.allSettled`.",
        "What is the difference between `==` and `===`?",
        "Explain `var`, `let`, and `const` scoping rules.",
        "What are arrow functions and how do they differ from regular functions?",
    ],
    "react": [
        "Explain the difference between `useEffect` and `useLayoutEffect`.",
        "When should you use `useCallback` vs `useMemo`?",
        "What is React's reconciliation algorithm and how does it work?",
        "How does React handle batched state updates in React 18?",
        "Explain the Context API and when to prefer Redux.",
        "What are React Server Components and how do they differ from Client Components?",
        "Explain the concept of controlled vs uncontrolled components.",
        "How does React's virtual DOM work?",
    ],
    "java": [
        "Explain the difference between `HashMap` and `ConcurrentHashMap`.",
        "What is the difference between `String`, `StringBuilder`, and `StringBuffer`?",
        "Explain Java's memory model and the difference between heap and stack.",
        "What is the difference between `Comparable` and `Comparator`?",
        "Explain the SOLID principles with Java examples.",
        "What are Java generics and why are they used?",
        "Explain the difference between `synchronized` and `volatile`.",
        "What is the difference between an `abstract class` and an `interface`?",
    ],
    "nodejs": [
        "Explain the Node.js event loop in detail.",
        "What is the difference between `process.nextTick()` and `setImmediate()`?",
        "How do Node.js streams work? Explain the four types.",
        "What is middleware in Express.js?",
        "How do you handle uncaught exceptions in Node.js?",
        "Explain clustering in Node.js and when you would use it.",
        "What is the difference between `require` and ES6 `import`?",
        "How does Node.js handle file I/O?",
    ],
    "sql": [
        "Explain the difference between INNER JOIN, LEFT JOIN, RIGHT JOIN, and FULL OUTER JOIN.",
        "What is database normalization? Explain 1NF, 2NF, and 3NF.",
        "What is an index and how does it improve query performance?",
        "Explain ACID properties in database transactions.",
        "What is the difference between `HAVING` and `WHERE` clauses?",
        "What is a stored procedure and when would you use one?",
        "Explain the difference between clustered and non-clustered indexes.",
        "What is query optimization? Name some techniques.",
    ],
    "ml": [
        "Explain the bias-variance tradeoff in machine learning.",
        "What is the difference between bagging and boosting?",
        "Explain how backpropagation works in neural networks.",
        "What is regularization and why is it important?",
        "Explain precision, recall, and F1 score with examples.",
        "What is the curse of dimensionality?",
        "Explain gradient descent and its variants (SGD, Adam).",
        "What is overfitting and how do you prevent it?",
    ],
    "dsa": [
        "Explain the time complexity of Quick Sort in best, average, and worst cases.",
        "What is dynamic programming? Give an example with memoization.",
        "How does a hash table handle collisions? Explain open addressing vs chaining.",
        "Explain BFS vs DFS and when to use each algorithm.",
        "What is the difference between a min-heap and max-heap?",
        "Explain Dijkstra's algorithm and its time complexity.",
        "What is the sliding window technique? Give an example.",
        "Explain the two-pointer technique and when to use it.",
    ],
    "hr": [
        "Tell me about yourself and your career journey.",
        "What is your greatest strength and how has it helped you professionally?",
        "Describe a time you faced a conflict at work and how you resolved it.",
        "Where do you see yourself in 5 years?",
        "Why are you interested in this role and company?",
        "Tell me about a time you failed and what you learned from it.",
        "How do you handle tight deadlines and pressure?",
        "Describe a situation where you showed leadership.",
    ],
    "system_design": [
        "Design a URL shortener like bit.ly. Walk me through your approach.",
        "How would you design a rate limiter? What algorithms would you use?",
        "Design a notification system that can handle millions of users.",
        "How would you design a distributed cache like Redis?",
        "Walk me through designing a chat application like WhatsApp.",
        "How would you design a scalable news feed like Twitter's?",
        "Explain the CAP theorem and give real-world examples.",
        "How would you design a file storage system like Google Drive?",
    ],
}

DIFFICULTY_COUNTS = {"beginner": 4, "intermediate": 5, "advanced": 6}

FALLBACK_FEEDBACK = {
    "beginner":     "Good start! Focus on explaining the core concept clearly. Try to include a simple real-world example next time.",
    "intermediate": "Solid answer. Add more technical depth — mention edge cases, trade-offs, or performance implications.",
    "advanced":     "Good attempt at a complex topic. For senior-level responses, dive deeper into implementation details and real-world scenarios.",
}


# ── Request / Response models ──────────────────────────────────────────────────
class QuestionGenRequest(BaseModel):
    track: str
    difficulty: str

class EvaluateAnswerRequest(BaseModel):
    question: str
    answer: str
    track: str
    difficulty: str

class MockTestGenRequest(BaseModel):
    topic: str
    difficulty: str

@router.post("/generate-mock-test")
async def generate_mock_test(request: MockTestGenRequest, authorization: Optional[str] = Header(None)):
    """Generate a full Mock Test (coding + MCQs) using Claude."""
    try:
        system = (
            "You are a technical assessment generator. Create a JSON mock test with a 'test' object. "
            "It should have: 'title', 'duration' (int minutes), 'totalMarks', 'difficulty', 'tag', 'color' (tailwindcss gradient class), "
            "and 'questions' (array). "
            "Questions array must have a mix of 'coding' and 'mcq' types. "
            "Coding questions need: 'id', 'type':'coding', 'marks', 'title', 'desc', 'examples' (array with 'input','output'), "
            "'testCases' (array with 'input','expected'), and 'starterCode' (dict with 'python' and/or 'javascript'). "
            "MCQ questions need: 'id', 'type':'mcq', 'marks', 'title', 'question', 'options' (array of 4 strings), 'correct' (index 0-3), and 'explanation'. "
            "Make exactly 1 coding question and 3 MCQs."
        )
        prompt = f"Generate a {request.difficulty} level mock test about {request.topic}."
        result = await _ask_ai_json(prompt, system)
        if "test" in result:
            return result["test"]
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate test: {str(e)}")


# ── AI helpers ─────────────────────────────────────────────────────────────────
async def _ask_ai(prompt: str, system: str = "You are a helpful AI assistant.", max_tokens: int = 800) -> str:
    """Try Anthropic first, then OpenAI, else raise."""
    if _anthropic_client:
        resp = await _anthropic_client.messages.create(
            model="claude-3-sonnet-20240229", max_tokens=max_tokens,
            system=system, messages=[{"role": "user", "content": prompt}]
        )
        return resp.content[0].text.strip()
    if _openai_client:
        resp = await _openai_client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[{"role": "system", "content": system}, {"role": "user", "content": prompt}],
            max_tokens=max_tokens,
        )
        return resp.choices[0].message.content.strip()
    raise RuntimeError("No AI client")

async def _ask_ai_json(prompt: str, system: str) -> dict:
    if _anthropic_client:
        full_prompt = f"{prompt}\n\nIMPORTANT: Respond ONLY with valid JSON, no markdown formatting or extra text."
        resp = await _anthropic_client.messages.create(
            model="claude-3-sonnet-20240229", max_tokens=800,
            system=system, messages=[{"role": "user", "content": full_prompt}]
        )
        text = resp.content[0].text.strip()
        if text.startswith("```"): text = text.split("```")[1]
        if text.startswith("json"): text = text[4:]
        return json.loads(text.strip())
    
    if _openai_client:
        resp = await _openai_client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[{"role": "system", "content": system}, {"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
            max_tokens=600,
        )
        return json.loads(resp.choices[0].message.content)
    
    raise RuntimeError("No AI client")


# ── ENDPOINTS ──────────────────────────────────────────────────────────────────

@router.post("/generate-questions")
async def generate_questions(
    request: QuestionGenRequest,
    authorization: Optional[str] = Header(None),
):
    """Generate interview questions for a given track and difficulty."""
    track = request.track.lower()
    difficulty = request.difficulty.lower()
    count = DIFFICULTY_COUNTS.get(difficulty, 5)

    # Try AI first
    try:
        system = (
            "You are a senior technical interviewer. Generate interview questions as a JSON object "
            "with a 'questions' key containing a list of strings. Be specific, practical, and relevant."
        )
        prompt = (
            f"Generate exactly {count} {difficulty}-level interview questions for a {track} developer interview. "
            f"Return JSON: {{\"questions\": [\"question1\", \"question2\", ...]}}"
        )
        result = await _ask_ai_json(prompt, system)
        questions = result.get("questions", [])
        if questions and len(questions) >= count:
            return {"questions": questions[:count], "track": track, "difficulty": difficulty}
    except Exception:
        pass

    # Fallback to question bank
    bank = QUESTION_BANK.get(track, QUESTION_BANK["dsa"])
    questions = random.sample(bank, min(count, len(bank)))
    return {"questions": questions, "track": track, "difficulty": difficulty}


@router.post("/evaluate-answer")
async def evaluate_answer(
    request: EvaluateAnswerRequest,
    authorization: Optional[str] = Header(None),
):
    """Evaluate an interview answer and return a score + feedback."""
    if not request.answer.strip():
        return {"score": 0, "feedback": "No answer provided. Try to give at least a brief response."}

    # Try AI evaluation
    try:
        system = (
            "You are a senior technical interviewer. Evaluate the candidate's answer and return JSON with "
            "'score' (0-100 integer) and 'feedback' (2-3 sentences, constructive and specific)."
        )
        prompt = (
            f"Question: {request.question}\n\n"
            f"Candidate's Answer: {request.answer}\n\n"
            f"Track: {request.track} | Difficulty: {request.difficulty}\n\n"
            f"Return JSON: {{\"score\": <int>, \"feedback\": \"<string>\"}}"
        )
        result = await _ask_ai_json(prompt, system)
        score = max(0, min(100, int(result.get("score", 60))))
        feedback = result.get("feedback", FALLBACK_FEEDBACK.get(request.difficulty, "Good attempt."))
        return {"score": score, "feedback": feedback}
    except Exception:
        pass

    # Fallback scoring based on answer length and keywords
    words = len(request.answer.split())
    base_score = min(75, 40 + words // 3)
    feedback = FALLBACK_FEEDBACK.get(request.difficulty, "Good attempt. Be more specific next time.")
    return {"score": base_score, "feedback": feedback}


@router.get("/history")
async def get_interview_history(authorization: Optional[str] = Header(None)):
    """Retrieve the user's interview session history from Supabase."""
    user_id = await get_user_id(authorization)
    scoped_sb = get_scoped_client(authorization)
    if not user_id or not scoped_sb:
        raise HTTPException(status_code=401, detail="Authentication required.")
    try:
        resp = (
            scoped_sb.table("interview_sessions")
            .select("id, interview_type, difficulty, status, created_at, completed_at")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .limit(20)
            .execute()
        )
        return {"sessions": resp.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
