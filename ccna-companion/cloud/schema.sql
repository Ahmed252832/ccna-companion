-- Run once in the Supabase SQL Editor. Never put a service_role key in the app.
create table if not exists public.user_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_progress enable row level security;

drop policy if exists "Read own progress" on public.user_progress;
create policy "Read own progress" on public.user_progress
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Create own progress" on public.user_progress;
create policy "Create own progress" on public.user_progress
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Update own progress" on public.user_progress;
create policy "Update own progress" on public.user_progress
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create or replace function public.set_progress_updated_at()
returns trigger language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists user_progress_updated_at on public.user_progress;
create trigger user_progress_updated_at before update on public.user_progress
  for each row execute function public.set_progress_updated_at();

revoke all on public.user_progress from public;
revoke all on public.user_progress from anon;
-- Supabase grants new tables to authenticated by default (including DELETE and TRUNCATE, which bypasses RLS).
revoke all on public.user_progress from authenticated;
grant select, insert, update on public.user_progress to authenticated;
