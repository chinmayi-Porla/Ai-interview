-- ============================================================
-- AI Career Prep Platform — Full Supabase Schema
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

-- ── Enable required extensions ────────────────────────────────
create extension if not exists "uuid-ossp";


-- ══════════════════════════════════════════════════════════════
-- TABLE 1: resume_analyses
-- Stores every resume upload + ATS scoring result
-- ══════════════════════════════════════════════════════════════
create table if not exists public.resume_analyses (
  id                uuid        primary key default uuid_generate_v4(),
  user_id           uuid        not null references auth.users(id) on delete cascade,

  -- File info
  filename          text        not null,
  file_url          text,                        -- Supabase Storage URL (optional)
  raw_text          text,                        -- extracted resume text

  -- Top-level scores (0-100)
  ats_score         integer     check (ats_score between 0 and 100),
  keyword_score     integer     check (keyword_score between 0 and 100),
  skills_score      integer     check (skills_score between 0 and 100),
  experience_score  integer     check (experience_score between 0 and 100),
  format_score      integer     check (format_score between 0 and 100),
  education_score   integer     check (education_score between 0 and 100),

  -- Legacy / compat fields
  completeness      integer,
  keyword_match     integer,
  readability_score integer,

  -- JD context
  jd_text           text,                        -- job description used for scoring
  jd_provided       boolean     default false,

  -- Full JSON result from scorer + LLM
  analysis_data     jsonb,

  created_at        timestamptz default now()
);

-- Indexes for fast user queries
create index if not exists idx_resume_analyses_user_id   on public.resume_analyses(user_id);
create index if not exists idx_resume_analyses_created_at on public.resume_analyses(created_at desc);

-- Enable Row Level Security
alter table public.resume_analyses enable row level security;

-- Policies: users see only their own rows
create policy "Users can insert own resume analyses"
  on public.resume_analyses for insert
  with check (auth.uid() = user_id);

create policy "Users can select own resume analyses"
  on public.resume_analyses for select
  using (auth.uid() = user_id);

create policy "Users can update own resume analyses"
  on public.resume_analyses for update
  using (auth.uid() = user_id);

create policy "Users can delete own resume analyses"
  on public.resume_analyses for delete
  using (auth.uid() = user_id);

-- Enable real-time for this table
alter publication supabase_realtime add table public.resume_analyses;


-- ══════════════════════════════════════════════════════════════
-- TABLE 2: code_submissions
-- Stores every code run and saved snippet from the coding assistant
-- ══════════════════════════════════════════════════════════════
create table if not exists public.code_submissions (
  id          uuid        primary key default uuid_generate_v4(),
  user_id     uuid        not null references auth.users(id) on delete cascade,

  -- Code content
  language    text        not null,              -- python | javascript | java | c | cpp
  code        text        not null,
  title       text        default 'Untitled',
  problem     text,                              -- problem statement / prompt

  -- Execution result
  stdin       text        default '',
  stdout      text        default '',
  stderr      text        default '',
  status      text        default 'saved',       -- Accepted | Error | saved
  exec_time   text        default '0',           -- execution time string e.g. "0.1"
  memory      integer     default 0,             -- memory used in KB

  created_at  timestamptz default now()
);

create index if not exists idx_code_submissions_user_id   on public.code_submissions(user_id);
create index if not exists idx_code_submissions_created_at on public.code_submissions(created_at desc);
create index if not exists idx_code_submissions_language  on public.code_submissions(language);

alter table public.code_submissions enable row level security;

create policy "Users can insert own code submissions"
  on public.code_submissions for insert
  with check (auth.uid() = user_id);

create policy "Users can select own code submissions"
  on public.code_submissions for select
  using (auth.uid() = user_id);

create policy "Users can update own code submissions"
  on public.code_submissions for update
  using (auth.uid() = user_id);

create policy "Users can delete own code submissions"
  on public.code_submissions for delete
  using (auth.uid() = user_id);

alter publication supabase_realtime add table public.code_submissions;


-- ══════════════════════════════════════════════════════════════
-- TABLE 3: interview_sessions
-- Stores mock interview sessions
-- ══════════════════════════════════════════════════════════════
create table if not exists public.interview_sessions (
  id              uuid        primary key default uuid_generate_v4(),
  user_id         uuid        not null references auth.users(id) on delete cascade,

  topic           text        not null,          -- e.g. "Data Structures", "System Design"
  difficulty      text        default 'medium',  -- easy | medium | hard
  score           integer     check (score between 0 and 100),
  duration_secs   integer     default 0,

  questions       jsonb,                         -- array of {question, user_answer, ai_feedback, score}
  summary         text,
  transcript      text,

  status          text        default 'completed', -- in_progress | completed
  created_at      timestamptz default now()
);

