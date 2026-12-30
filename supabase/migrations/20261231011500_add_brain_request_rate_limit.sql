create table if not exists public.brain_request_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0 check (request_count >= 0)
);
alter table public.brain_request_limits enable row level security;
revoke all on public.brain_request_limits from anon, authenticated;

create or replace function public.consume_brain_request()
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_user_id uuid := auth.uid();
  current_count integer;
begin
  if current_user_id is null then
    return false;
  end if;

  insert into public.brain_request_limits (user_id, window_started_at, request_count)
  values (current_user_id, now(), 1)
  on conflict (user_id) do update
  set
    window_started_at = case
      when now() >= public.brain_request_limits.window_started_at + interval '1 minute'
      then now()
      else public.brain_request_limits.window_started_at
    end,
    request_count = case
      when now() >= public.brain_request_limits.window_started_at + interval '1 minute'
      then 1
      else public.brain_request_limits.request_count + 1
    end
  returning request_count into current_count;

  return current_count <= 20;
end;
$$;
revoke all on function public.consume_brain_request() from public, anon;
grant execute on function public.consume_brain_request() to authenticated;
