-- Future lineups are for admins and the server only (T273). Visitors and players read days up
-- to today: /play, the home page and results read today's lineup, history reads past ones.

/**
 * Whether the caller may see day `d`'s lineup: any day up to today, or any day for an admin,
 * the service role and the server's own functions (an invoker function called from a definer
 * one runs as the definer's owner, not as anon or authenticated).
 */
create function public.may_see_day(d date) returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select d <= public.game_date_at(now())
      or current_user not in ('anon', 'authenticated')
      or public.is_admin();
$$;
revoke all on function public.may_see_day(date) from public;
grant execute on function public.may_see_day(date) to anon, authenticated, service_role;

drop policy game_day_games_select_all on public.game_day_games;
create policy game_day_games_select_up_to_today on public.game_day_games
  for select to anon, authenticated
  using ((select public.may_see_day(game_date)));

-- Refuses a future day with 42501; the rest is unchanged from 20261117000000.
create or replace function public.daily_seed(d date) returns bigint
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  if not public.may_see_day(d) then
    raise exception 'future lineups are private' using errcode = '42501';
  end if;
  return ('x' || left(md5(to_char(d, 'YYYY-MM-DD')), 8))::bit(32)::bigint;
end;
$$;

create or replace function public.lineup_for(d date, previous text[]) returns text[]
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_pool text[];
  v_count bigint;
  v_index bigint;
  v_lineup text[];
begin
  if not public.may_see_day(d) then
    raise exception 'future lineups are private' using errcode = '42501';
  end if;
  select pool into v_pool from public.game_settings;
  if not found then
    raise exception 'game_settings has no row';
  end if;
  v_count := cardinality(v_pool)::bigint * (cardinality(v_pool) - 1) * (cardinality(v_pool) - 2);
  v_index := public.daily_seed(d) % v_count;
  v_lineup := public.lineup_at(v_pool, v_index);
  if v_lineup = previous then
    v_lineup := public.lineup_at(v_pool, (v_index + 1) % v_count);
  end if;
  return v_lineup;
end;
$$;
-- lineup_of and challenge_for are invoker functions over game_day_games and lineup_for, so the
-- policy and the checks above cover them: a future day gives null or 42501.
