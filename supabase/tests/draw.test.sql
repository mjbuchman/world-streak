begin;
select plan(21);

-- Fixtures: cycle 1 moved into 2000 and won; players A (3 entries), B, D and E (1 each) and
-- C (2, flagged); cycle 2 still running; cycle 3 won and ended but with no entries.
\ir fixtures/fixtures.psql
update public.cycles set start_date = '2000-01-01', end_date = '2000-02-29', goal_reached_on = '2000-01-30' where number = 1;
insert into public.cycles (number, start_date, end_date) values (2, '2000-03-01', '2100-01-01');
insert into public.cycles (number, start_date, end_date, goal_reached_on) values (3, '1999-01-01', '1999-02-28', '1999-01-30');
select tests.make_player('00000000-0000-0000-0000-0000000000ad');
update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-0000000000ad';
select tests.make_player(('00000000-0000-0000-0000-0000000000' || p)::uuid) from (values ('a1'), ('b1'), ('c1'), ('d1'), ('e1')) as players(p);
update public.profiles set flagged = true where id = '00000000-0000-0000-0000-0000000000c1';
select tests.play_day(('2000-01-0' || n)::date, 0, 0) from generate_series(1, 3) as n;
insert into public.attempts (id, user_id, game_date, seed, submitted_at, score, passed)
select gen_random_uuid(), ('00000000-0000-0000-0000-0000000000' || p)::uuid, ('2000-01-0' || n)::date, n, now(), 12, true
  from (values ('a1', 3), ('b1', 1), ('c1', 2), ('d1', 1), ('e1', 1)) as players(p, days), generate_series(1, days) as n;
insert into public.entries (attempt_id, user_id, cycle_number, game_date)
select id, user_id, 1, game_date from public.attempts
 where user_id::text like '00000000-0000-0000-0000-0000000000_1';
-- Only this test's entries in cycle 1 (the local database may hold others).
delete from public.entries where cycle_number = 1 and user_id::text not like '00000000-0000-0000-0000-0000000000_1';

-- The old app-picked pair is gone, and only an admin may draw.
select hasnt_function('public', 'admin_record_winner', array['integer', 'uuid'], 'the old store-any-winner function is dropped');
select hasnt_function('public', 'admin_draw_tickets', array['integer'], 'and so is the ticket listing');
set local role anon;
select throws_ok($$select public.admin_draw_winner(1)$$, '42501', null, 'a visitor cannot draw');
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.admin_draw_winner(1)$$, '42501', 'admins only', 'nor can a player');
select throws_ok($$select public.uniform_random_below(4)$$, '42501', null, 'nor call the random helper');
reset role;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);
set local role authenticated;
select is(public.admin_draw_winner(2), 'not-ready', 'a cycle still running cannot be drawn');
reset role;
update public.cycles set end_date = public.game_date_at(now()), goal_reached_on = '2000-03-30' where number = 2;
set local role authenticated;
select is(public.admin_draw_winner(2), 'not-ready', 'nor a won cycle on its last day: only after it ends');
reset role;
update public.cycles set end_date = '2000-04-29', goal_reached_on = null where number = 2;
set local role authenticated;
select is(public.admin_draw_winner(2), 'not-ready', 'nor one that ended without the goal');
select is(public.admin_draw_winner(3), 'no-tickets', 'nor one with no drawable entries');
select is(public.admin_draw_winner(1), 'drawn', 'a won, ended cycle is drawn');
select is(public.admin_draw_winner(1), 'already-drawn', 'and only once');
reset role;

-- The audit values: six tickets (C is flagged), and the stored index names the stored winner.
create temp table tickets as
  select row_number() over (order by user_id, game_date, id) - 1 as idx, user_id
    from public.drawable_entries where cycle_number = 1;
select is((select draw_ticket_count from public.cycles where number = 1), 6, 'the ticket count is stored');
select is(
  (select c.winner_user_id = t.user_id and c.drawn_at is not null from public.cycles c join tickets t on t.idx = c.draw_ticket_index where c.number = 1),
  true,
  'the stored index is the winner''s ticket, stored with the time'
);
select is((select count(*)::int from public.cycles where winner_user_id is not null and number <> 1), 0, 'no other cycle has a winner');
-- As the admin (their claims are still set); the owner role can read the private columns to compare.
select results_eq(
  $$select ticket_count, ticket_index from public.admin_cycle_winners() where cycle_number = 1$$,
  $$select draw_ticket_count, draw_ticket_index from public.cycles where number = 1$$,
  'the admin winners list returns the stored count and index, each in its own column'
);

-- 200 draws over one ticket per player (A keeps one entry): every ticket can win, and each
-- draw's index and count match its winner.
delete from public.entries where cycle_number = 1 and user_id = '00000000-0000-0000-0000-0000000000a1' and game_date > '2000-01-01';
create temp table draws (winner uuid, ticket_count integer, ticket_index integer);
do $$
begin
  for i in 1..200 loop
    update public.cycles set winner_user_id = null, drawn_at = null, draw_ticket_count = null, draw_ticket_index = null where number = 1;
    perform public.admin_draw_winner(1);
    insert into draws select winner_user_id, draw_ticket_count, draw_ticket_index from public.cycles where number = 1;
  end loop;
end;
$$;
select is((select count(distinct winner)::int from draws), 4, 'all four tickets won at least once');
select is((select count(*)::int from draws where ticket_count <> 4), 0, 'every draw counted four tickets');
select is(
  (select count(*)::int from draws d
     join (select row_number() over (order by user_id, game_date, id) - 1 as idx, user_id
             from public.drawable_entries where cycle_number = 1) t on t.idx = d.ticket_index
    where t.user_id <> d.winner),
  0,
  'every stored index names its winner'
);

-- The random helper.
select is(public.uniform_random_below(1), 0, 'one choice always gives 0');
select throws_ok($$select public.uniform_random_below(0)$$, '22023', null, 'zero choices is refused');
select is(
  (select count(*)::int from generate_series(1, 500) where public.uniform_random_below(3) not between 0 and 2),
  0,
  'results stay in range'
);

select * from finish();
rollback;
