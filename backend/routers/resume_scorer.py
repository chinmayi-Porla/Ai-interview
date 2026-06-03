"""
Resume scoring engine.
Produces JD-aware scores for: keyword, skills, experience, format, education.
Each section returns: score (0-100), status, feedback (WHY based on JD+resume).
"""

import re
from typing import Optional

# ── Stop words ────────────────────────────────────────────────────────────────
STOP = {
    "a","an","the","and","or","but","in","on","at","to","for","of","with","by",
    "from","is","are","was","were","be","been","have","has","had","do","does",
    "did","will","would","can","could","should","may","might","shall","that",
    "this","these","those","we","you","he","she","it","they","i","my","your",
    "our","their","its","as","if","up","out","so","no","not","than","then",
    "about","into","through","during","before","after","above","below","between",
    "each","few","more","most","other","some","such","nor","only","own","same",
    "too","very","just","both","also","well","per","over","under","all","any",
}

TECH_SKILLS = {
    # Languages
    "python","java","javascript","typescript","c","c++","c#","go","rust","swift",
    "kotlin","ruby","php","scala","r","matlab","bash","sql","html","css",
    # Frameworks / Libraries
    "react","angular","vue","next.js","node.js","express","django","flask","fastapi",
    "spring","spring boot","laravel","rails","tensorflow","pytorch","keras","scikit-learn",
    "pandas","numpy","matplotlib","opencv",
    # Cloud / DevOps
    "aws","azure","gcp","docker","kubernetes","terraform","ansible","jenkins",
    "github actions","ci/cd","linux","git","nginx","apache",
    # Databases
    "postgresql","mysql","mongodb","redis","elasticsearch","sqlite","oracle","dynamodb",
    "cassandra","supabase","firebase",
    # Tools / Concepts
    "rest api","graphql","grpc","microservices","agile","scrum","devops","mlops",
    "machine learning","deep learning","nlp","data science","system design",
    "unit testing","tdd","oauth","jwt","kafka","rabbitmq","spark","hadoop",
    # Soft
    "leadership","communication","teamwork","problem solving","critical thinking",
    "time management","collaboration","adaptability",
}

DEGREE_KEYWORDS = {
    "bachelor", "b.tech", "b.e", "be", "btech", "bs", "b.s",
    "master", "m.tech", "m.e", "mtech", "ms", "m.s", "mba", "m.b.a",
    "phd", "ph.d", "doctorate", "associate", "diploma", "certification",
    "certified", "certificate",
}

SECTION_HEADERS = ["experience","education","skills","summary","objective",
                   "projects","certifications","publications","awards","languages"]

SENIORITY = {
    "intern": 0, "internship": 0, "fresher": 0,
    "junior": 1, "associate": 1,
    "mid": 3, "engineer": 3, "developer": 3,
    "senior": 5, "sr": 5,
    "lead": 6, "tech lead": 6,
    "manager": 7, "principal": 7, "architect": 7,
    "director": 9, "vp": 10, "cto": 10,
}


def _tokens(text: str) -> set:
    words = re.findall(r"[a-z][a-z0-9+.#]*", text.lower())
    return {w for w in words if w not in STOP and len(w) > 1}


def _status(score: int) -> str:
    if score >= 80: return "strong"
    if score >= 60: return "good"
    if score >= 35: return "weak"
    return "missing"


# ── 1. Keyword scorer (35%) ───────────────────────────────────────────────────
def score_keywords(resume: str, jd: str) -> dict:
    jd_tok  = _tokens(jd)
    res_tok = _tokens(resume)
    if not jd_tok:
        return {"score": 50, "status": "good",
                "feedback": "No job description provided — generic keyword analysis used.",
                "matched": [], "missing": []}

    matched = sorted(jd_tok & res_tok)
    missing = sorted(jd_tok - res_tok)
    score   = min(100, int(len(matched) / len(jd_tok) * 100))

    top_missing = [w for w in missing if len(w) > 3][:10]
    top_matched = matched[:10]

    if score >= 80:
        fb = f"Excellent keyword alignment. Your resume covers {len(matched)}/{len(jd_tok)} JD terms. Keep tailoring per role."
    elif score >= 60:
        fb = f"Good match ({len(matched)}/{len(jd_tok)} keywords). Add missing terms naturally: {', '.join(top_missing[:5])}."
    elif score >= 35:
        fb = f"Moderate overlap. {len(missing)} JD keywords absent from your resume — key gaps: {', '.join(top_missing[:5])}."
    else:
        fb = f"Low keyword match ({score}%). Critical JD terms not found: {', '.join(top_missing[:6])}. Rewrite sections to mirror the JD language."

    return {"score": score, "status": _status(score),
            "feedback": fb, "matched": top_matched, "missing": top_missing}