create index if not exists idx_interview_sessions_user_id on public.interview_sessions(user_id);
create index if not exists idx_interview_sessions_created_at on public.interview_sessions(created_at desc);

alter table public.interview_sessions enable row level security;

create policy "Users can insert own interview sessions"
  on public.interview_sessions for insert
  with check (auth.uid() = user_id);

create policy "Users can select own interview sessions"
  on public.interview_sessions for select
  using (auth.uid() = user_id);

create policy "Users can update own interview sessions"
  on public.interview_sessions for update
  using (auth.uid() = user_id);

create policy "Users can delete own interview sessions"
  on public.interview_sessions for delete
  using (auth.uid() = user_id);

alter publication supabase_realtime add table public.interview_sessions;


-- ══════════════════════════════════════════════════════════════
-- TABLE 4: user_stats
-- Aggregated stats per user (cached for dashboard speed)
-- ══════════════════════════════════════════════════════════════
create table if not exists public.user_stats (
  id                  uuid        primary key default uuid_generate_v4(),
  user_id             uuid        unique not null references auth.users(id) on delete cascade,

  resumes_analyzed    integer     default 0,
  code_submissions    integer     default 0,
  interviews_done     integer     default 0,
  avg_ats_score       numeric(5,2) default 0,
  total_score         integer     default 0,
  top_language        text        default 'python',
  streak_days         integer     default 0,
  last_active         timestamptz default now(),

  updated_at          timestamptz default now()
);

alter table public.user_stats enable row level security;

create policy "Users can manage own stats"
  on public.user_stats for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

alter publication supabase_realtime add table public.user_stats;


-- ══════════════════════════════════════════════════════════════
-- STORAGE BUCKET: resumes
-- Private bucket for uploaded resume files
-- ══════════════════════════════════════════════════════════════
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resumes',
  'resumes',
  false,
  5242880,  -- 5 MB
  array['application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
on conflict (id) do nothing;

-- Storage policies: users can only access their own folder
create policy "Users upload to own folder"
  on storage.objects for insert
  with check (
    bucket_id = 'resumes'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users read own files"
  on storage.objects for select
  using (
    bucket_id = 'resumes'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users delete own files"
  on storage.objects for delete
  using (
    bucket_id = 'resumes'
    and auth.uid()::text = (storage.foldername(name))[1]
  );


-- ══════════════════════════════════════════════════════════════
-- FUNCTION: auto-update user_stats after new resume analysis
-- ══════════════════════════════════════════════════════════════
create or replace function public.update_stats_on_resume()
returns trigger language plpgsql security definer as $$
begin
  insert into public.user_stats (user_id, resumes_analyzed, avg_ats_score, last_active)
  values (NEW.user_id, 1, NEW.ats_score, now())
  on conflict (user_id) do update
    set resumes_analyzed = user_stats.resumes_analyzed + 1,
        avg_ats_score    = (user_stats.avg_ats_score * user_stats.resumes_analyzed + EXCLUDED.avg_ats_score)
                           / (user_stats.resumes_analyzed + 1),
        last_active      = now(),
        updated_at       = now();
  return NEW;
end;
$$;

create trigger trg_resume_stats
  after insert on public.resume_analyses
  for each row execute function public.update_stats_on_resume();


-- ══════════════════════════════════════════════════════════════
-- FUNCTION: auto-update user_stats after code submission
-- ══════════════════════════════════════════════════════════════
create or replace function public.update_stats_on_code()
returns trigger language plpgsql security definer as $$
begin
  insert into public.user_stats (user_id, code_submissions, last_active)
  values (NEW.user_id, 1, now())
  on conflict (user_id) do update
    set code_submissions = user_stats.code_submissions + 1,
        last_active      = now(),
        updated_at       = now();
  return NEW;
end;
$$;

create trigger trg_code_stats
  after insert on public.code_submissions
  for each row execute function public.update_stats_on_code();


-- ══════════════════════════════════════════════════════════════
-- FUNCTION: auto-update user_stats after interview
-- ══════════════════════════════════════════════════════════════
create or replace function public.update_stats_on_interview()
returns trigger language plpgsql security definer as $$
begin
  insert into public.user_stats (user_id, interviews_done, last_active)
  values (NEW.user_id, 1, now())
  on conflict (user_id) do update
    set interviews_done = user_stats.interviews_done + 1,
        last_active     = now(),
        updated_at      = now();
  return NEW;
end;
$$;

create trigger trg_interview_stats
  after insert on public.interview_sessions
  for each row execute function public.update_stats_on_interview();
