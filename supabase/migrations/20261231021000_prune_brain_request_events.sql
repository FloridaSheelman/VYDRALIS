create or replace function public.prune_brain_request_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.brain_request_events
  where user_id = new.user_id
    and created_at < now() - interval '1 day';
  return null;
end;
$$;
revoke all on function public.prune_brain_request_events() from public, anon, authenticated;
drop trigger if exists prune_brain_request_events on public.brain_request_events;
create trigger prune_brain_request_events
after insert on public.brain_request_events
for each row execute function public.prune_brain_request_events();
