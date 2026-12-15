-- NEXORA AI - Complete Supabase PostgreSQL Schema (Idempotent & Safe to Re-run)
-- Matches /supabase/migrations/202612090001_initial_schema.sql + 202612090002_nexora_ecosystem.sql.

create extension if not exists pgcrypto;

-- Shared updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;

-- 1. profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists display_name text,
  add column if not exists avatar_url text,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists profiles_created_at_idx on public.profiles (created_at desc);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
  on public.profiles for delete to authenticated
  using ((select auth.uid()) = id);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

-- 2. sessions
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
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
  on public.sessions for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "sessions_insert_own" on public.sessions;
create policy "sessions_insert_own"
  on public.sessions for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "sessions_update_own" on public.sessions;
create policy "sessions_update_own"
  on public.sessions for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "sessions_delete_own" on public.sessions;
create policy "sessions_delete_own"
  on public.sessions for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 3. answers
create table if not exists public.answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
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
  on public.answers for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "answers_insert_own" on public.answers;
create policy "answers_insert_own"
  on public.answers for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.sessions s
      where s.id = session_id and s.user_id = (select auth.uid())
    )
  );

drop policy if exists "answers_update_own" on public.answers;
create policy "answers_update_own"
  on public.answers for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.sessions s
      where s.id = session_id and s.user_id = (select auth.uid())
    )
  );

drop policy if exists "answers_delete_own" on public.answers;
create policy "answers_delete_own"
  on public.answers for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 4. coach_conversations
create table if not exists public.coach_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  coach_type text not null check (
    coach_type in (
      'interview', 'chef', 'sports', 'study', 'fitness',
      'coding', 'language', 'finance', 'music', 'creativity'
    )
  ),
  title text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived boolean not null default false
);

create index if not exists coach_conversations_user_id_idx
  on public.coach_conversations (user_id);
create index if not exists coach_conversations_created_at_idx
  on public.coach_conversations (created_at desc);
create index if not exists coach_conversations_user_coach_updated_idx
  on public.coach_conversations (user_id, coach_type, archived, updated_at desc);

alter table public.coach_conversations enable row level security;

drop policy if exists "coach_conversations_select_own" on public.coach_conversations;
create policy "coach_conversations_select_own"
  on public.coach_conversations for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "coach_conversations_insert_own" on public.coach_conversations;
create policy "coach_conversations_insert_own"
  on public.coach_conversations for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "coach_conversations_update_own" on public.coach_conversations;
create policy "coach_conversations_update_own"
  on public.coach_conversations for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "coach_conversations_delete_own" on public.coach_conversations;
create policy "coach_conversations_delete_own"
  on public.coach_conversations for delete to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists coach_conversations_set_updated_at on public.coach_conversations;
create trigger coach_conversations_set_updated_at
  before update on public.coach_conversations
  for each row execute function public.set_updated_at();

-- 5. coach_messages
create table if not exists public.coach_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.coach_conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists coach_messages_user_id_idx
  on public.coach_messages (user_id);
create index if not exists coach_messages_created_at_idx
  on public.coach_messages (created_at desc);
create index if not exists coach_messages_conversation_created_idx
  on public.coach_messages (conversation_id, created_at asc);
create unique index if not exists coach_messages_client_dedup_uidx
  on public.coach_messages (conversation_id, role, (metadata->>'clientMessageId'))
  where metadata ? 'clientMessageId';

alter table public.coach_messages enable row level security;

drop policy if exists "coach_messages_select_own" on public.coach_messages;
create policy "coach_messages_select_own"
  on public.coach_messages for select to authenticated
  using (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.coach_conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid())
    )
  );

drop policy if exists "coach_messages_insert_own" on public.coach_messages;
create policy "coach_messages_insert_own"
  on public.coach_messages for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.coach_conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid())
    )
  );

drop policy if exists "coach_messages_update_own" on public.coach_messages;
create policy "coach_messages_update_own"
  on public.coach_messages for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.coach_conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid())
    )
  );

drop policy if exists "coach_messages_delete_own" on public.coach_messages;
create policy "coach_messages_delete_own"
  on public.coach_messages for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 6. coach_progress
create table if not exists public.coach_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  coach_type text not null check (
    coach_type in (
      'interview', 'chef', 'sports', 'study', 'fitness',
      'coding', 'language', 'finance', 'music', 'creativity'
    )
  ),
  progress_type text not null,
  progress_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists coach_progress_user_id_idx
  on public.coach_progress (user_id);
create index if not exists coach_progress_created_at_idx
  on public.coach_progress (created_at desc);
create unique index if not exists coach_progress_user_coach_type_uidx
  on public.coach_progress (user_id, coach_type, progress_type);

alter table public.coach_progress enable row level security;

