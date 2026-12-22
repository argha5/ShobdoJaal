-- ShobdoJaal (শব্দজাল) - Supabase PostgreSQL Schema
-- Run this script in your Supabase SQL Editor to enable cloud sync & cross-device persistence.

create extension if not exists "pgcrypto";

-- 1. User Study Goals
create table if not exists public.study_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  total_days integer not null default 60,
  daily_target integer not null default 20,
  start_date date not null default current_date,
  reminder_time text,
  is_paused boolean not null default false,
  paused_at timestamptz,
  total_paused_days integer not null default 0,
  language text not null default 'bn' check (language in ('bn', 'en')),
  theme text not null default 'light' check (theme in ('light', 'dark', 'system')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id)
);

-- 2. Study Items (Seeded + User Edited/Added)
create table if not exists public.study_items (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  topic_id text not null,
  subject text not null check (subject in ('english', 'bengali')),
  item_type text not null,
  term text not null,
  bengali_meaning text default '',
  english_meaning text default '',
  example text default '',
  exam_tag text default '',
  options jsonb default '[]'::jsonb,
  explanation text default '',
  source_image text default '',
  source_page text default '',
  unclear boolean not null default false,
  is_duplicate boolean not null default false,
  is_custom boolean not null default false,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Individual Item Progress (SM-2 Spaced Repetition)
create table if not exists public.item_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  status text not null default 'new' check (status in ('new', 'learning', 'needs_revision', 'almost_mastered', 'mastered')),
  ease_factor numeric(4,2) not null default 2.50,
  interval_days integer not null default 0,
  repetitions integer not null default 0,
  lapse_count integer not null default 0,
  correct_count integer not null default 0,
  incorrect_count integer not null default 0,
  priority integer not null default 0,
  last_reviewed_at timestamptz,
  next_review_at timestamptz,
  first_learned_at timestamptz,
  learned_day_number integer,
  updated_at timestamptz not null default now(),
  unique(user_id, item_id)
);

-- 4. Daily Activity Logs
create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  new_learned integer not null default 0,
  reviewed integer not null default 0,
  correct integer not null default 0,
  incorrect integer not null default 0,
  exams_completed integer not null default 0,
  unique(user_id, log_date)
);

-- 5. Exam Attempts (Must be explicitly submitted)
create table if not exists public.exam_attempts (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  exam_type text not null check (exam_type in ('daily', 'two_day_cumulative', 'weekly', 'topic', 'final')),
  title text not null,
  topic_id text,
  day_number integer,
  total_questions integer not null,
  correct_answers integer not null,
  accuracy numeric(5,2) not null,
  item_ids jsonb not null default '[]'::jsonb,
  answers jsonb not null default '{}'::jsonb,
  submitted_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS)
alter table public.study_goals enable row level security;
alter table public.study_items enable row level security;
alter table public.item_progress enable row level security;
alter table public.daily_logs enable row level security;
alter table public.exam_attempts enable row level security;

create policy "Users manage own study_goals" on public.study_goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users read global or manage own study_items" on public.study_items
  for select using (user_id is null or auth.uid() = user_id);
create policy "Users insert own study_items" on public.study_items
  for insert with check (auth.uid() = user_id);
create policy "Users update own study_items" on public.study_items
  for update using (auth.uid() = user_id);
create policy "Users delete own study_items" on public.study_items
  for delete using (auth.uid() = user_id);

create policy "Users manage own item_progress" on public.item_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own daily_logs" on public.daily_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own exam_attempts" on public.exam_attempts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
