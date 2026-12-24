-- In This Economy (ITE) — Migration 002: Guest Auto-Sync & Demo Educator Read Access
-- Run this once in Supabase SQL Editor (Project: vznhznnlftlncvapingt)
-- Keeps profiles & active_sessions strictly private while allowing guest pilot runs to sync
-- and allowing /educator to display completed runs in demo mode (with UU PDP Anonymize toggle).

grant select, insert on public.completed_runs to anon;

drop policy if exists "completed_runs_anon_insert" on public.completed_runs;
create policy "completed_runs_anon_insert" on public.completed_runs
  for insert to anon
  with check (user_id is null);

drop policy if exists "completed_runs_demo_select" on public.completed_runs;
create policy "completed_runs_demo_select" on public.completed_runs
  for select to anon, authenticated
  using (true);
