-- VYDRALIS long-term user memory
-- Every row is private to its owner; browser access is constrained by RLS.

create table public.user_memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  memory_key text not null check (char_length(memory_key) between 1 and 120),
  content text not null check (char_length(content) between 1 and 4000),
  category text not null default 'fact'
    check (category in ('profile', 'preference', 'goal', 'project', 'fact', 'instruction')),
  importance smallint not null default 3 check (importance between 1 and 5),
  source text not null default 'user'
    check (source in ('user', 'conversation', 'import')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, memory_key)
);

create index user_memories_user_active_updated_idx
  on public.user_memories (user_id, is_active, updated_at desc);

alter table public.user_memories enable row level security;

create policy user_memories_select_own
  on public.user_memories for select to authenticated
  using ((select auth.uid()) = user_id);

create policy user_memories_insert_own
  on public.user_memories for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy user_memories_update_own
  on public.user_memories for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy user_memories_delete_own
  on public.user_memories for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.user_memories to authenticated;
revoke all on public.user_memories from anon;

create unique index if not exists user_memories_user_memory_key_ci_uidx
  on public.user_memories(user_id, lower(memory_key));
