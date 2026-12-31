alter table public.user_memory_embeddings
  alter column model_id set default 'baai/bge-m3';

alter table public.user_memory_embeddings
  drop constraint if exists user_memory_embeddings_model_check;

alter table public.user_memory_embeddings
  add constraint user_memory_embeddings_model_check
  check (model_id = 'baai/bge-m3');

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
    and e.model_id = 'baai/bge-m3'
    and query_embedding is not null
  order by e.embedding OPERATOR(extensions.<=>) query_embedding, m.importance desc, m.updated_at desc
  limit greatest(1, least(coalesce(result_limit, 10), 10));
$$;
