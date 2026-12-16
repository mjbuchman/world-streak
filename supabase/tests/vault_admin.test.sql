begin;
select plan(41);

-- Fixtures: an admin, a player, cycle 1 ended long ago with two deposits, cycle 2 still running.
\ir fixtures/fixtures.psql
select tests.make_player('00000000-0000-0000-0000-0000000000ad');
update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-0000000000ad';
select tests.make_player('00000000-0000-0000-0000-0000000000b1');
update public.cycles set start_date = '2000-01-01', end_date = '2000-02-29' where number = 1;
insert into public.cycles (number, start_date, end_date) values (2, public.game_date_at(now()) - 5, public.game_date_at(now()) + 54);
insert into public.vault_deposits (cycle_number, game_date, streak_day, amount_cents)
  values (1, '2000-01-01', 1, 200), (1, '2000-01-02', 2, 200);

-- A player calls none of it.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.admin_save_vault_ladder('[{"from_streak_day":1,"amount_cents":1}]')$$, '42501', 'admins only', 'a player cannot edit the ladder');
select throws_ok($$select public.admin_set_cycle_charity(1, 'Food Bank', null)$$, '42501', 'admins only', 'or set a charity');
select throws_ok($$select public.admin_record_donation(1, '2000-03-05', null, 'https://example.org/r')$$, '42501', 'admins only', 'or record a donation');
select throws_ok($$select count(*) from public.vault_ladder_changes$$, '42501', null, 'or read the ladder''s change log');
reset role;
set local role anon;
select throws_ok($$select public.admin_save_vault_ladder('[{"from_streak_day":1,"amount_cents":1}]')$$, '42501', null, 'nor can a visitor');
reset role;

-- The ladder (T290).
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);
set local role authenticated;
select is(public.admin_save_vault_ladder('[{"from_streak_day":10,"amount_cents":300}]'), 'no-day-one', 'the first step must be day 1');
select is(public.admin_save_vault_ladder('[{"from_streak_day":1,"amount_cents":200},{"from_streak_day":1,"amount_cents":300}]'), 'duplicate-day', 'one step per day');
select is(public.admin_save_vault_ladder('[{"from_streak_day":1,"amount_cents":-1}]'), 'bad-step', 'no negative amount');
select is(public.admin_save_vault_ladder('[{"from_streak_day":1,"amount_cents":2.5}]'), 'bad-step', 'amounts are whole cents');
select is(public.admin_save_vault_ladder('[{"from_streak_day":0,"amount_cents":200}]'), 'bad-step', 'no day before 1');
select is(public.admin_save_vault_ladder('[{"from_streak_day":1}]'), 'bad-step', 'every step has an amount');
select is(public.admin_save_vault_ladder('[]'), 'bad-step', 'the ladder is never empty');
select is(public.admin_save_vault_ladder('{"from_streak_day":1}'), 'bad-step', 'it is a list of steps');
select is(public.admin_save_vault_ladder('[{"from_streak_day":1,"amount_cents":0}]'), 'saved', 'an amount of 0 is allowed');
select is(public.admin_save_vault_ladder('[{"from_streak_day":1,"amount_cents":200},{"from_streak_day":10,"amount_cents":300},{"from_streak_day":20,"amount_cents":400},{"from_streak_day":40,"amount_cents":500}]'), 'saved', 'the default ladder saves');
reset role;
select is((select count(*)::int from public.vault_ladder_changes), 2, 'refused saves are not logged');

