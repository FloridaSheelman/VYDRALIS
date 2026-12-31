-- Serialize semantic-vector cleanup with memory active/archive state changes.
create or replace function public.lock_user_memory_semantic_cleanup()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.is_active is distinct from old.is_active then
    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(new.user_id::text, 1)
    );
  end if;
  return new;
end;
$$;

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
as $$
declare
  deleted_count integer;
begin
  if p_user_id is null or p_memory_ids is null or cardinality(p_memory_ids) = 0 then
    return 0;
  end if;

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
$$;

revoke all on function public.lock_user_memory_semantic_cleanup()
  from public, anon, authenticated;
revoke all on function public.delete_stale_user_memory_embeddings(uuid, uuid[])
  from public, anon, authenticated;
grant execute on function public.delete_stale_user_memory_embeddings(uuid, uuid[])
  to service_role;
