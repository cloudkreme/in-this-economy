-- In This Economy (ITE) — Production Schema & Row-Level Security (UU PDP No. 27/2022 compliant)
-- Run this once in your Supabase SQL Editor (Project: vznhznnlftlncvapingt)

-- 1. Profiles (role stored server-side, never trusted from client user_metadata)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Mahasiswa',
  role text not null default 'student' check (role in ('student', 'educator')),
  class_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Classes managed by Educators
create table if not exists public.classes (
  code text primary key,
  name text not null,
  educator_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 3. Active In-Progress Sessions (1 active session per student -> enforces resume & anti-reset lock)
create table if not exists public.active_sessions (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  class_code text,
  player_name text not null default 'Mahasiswa',
  attempt_number integer not null default 1,
  month integer not null default 1,
  day integer not null default 1,
  turn_index integer not null default 0,
  balance integer not null default 0,
  debt integer not null default 0,
  stress integer not null default 0,
  state_json jsonb not null,
  updated_at timestamptz not null default now()
);

-- 4. Completed Runs (Analytics + Track 3 Social Equity metrics)
create table if not exists public.completed_runs (
  id text primary key,
  user_id uuid references public.profiles(id) on delete set null,
  class_code text,
  player_name text not null,
  persona_id text not null,
  living text,
  major text,
  attempt_number integer not null default 1,
  unbudgeted_mode boolean not null default false,
  ending text not null,
  archetype text,
  dominant_vulnerability text,
  final_balance integer not null default 0,
  final_savings integer not null default 0,
  final_debt integer not null default 0,
  final_stress integer not null default 0,
  resilience_score integer not null default 0,
  decision_quality_score integer not null default 0,
  external_hardship integer not null default 0,
  slik_code text,
  academic_grade text,
  social_status text,
  took_pinjol boolean not null default false,
  took_judol boolean not null default false,
  judol_stage text,
  used_emergency_fund boolean not null default false,
  avg_decision_time_ms integer not null default 0,
  total_turns integer not null default 0,
  record_json jsonb not null,
  created_at timestamptz not null default now()
);

-- Indexes for fast Educator Dashboard filtering & cohort queries
create index if not exists idx_profiles_class_code on public.profiles (class_code);
create index if not exists idx_classes_educator_id on public.classes (educator_id);
create index if not exists idx_active_sessions_class_code on public.active_sessions (class_code);
create index if not exists idx_completed_runs_class_code on public.completed_runs (class_code);
create index if not exists idx_completed_runs_user_id on public.completed_runs (user_id);
create index if not exists idx_completed_runs_created_at on public.completed_runs (created_at desc);

-- Trigger: auto-create profile on Supabase Auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'student');
  if requested_role not in ('student', 'educator') then
    requested_role := 'student';
  end if;

  insert into public.profiles (id, display_name, role, class_code)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), 'Mahasiswa'),
    requested_role,
    nullif(upper(trim(coalesce(new.raw_user_meta_data->>'class_code', ''))), '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Enable Row-Level Security on ALL public tables
alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.active_sessions enable row level security;
alter table public.completed_runs enable row level security;

-- Helper: check if current user is an educator
create or replace function public.is_educator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'educator'
  );
$$;

-- RLS: profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

drop policy if exists "profiles_update_own_safe" on public.profiles;
create policy "profiles_update_own_safe" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (
    id = (select auth.uid())
    and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
  );

-- RLS: classes
drop policy if exists "classes_select_authenticated" on public.classes;
create policy "classes_select_authenticated" on public.classes
  for select to authenticated
  using (true);

drop policy if exists "classes_insert_educator" on public.classes;
create policy "classes_insert_educator" on public.classes
  for insert to authenticated
  with check (educator_id = (select auth.uid()) and public.is_educator());

drop policy if exists "classes_delete_educator" on public.classes;
create policy "classes_delete_educator" on public.classes
  for delete to authenticated
  using (educator_id = (select auth.uid()) and public.is_educator());

-- RLS: active_sessions
drop policy if exists "active_sessions_student_select" on public.active_sessions;
create policy "active_sessions_student_select" on public.active_sessions
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (
      public.is_educator()
      and (
        class_code is null
        or exists (
          select 1 from public.classes c
          where c.code = active_sessions.class_code
            and c.educator_id = (select auth.uid())
        )
      )
    )
  );

drop policy if exists "active_sessions_student_insert" on public.active_sessions;
create policy "active_sessions_student_insert" on public.active_sessions
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "active_sessions_student_update" on public.active_sessions;
create policy "active_sessions_student_update" on public.active_sessions
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "active_sessions_student_delete" on public.active_sessions;
create policy "active_sessions_student_delete" on public.active_sessions
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- RLS: completed_runs
drop policy if exists "completed_runs_select" on public.completed_runs;
create policy "completed_runs_select" on public.completed_runs
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (
      public.is_educator()
      and (
        class_code is null
        or exists (
          select 1 from public.classes c
          where c.code = completed_runs.class_code
            and c.educator_id = (select auth.uid())
        )
      )
    )
  );

drop policy if exists "completed_runs_insert" on public.completed_runs;
create policy "completed_runs_insert" on public.completed_runs
  for insert to authenticated
  with check (user_id = (select auth.uid()));

-- Explicit grants for Data API
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.classes to authenticated;
grant select, insert, update, delete on public.active_sessions to authenticated;
grant select, insert on public.completed_runs to authenticated;
