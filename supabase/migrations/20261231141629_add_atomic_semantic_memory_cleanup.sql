-- Delete archived vectors only if their source memory is still inactive at DELETE time.
-- This closes the race between the Worker scan and the cleanup request.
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

revoke all on function public.delete_stale_user_memory_embeddings(uuid, uuid[])
  from public, anon, authenticated;
grant execute on function public.delete_stale_user_memory_embeddings(uuid, uuid[])
  to service_role;
