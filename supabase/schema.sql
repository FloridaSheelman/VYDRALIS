-- VYDRALIS Foundation schema
-- Safe to re-run. Supabase Auth owns the auth.users table.

create extension if not exists pgcrypto;

create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  preferred_language text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant','system')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists conversations_user_updated_idx
  on public.conversations(user_id, updated_at desc);
create index if not exists messages_conversation_created_idx
  on public.messages(conversation_id, created_at);
create index if not exists messages_user_id_idx
  on public.messages(user_id);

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

create table if not exists public.user_memory_suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  source_message_id uuid references public.messages(id) on delete set null,
  memory_key text not null check (char_length(memory_key) between 1 and 120),
  content text not null check (char_length(content) between 1 and 4000),
  category text not null default 'fact'
    check (category in ('profile','preference','goal','project','fact','instruction')),
  importance smallint not null default 3 check (importance between 1 and 5),
  status text not null default 'pending' check (status in ('pending','approved','dismissed')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index if not exists user_memory_suggestions_owner_status_idx
  on public.user_memory_suggestions(user_id, status, created_at desc);
alter table public.user_memory_suggestions enable row level security;
drop policy if exists user_memory_suggestions_select_own on public.user_memory_suggestions;
create policy user_memory_suggestions_select_own on public.user_memory_suggestions
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists user_memory_suggestions_update_own on public.user_memory_suggestions;
create policy user_memory_suggestions_update_own on public.user_memory_suggestions
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, update on public.user_memory_suggestions to authenticated;
revoke all on public.user_memory_suggestions from anon;

alter table public.user_profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

-- Remove legacy broad policies before installing narrowly scoped policies.
drop policy if exists "Users manage own profile" on public.user_profiles;
drop policy if exists "Users manage own conversations" on public.conversations;
drop policy if exists "Users manage own messages" on public.messages;
drop policy if exists "Users read own messages" on public.messages;
drop policy if exists "Users add own messages to own conversations" on public.messages;
drop policy if exists "Users delete own messages" on public.messages;
drop policy if exists profile_insert_self on public.user_profiles;
drop policy if exists profile_select_self on public.user_profiles;
drop policy if exists profile_update_self on public.user_profiles;
drop policy if exists conversations_delete_self on public.conversations;
drop policy if exists conversations_insert_self on public.conversations;
drop policy if exists conversations_select_self on public.conversations;
drop policy if exists conversations_update_self on public.conversations;
drop policy if exists messages_delete_user_owned on public.messages;
drop policy if exists messages_insert_user_owned_conversation on public.messages;
drop policy if exists messages_select_self on public.messages;

create policy profile_select_self on public.user_profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy profile_insert_self on public.user_profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy profile_update_self on public.user_profiles
  for update to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy conversations_select_self on public.conversations
  for select to authenticated using ((select auth.uid()) = user_id);
create policy conversations_insert_self on public.conversations
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy conversations_update_self on public.conversations
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy conversations_delete_self on public.conversations
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy messages_select_self on public.messages
  for select to authenticated using ((select auth.uid()) = user_id);
-- A browser client may only add its own user message to its own conversation.
create policy messages_insert_user_owned_conversation on public.messages
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and role = 'user'
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid())
    )
  );
create policy messages_delete_user_owned on public.messages
  for delete to authenticated using (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid())
    )
  );

grant select, insert, update on public.user_profiles to authenticated;
grant select, insert, update, delete on public.conversations to authenticated;
grant select, insert, delete on public.messages to authenticated;
revoke all on public.user_profiles, public.conversations, public.messages from anon;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
