-- Per-key request counts for rate limiting sign-up and sign-in (T266). The app runs on many
-- serverless instances, so the counts must live in one shared place.

create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  expires_at timestamptz not null,
  count integer not null,
  primary key (key, window_start)
);
create index rate_limits_expires_at on public.rate_limits (expires_at);

-- No client policies: only the security-definer function below touches the table.
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from public, anon, authenticated;

-- Counts one call for the key in the current fixed window and says whether it is within max.
-- Refused calls count too, so hammering does not open the limit early.
create function public.rate_limit_hit(p_key text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window timestamptz;
  v_count integer;
begin
  if p_key is null or p_key = '' or p_max is null or p_max < 1 or p_window_seconds is null or p_window_seconds < 1 then
    raise exception 'rate_limit_hit: invalid arguments' using errcode = '22023';
  end if;

  delete from public.rate_limits where expires_at <= now();

  v_window := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  insert into public.rate_limits as r (key, window_start, expires_at, count)
  values (p_key, v_window, v_window + make_interval(secs => p_window_seconds), 1)
  on conflict (key, window_start) do update set count = r.count + 1
  returning r.count into v_count;

  return v_count <= p_max;
end;
$$;

-- Functions are executable by public by default, and Supabase also grants anon and authenticated
-- directly, so revoke from those roles by name.
revoke all on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;
