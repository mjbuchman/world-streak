begin;
select plan(10);

-- Read before the fixtures, which switch the prize on for the pre-pivot tests.
select is((select prize_enabled from public.game_settings), false, 'the prize is off by default');
select col_default_is('public', 'game_settings', 'prize_enabled', 'false', 'and new settings rows start with it off');

\ir fixtures/fixtures.psql
\ir fixtures/tower_lineup.psql
create temporary table today as select tests.clear_today() as d;
update public.cycles set start_date = d - 1, end_date = d + 58 from today where number = 1;
select tests.make_anonymous_player('00000000-0000-0000-0000-0000000000f1');
select tests.make_anonymous_player('00000000-0000-0000-0000-0000000000f2');
select tests.start('00000000-0000-0000-0000-00000000f101', '00000000-0000-0000-0000-0000000000f1', d, 1) from today;
select tests.start('00000000-0000-0000-0000-00000000f201', '00000000-0000-0000-0000-0000000000f2', d, 2) from today;

-- Prize off: the day is decided and counted, with no entry.
update public.game_settings set prize_enabled = false;
select is(public.record_attempt_result('00000000-0000-0000-0000-00000000f101', '{}', 12, true), 'recorded', 'setup: a pass with the prize off');
select is(
  (select outcome from public.day_results where user_id = '00000000-0000-0000-0000-0000000000f1'), 'passed',
  'the day is decided'
);
select is(
  (select passed_days from public.game_day_counters c join today on c.game_date = today.d), 1,
  'and counts toward the pass rate'
);
select is((select count(*)::int from public.entries), 0, 'but earns no entry');

-- Prize on: the old behaviour, one entry for the passed day.
update public.game_settings set prize_enabled = true;
select is(public.record_attempt_result('00000000-0000-0000-0000-00000000f201', '{}', 12, true), 'recorded', 'setup: a pass with the prize on');
select results_eq(
  $$select user_id, cycle_number from public.entries$$,
  $$values ('00000000-0000-0000-0000-0000000000f2'::uuid, 1)$$,
  'a pass with the prize on earns its entry'
);

-- A cycle's end still prepares the next cycle with the prize off, rolling nothing over.
delete from public.cycles where number > 1;
update public.game_settings set prize_enabled = false;
select public.prepare_next_cycle(end_date) from public.cycles where number = 1;
select is((select rollover_in_cents from public.cycles where number = 2), 0, 'the next cycle starts with no prize rolled over');
update public.game_settings set prize_enabled = true;
select public.prepare_next_cycle(end_date) from public.cycles where number = 2;
select is(
  (select rollover_in_cents from public.cycles where number = 3), (select base_prize_cents from public.cycles where number = 2),
  'with the prize on, an unwon cycle rolls its prize over as before'
);

select * from finish();
rollback;
