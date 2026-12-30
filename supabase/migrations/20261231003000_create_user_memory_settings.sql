-- Per-user opt-in for future automatic memory suggestions.
-- This records consent only; extraction stays disabled until a private inference runtime exists.
create table if not exists public.user_memory_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  auto_suggestions_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.user_memory_settings enable row level security;
drop policy if exists user_memory_settings_select_own on public.user_memory_settings;
create policy user_memory_settings_select_own on public.user_memory_settings
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists user_memory_settings_insert_own on public.user_memory_settings;
create policy user_memory_settings_insert_own on public.user_memory_settings
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists user_memory_settings_update_own on public.user_memory_settings;
create policy user_memory_settings_update_own on public.user_memory_settings
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update on public.user_memory_settings to authenticated;
revoke all on public.user_memory_settings from anon;
