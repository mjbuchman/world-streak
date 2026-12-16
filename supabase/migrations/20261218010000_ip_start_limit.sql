-- Per-IP daily start limit (T294). Clearing cookies makes a new player, so an IP address (kept
-- only as a salted, per-day hash) may start the scored day for at most `ip_daily_start_limit`
-- different players. A start over the limit still plays a normal day; it is only marked
-- `over_limit`, so the pass rate can leave it out (T298). Shared networks need the headroom.

alter table public.game_settings
  add column ip_daily_start_limit integer not null default 20 check (ip_daily_start_limit >= 1);

alter table public.attempts add column over_limit boolean not null default false;
create index attempts_ip_day on public.attempts (game_date, ip_hash) where ip_hash is not null;

/**
 * Whether player `p_player` may start a counted day from IP hash `p_ip_hash` on day `p_day`: a
 * player already started from that IP keeps its standing, and a new one fits while fewer than
 * the limit have. Server only.
 */
create function public.ip_start_allowed(p_ip_hash text, p_player uuid, p_day date)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(
    (select bool_and(not a.over_limit) from public.attempts a
      where a.game_date = p_day and a.ip_hash = p_ip_hash and a.user_id = p_player),
    (select count(distinct a.user_id) from public.attempts a
      where a.game_date = p_day and a.ip_hash = p_ip_hash and not a.over_limit)
      < (select s.ip_daily_start_limit from public.game_settings s)
  );
$$;
revoke all on function public.ip_start_allowed(text, uuid, date) from public, anon, authenticated;
grant execute on function public.ip_start_allowed(text, uuid, date) to service_role;

-- Marks a start over the limit. Starts from one IP on one day wait for each other, so two new
-- players at once cannot both take the last place.
create function public.mark_over_limit() returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.ip_hash is not null then
    perform pg_advisory_xact_lock(hashtextextended(new.ip_hash || '|' || new.game_date::text, 0));
    new.over_limit := not public.ip_start_allowed(new.ip_hash, new.user_id, new.game_date);
  end if;
  return new;
end;
$$;
revoke all on function public.mark_over_limit() from public, anon, authenticated;
create trigger attempts_mark_over_limit
  before insert on public.attempts
  for each row execute function public.mark_over_limit();
