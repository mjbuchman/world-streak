begin;
select plan(39);

-- The pool (T150), six games since Confusing Colors (T241).
select col_default_is(
  'public', 'game_settings', 'pool', '{stacking,inner-clock,flash-count,echo-path,fair-split,ink}'::text,
  'the pool starts with the six games'
);
select is((select pool from public.game_settings), '{stacking,inner-clock,flash-count,echo-path,fair-split,ink}'::text[],
  'the T241 migration appended Confusing Colors to the launch pool');
-- The migration's update (20261128000000_confusing_colors_pool.sql), run again on pools it must
-- leave alone or extend; tests/poolMigration.test.ts fails if this copy drifts from it.
create function pg_temp.add_ink(p text[]) returns text[]
language plpgsql as $$
begin
  update public.game_settings set pool = p;
  update public.game_settings set pool = pool || '{ink}'
   where not 'ink' = any(pool)
     and pool @> '{stacking,inner-clock,flash-count,echo-path,fair-split}' and cardinality(pool) = 5;
  return (select pool from public.game_settings);
end;
$$;
select is(pg_temp.add_ink('{echo-path,stacking,fair-split,inner-clock,flash-count}'),
  '{echo-path,stacking,fair-split,inner-clock,flash-count,ink}'::text[], 'the launch pool in another order still gains it');
select is(pg_temp.add_ink('{stacking,inner-clock,flash-count,echo-path}'),
  '{stacking,inner-clock,flash-count,echo-path}'::text[], 'a pool the admin narrowed is left alone');
select is(pg_temp.add_ink('{ink,stacking,fair-split}'), '{ink,stacking,fair-split}'::text[], 'a pool already holding it is left alone');
select is(pg_temp.add_ink('{stacking,inner-clock,flash-count,echo-path,fair-split,ink}'),
  '{stacking,inner-clock,flash-count,echo-path,fair-split,ink}'::text[], 'running it twice adds it once');
update public.game_settings set pool = default;
select throws_ok($$update public.game_settings set pool = '{stacking,inner-clock,chess}'$$,
  'P0001', 'unknown challenge type chess in the pool', 'an unknown game is refused');
select throws_ok($$update public.game_settings set pool = '{stacking,inner-clock}'$$,
  '23514', null, 'a pool of two games is refused');
select throws_ok($$update public.game_settings set pool = '{stacking,inner-clock,flash-count,null}'$$,
  null, null, 'a null entry is refused (the trigger, before the check, sees a repeat)');
select throws_ok($$update public.game_settings set pool = '{stacking,inner-clock,stacking}'$$,
  'P0001', 'the pool names a game more than once', 'a repeated game is refused');

-- The daily seed: the first 32 bits of md5('2027-01-01') = e84e2bae...
select is(public.daily_seed('2027-01-01'), 3897437102::bigint, 'the daily seed is the date''s MD5, first 32 bits');

-- The rule. 3897437102 mod 120 = 62: with 20 lineups per first game, 62 = 3 × 20 + 2, so the
-- first game is pool[4] (echo-path); of the five left, 2 / 4 = 0 picks stacking; of the four
-- left (inner-clock, flash-count, fair-split, ink), 62 mod 4 = 2 picks fair-split. Lineup 63 ends in ink.
-- 2027-01-02: seed 2327945647 mod 120 = 7 (stacking; 1 of 5 left: flash-count; 3 of 4: ink).
-- 2027-01-03: seed 2050612755 mod 120 = 75 (echo-path; 18 mod 5 = 3: fair-split; 3 of 4: ink).
select results_eq(
  $$select public.lineup_for(d, null) from (values ('2027-01-01'::date), ('2027-01-02'), ('2027-01-03')) as days(d)$$,
  $$values ('{echo-path,stacking,fair-split}'::text[]), ('{stacking,flash-count,ink}'), ('{echo-path,fair-split,ink}')$$,
  'fixed dates give these lineups'
);
select is(public.lineup_for('2027-01-01', '{echo-path,stacking,fair-split}'),
  '{echo-path,stacking,ink}'::text[], 'the previous day''s exact lineup gives way to the next one');
