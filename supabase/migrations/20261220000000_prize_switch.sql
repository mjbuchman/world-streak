-- The prize is switched off (T301). While `prize_enabled` is false a passed day earns no draw
-- entry and a cycle's end rolls no prize over; the entries, cycles prize columns and draw
-- functions stay, so switching it back on restores the old behaviour.

alter table public.game_settings add column prize_enabled boolean not null default false;

/** True only when the prize draw is switched on; no settings row reads as off. */
create function public.prize_enabled() returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select prize_enabled from public.game_settings), false);
$$;
revoke all on function public.prize_enabled() from public, anon, authenticated;

-- prepare_next_cycle as in T34, rolling the prize over only while the prize is on.
create or replace function public.prepare_next_cycle(d date) returns void
language sql
volatile
security definer
set search_path = ''
as $$
  insert into public.cycles (number, start_date, end_date, rollover_in_cents)
  select number + 1, end_date + 1, end_date + 60,
         case when goal_reached_on is null and public.prize_enabled() then base_prize_cents + rollover_in_cents else 0 end
    from public.cycles where end_date = d
  on conflict do nothing;
$$;
revoke all on function public.prepare_next_cycle(date) from public, anon, authenticated;

-- refresh_day_result as in T298, adding the entry only while the prize is on.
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

  -- While the prize is on, a newly passed day inside a cycle earns its one entry, counted or not
  -- (the draw leaves flagged players out on its own).
  if v_outcome = 'passed' and v_old.outcome is distinct from 'passed' and p_attempt is not null and p_count
     and public.prize_enabled() then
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
