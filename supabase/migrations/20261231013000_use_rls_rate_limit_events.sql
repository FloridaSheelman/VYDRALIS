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
grant select on public.brain_request_events to authenticated;
revoke insert on public.brain_request_events from authenticated;
grant insert (user_id) on public.brain_request_events to authenticated;
revoke update, delete, truncate, references, trigger on public.brain_request_events from authenticated;
revoke all on public.brain_request_events from anon;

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

  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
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

-- Retire the earlier RPC implementation. It remains inert; no rows or tables are deleted.
revoke all on function public.consume_brain_request() from authenticated;
drop policy if exists brain_request_limits_deny_all on public.brain_request_limits;
create policy brain_request_limits_deny_all on public.brain_request_limits
  for all to authenticated using (false) with check (false);
