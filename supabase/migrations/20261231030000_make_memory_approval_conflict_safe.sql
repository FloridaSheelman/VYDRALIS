create or replace function public.approve_user_memory_suggestion(suggestion_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  proposal public.user_memory_suggestions%rowtype;
  saved_memory_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select *
    into proposal
  from public.user_memory_suggestions
  where id = suggestion_id
    and user_id = auth.uid()
    and status = 'pending'
  for update;

  if not found then
    raise exception 'Memory suggestion not found or already reviewed';
  end if;

  -- Preserve any existing user-authored memory rather than overwriting it.
  select id
    into saved_memory_id
  from public.user_memories
  where user_id = auth.uid()
    and lower(memory_key) = lower(proposal.memory_key)
  limit 1;

  if saved_memory_id is null then
    insert into public.user_memories (
      user_id, memory_key, content, category, importance, source, is_active
    )
    values (
      auth.uid(), proposal.memory_key, proposal.content, proposal.category,
      proposal.importance, 'conversation', true
    )
    on conflict do nothing
    returning id into saved_memory_id;

    -- Handles concurrent inserts and the case-insensitive unique index.
    if saved_memory_id is null then
      select id
        into saved_memory_id
      from public.user_memories
      where user_id = auth.uid()
        and lower(memory_key) = lower(proposal.memory_key)
      limit 1;
    end if;
  end if;

  if saved_memory_id is null then
    raise exception 'Could not resolve approved memory';
  end if;

  update public.user_memory_suggestions
  set status = 'approved', reviewed_at = now()
  where id = proposal.id and user_id = auth.uid();

  return saved_memory_id;
end;
$function$;

revoke all on function public.approve_user_memory_suggestion(uuid) from public, anon;
grant execute on function public.approve_user_memory_suggestion(uuid) to authenticated;
