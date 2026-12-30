alter table public.user_memories
  add column if not exists search_vector tsvector
  generated always as (
    to_tsvector('simple', coalesce(memory_key, '') || ' ' || coalesce(content, ''))
  ) stored;

create index if not exists user_memories_search_vector_idx
  on public.user_memories using gin(search_vector);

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

