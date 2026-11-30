begin;
select plan(14);

-- Today's and tomorrow's lineups exist (as the server makes them); only admins see tomorrow (T273).
\ir fixtures/fixtures.psql
create temp table days as
  select public.game_date_at(now()) as today, public.game_date_at(now()) + 1 as tomorrow;
grant select on days to anon, authenticated, service_role;
select public.ensure_game_day((select today from days));
select public.ensure_game_day((select tomorrow from days));
select tests.make_player('00000000-0000-0000-0000-0000000000a1');
select tests.make_player('00000000-0000-0000-0000-0000000000ad');
update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-0000000000ad';

set local role anon;
select is((select count(*)::int from public.game_day_games where game_date = (select today from days)), 3, 'a visitor sees today''s three games');
select is((select count(*)::int from public.game_day_games where game_date = (select tomorrow from days)), 0, 'but not tomorrow''s');
select is(public.lineup_of((select tomorrow from days)), null, 'lineup_of gives nothing for tomorrow');
select throws_ok($$select public.lineup_for((select tomorrow from days), null)$$, '42501', 'future lineups are private', 'lineup_for refuses tomorrow');
select throws_ok($$select public.daily_seed((select tomorrow from days))$$, '42501', 'future lineups are private', 'and so does daily_seed');
select throws_ok($$select public.challenge_for((select tomorrow from days))$$, '42501', 'future lineups are private', 'and challenge_for');
select is(cardinality(public.lineup_for((select today from days), null)), 3, 'today''s rule lineup is still public');
reset role;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
set local role authenticated;
select is((select count(*)::int from public.game_day_games where game_date = (select tomorrow from days)), 0, 'a player does not see tomorrow');
select throws_ok($$select public.lineup_for((select tomorrow from days), null)$$, '42501', 'future lineups are private', 'nor can a player run the rule for it');
select is(public.challenge_for((select today from days)), (select challenge_type from public.game_day_games where game_date = (select today from days) and position = 1),
  'challenge_for still answers for today');
reset role;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);
set local role authenticated;
select is((select count(*)::int from public.game_day_games where game_date = (select tomorrow from days)), 3, 'an admin sees tomorrow''s three games');
select is(cardinality(public.lineup_for((select tomorrow from days), null)), 3, 'and can run the rule for it');
reset role;

set local role service_role;
select is(cardinality(public.lineup_of((select tomorrow from days))), 3, 'the service role reads tomorrow');
reset role;
select is(public.daily_seed('2027-01-01'), x'e84e2bae'::bigint, 'the seed is unchanged for the server');

select * from finish();
rollback;
