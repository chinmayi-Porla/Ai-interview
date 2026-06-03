from pydantic import BaseModel
from typing import List, Optional

class ResumeUploadResponse(BaseModel):
    message: str
    skills_extracted: List[str]
    experience_level: str

class InterviewSetupRequest(BaseModel):
    difficulty: str
    question_count: int
    mode: str
    interview_type: str

class QuestionResponse(BaseModel):
    question_text: str
    question_type: str

class AnswerSubmissionRequest(BaseModel):
    question_id: str
    answer_text: Optional[str] = None
    audio_file_path: Optional[str] = None

class FeedbackResponse(BaseModel):
    confidence_score: float
    communication_score: float
    technical_score: float
    emotion_analysis: str
    suggestions: List[str]
    weak_areas: List[str]
    strength_analysis: List[str]
