-- AI Interview Coach - Supabase Postgres Schema (Idempotent)
-- Safe to re-run in the Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists profiles_created_at_idx on public.profiles (created_at desc);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
  on public.profiles
  for delete
  to authenticated
  using ((select auth.uid()) = id);

-- Automatically create a profile row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- 2. Interview Sessions
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('Frontend', 'Backend', 'Full-stack', 'Data', 'DevOps')),
  difficulty text not null check (difficulty in ('Easy', 'Medium', 'Hard')),
  question_count integer not null check (question_count in (3, 5, 8)),
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  questions jsonb not null default '[]'::jsonb,
  overall_score numeric(4, 2),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

alter table public.sessions
  add column if not exists questions jsonb not null default '[]'::jsonb;

create index if not exists sessions_user_id_idx on public.sessions (user_id);
create index if not exists sessions_created_at_idx on public.sessions (created_at desc);
create index if not exists sessions_user_created_idx on public.sessions (user_id, created_at desc);

alter table public.sessions enable row level security;

drop policy if exists "sessions_select_own" on public.sessions;
create policy "sessions_select_own"
  on public.sessions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "sessions_insert_own" on public.sessions;
create policy "sessions_insert_own"
  on public.sessions
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "sessions_update_own" on public.sessions;
create policy "sessions_update_own"
  on public.sessions
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "sessions_delete_own" on public.sessions;
create policy "sessions_delete_own"
  on public.sessions
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 3. Interview Answers
create table if not exists public.answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  position integer not null check (position >= 1),
  question text not null,
  answer text not null,
  score integer not null check (score >= 1 and score <= 10),
  feedback jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists answers_user_id_idx on public.answers (user_id);
create index if not exists answers_created_at_idx on public.answers (created_at desc);
create index if not exists answers_session_id_idx on public.answers (session_id);
create unique index if not exists answers_session_position_uidx on public.answers (session_id, position);

alter table public.answers enable row level security;

drop policy if exists "answers_select_own" on public.answers;
create policy "answers_select_own"
  on public.answers
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "answers_insert_own" on public.answers;
create policy "answers_insert_own"
  on public.answers
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.sessions s
      where s.id = session_id
        and s.user_id = (select auth.uid())
    )
  );

drop policy if exists "answers_update_own" on public.answers;
create policy "answers_update_own"
  on public.answers
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "answers_delete_own" on public.answers;
create policy "answers_delete_own"
  on public.answers
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
