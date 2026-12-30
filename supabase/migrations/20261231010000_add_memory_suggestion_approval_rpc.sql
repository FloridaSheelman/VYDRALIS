create or replace function public.approve_user_memory_suggestion(suggestion_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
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
