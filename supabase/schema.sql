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

create table if not exists public.user_memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  memory_key text not null check (char_length(memory_key) between 1 and 120),
  content text not null check (char_length(content) between 1 and 4000),
  category text not null default 'fact'
    check (category in ('profile','preference','goal','project','fact','instruction')),
  importance smallint not null default 3 check (importance between 1 and 5),
  source text not null default 'user' check (source in ('user','conversation','import')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, memory_key)
);
create index if not exists user_memories_user_active_updated_idx
  on public.user_memories(user_id, is_active, updated_at desc);

alter table public.user_memories
  add column if not exists search_vector tsvector
  generated always as (
    to_tsvector('simple', coalesce(memory_key, '') || ' ' || coalesce(content, ''))
  ) stored;
create unique index if not exists user_memories_user_memory_key_ci_uidx
  on public.user_memories(user_id, lower(memory_key));
create index if not exists user_memories_search_vector_idx
  on public.user_memories using gin(search_vector);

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

alter table public.user_memories enable row level security;
drop policy if exists user_memories_select_own on public.user_memories;
create policy user_memories_select_own on public.user_memories
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists user_memories_insert_own on public.user_memories;
create policy user_memories_insert_own on public.user_memories
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists user_memories_update_own on public.user_memories;
create policy user_memories_update_own on public.user_memories
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists user_memories_delete_own on public.user_memories;
create policy user_memories_delete_own on public.user_memories
  for delete to authenticated using ((select auth.uid()) = user_id);

create table if not exists public.brain_request_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists brain_request_events_user_created_idx
  on public.brain_request_events(user_id, created_at desc);
alter table public.brain_request_events enable row level security;
drop policy if exists brain_request_events_select_own on public.brain_request_events;
create policy brain_request_events_select_own on public.brain_request_events
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists brain_request_events_insert_own on public.brain_request_events;
create policy brain_request_events_insert_own on public.brain_request_events
  for insert to authenticated with check ((select auth.uid()) = user_id);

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
grant select, insert, update, delete on public.user_memories to authenticated;
grant select, insert, update on public.user_memory_settings to authenticated;
grant select on public.user_memory_suggestions to authenticated;
revoke update on public.user_memory_suggestions from authenticated;
grant update (status, reviewed_at) on public.user_memory_suggestions to authenticated;
grant select, insert, update, delete on public.conversations to authenticated;
grant select, insert, delete on public.messages to authenticated;
grant select on public.brain_request_events to authenticated;
revoke insert on public.brain_request_events from authenticated;
grant insert (user_id) on public.brain_request_events to authenticated;
revoke update, delete, truncate, references, trigger on public.brain_request_events from authenticated;
revoke all on public.user_profiles, public.conversations, public.messages from anon;

create or replace function public.enforce_brain_request_rate_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  recent_count integer;
begin
  if new.user_id is distinct from auth.uid() then
    raise exception using errcode = '42501', message = 'invalid_brain_request_owner';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text, 0));
  select count(*) into recent_count
  from public.brain_request_events
  where user_id = new.user_id
    and created_at > now() - interval '1 minute';

  if recent_count >= 20 then
    raise exception using errcode = 'P0001', message = 'brain_rate_limit_exceeded';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_brain_request_rate_limit on public.brain_request_events;
create trigger enforce_brain_request_rate_limit
before insert on public.brain_request_events
for each row execute function public.enforce_brain_request_rate_limit();
revoke all on function public.enforce_brain_request_rate_limit() from public, anon, authenticated;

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

create or replace function public.prune_brain_request_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $
begin
  delete from public.brain_request_events
  where user_id = new.user_id
    and created_at < now() - interval '1 day';
  return null;
end;
$;
revoke all on function public.prune_brain_request_events() from public, anon, authenticated;
drop trigger if exists prune_brain_request_events on public.brain_request_events;
create trigger prune_brain_request_events after insert on public.brain_request_events
for each row execute function public.prune_brain_request_events();

