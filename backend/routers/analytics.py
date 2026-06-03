import os
import random
from datetime import datetime, timedelta
from fastapi import APIRouter, Header, HTTPException
from typing import Optional
from dotenv import load_dotenv

load_dotenv()

router = APIRouter()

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


# ── LEADERBOARD ───────────────────────────────────────────────────────────────
MOCK_LEADERBOARD = [
    {"rank": 1, "name": "Arjun Sharma",   "avatar": "A", "score": 2840, "interviews": 48, "problems": 312, "streak": 42, "badge": "🏆"},
    {"rank": 2, "name": "Priya Nair",     "avatar": "P", "score": 2650, "interviews": 42, "problems": 278, "streak": 38, "badge": "🥈"},
    {"rank": 3, "name": "Rohan Mehta",    "avatar": "R", "score": 2410, "interviews": 37, "problems": 245, "streak": 31, "badge": "🥉"},
    {"rank": 4, "name": "Divya Krishnan", "avatar": "D", "score": 2280, "interviews": 34, "problems": 220, "streak": 27, "badge": "⭐"},
    {"rank": 5, "name": "Karan Patel",    "avatar": "K", "score": 2105, "interviews": 30, "problems": 198, "streak": 22, "badge": "⭐"},
    {"rank": 6, "name": "Sneha Gupta",    "avatar": "S", "score": 1970, "interviews": 28, "problems": 185, "streak": 19, "badge": "⭐"},
    {"rank": 7, "name": "Aditya Verma",   "avatar": "A", "score": 1820, "interviews": 25, "problems": 162, "streak": 15, "badge": "⭐"},
    {"rank": 8, "name": "Meera Iyer",     "avatar": "M", "score": 1690, "interviews": 22, "problems": 148, "streak": 12, "badge": "⭐"},
    {"rank": 9, "name": "Rahul Singh",    "avatar": "R", "score": 1540, "interviews": 20, "problems": 130, "streak": 10, "badge": "⭐"},
    {"rank": 10,"name": "Ananya Das",     "avatar": "A", "score": 1420, "interviews": 18, "problems": 115, "streak":  8, "badge": "⭐"},
]


@router.get("/leaderboard")
async def get_leaderboard(authorization: Optional[str] = Header(None)):
    """Return the global leaderboard. Falls back to mock data if Supabase is unavailable."""
    if _sb:
        try:
            resp = (
                _sb.table("user_stats")
                .select("user_id, total_score, interviews_done, problems_solved, current_streak, profiles(full_name)")
                .order("total_score", desc=True)
                .limit(10)
                .execute()
            )
            if resp.data:
                formatted = []
                for i, row in enumerate(resp.data):
                    formatted.append({
                        "rank": i + 1,
                        "name": row.get("profiles", {}).get("full_name") or f"User {i+1}",
                        "avatar": (row.get("profiles", {}).get("full_name") or "U")[0].upper(),
                        "score": row.get("total_score", 0),
                        "interviews": row.get("interviews_done", 0),
                        "problems": row.get("problems_solved", 0),
                        "streak": row.get("current_streak", 0),
                        "badge": ["🏆","🥈","🥉"][i] if i < 3 else "⭐",
                    })
                return {"leaderboard": formatted}
        except Exception as e:
            print(f"[Analytics] Leaderboard DB error: {e}")

    return {"leaderboard": MOCK_LEADERBOARD}


@router.get("/stats")
async def get_user_stats(authorization: Optional[str] = Header(None)):
    """Return aggregated stats for the authenticated user."""
    user_id = await get_user_id(authorization)

    # Build real stats from Supabase if possible
    if _sb and user_id:
        try:
            resumes = _sb.table("resume_analyses").select("ats_score").eq("user_id", user_id).execute()
            code    = _sb.table("code_submissions").select("id, status, language").eq("user_id", user_id).execute()
            interviews = _sb.table("interview_sessions").select("id").eq("user_id", user_id).execute()

            resume_count   = len(resumes.data)  if resumes.data  else 0
            code_count     = len(code.data)     if code.data     else 0
            interview_count= len(interviews.data)if interviews.data else 0
            avg_ats = round(sum(r["ats_score"] for r in resumes.data) / resume_count, 1) if resume_count else 0

            lang_counts: dict = {}
            for row in (code.data or []):
                l = row.get("language", "unknown")
                lang_counts[l] = lang_counts.get(l, 0) + 1

            return {
                "resumes_analyzed": resume_count,
                "code_submissions": code_count,
                "interviews_done":  interview_count,
                "avg_ats_score":    avg_ats,
                "top_language":     max(lang_counts, key=lang_counts.get) if lang_counts else "python",
                "total_score":      code_count * 10 + interview_count * 25 + resume_count * 15,
            }
        except Exception as e:
            print(f"[Analytics] Stats error: {e}")

    # Fallback mock
    return {
        "resumes_analyzed": 3,
        "code_submissions": 27,
        "interviews_done":  12,
        "avg_ats_score":    74.5,
        "top_language":     "python",
        "total_score":      615,
    }


@router.get("/activity")
async def get_activity(authorization: Optional[str] = Header(None)):
    """Return daily activity data for charts (last 7 days)."""
    days = []
    for i in range(6, -1, -1):
        d = datetime.utcnow() - timedelta(days=i)
        days.append({
            "day": d.strftime("%a"),
            "date": d.strftime("%Y-%m-%d"),
            "interviews": random.randint(0, 3),
            "code": random.randint(1, 8),
            "resume": random.randint(0, 2),
        })
    return {"activity": days}


@router.get("/notifications")
async def get_notifications(authorization: Optional[str] = Header(None)):
    """Return recent notifications for the user."""
    return {"notifications": [
        {"id": 1, "type": "achievement", "message": "🔥 7-Day Streak unlocked! Keep it up!", "time": "2h ago", "read": False},
        {"id": 2, "type": "interview",   "message": "Your Python interview score: 82/100", "time": "5h ago", "read": False},
        {"id": 3, "type": "resume",      "message": "Resume analysis complete – ATS Score 72", "time": "1d ago", "read": True},
        {"id": 4, "type": "challenge",   "message": "🎯 Daily challenge: Two Sum is available", "time": "1d ago", "read": True},
    ]}
