begin;
select plan(21);

-- Anonymous players (T292).
\ir fixtures/fixtures.psql
create temporary table today as select tests.clear_today() as d;
select tests.make_player('00000000-0000-0000-0000-0000000000c1');
select tests.make_anonymous_player('00000000-0000-0000-0000-0000000000a1');
select tests.make_anonymous_player('00000000-0000-0000-0000-0000000000a2', 0);

-- Structure.
select has_table('public', 'players', 'players exists');
select ok((select relrowsecurity from pg_class where oid = 'public.players'::regclass), 'RLS is on for players');
select policies_are('public', 'players', array[]::name[], 'players has no client policies');
select fk_ok('public', 'attempts', 'user_id', 'public', 'players', 'id', 'attempts belong to a player');
select fk_ok('public', 'day_results', 'user_id', 'public', 'players', 'id', 'and so do day results');
select fk_ok('public', 'entries', 'user_id', 'public', 'players', 'id', 'entries');
select fk_ok('public', 'cheat_flags', 'user_id', 'public', 'players', 'id', 'and cheat flags');

-- Clients never read players.
set local role anon;
select throws_ok($$select count(*) from public.players$$, '42501', null, 'a visitor cannot read players');
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
set local role authenticated;
select throws_ok($$select count(*) from public.players$$, '42501', null, 'nor can a signed-in user');
reset role;

-- An account is its own player, and its edits reach it.
select results_eq(
  $$select weight, flagged from public.players where id = '00000000-0000-0000-0000-0000000000c1'$$,
  $$values (1::numeric, false)$$,
  'a new account gets a player with the same ID'
);
update public.profiles set weight = 0.5 where id = '00000000-0000-0000-0000-0000000000c1';
select is((select weight from public.players where id = '00000000-0000-0000-0000-0000000000c1'), 0.5::numeric, 'its weight follows the account');

-- Anonymous and account players both play, weighted by the player.
select tests.start('00000000-0000-0000-0000-00000000a101', '00000000-0000-0000-0000-0000000000a1', d, 1) from today;
select tests.start('00000000-0000-0000-0000-00000000a201', '00000000-0000-0000-0000-0000000000a2', d, 2) from today;
select tests.start('00000000-0000-0000-0000-00000000c101', '00000000-0000-0000-0000-0000000000c1', d, 3) from today;
select results_eq(
  $$select user_id, counted_weight from public.attempts where game_date = (select d from today) order by user_id$$,
  $$values ('00000000-0000-0000-0000-0000000000a1'::uuid, 1::numeric),
           ('00000000-0000-0000-0000-0000000000a2'::uuid, 0::numeric),
           ('00000000-0000-0000-0000-0000000000c1'::uuid, 0.5::numeric)$$,
  'each attempt counts with its player''s weight, account or not'
);
select is(
  (select count(*)::int from public.day_results where game_date = (select d from today)), 3,
  'every player has a day result'
);
select throws_ok(
  $$insert into public.attempts (user_id, game_date, seed, position) select '00000000-0000-0000-0000-0000000000a1', d, 9, 1 from today$$,
  '23505', null, 'still one attempt per player per game per day'
);
select throws_ok(
  $$select tests.start('00000000-0000-0000-0000-00000000ff01', '00000000-0000-0000-0000-0000000000ff', d, 1) from today$$,
  -- The weight trigger finds no player and leaves counted_weight null, before the foreign key is checked.
  '23502', null, 'an attempt needs a player'
);

-- A cheat flag marks an anonymous player, and the admin sees it by player ID.
select public.record_cheat_flags('00000000-0000-0000-0000-00000000a101', array['too-fast']);
select is((select flagged from public.players where id = '00000000-0000-0000-0000-0000000000a1'), true, 'a cheat flag marks the player');
select tests.make_player('00000000-0000-0000-0000-0000000000ad');
update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-0000000000ad';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);
set local role authenticated;
select is((select email from public.admin_open_flags()), 'Player 00000000', 'the flag list names a player without an account by its ID');
select is(public.review_cheat_flag((select flag_id from public.admin_open_flags()), 'dismissed'), 'dismissed', 'setup: the admin dismisses it');
reset role;
select is((select flagged from public.players where id = '00000000-0000-0000-0000-0000000000a1'), false, 'dismissing the last flag clears the player');

-- Existing accounts keep their rows; a deleted account takes its player and attempts, as before.
select is(
  (select count(*)::int from public.profiles p where not exists (select 1 from public.players where id = p.id)), 0,
  'every account has its player, so its attempts still resolve'
);
delete from auth.users where id = '00000000-0000-0000-0000-0000000000c1';
select is(
  (select count(*)::int from public.attempts where user_id = '00000000-0000-0000-0000-0000000000c1'), 0,
  'deleting an account removes its player and attempts'
);

select * from finish();
rollback;
