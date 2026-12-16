begin;
select plan(27);

-- The Vault's tables (T284): a ladder of amounts by streak day, and deposits that never change.
select has_table('public', 'vault_ladder', 'vault_ladder exists');
select has_table('public', 'vault_deposits', 'vault_deposits exists');
select is((select relrowsecurity from pg_class where oid = 'public.vault_ladder'::regclass), true, 'the ladder has row-level security');
select is((select relrowsecurity from pg_class where oid = 'public.vault_deposits'::regclass), true, 'and so do the deposits');
select policies_are('public', 'vault_ladder', array['vault_ladder_select_all'], 'the ladder has only a public read policy');
select policies_are('public', 'vault_deposits', array['vault_deposits_select_all'], 'the deposits have only a public read policy');

-- The seeded ladder: $2 from day 1, $3 from 10, $4 from 20, $5 from 40.
select results_eq(
  $$select from_streak_day, amount_cents from public.vault_ladder order by from_streak_day$$,
  $$values (1, 200), (10, 300), (20, 400), (40, 500)$$,
  'the default ladder is seeded'
);
select throws_ok($$insert into public.vault_ladder values (10, 350)$$, '23505', null, 'one amount per step');
select throws_ok($$insert into public.vault_ladder values (5, -1)$$, '23514', null, 'an amount is never negative');
select throws_ok($$insert into public.vault_ladder values (0, 100)$$, '23514', null, 'a step starts on day 1 or later');

-- vault_ladder_amount: the amount of the highest step not above the day.
select is(public.vault_ladder_amount(1), 200, 'day 1 pays $2');
select is(public.vault_ladder_amount(9), 200, 'day 9 pays $2');
select is(public.vault_ladder_amount(10), 300, 'day 10 pays $3');
select is(public.vault_ladder_amount(40), 500, 'day 40 pays $5');
select is(public.vault_ladder_amount(365), 500, 'day 365 pays $5');
delete from public.vault_ladder where from_streak_day = 1;
select throws_ok($$select public.vault_ladder_amount(5)$$, 'P0001', null, 'a ladder missing day 1 is an error, not a free day');
insert into public.vault_ladder values (1, 200);

-- Deposits: one per game day, and never updated or deleted, even by the owner of the table.
insert into public.vault_deposits (cycle_number, game_date, streak_day, amount_cents) values (1, '2027-01-01', 1, 200);
select throws_ok(
  $$insert into public.vault_deposits (cycle_number, game_date, streak_day, amount_cents) values (1, '2027-01-01', 1, 200)$$,
  '23505', null, 'a second deposit for the same game day fails'
);
select throws_ok($$update public.vault_deposits set amount_cents = 1$$, 'P0001', null, 'a deposit cannot be updated');
select throws_ok($$delete from public.vault_deposits$$, 'P0001', null, 'or deleted');
select throws_ok($$truncate public.vault_deposits$$, 'P0001', null, 'or truncated');

-- Visitors read both tables and write neither.
set local role anon;
select is((select count(*)::int from public.vault_ladder), 4, 'a visitor reads the ladder');
select is((select count(*)::int from public.vault_deposits), 1, 'and the deposits');
select throws_ok($$update public.vault_ladder set amount_cents = 1$$, '42501', null, 'but cannot change the ladder');
select throws_ok(
  $$insert into public.vault_deposits (cycle_number, game_date, streak_day, amount_cents) values (1, '2027-01-02', 2, 200)$$,
  '42501', null, 'or add a deposit'
);
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b0","role":"authenticated"}', true);
set local role authenticated;
select throws_ok($$insert into public.vault_ladder values (60, 600)$$, '42501', null, 'a signed-in player cannot add a step');
select throws_ok($$delete from public.vault_deposits$$, '42501', null, 'or delete a deposit');
select throws_ok($$select public.vault_ladder_amount(1)$$, '42501', null, 'or call the close job''s helper');
reset role;

select * from finish();
rollback;
