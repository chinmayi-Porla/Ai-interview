import os
from openai import AsyncOpenAI
import json

# Setup OpenAI client
api_key = os.environ.get("OPENAI_API_KEY", "sk-placeholder")
client = AsyncOpenAI(api_key=api_key) if api_key and api_key != "sk-placeholder" else None

async def generate_interview_questions(topic: str, difficulty: str, count: int):
    if not client:
        # Mock response if no valid API key is present
        return [
            {"question_text": f"Can you explain a complex {topic} concept?", "question_type": "technical"},
            {"question_text": f"Describe a time you solved a difficult problem related to {topic}.", "question_type": "behavioral"}
        ][:count]
        
    prompt = f"Generate {count} {difficulty} interview questions for a {topic} role. Return a JSON object with a 'questions' array containing objects with 'question_text' and 'question_type' (e.g., 'technical', 'behavioral', 'system_design')."
    
    try:
        response = await client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "system", "content": "You are an expert technical interviewer."},
                {"role": "user", "content": prompt}
            ],
            response_format={ "type": "json_object" }
        )
        data = json.loads(response.choices[0].message.content)
        return data.get("questions", [])
    except Exception as e:
        print(f"OpenAI API Error: {e}")
        return [{"question_text": f"What is your experience with {topic}?", "question_type": "technical"}]

async def analyze_answer(question: str, answer: str):
    if not client:
        return {
            "confidence_score": 85.0,
            "communication_score": 90.0,
            "technical_score": 80.0,
            "emotion_analysis": "Confident and calm",
            "suggestions": ["Try to elaborate more on the technical details.", "Good eye contact if video."],
            "weak_areas": ["Deep technical specifics"],
            "strength_analysis": ["Clear communication", "Structured answer"]
        }
    
    prompt = f"""
    Evaluate the following interview answer.
    Question: {question}
    Answer: {answer}
    
    Return a JSON object with the following numerical scores (0-100) and analysis:
    - confidence_score (float)
    - communication_score (float)
    - technical_score (float)
    - emotion_analysis (string, e.g., 'Confident', 'Hesitant')
    - suggestions (array of strings for improvement)
    - weak_areas (array of strings)
    - strength_analysis (array of strings)
    """
    try:
        response = await client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "system", "content": "You are an expert technical interviewer and communication coach."},
                {"role": "user", "content": prompt}
            ],
            response_format={ "type": "json_object" }
        )
        data = json.loads(response.choices[0].message.content)
        return data
    except Exception as e:
        print(f"OpenAI API Error: {e}")
        return {
            "confidence_score": 70.0,
            "communication_score": 75.0,
            "technical_score": 70.0,
            "emotion_analysis": "Neutral",
            "suggestions": ["Speak more clearly and expand on your points."],
            "weak_areas": ["Needs more detail"],
            "strength_analysis": ["Addressed the prompt"]
        }
