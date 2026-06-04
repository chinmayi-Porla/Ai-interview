# AI Career Preparation Platform 🚀

**Live Demo:** [https://ai-interview-prep-cv-venu.netlify.app](https://ai-interview-prep-cv-venu.netlify.app)

Welcome to the **AI Career Preparation Platform**, a full-stack, state-of-the-art web application designed to help job seekers accelerate their career readiness using generative AI. The platform features an AI-powered Mock Interview system (technical, behavioral, and system design), a Resume ATS Scorer & Analyzer, a Coding Sandbox (with a Monaco-based code executor), and a comprehensive Analytics Dashboard.

---

## 🌟 Key Features

### 1. 🎤 AI Mock Interviews
- **Realistic Practice**: Configurable interview topics, difficulties (Easy, Medium, Hard), and types (Technical, Behavioral, System Design).
- **Interactive Conversational Flows**: Generates questions dynamically based on preceding answers using state-of-the-art Large Language Models (LLMs).
- **Granular Feedback**: Measures communication skills, confidence, and technical accuracy, giving targeted suggestions for improvement, scoring, and optimized answers.

### 2. 📄 AI Resume Analyzer (ATS)
- **ATS Benchmarking**: Evaluates resumes in PDF/DOCX format against user-provided Job Descriptions (JDs).
- **Detailed Scoring**: Computes overall ATS score along with 5 key dimensions: Keyword Match, Skills Match, Experience Relevance, Formatting/Structure, and Education.
- **Actionable Optimization**: Lists missing keywords, recommends changes, and identifies formatting warnings to improve applicant screening odds.

### 3. 💻 Coding Sandbox & Challenges
- **Interactive Code Editor**: Integrated Monaco Editor (the power behind VS Code) supporting Python, JavaScript, Java, C, and C++.
- **Code Execution**: Runs user code against test cases with real-time logging of standard output (`stdout`), standard error (`stderr`), execution time, and memory usage.

### 4. 📊 Analytics & Leaderboards
- **Visual Analytics**: Beautifully renders performance metrics, streak tracking, top coding languages, and recent activity using Recharts.
- **Leaderboards & Streaks**: Fosters gamified engagement via a user leaderboard showcasing top achievers, average scores, and active preparation streaks.

---

## 🛠️ Technology Stack

| Component | Technology | Description |
| :--- | :--- | :--- |
| **Frontend** | React 19, Vite, Tailwind CSS v4, Framer Motion, Lucide Icons, Monaco Editor | A highly responsive, smooth-animated single-page application (SPA). |
| **Backend** | FastAPI, Uvicorn, Python, Pydantic, SQLAlchemy | High-performance async Python backend routing API calls and executing sandboxed code. |
| **Database & Auth** | Supabase (PostgreSQL), Row-Level Security (RLS) | Handles authentication, storage buckets (resumes), user profiles, and session analytics. |
| **AI Integration** | Google Gemini API, OpenAI API, Anthropic API | Powering the resume grading and the conversational interview questions. |

---

## 📁 Repository Structure

```
ChatApplication/
├── backend/
│   ├── ai_modules/         # LLM prompt templates and client wrappers (Gemini, OpenAI)
│   ├── models/             # Database ORM models
│   ├── routers/            # FastAPI route controllers (auth, interviews, resumes, etc.)
│   ├── schemas/            # Pydantic input/output validation models
│   ├── services/           # Business logic (code execution, ATS grading)
│   ├── main.py             # FastAPI entry point
│   ├── requirements.txt    # Python backend package dependencies
│   └── .env.example        # Template for backend secrets
├── frontend/
│   ├── src/
│   │   ├── components/     # Reusable UI components (buttons, cards, loaders)
│   │   ├── pages/          # Main views (Dashboard, Interview, Resume, Coding, Leaderboard)
│   │   ├── services/       # API call wrappers for the backend and Supabase
│   │   ├── layouts/        # Sidebar, Header, and layout shells
│   │   └── index.css       # Core design styles (custom animations, scrollbars)
│   ├── package.json        # Frontend NPM script definitions
│   └── .env.example        # Template for frontend secrets
├── database_schema.sql     # Full database schema for Supabase Setup
└── check_supabase.py       # Local script to verify Supabase connections & tables
```

---

## 🚀 Local Installation & Setup

### 1. Database Setup (Supabase)
1. Create a free project at [Supabase](https://supabase.com).
2. Go to the **SQL Editor** tab in your Supabase dashboard and create a new query.
3. Paste the entire content of [`database_schema.sql`](file:///d:/ChatApplication/database_schema.sql) and click **Run**.
   - This sets up all tables (`profiles`, `resume_analyses`, `code_submissions`, `interview_sessions`, `interview_questions`, `interview_answers`, `user_stats`).
   - It also configures public Row Level Security (RLS) policies, triggers for aggregate stats tracking, and real-time event publications.
4. Go to **Project Settings** → **API** to retrieve your `Project URL` and `anon public` key.

### 2. Backend Setup
1. Navigate into the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install package dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Copy the environment template and fill in your keys:
   ```bash
   copy .env.example .env
   ```
   Provide your Supabase credentials and your chosen AI model API key (e.g., `GEMINI_API_KEY`, `OPENAI_API_KEY`).
5. Run the application:
   ```bash
   uvicorn main:app --port 8001 --reload
   ```
   The backend docs will be available at [http://127.0.0.1:8001/docs](http://127.0.0.1:8001/docs).

### 3. Frontend Setup
1. Navigate into the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install package dependencies:
   ```bash
   npm install
   ```
3. Copy the environment template and configure:
   ```bash
   copy .env.example .env.local
   ```
   Paste the same Supabase URL and anon key you retrieved in step 1.
4. Run the development server:
   ```bash
   npm run dev
   ```
   The application will load at [http://localhost:5173/](http://localhost:5173/).

---

## ☁️ Deployment Guide

### Frontend Deployment (Vercel / Netlify)
Vite projects are static SPAs and can be deployed in seconds.
1. Install Vercel CLI globally: `npm install -g vercel`
2. Run `vercel` in the `frontend` folder and follow the CLI prompts.
3. Make sure to define the following Environment Variables in the Vercel Dashboard:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_API_URL` (points to your deployed backend URL, e.g., `https://api.yourdomain.com`)

### Backend Deployment (Render / Railway)
The Python FastAPI backend can be hosted on Render or Railway:
1. Push this codebase to a GitHub repository.
2. Link the repository to **Render** as a **Web Service**.
3. Configure the settings:
   - **Environment**: `Python`
   - **Build Command**: `pip install -r backend/requirements.txt`
   - **Start Command**: `python -m uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
4. Add the backend Environment Variables from your `.env` file (Supabase configs & Gemini API keys).