create or replace function public.search_user_memories(search_text text, result_limit integer default 10)
returns table (
  id uuid,
  memory_key text,
  content text,
  category text,
  importance smallint,
  updated_at timestamptz,
  score real
)
language sql
stable
security invoker
set search_path = ''
as $$
  with full_text_matches as (
    select
      m.id,
      m.memory_key,
      m.content,
      m.category,
      m.importance,
      m.updated_at,
      pg_catalog.ts_rank_cd(
        m.search_vector,
        pg_catalog.websearch_to_tsquery('simple', coalesce(search_text, ''))
      ) as score
    from public.user_memories m
    where m.user_id = auth.uid()
      and m.is_active = true
      and coalesce(search_text, '') <> ''
      and m.search_vector @@ pg_catalog.websearch_to_tsquery('simple', search_text)
  ),
  substring_matches as (
    select
      m.id,
      m.memory_key,
      m.content,
      m.category,
      m.importance,
      m.updated_at,
      0.01::real as score
    from public.user_memories m
    where m.user_id = auth.uid()
      and m.is_active = true
      and coalesce(search_text, '') <> ''
      and pg_catalog.strpos(
        pg_catalog.lower(m.memory_key || ' ' || m.content),
        pg_catalog.lower(search_text)
      ) > 0
      and not exists (select 1 from full_text_matches)
  )
  select * from full_text_matches
  union all
  select * from substring_matches
  order by score desc, importance desc, updated_at desc
  limit greatest(1, least(coalesce(result_limit, 10), 10));
$$;
revoke all on function public.search_user_memories(text, integer) from public, anon;
grant execute on function public.search_user_memories(text, integer) to authenticated;


