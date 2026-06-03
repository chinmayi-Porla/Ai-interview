from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional
import random
from services.supabase_client import supabase

router = APIRouter()

@router.get("/")
def get_mock_tests(tag: Optional[str] = None):
    try:
        query = supabase.table("mock_tests").select("*")
        if tag:
            # Filtering by tag (language), e.g., 'Python', 'JavaScript'
            query = query.eq("tag", tag)
        
        response = query.execute()
        
        if not response.data:
            return []
            
        tests = response.data
        
        # If tag is provided, we might want to return a random test from that language
        if tag and len(tests) > 0:
            random_test = random.choice(tests)
            # Map DB fields back to the format the frontend expects
            return [{
                "id": random_test.get("id"),
                "title": random_test.get("title"),
                "duration": random_test.get("duration"),
                "totalMarks": random_test.get("total_marks"),
                "difficulty": random_test.get("difficulty"),
                "tag": random_test.get("tag"),
                "color": random_test.get("color"),
                "questions": random_test.get("questions", [])
            }]
            
        # Return all tests, mapped to frontend format
        return [{
            "id": t.get("id"),
            "title": t.get("title"),
            "duration": t.get("duration"),
            "totalMarks": t.get("total_marks"),
            "difficulty": t.get("difficulty"),
            "tag": t.get("tag"),
            "color": t.get("color"),
            "questions": t.get("questions", [])
        } for t in tests]

    except Exception as e:
        print("Error fetching tests:", str(e))
        raise HTTPException(status_code=500, detail="Failed to fetch mock tests from database")
