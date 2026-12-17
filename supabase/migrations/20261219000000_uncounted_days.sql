-- Flagged and over-limit days do not count toward the pass rate (T298). A player's day counts
-- unless one of that day's attempts is marked over the per-IP limit (T294) or has a cheat flag
-- that is open or confirmed. An uncounted day keeps its attempts, scores and result; only the
-- completed and passed day counters (which the meter and the close read) leave it out. A flag
-- recorded or reviewed later moves the counters of a day that is still open; a closed day's
-- counters are final.

alter table public.day_results add column counted boolean not null default true;

-- refresh_day_result as in T153, keeping `counted` and moving the counters only for counted days.
create or replace function public.refresh_day_result(p_user uuid, d date, p_attempt uuid, p_count boolean)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_old public.day_results;
  v_games integer;
  v_wins integer;
  v_losses integer;
  v_weight numeric;
  v_outcome text;
  v_counted boolean;
  v_done integer;
  v_pass integer;
  v_cycle integer;
begin
  -- Locked before the counters, in every caller, so two changes to one day cannot deadlock.
  select * into v_old from public.day_results where user_id = p_user and game_date = d for update;
  select count(*) filter (where passed), count(*) filter (where passed is not true),
         (array_agg(counted_weight order by position))[1],
         not bool_or(over_limit)
    into v_wins, v_losses, v_weight, v_counted
    from public.attempts where user_id = p_user and game_date = d;
  if v_wins + v_losses = 0 then
    delete from public.day_results where user_id = p_user and game_date = d;
    return;
  end if;
  v_counted := v_counted and not exists (
    select 1 from public.cheat_flags f join public.attempts a on a.id = f.attempt_id
     where a.user_id = p_user and a.game_date = d and f.status in ('open', 'confirmed')
  );

  select count(*) into v_games from public.game_day_games where game_date = d;
  v_outcome := case when v_wins * 2 > v_games then 'passed' when v_losses * 2 > v_games then 'failed' end;
  v_weight := coalesce(v_old.counted_weight, v_weight);

  insert into public.day_results as r (user_id, game_date, wins, losses, outcome, decided_at, counted_weight, counted)
  values (p_user, d, v_wins, v_losses, v_outcome, case when v_outcome is not null then now() end, v_weight, v_counted)
  on conflict (user_id, game_date) do update
    set wins = excluded.wins, losses = excluded.losses, outcome = excluded.outcome, counted = excluded.counted,
        decided_at = case when r.outcome is not distinct from excluded.outcome then r.decided_at else excluded.decided_at end;

  -- A newly passed day inside a cycle earns its one entry, counted or not (the draw leaves
  -- flagged players out on its own).
  if v_outcome = 'passed' and v_old.outcome is distinct from 'passed' and p_attempt is not null and p_count then
    v_cycle := public.cycle_for(d);
    if v_cycle is not null then
      insert into public.entries (attempt_id, user_id, cycle_number, game_date) values (p_attempt, p_user, v_cycle, d);
    end if;
  end if;

  v_done := (v_counted and v_outcome is not null)::integer - coalesce(v_old.counted and v_old.outcome is not null, false)::integer;
  v_pass := (v_counted and v_outcome is not distinct from 'passed')::integer
          - coalesce(v_old.counted and v_old.outcome = 'passed', false)::integer;
  if not p_count or (v_done = 0 and v_pass = 0) then
    return;
  end if;
  update public.game_day_counters
     set completed_days = completed_days + v_done,
         passed_days = passed_days + v_pass,
         weighted_completed_days = weighted_completed_days + v_done * v_weight,
         weighted_passed_days = weighted_passed_days + v_pass * v_weight,
         updated_at = now()
   where game_date = d;
  if not found then
    raise exception 'no counters row for game day %', d;
  end if;
end;
$$;
revoke all on function public.refresh_day_result(uuid, date, uuid, boolean) from public, anon, authenticated;

-- Refreshes the day of attempt `p_attempt_id` after its flags changed, moving the counters while
-- the day is open. The day's share lock comes first, as a start and a submission take it.
create function public.refresh_flagged_day(p_attempt_id uuid) returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_day date;
  v_closed_at timestamptz;
begin
  select a.user_id, a.game_date, d.closed_at into v_user, v_day, v_closed_at
    from public.attempts a join public.game_days d on d.game_date = a.game_date
   where a.id = p_attempt_id
     for share of d;
  if found then
    perform public.refresh_day_result(v_user, v_day, null, v_closed_at is null);
  end if;