set local role authenticated;
select is(
  public.admin_save_vault_ladder('[{"from_streak_day":1,"amount_cents":250},{"from_streak_day":15,"amount_cents":350},{"from_streak_day":40,"amount_cents":600}]'),
  'saved', 'an admin changes, adds and removes steps in one save'
);
reset role;
select results_eq(
  $$select from_streak_day, amount_cents from public.vault_ladder order by from_streak_day$$,
  $$values (1, 250), (15, 350), (40, 600)$$,
  'the ladder is exactly the saved steps'
);
select results_eq(
  $$select amount_cents from public.vault_deposits order by game_date$$,
  $$values (200), (200)$$,
  'past deposits keep their amounts'
);
select is(public.vault_ladder_amount(16), 350, 'future deposits use the new ladder');
select results_eq(
  $$select changed_by, steps from public.vault_ladder_changes order by id desc limit 1$$,
  $$values ('00000000-0000-0000-0000-0000000000ad'::uuid,
            '[{"from_streak_day":1,"amount_cents":250},{"from_streak_day":15,"amount_cents":350},{"from_streak_day":40,"amount_cents":600}]'::jsonb)$$,
  'the change is logged with who made it and the whole ladder'
);

-- The charity and the donation (T291).
set local role authenticated;
select is(public.admin_set_cycle_charity(1, '  ', null), 'missing-charity', 'a charity needs a name');
select is(public.admin_set_cycle_charity(99, 'Food Bank', null), 'unknown-cycle', 'and a real cycle');
select is(public.admin_set_cycle_charity(1, repeat('x', 201), null), 'too-long', 'a name is at most 200 characters');
select is(public.admin_record_donation(1, '2000-03-05', null, 'https://example.org/r'), 'no-charity', 'no donation before a charity is chosen');
select is(public.admin_set_cycle_charity(2, ' Food Bank ', ' Chosen by vote. '), 'saved', 'a charity can be chosen before a cycle ends');
select is(public.admin_record_donation(2, public.game_date_at(now()), null, 'https://example.org/r'), 'not-ended', 'but the donation waits for the end');
select is(public.admin_set_cycle_charity(1, 'Food Bank', null), 'saved', 'cycle 1''s charity is set');
select is(public.admin_record_donation(1, '2000-02-29', null, 'https://example.org/r'), 'bad-date', 'a donation comes after the cycle''s last day');
select is(public.admin_record_donation(1, public.game_date_at(now()) + 1, null, 'https://example.org/r'), 'bad-date', 'and not in the future');
select is(public.admin_record_donation(1, '2000-03-05', -1, 'https://example.org/r'), 'bad-amount', 'an amount is never negative');
select is(public.admin_record_donation(1, null, null, 'https://example.org/r'), 'bad-date', 'a donation has a date');
select is(public.admin_record_donation(1, '2000-03-05', null, 'http://example.org/r'), 'bad-receipt', 'a receipt is an https link');
select is(public.admin_record_donation(1, '2000-03-05', null, 'https://example.org/a b'), 'bad-receipt', 'with no spaces');
select is(public.admin_record_donation(1, '2000-03-05', null, null), 'bad-receipt', 'and is required');
select is(public.admin_record_donation(1, '2000-03-05', null, 'https://example.org/r'), 'recorded', 'the donation is recorded');
reset role;
select results_eq(
  $$select charity_name, charity_note, donated_on, donation_cents, receipt_url from public.cycles where number in (1, 2) order by number$$,
  $$values ('Food Bank', null::text, '2000-03-05'::date, 400, 'https://example.org/r'),
           ('Food Bank', 'Chosen by vote.', null, null, null)$$,
  'trimmed, and with the amount defaulting to the cycle''s Vault total'
);

set local role authenticated;
select is(public.admin_record_donation(1, '2000-03-06', 500, 'https://example.org/s'), 'already-donated', 'a donation is recorded once');
select is(public.admin_set_cycle_charity(1, 'Another', null), 'already-donated', 'and then its charity is fixed too');
reset role;
select is((select donation_cents from public.cycles where number = 1), 400, 'the recorded amount stands');
select throws_ok($$update public.cycles set receipt_url = 'javascript:alert(1)' where number = 2$$, '23514', null, 'the table itself refuses a receipt that is not https');

select * from finish();
rollback;
