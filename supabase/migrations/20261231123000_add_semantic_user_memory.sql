-- Semantic memory storage for the private NVIDIA NeMo Retriever embedding model.
-- 1024 dimensions are supported by Matryoshka output and fit pgvector HNSW limits.
create extension if not exists vector with schema extensions;

create unique index if not exists user_memories_id_user_id_uidx
  on public.user_memories(id, user_id);

create table if not exists public.user_memory_embeddings (
  memory_id uuid primary key,
  user_id uuid not null,
  embedding extensions.vector(1024) not null,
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