end;
$$;
revoke all on function public.refresh_flagged_day(uuid) from public, anon, authenticated;

-- record_cheat_flags as in T292, taking the flagged day out of the counters.
create or replace function public.record_cheat_flags(p_attempt_id uuid, p_reasons text[]) returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  if cardinality(p_reasons) = 0 then
    return;
  end if;
  select user_id into v_user_id from public.attempts where id = p_attempt_id;
  if not found then
    raise exception 'no attempt %', p_attempt_id;
  end if;
  insert into public.cheat_flags (user_id, attempt_id, reason)
  select v_user_id, p_attempt_id, r from unnest(p_reasons) as r
  on conflict (attempt_id, reason) do nothing;
  update public.players set flagged = true where id = v_user_id;
  update public.profiles set flagged = true where id = v_user_id;
  perform public.refresh_flagged_day(p_attempt_id);
end;
$$;
revoke all on function public.record_cheat_flags(uuid, text[]) from public, anon, authenticated;
grant execute on function public.record_cheat_flags(uuid, text[]) to service_role;

-- review_cheat_flag as in T292; a dismissed flag can put its day back into the counters.
create or replace function public.review_cheat_flag(p_flag_id bigint, p_decision text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_attempt_id uuid;
  v_flagged boolean;
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  if p_decision not in ('dismissed', 'confirmed') then
    raise exception 'unknown decision %', p_decision using errcode = '22023';
  end if;

  update public.cheat_flags set status = p_decision
   where id = p_flag_id and status = 'open'
  returning user_id, attempt_id into v_user_id, v_attempt_id;
  if not found then
    return 'not-found';
  end if;
  -- Locked, so two admins reviewing this player's flags at once see each other's decisions.
  perform 1 from public.players where id = v_user_id for update;
  v_flagged := exists (select 1 from public.cheat_flags where user_id = v_user_id and status in ('open', 'confirmed'));
  update public.players set flagged = v_flagged where id = v_user_id;
  update public.profiles set flagged = v_flagged where id = v_user_id;
  perform public.refresh_flagged_day(v_attempt_id);
  return p_decision;
end;
$$;
revoke all on function public.review_cheat_flag(bigint, text) from public, anon;
grant execute on function public.review_cheat_flag(bigint, text) to authenticated;

-- recount_game_day as in T153, over counted days only.
create or replace function public.recount_game_day(d date)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform 1 from public.game_days where game_date = d for update;
  -- A closed day's counters are final (its outcome is fixed); a day with no row has none.
  if not exists (select 1 from public.game_days where game_date = d and closed_at is null) then
    return;
  end if;
  -- A new statement, so it sees every start that committed before the lock.
  update public.game_day_counters c
     set attempts = s.attempts,
         passes = s.passes,
         weighted_attempts = s.weighted_attempts,
         weighted_passes = s.weighted_passes,
         completed_days = r.completed,
         passed_days = r.passed,
         weighted_completed_days = r.weighted_completed,
         weighted_passed_days = r.weighted_passed,
         updated_at = now()
    from (
      select count(*)::integer as attempts,
             (count(*) filter (where a.passed))::integer as passes,
             coalesce(sum(a.counted_weight), 0) as weighted_attempts,
             coalesce(sum(a.counted_weight) filter (where a.passed), 0) as weighted_passes
        from public.attempts a
       where a.game_date = d
    ) s, (
      select (count(*) filter (where outcome is not null))::integer as completed,
             (count(*) filter (where outcome = 'passed'))::integer as passed,
             coalesce(sum(counted_weight) filter (where outcome is not null), 0) as weighted_completed,
             coalesce(sum(counted_weight) filter (where outcome = 'passed'), 0) as weighted_passed
        from public.day_results
       where game_date = d and counted
    ) r
   where c.game_date = d;
end;
$$;
revoke all on function public.recount_game_day(date) from public, anon, authenticated;
grant execute on function public.recount_game_day(date) to service_role;

-- Existing days: mark which count, then bring the open days' counters in line.
update public.day_results r
   set counted = not exists (select 1 from public.attempts a where a.user_id = r.user_id and a.game_date = r.game_date and a.over_limit)
             and not exists (
               select 1 from public.cheat_flags f join public.attempts a on a.id = f.attempt_id
                where a.user_id = r.user_id and a.game_date = r.game_date and f.status in ('open', 'confirmed')
             );
select public.recount_game_day(game_date) from public.game_days where closed_at is null;