select is(public.lineup_for('2027-01-01', '{stacking,echo-path,fair-split}'),
  '{echo-path,stacking,fair-split}'::text[], 'the same games in another order do not count as a repeat');
select results_eq(
  $$select public.lineup_at('{a,b,c,d,e}', i) from (values (0::bigint), (1), (3), (59)) as n(i)$$,
  $$values ('{a,b,c}'::text[]), ('{a,b,d}'), ('{a,c,b}'), ('{e,d,c}')$$,
  'lineup numbers read as mixed-radix digits over the games left'
);

-- A year of days, each with the day before's lineup as `previous`.
create temp table chain as
with recursive c(d, lineup) as (
  select '2027-01-01'::date, public.lineup_for('2027-01-01', null)
  union all
  select d + 1, public.lineup_for(d + 1, lineup) from c where d < '2027-12-31'
)
select d, lineup, lag(lineup) over (order by d) as previous from c;
select is((select count(*) from chain), 365::bigint, 'setup: 365 days');
select is((select count(*) from chain where (select count(distinct g) from unnest(lineup) g) <> 3 or cardinality(lineup) <> 3),
  0::bigint, 'every lineup has three different games');
select is((select count(*) from chain where lineup = previous), 0::bigint, 'no day repeats the day before''s lineup');
select is((select count(distinct g) from chain, unnest(lineup) g), 6::bigint, 'every pool game appears');
select cmp_ok((select count(distinct lineup) from chain), '>', 80::bigint, 'the lineups vary (most of the 120 appear)');

-- A pool of exactly three: six lineups, consecutive days still differ (in order at least).
update public.game_settings set pool = '{stacking,inner-clock,flash-count}';
create temp table chain3 as
with recursive c(d, lineup) as (
  select '2027-01-01'::date, public.lineup_for('2027-01-01', null)
  union all
  select d + 1, public.lineup_for(d + 1, lineup) from c where d < '2027-12-31'
)
select d, lineup, lag(lineup) over (order by d) as previous from c;
select is((select count(*) from chain3 where lineup = previous), 0::bigint, 'with three games, consecutive days still differ');
select is((select count(distinct lineup) from chain3), 6::bigint, 'and all six orders appear');
update public.game_settings set pool = default;

-- A past day: future lineups are private since T273 (future_lineups.test.sql).
create temp table past as
  select public.lineup_for('2026-01-01', null) as lineup, public.challenge_for('2026-01-01') as first_game,
         (public.lineup_for('2026-01-01', public.lineup_of('2025-12-31')))[1] as rule_first;
grant select on past to anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is(public.lineup_for('2026-01-01', null), (select lineup from past), 'a visitor can read the lineup rule for a past day');
select is(public.challenge_for('2026-01-01'), (select rule_first from past), 'challenge_for is the rule''s first game');
select throws_ok($$insert into public.game_day_games values ('2027-01-01', 1, 'stacking', 1)$$,
  '42501', null, 'a visitor cannot write a lineup');
reset role;

-- Game-day lineups (T151).
select ok((select relrowsecurity from pg_class where oid = 'public.game_day_games'::regclass), 'RLS is enabled on game_day_games');
select policies_are('public', 'game_day_games', array['game_day_games_select_up_to_today', 'game_day_games_update_admin_open'],
  'lineups have the read policy and the admin edit policy (T161)');

\ir fixtures/fixtures.psql
delete from public.streak_runs;
update public.game_settings set percentile_min_sample = 3, percentile_lookback_days = 14, pass_target_percentile = 0.8,
  pass_target_streak_step = 0, threshold_streak_step = 0,
  default_pass_targets = '{"stacking": 10, "inner-clock": 4, "flash-count": 5, "echo-path": 6, "fair-split": 5, "ink": 30}';
delete from public.game_days where game_date >= '2031-03-01';

-- Each game's target follows its own percentile: Tower scores 1, 2, 3 on the day before. With a
-- pool of three, every lineup holds the Tower.
update public.game_settings set pool = '{stacking,inner-clock,flash-count}';
select tests.play_day('2031-02-28', 0, 0);
select tests.make_player(('00000000-0000-0000-0000-00000000000' || n)::uuid) from generate_series(1, 3) n;
select tests.start(('00000000-0000-0000-0000-00000000010' || n)::uuid, ('00000000-0000-0000-0000-00000000000' || n)::uuid, '2031-02-28', n)
  from generate_series(1, 3) n;