# ── 2. Skills scorer (25%) ────────────────────────────────────────────────────
def score_skills(resume: str, jd: str) -> dict:
    r_low = resume.lower()
    j_low = jd.lower()

    jd_skills  = {s for s in TECH_SKILLS if s in j_low}
    res_skills = {s for s in TECH_SKILLS if s in r_low}

    if not jd_skills:
        # No specific skills in JD — score on resume breadth
        score = min(100, len(res_skills) * 4)
        fb = f"JD doesn't specify skills explicitly. Your resume shows {len(res_skills)} recognised skills."
        return {"score": score, "status": _status(score), "feedback": fb,
                "matched": sorted(res_skills)[:8], "missing": []}

    matched = sorted(jd_skills & res_skills)
    missing = sorted(jd_skills - res_skills)
    score   = min(100, int(len(matched) / len(jd_skills) * 100))

    if score >= 80:
        fb = f"Strong skills match. You cover {len(matched)}/{len(jd_skills)} required skills."
    elif score >= 60:
        fb = f"Good skills coverage ({len(matched)}/{len(jd_skills)}). Consider adding: {', '.join(missing[:4])}."
    elif score >= 35:
        fb = f"Skills gap detected. Missing {len(missing)} JD skills: {', '.join(missing[:5])}. Add projects or courses to cover these."
    else:
        fb = f"Significant skills mismatch. JD requires: {', '.join(sorted(jd_skills)[:6])}. Your resume shows few of these."

    return {"score": score, "status": _status(score), "feedback": fb,
            "matched": matched[:8], "missing": missing[:8]}


# ── 3. Experience scorer (20%) ────────────────────────────────────────────────
def score_experience(resume: str, jd: str) -> dict:
    # Extract years required from JD
    req_years = 0
    for m in re.findall(r"(\d+)\+?\s*(?:–|-|to)?\s*(\d*)\s*years?", jd.lower()):
        lo = int(m[0]) if m[0] else 0
        req_years = max(req_years, lo)

    # Count experience years from resume date ranges
    ranges = re.findall(r"(20\d{2})\s*(?:–|-|to|–)\s*(20\d{2}|present|current)", resume.lower())
    res_years = 0
    import datetime
    cur = datetime.date.today().year
    for start, end in ranges:
        s = int(start)
        e = cur if end in ("present","current") else int(end)
        res_years += max(0, e - s)

    # Seniority keyword match
    jd_low, res_low = jd.lower(), resume.lower()
    jd_sen  = max((v for k,v in SENIORITY.items() if k in jd_low), default=3)
    res_sen = max((v for k,v in SENIORITY.items() if k in res_low), default=1)

    year_score = 100 if req_years == 0 else min(100, int(res_years / max(req_years,1) * 100))
    sen_score  = min(100, int(res_sen / max(jd_sen,1) * 100))
    score      = int(year_score * 0.6 + sen_score * 0.4)

    if req_years == 0:
        fb = f"JD has no explicit year requirement. Your resume shows ~{res_years} years of experience."
    elif res_years >= req_years:
        fb = f"Experience requirement met ({res_years} yrs vs {req_years} required). Seniority level aligns well."
    elif res_years >= req_years * 0.6:
        fb = f"Close to required experience ({res_years} yrs vs {req_years} needed). Highlight impact to compensate."
    else:
        fb = f"Experience gap: JD asks {req_years}+ years, resume shows ~{res_years}. Emphasise project scope and leadership."

    return {"score": score, "status": _status(score), "feedback": fb}