create or replace function public.approve_user_memory_suggestion(suggestion_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  proposal public.user_memory_suggestions%rowtype;
  saved_memory_id uuid;
begin
  select * into proposal
  from public.user_memory_suggestions
  where id = suggestion_id
    and user_id = auth.uid()
    and status = 'pending'
  for update;

  if not found then
    raise exception 'Memory suggestion not found or already reviewed';
  end if;

  insert into public.user_memories (
    user_id, memory_key, content, category, importance, source, is_active
  ) values (
    auth.uid(), proposal.memory_key, proposal.content, proposal.category,
    proposal.importance, 'conversation', true
  )
  returning id into saved_memory_id;

  update public.user_memory_suggestions
  set status = 'approved', reviewed_at = now()
  where id = proposal.id and user_id = auth.uid();

  return saved_memory_id;
end;
$$;
revoke all on function public.approve_user_memory_suggestion(uuid) from public, anon;
grant execute on function public.approve_user_memory_suggestion(uuid) to authenticated;

revoke all on function public.handle_new_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- Semantic vector memory (kept in sync with the production migration).
-- Semantic memory storage for the private NVIDIA NeMo Retriever embedding model.
-- 1024 dimensions are supported by Matryoshka output and fit pgvector HNSW limits.
create extension if not exists vector with schema extensions;

create unique index if not exists user_memories_id_user_id_uidx
  on public.user_memories(id, user_id);

create table if not exists public.user_memory_embeddings (
  memory_id uuid primary key,
  user_id uuid not null,
  embedding extensions.vector(1024) not null,
  content_hash text not null default repeat('0', 64) check (content_hash ~ '^[0-9a-f]{64}
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_memory_embeddings_memory_owner_fk
    foreign key (memory_id, user_id)
    references public.user_memories(id, user_id)
    on delete cascade,
  constraint user_memory_embeddings_model_check
    check (model_id = 'nvidia/llama-nemotron-embed-1b-v2')
);

create index if not exists user_memory_embeddings_user_id_idx
  on public.user_memory_embeddings(user_id);
create index if not exists user_memory_embeddings_memory_owner_idx
  on public.user_memory_embeddings(memory_id, user_id);
create index if not exists user_memory_embeddings_hnsw_idx
  on public.user_memory_embeddings
  using hnsw (embedding extensions.vector_cosine_ops);

alter table public.user_memory_embeddings enable row level security;

drop policy if exists user_memory_embeddings_select_own
  on public.user_memory_embeddings;
create policy user_memory_embeddings_select_own
  on public.user_memory_embeddings
  for select to authenticated
  using ((select auth.uid()) = user_id);

grant select on public.user_memory_embeddings to authenticated;
revoke insert, update, delete, truncate, references, trigger
  on public.user_memory_embeddings from authenticated;
revoke all on public.user_memory_embeddings from anon;
grant all on public.user_memory_embeddings to service_role;

create or replace function public.search_user_memories_semantic(
  query_embedding extensions.vector(1024),
  result_limit integer default 10
)
returns table (
  id uuid,
  memory_key text,
  content text,
  category text,
  importance smallint,
  updated_at timestamptz,
  score real
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    m.id,
    m.memory_key,
    m.content,
    m.category,
    m.importance,
    m.updated_at,
    (1 - (e.embedding OPERATOR(extensions.<=>) query_embedding))::real as score
  from public.user_memory_embeddings e
  join public.user_memories m
    on m.id = e.memory_id
   and m.user_id = e.user_id
  where e.user_id = (select auth.uid())
    and m.user_id = (select auth.uid())
    and m.is_active = true
    and e.model_id = 'nvidia/llama-nemotron-embed-1b-v2'
    and query_embedding is not null
  order by e.embedding OPERATOR(extensions.<=>) query_embedding, m.importance desc, m.updated_at desc
  limit greatest(1, least(coalesce(result_limit, 10), 10));
$$;

revoke all on function public.search_user_memories_semantic(extensions.vector, integer)
  from public, anon;
grant execute on function public.search_user_memories_semantic(extensions.vector, integer)
  to authenticated;
),
  model_id text not null default 'nvidia/llama-nemotron-embed-1b-v2',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_memory_embeddings_memory_owner_fk
    foreign key (memory_id, user_id)
    references public.user_memories(id, user_id)
    on delete cascade,
  constraint user_memory_embeddings_model_check
    check (model_id = 'nvidia/llama-nemotron-embed-1b-v2')
);

create index if not exists user_memory_embeddings_user_id_idx
  on public.user_memory_embeddings(user_id);
create index if not exists user_memory_embeddings_memory_owner_idx
  on public.user_memory_embeddings(memory_id, user_id);
create index if not exists user_memory_embeddings_hnsw_idx
  on public.user_memory_embeddings
  using hnsw (embedding extensions.vector_cosine_ops);

alter table public.user_memory_embeddings enable row level security;

drop policy if exists user_memory_embeddings_select_own
  on public.user_memory_embeddings;
create policy user_memory_embeddings_select_own
  on public.user_memory_embeddings
  for select to authenticated
  using ((select auth.uid()) = user_id);

grant select on public.user_memory_embeddings to authenticated;
revoke insert, update, delete, truncate, references, trigger
  on public.user_memory_embeddings from authenticated;
revoke all on public.user_memory_embeddings from anon;
grant all on public.user_memory_embeddings to service_role;

create or replace function public.search_user_memories_semantic(
  query_embedding extensions.vector(1024),
  result_limit integer default 10
)
returns table (
  id uuid,
  memory_key text,
  content text,
  category text,
  importance smallint,
  updated_at timestamptz,
  score real
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    m.id,
    m.memory_key,
    m.content,
    m.category,
    m.importance,
    m.updated_at,
    (1 - (e.embedding OPERATOR(extensions.<=>) query_embedding))::real as score
  from public.user_memory_embeddings e
  join public.user_memories m
    on m.id = e.memory_id
   and m.user_id = e.user_id
  where e.user_id = (select auth.uid())
    and m.user_id = (select auth.uid())
    and m.is_active = true
    and e.model_id = 'nvidia/llama-nemotron-embed-1b-v2'
    and query_embedding is not null
  order by e.embedding OPERATOR(extensions.<=>) query_embedding, m.importance desc, m.updated_at desc
  limit greatest(1, least(coalesce(result_limit, 10), 10));
$$;

revoke all on function public.search_user_memories_semantic(extensions.vector, integer)
  from public, anon;
grant execute on function public.search_user_memories_semantic(extensions.vector, integer)
  to authenticated;


-- Switch semantic memory to the current multilingual BGE-M3 embedding model.
alter table public.user_memory_embeddings
  alter column model_id set default 'nvidia/Nemotron-3.5-Embed-1B-BF16';

alter table public.user_memory_embeddings
  drop constraint if exists user_memory_embeddings_model_check;

alter table public.user_memory_embeddings
  add constraint user_memory_embeddings_model_check
  check (model_id = 'nvidia/Nemotron-3.5-Embed-1B-BF16');

create or replace function public.search_user_memories_semantic(
  query_embedding extensions.vector(1024),
  result_limit integer default 10
)
returns table (
  id uuid,
  memory_key text,
  content text,
  category text,
  importance smallint,
  updated_at timestamptz,
  score real
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    m.id,
    m.memory_key,
    m.content,
    m.category,
    m.importance,
    m.updated_at,
    (1 - (e.embedding OPERATOR(extensions.<=>) query_embedding))::real as score
  from public.user_memory_embeddings e
  join public.user_memories m
    on m.id = e.memory_id
   and m.user_id = e.user_id
  where e.user_id = (select auth.uid())
    and m.user_id = (select auth.uid())
    and m.is_active = true
    and e.model_id = 'nvidia/Nemotron-3.5-Embed-1B-BF16'
    and query_embedding is not null
  order by e.embedding OPERATOR(extensions.<=>) query_embedding, m.importance desc, m.updated_at desc
  limit greatest(1, least(coalesce(result_limit, 10), 10));
$$;


-- Serialize archive/reactivation transitions with semantic-vector cleanup.
create or replace function public.lock_user_memory_semantic_cleanup()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $
begin
  if new.is_active is distinct from old.is_active then
    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(new.user_id::text, 1)
    );
  end if;
  return new;
end;
$;

drop trigger if exists user_memories_semantic_cleanup_lock on public.user_memories;
create trigger user_memories_semantic_cleanup_lock
before update of is_active on public.user_memories
for each row
execute function public.lock_user_memory_semantic_cleanup();

create or replace function public.delete_stale_user_memory_embeddings(
  p_user_id uuid,
  p_memory_ids uuid[]
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $
declare
  deleted_count integer;
begin
  if p_user_id is null or p_memory_ids is null or cardinality(p_memory_ids) = 0 then
    return 0;
  end if;

  -- Match the lock used by the is_active trigger; state transitions and cleanup serialize.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_user_id::text, 1)
  );

  delete from public.user_memory_embeddings e
  where e.user_id = p_user_id
    and e.memory_id = any(p_memory_ids)
    and not exists (
      select 1
      from public.user_memories m
      where m.id = e.memory_id
        and m.user_id = e.user_id
        and m.is_active is true
    );

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$;

revoke all on function public.lock_user_memory_semantic_cleanup()
  from public, anon, authenticated;
revoke all on function public.delete_stale_user_memory_embeddings(uuid, uuid[])
  from public, anon, authenticated;
grant execute on function public.delete_stale_user_memory_embeddings(uuid, uuid[])
  to service_role;


-- Private, owner-scoped visual memory metadata and Storage bucket.
create table if not exists public.visual_memory_assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  byte_size bigint not null check (byte_size between 1 and 10485760),
  sha256 text not null check (sha256 ~ '^[a-f0-9]{64}$'),
  description text not null default '' check (char_length(description) <= 1000),
  created_at timestamptz not null default now(),
  constraint visual_memory_assets_owner_path_check
    check (storage_path like user_id::text || '/%')
);
create index if not exists visual_memory_assets_user_created_idx
  on public.visual_memory_assets(user_id, created_at desc);
