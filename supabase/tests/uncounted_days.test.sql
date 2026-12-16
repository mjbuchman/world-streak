begin;
select plan(19);

-- Flagged and over-limit days do not count toward the pass rate (T298).
\ir fixtures/fixtures.psql
create temporary table today as select tests.clear_today() as d;
-- A one-game day (game 1, Stacking, target 10), so one result decides a player's day.
delete from public.game_day_games where game_date = (select d from today) and position > 1;

create function tests.player(n integer) returns uuid
language sql as $$ select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid $$;
create function tests.attempt(n integer) returns uuid
language sql as $$ select ('10000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid $$;
-- Player n plays the day from `ip` and passes (score 12) or fails (score 3).
create function tests.play(n integer, passed boolean, ip text default null) returns text
language sql as $$
  insert into public.attempts (id, user_id, game_date, seed, ip_hash)
  select tests.attempt(n), tests.player(n), d, n, ip from today;
  select public.record_attempt_result_unchecked(tests.attempt(n), '{}', case when passed then 12 else 3 end, passed);
$$;
create function tests.counts() returns integer[]
language sql as $$
  select array[completed_days, passed_days, weighted_completed_days::integer, weighted_passed_days::integer]
    from public.game_day_counters where game_date = (select d from today);
$$;
create function tests.recounted() returns integer[]
language plpgsql as $$
begin
  perform public.recount_game_day((select d from today));
  return tests.counts();
end;
$$;

select tests.make_anonymous_player(tests.player(n)) from generate_series(1, 30) as n;
update public.game_settings set ip_daily_start_limit = 2;

-- 10 counted players: 8 passes, 2 failures.
select tests.play(n, n <= 8) from generate_series(1, 10) as n;
select is(tests.counts(), array[10, 8, 10, 8], 'setup: 10 counted days, 8 passed');

-- 5 flagged passes.
select tests.play(n, true) from generate_series(11, 15) as n;
select public.record_cheat_flags(tests.attempt(n), array['timing-mismatch']) from generate_series(11, 15) as n;
select is(tests.counts(), array[10, 8, 10, 8], 'flagged passes do not count');

-- 3 over-limit failures: players 16 and 17 fill the IP's two places, 18 to 20 are over it.
select tests.play(n, true, 'ip-x') from generate_series(16, 17) as n;
select is(tests.counts(), array[12, 10, 12, 10], 'setup: the two players within the IP limit count');
select is(
  (select count(*)::int from generate_series(18, 20) as n where tests.play(n, false, 'ip-x') = 'recorded'), 3,
  'setup: three more players play from the same IP'
);
select is(
  (select count(*)::int from public.attempts where game_date = (select d from today) and over_limit), 3,
  'setup: those three are marked over the limit'
);
select is(tests.counts(), array[12, 10, 12, 10], 'over-limit failures do not count');
-- Players 16 and 17 only held the IP's places; without them the counted players are the first 10.
delete from public.attempts where user_id in (tests.player(16), tests.player(17));
select public.recount_game_day((select d from today));
select is(tests.counts(), array[10, 8, 10, 8], 'the 10 counted players give 8 of 10: a pass rate of 80%');

-- The excluded attempts are still stored and scored.
select is(
  (select count(*)::int from public.attempts where user_id in (select tests.player(n) from generate_series(11, 20) as n) and score is not null),
  8, 'flagged and over-limit attempts are still stored and scored'
);

-- An honest failure from an unflagged player always counts.
select tests.play(21, false);
select is(tests.counts(), array[11, 8, 11, 8], 'an unflagged failure lowers the rate (8 of 11)');
select is(tests.recounted(), array[11, 8, 11, 8], 'the recount gives the same numbers');

-- Admin review: dismissing a flag counts the day again; a confirmed flag keeps it out.
select tests.make_player('00000000-0000-0000-0000-0000000000ad');
update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-0000000000ad';
select f.id as dismissed_flag from public.cheat_flags f where f.attempt_id = tests.attempt(11) \gset
select f.id as confirmed_flag from public.cheat_flags f where f.attempt_id = tests.attempt(12) \gset
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);
set local role authenticated;
select public.review_cheat_flag(:dismissed_flag, 'dismissed');
select public.review_cheat_flag(:confirmed_flag, 'confirmed');
reset role;
select is(tests.counts(), array[12, 9, 12, 9], 'a dismissed flag puts its passed day back; a confirmed one does not');
select is(tests.recounted(), array[12, 9, 12, 9], 'the recount agrees after review');

-- A flag on a later attempt takes the whole day out, with its pass.
select public.record_cheat_flags(tests.attempt(1), array['timing-mismatch']);
select is(tests.counts(), array[11, 8, 11, 8], 'a newly flagged passed day leaves the counters');
select is(tests.recounted(), array[11, 8, 11, 8], 'and the recount agrees');

-- The close judges by counted days only: 8 of 11 (0.727) survives a 0.7 threshold, while counting
-- the 4 flagged passes and 3 over-limit failures too (12 of 18, 0.667) would break the day.
update public.game_days set survival_threshold = 0.7 where game_date = (select d from today);
update public.game_days set closed_at = now(), outcome = 'broken' where game_date < (select d from today) and closed_at is null;
select is(public.close_game_day_unchecked((select d from today)), 'survived', 'the close survives on the counted days');
select is(
  (select final_pass_rate from public.game_days where game_date = (select d from today)), 8::numeric / 11,
  'and stores their rate, 8 of 11'
);

-- A closed day's numbers are final: a later flag or recount changes nothing.
select public.record_cheat_flags(tests.attempt(2), array['timing-mismatch']);
select is(tests.counts(), array[11, 8, 11, 8], 'a flag after the close leaves the counters alone');
select is(tests.recounted(), array[11, 8, 11, 8], 'as does a recount');
select is(
  (select final_pass_rate from public.game_days where game_date = (select d from today)), 8::numeric / 11,
  'and the stored rate stays'
);

select * from finish();
rollback;
