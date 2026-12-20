begin;
select plan(12);

-- How a player's score compares with tonight's counted crowd (T326).
\ir fixtures/fixtures.psql
create temporary table today as select tests.clear_today() as d;

create function tests.player(n integer) returns uuid
language sql as $$ select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid $$;
create function tests.attempt(n integer, pos integer default 1) returns uuid
language sql as $$ select ('1000000' || pos || '-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid $$;
create function tests.start(n integer, pos integer) returns uuid
language sql as $$
  insert into public.attempts (id, user_id, game_date, seed, position)
  select tests.attempt(n, pos), tests.player(n), d, n, pos from today
  returning id;
$$;
create function tests.score(n integer, pos integer, score numeric) returns text
language sql as $$
  select public.record_attempt_result_unchecked(
    tests.attempt(n, pos), '{}', score,
    score >= (select pass_target from public.game_day_games where game_date = (select d from today) and position = pos)
  );
$$;
create function tests.crowd(n integer, challenge text default 'stacking') returns integer[]
language sql as $$
  select array[sample, below, equal] from public.crowd_percentile(tests.player(n), (select d from today), challenge);
$$;

select tests.make_anonymous_player(tests.player(n)) from generate_series(1, 8) as n;

-- Players 1 to 5 score 10, 20, 20, 30 and 40 at game 1 (the Tower).
select tests.start(n, 1) from generate_series(1, 5) as n;
select tests.score(n, 1, s) from (values (1, 10), (2, 20), (3, 20), (4, 30), (5, 40)) as v(n, s);

select is(tests.crowd(2), array[5, 1, 1], 'a 20 beats the 10, ties the other 20, out of 5');
select is(tests.crowd(5), array[5, 4, 0], 'the top score beats the other 4');
select is(tests.crowd(1), array[5, 0, 0], 'the bottom score beats nobody');

-- Player 6 scores 5 and is flagged: the day does not count.
select tests.start(6, 1);
select tests.score(6, 1, 5);
select public.record_cheat_flags(tests.attempt(6, 1), array['timing-mismatch']);
select is(tests.crowd(6), null, 'a player whose day does not count gets no row');
select is(tests.crowd(2), array[5, 1, 1], 'an uncounted day leaves the crowd unchanged');

-- Player 7 starts the Tower and never submits; player 8 leaves the Tower unsubmitted but scores
-- 15 at game 2.
select tests.start(7, 1);
select tests.start(8, 1);
select tests.start(8, 2);
select tests.score(8, 2, 15);
select is(tests.crowd(7), null, 'an unsubmitted attempt gets no row');
select is(tests.crowd(2), array[5, 1, 1], 'unsubmitted attempts and other games stay out of the crowd');
select is(
  tests.crowd(8, (select challenge_type from public.game_day_games where game_date = (select d from today) and position = 2)),
  array[1, 0, 0], 'game 2 has its own crowd'
);
select is(
  (select count(*)::int from public.crowd_percentile(tests.player(2), (select d - 1 from today), 'stacking')), 0,
  'another date is a different crowd'
);

-- At a lower-better game a higher score is the worse one (the transaction rolls this back).
update public.challenge_types set direction = 'lower-better' where type = 'stacking';
select is(tests.crowd(2), array[5, 2, 1], 'at a lower-better game a 20 beats the 30 and the 40');

select ok(
  not has_function_privilege('anon', 'public.crowd_percentile(uuid, date, text)', 'execute')
    and not has_function_privilege('authenticated', 'public.crowd_percentile(uuid, date, text)', 'execute'),
  'anon and authenticated cannot run it'
);
select ok(has_function_privilege('service_role', 'public.crowd_percentile(uuid, date, text)', 'execute'), 'the server can');

select * from finish();
rollback;