alter table public.visual_memory_assets enable row level security;
drop policy if exists visual_memory_assets_select_own on public.visual_memory_assets;
create policy visual_memory_assets_select_own on public.visual_memory_assets for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists visual_memory_assets_insert_own on public.visual_memory_assets;
create policy visual_memory_assets_insert_own on public.visual_memory_assets for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists visual_memory_assets_delete_own on public.visual_memory_assets;
create policy visual_memory_assets_delete_own on public.visual_memory_assets for delete to authenticated
  using ((select auth.uid()) = user_id);
revoke all on public.visual_memory_assets from public, anon;
grant select, insert, delete on public.visual_memory_assets to authenticated;
grant all on public.visual_memory_assets to service_role;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vydralis-visual-memory', 'vydralis-visual-memory', false, 10485760,
  array['image/jpeg', 'image/png', 'image/webp']::text[])
on conflict (id) do update set public = false, file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']::text[];
drop policy if exists vydralis_visual_memory_insert_own on storage.objects;
create policy vydralis_visual_memory_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'vydralis-visual-memory' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists vydralis_visual_memory_select_own on storage.objects;
create policy vydralis_visual_memory_select_own on storage.objects for select to authenticated
  using (bucket_id = 'vydralis-visual-memory' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists vydralis_visual_memory_delete_own on storage.objects;
create policy vydralis_visual_memory_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'vydralis-visual-memory' and (storage.foldername(name))[1] = (select auth.uid())::text);