# ── 4. Format scorer (10%) ────────────────────────────────────────────────────
def score_format(resume: str, jd: str) -> dict:
    r_low     = resume.lower()
    words     = len(resume.split())
    headers   = sum(1 for h in SECTION_HEADERS if h in r_low)
    bullets   = len(re.findall(r"[•\-\*]\s+\w", resume))
    has_email = bool(re.search(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", resume))
    has_phone = bool(re.search(r"\+?\d[\d\s\-\(\)]{8,}", resume))

    pts = 0
    pts += min(40, headers * 8)           # up to 40 for section headers
    pts += 20 if 400 <= words <= 900 else 10 if 200 <= words < 400 else 5
    pts += min(25, bullets * 2)           # bullet points
    pts += 10 if has_email and has_phone else 5 if has_email or has_phone else 0
    score = min(100, pts)

    issues = []
    if headers < 4: issues.append("add missing sections (Summary, Projects, Certifications)")
    if words < 400: issues.append(f"resume is short ({words} words) — expand to 400–800")
    if words > 900: issues.append(f"resume is long ({words} words) — trim to 800")
    if bullets < 5: issues.append("use more bullet points to list achievements")
    if not has_email: issues.append("add email address")

    if score >= 80:
        fb = f"Well-formatted resume. {headers} sections found, {words} words, good bullet density."
    elif issues:
        fb = "Formatting improvements: " + "; ".join(issues[:3]) + "."
    else:
        fb = f"Format is acceptable. {headers} sections, {words} words."

    return {"score": score, "status": _status(score), "feedback": fb}


# ── 5. Education scorer (10%) ─────────────────────────────────────────────────
def score_education(resume: str, jd: str) -> dict:
    r_low, j_low = resume.lower(), jd.lower()
    jd_deg  = {d for d in DEGREE_KEYWORDS if d in j_low}
    res_deg = {d for d in DEGREE_KEYWORDS if d in r_low}

    if not jd_deg:
        has_any = bool(res_deg)
        score = 75 if has_any else 40
        fb = ("JD doesn't specify degree requirements. Resume shows relevant education."
              if has_any else "JD has no degree requirement, but consider adding education details.")
        return {"score": score, "status": _status(score), "feedback": fb}

    matched = jd_deg & res_deg
    score   = min(100, int(len(matched) / len(jd_deg) * 100))

    if score >= 80:
        fb = f"Education matches JD requirements. Degree level aligns with {', '.join(matched)}."
    elif matched:
        fb = f"Partial education match. JD mentions {', '.join(jd_deg - matched)} which is missing from your resume."
    else:
        fb = f"Education mismatch. JD requires {', '.join(jd_deg)}. Add degree info or relevant certifications."

    return {"score": score, "status": _status(score), "feedback": fb}


# ── Composite scorer ──────────────────────────────────────────────────────────
def score_resume(resume_text: str, jd_text: str) -> dict:
    """Run all 5 scorers and return composite result."""
    kw  = score_keywords(resume_text, jd_text)
    sk  = score_skills(resume_text, jd_text)
    ex  = score_experience(resume_text, jd_text)
    fmt = score_format(resume_text, jd_text)
    edu = score_education(resume_text, jd_text)

    overall = int(
        kw["score"]  * 0.35 +
        sk["score"]  * 0.25 +
        ex["score"]  * 0.20 +
        fmt["score"] * 0.10 +
        edu["score"] * 0.10
    )

    return {
        "overall_score":   overall,
        "keyword_score":   kw["score"],
        "skills_score":    sk["score"],
        "experience_score":ex["score"],
        "format_score":    fmt["score"],
        "education_score": edu["score"],
        "sections": {
            "keywords":   {"score": kw["score"],  "status": kw["status"],  "feedback": kw["feedback"],  "weight": "35%"},
            "skills":     {"score": sk["score"],  "status": sk["status"],  "feedback": sk["feedback"],  "weight": "25%"},
            "experience": {"score": ex["score"],  "status": ex["status"],  "feedback": ex["feedback"],  "weight": "20%"},
            "format":     {"score": fmt["score"], "status": fmt["status"], "feedback": fmt["feedback"], "weight": "10%"},
            "education":  {"score": edu["score"], "status": edu["status"], "feedback": edu["feedback"], "weight": "10%"},
        },
        "matched_keywords": kw.get("matched", []),
        "missing_keywords": kw.get("missing", []),
        "matched_skills":   sk.get("matched", []),
        "missing_skills":   sk.get("missing", []),
    }