update public.attempts set score = seed, submitted_at = now() where game_date = '2031-02-28';
select public.ensure_game_day('2031-03-01');
select results_eq(
  $$select challenge_type, pass_target from public.game_day_games where game_date = '2031-03-01' order by challenge_type$$,
  $$values ('flash-count'::text, 5::numeric), ('inner-clock', 4), ('stacking', 1)$$,
  'three games, each with its own target: the Tower''s from its scores (80% reached 1), the others their defaults'
);
select is(public.lineup_of('2031-03-01'), public.lineup_for('2031-03-01', public.lineup_of('2031-02-28')), 'the lineup is the rule''s');

-- A day's rows (position, game, target) as text, to compare before and after.
create function tests.rows_of(d date) returns text
language sql as $$
  select array_agg(array[position::text, challenge_type, pass_target::text] order by position)::text
    from public.game_day_games where game_date = d;
$$;

-- Idempotent, and the next day differs.
select tests.rows_of('2031-03-01') as first_rows \gset
select public.ensure_game_day('2031-03-01');
select is(tests.rows_of('2031-03-01'), :'first_rows', 're-running leaves the same games, order and targets');
select public.ensure_game_day('2031-03-02');
select isnt(public.lineup_of('2031-03-02'), public.lineup_of('2031-03-01'), 'the next day''s lineup differs from today''s');

-- An untouched day follows the settings; an edited, started or closed one keeps its lineup.
update public.game_settings set pool = default;
select public.ensure_game_day('2031-03-02');
select is(public.lineup_of('2031-03-02'), public.lineup_for('2031-03-02', public.lineup_of('2031-03-01')), 'an untouched day follows a new pool');
select public.ensure_game_day('2031-03-03');
update public.game_days set edited = true where game_date = '2031-03-01';
select tests.start('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000001', '2031-03-02', 1);
update public.game_days set closed_at = now(), outcome = 'broken' where game_date = '2031-03-03';
select tests.rows_of('2031-03-01') as edited_rows, tests.rows_of('2031-03-02') as started_rows, tests.rows_of('2031-03-03') as closed_rows \gset
update public.game_settings set pool = '{echo-path,fair-split,flash-count}', default_pass_targets = default_pass_targets || '{"stacking": 12, "echo-path": 9}';
select public.ensure_game_day(d) from (values ('2031-03-01'::date), ('2031-03-02'), ('2031-03-03')) as days(d);
select is(tests.rows_of('2031-03-01'), :'edited_rows', 'an edited day''s lineup and targets are never overwritten');
select is(tests.rows_of('2031-03-02'), :'started_rows', 'nor a started day''s');
select is(tests.rows_of('2031-03-03'), :'closed_rows', 'nor a closed day''s');

-- The close prepares the next day from the closing day's lineup (2031-02-28 has no open day
-- before it). Its lineup is set to the one the rule picks first for 2031-03-01, so the close
-- must pass it as `previous` to avoid a repeat.
update public.game_days set closed_at = now(), outcome = 'broken' where closed_at is null and game_date < '2031-02-28';
delete from public.game_days where game_date = '2031-03-01';
delete from public.game_day_games where game_date = '2031-02-28';
insert into public.game_day_games (game_date, position, challenge_type, pass_target)
select '2031-02-28', n, t, 1 from unnest(public.lineup_for('2031-03-01', null)) with ordinality as u(t, n);
select is(public.close_game_day_unchecked('2031-02-28'), 'broken', 'setup: the day closes');
select is(public.lineup_of('2031-03-01'), public.lineup_for('2031-03-01', public.lineup_of('2031-02-28')),
  'the close prepares the next day by the rule, with the closing day as previous');
select isnt(public.lineup_of('2031-03-01'), public.lineup_of('2031-02-28'), 'so it does not repeat the closing day''s lineup');
select is(
  (select count(*) from public.game_day_games where game_date = '2031-03-01' and pass_target = public.pass_target_for(challenge_type, '2031-03-01', 0)),
  3::bigint, 'each of its three games has its own target');

select * from finish();
rollback;
