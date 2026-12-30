-- Private, user-reviewed memory suggestions returned by the private Brain runtime.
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
create unique index if not exists user_memory_suggestions_pending_key_uidx
  on public.user_memory_suggestions(user_id, memory_key)
  where status = 'pending';
create unique index if not exists user_memory_suggestions_pending_key_ci_uidx
  on public.user_memory_suggestions(user_id, lower(memory_key))
  where status = 'pending';
create index if not exists user_memory_suggestions_conversation_id_idx
  on public.user_memory_suggestions(conversation_id);
create index if not exists user_memory_suggestions_source_message_id_idx
  on public.user_memory_suggestions(source_message_id)
  where source_message_id is not null;

alter table public.user_memory_suggestions enable row level security;
drop policy if exists user_memory_suggestions_select_own on public.user_memory_suggestions;
create policy user_memory_suggestions_select_own on public.user_memory_suggestions
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists user_memory_suggestions_update_own on public.user_memory_suggestions;
create policy user_memory_suggestions_update_own on public.user_memory_suggestions
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select on public.user_memory_suggestions to authenticated;
revoke update on public.user_memory_suggestions from authenticated;
grant update (status, reviewed_at) on public.user_memory_suggestions to authenticated;
revoke all on public.user_memory_suggestions from anon;
