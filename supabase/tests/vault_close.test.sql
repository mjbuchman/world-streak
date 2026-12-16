begin;
select plan(13);

-- The close job pays into the Vault (T285) and each cycle starts a fresh streak (T286).
-- close_game_day refuses days before their deadline, so cycle 1 moves to the past for these
-- tests: 2000-01-01 to 2000-02-29 is 60 days, as 2027-01-01 to 2027-03-01 is.
\ir fixtures/fixtures.psql
\ir fixtures/tower_lineup.psql
update public.game_settings set percentile_min_sample = 2147483647;
update public.game_days set closed_at = now(), outcome = 'broken' where closed_at is null and game_date < '1999-12-30';
delete from public.streak_runs;
update public.cycles set start_date = '2000-01-01', end_date = '2000-02-29' where number = 1;

-- Plays and closes `n` days from `first`, each with 10 attempts and `passes` passes (6+ survives).
create function tests.run_days(first date, n integer, passes integer) returns void
language plpgsql as $$
begin
  for i in 0 .. n - 1 loop
    perform tests.play_day(first + i, 10, passes);
    perform public.close_game_day(first + i);
  end loop;
end;
$$;

-- Preseason days are in no cycle, so they pay nothing.
select tests.run_days('1999-12-30', 2, 9);
select is((select count(*)::int from public.vault_deposits), 0, 'survived days before the first cycle deposit nothing');

-- Cycle 1 starts a fresh streak: day 1 pays $2, day 9 $2, day 10 $3.
select tests.run_days('2000-01-01', 10, 9);
select results_eq(
  $$select game_date, cycle_number, streak_day, amount_cents from public.vault_deposits
     where game_date in ('2000-01-01', '2000-01-09', '2000-01-10') order by game_date$$,
  $$values ('2000-01-01'::date, 1, 1, 200), ('2000-01-09'::date, 1, 9, 200), ('2000-01-10'::date, 1, 10, 300)$$,
  'streak days 1, 9 and 10 deposit $2, $2 and $3, in cycle 1 (the preseason run does not carry in)'
);

-- A broken day deposits nothing; the next survived day is streak day 1 again.
select tests.run_days('2000-01-11', 1, 0);
select is((select count(*)::int from public.vault_deposits where game_date = '2000-01-11'), 0, 'a broken day deposits nothing');
select tests.run_days('2000-01-12', 1, 9);
select results_eq(
  $$select streak_day, amount_cents from public.vault_deposits where game_date = '2000-01-12'$$,
  $$values (1, 200)$$,
  'after a broken day, a survived day is streak day 1 and deposits $2'
);

-- Closing a day again changes neither the Vault nor the streak.
select is(public.close_game_day('2000-01-12'), 'survived', 're-closing a day returns its outcome');
select is((select count(*)::int from public.vault_deposits where game_date = '2000-01-12'), 1, 'and leaves one deposit');
select is((select current from public.world_streak()), 1, 'and the streak as it was');

-- Day 40 of the run (2000-02-20) deposits $5; the run goes on to the cycle's last day.
select tests.run_days('2000-01-13', 48, 9);
select results_eq(
  $$select streak_day, amount_cents from public.vault_deposits where game_date = '2000-02-20'$$,
  $$values (40, 500)$$,
  'streak day 40 deposits $5'
);
select is((select streak_day from public.vault_deposits where game_date = '2000-02-29'), 49, 'the last day of cycle 1 is streak day 49');

-- T286: the next cycle starts a fresh streak, so its first deposit is streak day 1 ($2), in cycle 2.
select tests.run_days('2000-03-01', 1, 9);
select results_eq(
  $$select cycle_number, streak_day, amount_cents from public.vault_deposits where game_date = '2000-03-01'$$,
  $$values (2, 1, 200)$$,
  'the first day of cycle 2 is streak day 1 and deposits $2 into cycle 2'
);

-- The Vault's total is per cycle. Cycle 1: run one (days 1-10) $18 + $3; run two (days 1-49)
-- 9 x $2 + 10 x $3 + 20 x $4 + 10 x $5 = $178. Total $199.
select results_eq(
  $$select cycle_number, sum(amount_cents)::int from public.vault_deposits group by cycle_number order by cycle_number$$,
  $$values (1, 19900), (2, 200)$$,
  'deposits sum per cycle'
);

-- Editing the ladder later changes no past deposit, only the ones after it.
create temp table before_edit as select * from public.vault_deposits;
update public.vault_ladder set amount_cents = 999 where from_streak_day = 1;
select results_eq(
  $$select * from public.vault_deposits order by game_date$$,
  $$select * from before_edit order by game_date$$,
  'past deposits keep the amount the ladder had when they were made'
);
select tests.run_days('2000-03-02', 1, 9);
select is((select amount_cents from public.vault_deposits where game_date = '2000-03-02'), 999, 'the next deposit uses the edited ladder');

select * from finish();
rollback;
