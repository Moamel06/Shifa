-- Shifa Arabisch — Initial Secure Supabase Schema (RLS + Realtime)
-- Mirrors the migration applied to project etqwfnhgyolsqmozxrju.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text not null default 'Leerling',
  role text not null default 'learner' check (role in ('learner', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles (role);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where user_id = (select auth.uid())
      and role = 'admin'
  );
$$;

create table if not exists public.learner_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  xp integer not null default 0 check (xp >= 0),
  streak integer not null default 0 check (streak >= 0),
  best_streak integer not null default 0 check (best_streak >= 0),
  current_level integer not null default 1 check (current_level >= 1),
  mastered_levels integer[] not null default '{}',
  learned_phrase_ids text[] not null default '{}',
  demo_unlock_all boolean not null default true,
  manually_unlocked_levels integer[] not null default '{}',
  program_start_date timestamptz not null default now(),
  last_active_date date,
  last_active_at timestamptz,
  live_activity jsonb,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists idx_learner_progress_last_active on public.learner_progress (last_active_at desc);

drop trigger if exists trg_learner_progress_updated_at on public.learner_progress;
create trigger trg_learner_progress_updated_at
  before update on public.learner_progress
  for each row execute function private.set_updated_at();

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  initial_name text;
begin
  initial_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Leerling'
  );

  insert into public.profiles (user_id, email, display_name, role)
  values (new.id, new.email, initial_name, 'learner')
  on conflict (user_id) do nothing;

  insert into public.learner_progress (user_id, demo_unlock_all)
  values (new.id, true)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

alter table public.profiles enable row level security;
alter table public.learner_progress enable row level security;

revoke all on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (display_name, updated_at) on table public.profiles to authenticated;

revoke all on table public.learner_progress from public, anon, authenticated;
grant select, insert, update, delete on table public.learner_progress to authenticated;

grant usage on schema private to authenticated;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;
revoke all on function private.handle_new_user() from public, anon, authenticated;
revoke all on function private.set_updated_at() from public, anon, authenticated;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.is_admin())
  );

drop policy if exists "profiles_update_own_display_name" on public.profiles;
create policy "profiles_update_own_display_name"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "progress_select_own_or_admin" on public.learner_progress;
create policy "progress_select_own_or_admin"
  on public.learner_progress for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.is_admin())
  );

drop policy if exists "progress_insert_own" on public.learner_progress;
create policy "progress_insert_own"
  on public.learner_progress for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "progress_update_own_or_admin" on public.learner_progress;
create policy "progress_update_own_or_admin"
  on public.learner_progress for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.is_admin())
  )
  with check (
    (select auth.uid()) = user_id
    or (select private.is_admin())
  );

drop policy if exists "progress_delete_admin_only" on public.learner_progress;
create policy "progress_delete_admin_only"
  on public.learner_progress for delete
  to authenticated
  using ((select private.is_admin()));

alter publication supabase_realtime add table public.learner_progress;
alter publication supabase_realtime add table public.profiles;
