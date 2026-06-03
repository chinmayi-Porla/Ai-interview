-- ================================================================
-- AI CAREER PREP PLATFORM — COMPLETE SUPABASE SCHEMA
-- Copy & paste this entire file into:
--   Supabase Dashboard → SQL Editor → New Query → RUN
--
-- Covers: Auth, Resume Analyzer, Coding Assistant,
--         Interview Sessions, Analytics, Real-time, Storage
-- ================================================================


-- ── Extensions ───────────────────────────────────────────────────
create extension if not exists "uuid-ossp";


-- ================================================================
-- TABLE 1: profiles
-- Mirrors auth.users — created automatically on sign-up via trigger
-- ================================================================
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  full_name   text,
  avatar_url  text,
  created_at  timestamptz default now()
);

alter table public.profiles enable row level security;

do $$ begin
  create policy "profiles_select" on public.profiles for select using (auth.uid() = id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "profiles_insert" on public.profiles for insert with check (auth.uid() = id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "profiles_update" on public.profiles for update using (auth.uid() = id);
exception when duplicate_object then null; end $$;

-- Auto-create profile on sign-up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.email)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ================================================================
-- TABLE 2: resume_analyses
-- Stores every resume upload + JD-aware ATS scoring result
-- Used by: /ai/analyze, /ai/resume-history
-- ================================================================
create table if not exists public.resume_analyses (
  id                 uuid        primary key default uuid_generate_v4(),
  user_id            uuid        not null references auth.users(id) on delete cascade,

  -- File info
  filename           text        not null,
  file_url           text,
  raw_text           text,

  -- Scores (0-100) — all 5 ATS dimensions
  ats_score          numeric(5,2) default 0,
  keyword_score      numeric(5,2) default 0,   -- 35% weight
  skills_score       numeric(5,2) default 0,   -- 25% weight
  experience_score   numeric(5,2) default 0,   -- 20% weight
  format_score       numeric(5,2) default 0,   -- 10% weight
  education_score    numeric(5,2) default 0,   -- 10% weight

  -- Legacy compat columns (kept so old code doesn't break)
  completeness       numeric(5,2) default 0,
  keyword_match      numeric(5,2) default 0,
  readability_score  numeric(5,2) default 0,

  -- Job description context
  jd_text            text,
  jd_provided        boolean     default false,

  -- Full structured JSON result from scorer + LLM
  analysis_data      jsonb,

  created_at         timestamptz default now()
);

create index if not exists idx_resume_analyses_user on public.resume_analyses(user_id);
create index if not exists idx_resume_analyses_date  on public.resume_analyses(created_at desc);

alter table public.resume_analyses enable row level security;

do $$ begin
  create policy "resume_select" on public.resume_analyses for select using (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "resume_insert" on public.resume_analyses for insert with check (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "resume_update" on public.resume_analyses for update using (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "resume_delete" on public.resume_analyses for delete using (auth.uid() = user_id);
exception when duplicate_object then null; end $$;


-- ================================================================
-- TABLE 3: code_submissions
-- Stores every code run and saved snippet from coding assistant
-- Used by: /ai/run, /ai/save-code, /ai/code-history
-- ================================================================
create table if not exists public.code_submissions (
  id          uuid        primary key default uuid_generate_v4(),
  user_id     uuid        not null references auth.users(id) on delete cascade,

  -- Code content
  language    text        not null default 'python',  -- python | javascript | java | c | cpp
  code        text        not null default '',
  title       text        default 'Untitled',
  problem     text,       -- problem statement / challenge name

  -- Execution result
  stdin       text        default '',
  stdout      text        default '',
  stderr      text        default '',
  status      text        default 'saved',   -- Accepted | Error | saved
  exec_time   text        default '0',       -- e.g. "0.1" seconds
  memory      integer     default 0,         -- KB

  created_at  timestamptz default now()
);

create index if not exists idx_code_user     on public.code_submissions(user_id);
create index if not exists idx_code_date     on public.code_submissions(created_at desc);
create index if not exists idx_code_language on public.code_submissions(language);

alter table public.code_submissions enable row level security;

do $$ begin
  create policy "code_select" on public.code_submissions for select using (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "code_insert" on public.code_submissions for insert with check (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "code_update" on public.code_submissions for update using (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "code_delete" on public.code_submissions for delete using (auth.uid() = user_id);
exception when duplicate_object then null; end $$;


-- ================================================================
-- TABLE 4: interview_sessions
-- Stores mock interview sessions
-- Used by: /interviews/*, /analytics/stats
-- ================================================================
create table if not exists public.interview_sessions (
  id              uuid        primary key default uuid_generate_v4(),
  user_id         uuid        not null references auth.users(id) on delete cascade,

  topic           text        not null default 'General',
  difficulty      text        default 'medium',   -- easy | medium | hard
  interview_type  text        default 'technical', -- technical | behavioral | system_design
  score           integer     default 0 check (score between 0 and 100),
  duration_secs   integer     default 0,

  -- Question/answer data
  questions       jsonb,      -- [{question, user_answer, ai_feedback, score}, ...]
  summary         text,
  transcript      text,

  -- Feedback scores
  confidence_score    numeric(5,2),
  communication_score numeric(5,2),
  technical_score     numeric(5,2),
  overall_score       numeric(5,2),

  status          text        default 'completed',  -- in_progress | completed | abandoned
  created_at      timestamptz default now(),
  completed_at    timestamptz
);

create index if not exists idx_interview_user on public.interview_sessions(user_id);
create index if not exists idx_interview_date  on public.interview_sessions(created_at desc);

alter table public.interview_sessions enable row level security;

do $$ begin
  create policy "interview_select" on public.interview_sessions for select using (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "interview_insert" on public.interview_sessions for insert with check (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "interview_update" on public.interview_sessions for update using (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "interview_delete" on public.interview_sessions for delete using (auth.uid() = user_id);
exception when duplicate_object then null; end $$;


-- ================================================================
-- TABLE 5: user_stats
-- Cached aggregated stats per user — updated by triggers
-- Used by: /analytics/stats, /analytics/leaderboard
-- ================================================================
create table if not exists public.user_stats (
  id                  uuid        primary key default uuid_generate_v4(),
  user_id             uuid        unique not null references auth.users(id) on delete cascade,

  resumes_analyzed    integer     default 0,
  code_submissions    integer     default 0,
  interviews_done     integer     default 0,
  problems_solved     integer     default 0,
  avg_ats_score       numeric(5,2) default 0,
  total_score         integer     default 0,
  top_language        text        default 'python',
  current_streak      integer     default 0,
  longest_streak      integer     default 0,
  last_active         timestamptz default now(),
  updated_at          timestamptz default now()
);

alter table public.user_stats enable row level security;

do $$ begin
  create policy "stats_all" on public.user_stats for all
    using (auth.uid() = user_id) with check (auth.uid() = user_id);
exception when duplicate_object then null; end $$;


-- ================================================================
-- TABLE 6: interview_questions  (child of interview_sessions)
-- ================================================================
create table if not exists public.interview_questions (
  id               uuid primary key default uuid_generate_v4(),
  session_id       uuid not null references public.interview_sessions(id) on delete cascade,
  question_text    text not null,
  question_type    text not null default 'technical',
  sequence_number  integer not null default 1,
  created_at       timestamptz default now()
);

alter table public.interview_questions enable row level security;

do $$ begin
  create policy "iq_select" on public.interview_questions for select using (
    exists (select 1 from public.interview_sessions s where s.id = session_id and s.user_id = auth.uid())
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "iq_insert" on public.interview_questions for insert with check (
    exists (select 1 from public.interview_sessions s where s.id = session_id and s.user_id = auth.uid())
  );
exception when duplicate_object then null; end $$;


-- ================================================================
-- TABLE 7: interview_answers
-- ================================================================
create table if not exists public.interview_answers (
  id               uuid primary key default uuid_generate_v4(),
  question_id      uuid not null references public.interview_questions(id) on delete cascade unique,
  answer_text      text,
  audio_url        text,
  duration_seconds integer default 0,
  created_at       timestamptz default now()
);

alter table public.interview_answers enable row level security;

do $$ begin
  create policy "ia_select" on public.interview_answers for select using (
    exists (
      select 1 from public.interview_questions q
      join public.interview_sessions s on q.session_id = s.id
      where q.id = question_id and s.user_id = auth.uid()
    )
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "ia_insert" on public.interview_answers for insert with check (
    exists (
      select 1 from public.interview_questions q
      join public.interview_sessions s on q.session_id = s.id
      where q.id = question_id and s.user_id = auth.uid()
    )
  );
exception when duplicate_object then null; end $$;


-- ================================================================
-- AUTO-TRIGGERS: update user_stats automatically
-- ================================================================

-- After resume analysis
create or replace function public.fn_stats_resume()
returns trigger language plpgsql security definer as $$
begin
  insert into public.user_stats (user_id, resumes_analyzed, avg_ats_score, total_score, last_active)
  values (NEW.user_id, 1, coalesce(NEW.ats_score, 0), 15, now())
  on conflict (user_id) do update set
    resumes_analyzed = user_stats.resumes_analyzed + 1,
    avg_ats_score    = round(
                         (user_stats.avg_ats_score * user_stats.resumes_analyzed + coalesce(NEW.ats_score, 0))
                         / (user_stats.resumes_analyzed + 1), 2),
    total_score      = user_stats.total_score + 15,
    last_active      = now(),
    updated_at       = now();
  return NEW;
end;
$$;

drop trigger if exists trg_stats_resume on public.resume_analyses;
create trigger trg_stats_resume
  after insert on public.resume_analyses
  for each row execute function public.fn_stats_resume();

-- After code submission
create or replace function public.fn_stats_code()
returns trigger language plpgsql security definer as $$
begin
  insert into public.user_stats (user_id, code_submissions, problems_solved, total_score, last_active)
  values (NEW.user_id, 1, case when NEW.status = 'Accepted' then 1 else 0 end, 10, now())
  on conflict (user_id) do update set
    code_submissions = user_stats.code_submissions + 1,
    problems_solved  = user_stats.problems_solved + case when NEW.status = 'Accepted' then 1 else 0 end,
    total_score      = user_stats.total_score + 10,
    last_active      = now(),
    updated_at       = now();
  return NEW;
end;
$$;

drop trigger if exists trg_stats_code on public.code_submissions;
create trigger trg_stats_code
  after insert on public.code_submissions
  for each row execute function public.fn_stats_code();

-- After interview session
create or replace function public.fn_stats_interview()
returns trigger language plpgsql security definer as $$
begin
  insert into public.user_stats (user_id, interviews_done, total_score, last_active)
  values (NEW.user_id, 1, 25, now())
  on conflict (user_id) do update set
    interviews_done = user_stats.interviews_done + 1,
    total_score     = user_stats.total_score + 25,
    last_active     = now(),
    updated_at      = now();
  return NEW;
end;
$$;

drop trigger if exists trg_stats_interview on public.interview_sessions;
create trigger trg_stats_interview
  after insert on public.interview_sessions
  for each row execute function public.fn_stats_interview();


-- ================================================================
-- REAL-TIME: enable for all key tables
-- ================================================================
do $$ begin
  alter publication supabase_realtime add table public.resume_analyses;
exception when others then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.code_submissions;
exception when others then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.interview_sessions;
exception when others then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.user_stats;
exception when others then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.profiles;
exception when others then null; end $$;


-- ================================================================
-- STORAGE BUCKET: resumes  (private, 5 MB max, PDF/DOCX only)
-- ================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resumes', 'resumes', false, 5242880,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do nothing;

do $$ begin
  create policy "storage_upload" on storage.objects for insert
    with check (bucket_id = 'resumes' and auth.uid()::text = (storage.foldername(name))[1]);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "storage_read" on storage.objects for select
    using (bucket_id = 'resumes' and auth.uid()::text = (storage.foldername(name))[1]);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "storage_delete" on storage.objects for delete
    using (bucket_id = 'resumes' and auth.uid()::text = (storage.foldername(name))[1]);
exception when duplicate_object then null; end $$;


-- ================================================================
-- DONE ✅
-- Tables created: profiles, resume_analyses, code_submissions,
--                 interview_sessions, interview_questions,
--                 interview_answers, user_stats
-- RLS: enabled on all tables
-- Triggers: auto-update user_stats on every insert
-- Real-time: enabled for all main tables
-- Storage: private 'resumes' bucket with per-user folder policies
-- ================================================================