drop policy if exists "coach_progress_select_own" on public.coach_progress;
create policy "coach_progress_select_own"
  on public.coach_progress for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "coach_progress_insert_own" on public.coach_progress;
create policy "coach_progress_insert_own"
  on public.coach_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "coach_progress_update_own" on public.coach_progress;
create policy "coach_progress_update_own"
  on public.coach_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "coach_progress_delete_own" on public.coach_progress;
create policy "coach_progress_delete_own"
  on public.coach_progress for delete to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists coach_progress_set_updated_at on public.coach_progress;
create trigger coach_progress_set_updated_at
  before update on public.coach_progress
  for each row execute function public.set_updated_at();

-- 7. user_preferences
create table if not exists public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  theme text not null default 'system' check (theme in ('system', 'dark', 'light')),
  language text not null default 'en',
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists user_preferences_user_id_idx
  on public.user_preferences (user_id);
create index if not exists user_preferences_created_at_idx
  on public.user_preferences (created_at desc);

alter table public.user_preferences enable row level security;

drop policy if exists "user_preferences_select_own" on public.user_preferences;
create policy "user_preferences_select_own"
  on public.user_preferences for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "user_preferences_insert_own" on public.user_preferences;
create policy "user_preferences_insert_own"
  on public.user_preferences for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_preferences_update_own" on public.user_preferences;
create policy "user_preferences_update_own"
  on public.user_preferences for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_preferences_delete_own" on public.user_preferences;
create policy "user_preferences_delete_own"
  on public.user_preferences for delete to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists user_preferences_set_updated_at on public.user_preferences;
create trigger user_preferences_set_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

insert into public.user_preferences (user_id)
select id from public.profiles
on conflict (user_id) do nothing;

-- 8. usage_events
create table if not exists public.usage_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null,
  created_at timestamptz not null default now()
);

create index if not exists usage_events_user_id_idx
  on public.usage_events (user_id);
create index if not exists usage_events_created_at_idx
  on public.usage_events (created_at desc);
create index if not exists usage_events_user_endpoint_created_idx
  on public.usage_events (user_id, endpoint, created_at desc);

alter table public.usage_events enable row level security;

drop policy if exists "usage_events_select_own" on public.usage_events;
create policy "usage_events_select_own"
  on public.usage_events for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "usage_events_insert_own" on public.usage_events;
create policy "usage_events_insert_own"
  on public.usage_events for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "usage_events_update_own" on public.usage_events;
create policy "usage_events_update_own"
  on public.usage_events for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "usage_events_delete_own" on public.usage_events;
create policy "usage_events_delete_own"
  on public.usage_events for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 9. saved_items
create table if not exists public.saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  coach_type text not null check (
    coach_type in (
      'interview', 'chef', 'sports', 'study', 'fitness',
      'coding', 'language', 'finance', 'music', 'creativity'
    )
  ),
  item_type text not null,
  title text not null,
  content jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists saved_items_user_id_idx
  on public.saved_items (user_id);
create index if not exists saved_items_created_at_idx
  on public.saved_items (created_at desc);
create index if not exists saved_items_user_coach_created_idx
  on public.saved_items (user_id, coach_type, created_at desc);

alter table public.saved_items enable row level security;

drop policy if exists "saved_items_select_own" on public.saved_items;
create policy "saved_items_select_own"
  on public.saved_items for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "saved_items_insert_own" on public.saved_items;
create policy "saved_items_insert_own"
  on public.saved_items for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "saved_items_update_own" on public.saved_items;
create policy "saved_items_update_own"
  on public.saved_items for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "saved_items_delete_own" on public.saved_items;
create policy "saved_items_delete_own"
  on public.saved_items for delete to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists saved_items_set_updated_at on public.saved_items;
create trigger saved_items_set_updated_at
  before update on public.saved_items
  for each row execute function public.set_updated_at();

-- Profile + Preferences signup trigger
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data->>'full_name', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Creator'
    )
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Atomic serverless rate-limit check + event insert
create or replace function public.consume_usage_quota(
  p_endpoint text,
  p_window_seconds integer,
  p_limit integer
)
returns table (
  allowed boolean,
  used integer,
  remaining integer
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid;
  v_count integer;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_uid::text || ':' || p_endpoint));

  select count(*)::integer
    into v_count
  from public.usage_events u
  where u.user_id = v_uid
    and u.endpoint = p_endpoint
    and u.created_at >= (now() - make_interval(secs => p_window_seconds));

  if v_count >= p_limit then
    return query select false, v_count, 0;
    return;
  end if;

  insert into public.usage_events (user_id, endpoint)
  values (v_uid, p_endpoint);

  return query
  select true, v_count + 1, greatest(0, p_limit - (v_count + 1));
end;
$$;

revoke all on function public.consume_usage_quota(text, integer, integer) from public;
grant execute on function public.consume_usage_quota(text, integer, integer) to authenticated;
