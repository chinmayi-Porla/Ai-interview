from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import auth, interviews, resumes, analytics, ai_features, tests

app = FastAPI(
    title="AI Career Preparation Platform API",
    description="Backend API for the AI Career Preparation Platform — Interview, Coding, Resume",
    version="2.0.0",
)

origins = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175",
    "http://localhost:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router,        prefix="/auth",       tags=["auth"])
app.include_router(interviews.router,  prefix="/interviews",  tags=["interviews"])
app.include_router(resumes.router,     prefix="/resumes",     tags=["resumes"])
app.include_router(analytics.router,   prefix="/analytics",   tags=["analytics"])
app.include_router(ai_features.router, prefix="/ai",          tags=["ai"])
app.include_router(tests.router,       prefix="/tests",       tags=["tests"])

@app.get("/")
def read_root():
    return {
        "message": "AI Career Preparation Platform API v2.0",
        "modules": ["interview", "coding", "resume"],
        "docs": "/docs",
    }

@app.get("/health")
def health():
    return {"status": "ok"}
