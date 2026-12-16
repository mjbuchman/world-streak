begin;
select plan(19);

-- The per-IP daily start limit (T294).
\ir fixtures/fixtures.psql
create temporary table today as select tests.clear_today() as d;
select tests.make_anonymous_player(('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid)
  from generate_series(1, 23) as n;

create function tests.start_from(n integer, ip text, pos integer default 1) returns boolean
language sql as $$
  insert into public.attempts (user_id, game_date, seed, position, ip_hash)
  select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid, d, n, pos, ip from today
  returning over_limit;
$$;

select is((select ip_daily_start_limit from public.game_settings), 20, 'the limit starts at 20');
select throws_ok($$update public.game_settings set ip_daily_start_limit = 0$$, '23514', null, 'the limit is at least 1');

select is((select count(*)::int from generate_series(1, 19) as n where tests.start_from(n, 'ip-a')), 0, 'setup: 19 players start from one IP');
select is(tests.start_from(20, 'ip-a'), false, 'the 20th new player counts');
select is(
  public.ip_start_allowed('ip-a', '00000000-0000-0000-0000-000000000021', (select d from today)), false,
  'a 21st new player would not'
);
select is(tests.start_from(21, 'ip-a'), true, 'so the 21st start is marked over the limit');
select is(tests.start_from(22, 'ip-a'), true, 'as is the 22nd');
select is(
  public.ip_start_allowed('ip-a', '00000000-0000-0000-0000-000000000001', (select d from today)), true,
  'a player already counted for the IP is never blocked by their own start'
);
select is(tests.start_from(1, 'ip-a', 2), false, 'their next game counts too');
select is(tests.start_from(21, 'ip-a', 2), true, 'a player over the limit stays over it for the day');
select is(tests.start_from(23, 'ip-b'), false, 'another IP has its own limit');
select is(tests.start_from(22, null, 2), false, 'a start without an IP hash is never marked');

-- The admin's setting is the limit, and it counts per game day.
update public.game_settings set ip_daily_start_limit = 2;
select is(
  public.ip_start_allowed('ip-a', '00000000-0000-0000-0000-000000000023', (select d from today)), false,
  'a lower limit refuses a new player on a busy IP'
);
select is(
  public.ip_start_allowed('ip-a', '00000000-0000-0000-0000-000000000023', (select d + 1 from today)), true,
  'the same IP hash on another day starts from zero'
);
select is(tests.start_from(2, 'ip-c', 2), false, 'with a limit of 2, the 1st new player counts');
select is(tests.start_from(3, 'ip-c', 2), false, 'and the 2nd');
select is(tests.start_from(4, 'ip-c', 2), true, 'but the 3rd is over it');
update public.game_settings set ip_daily_start_limit = 25;
select is(
  public.ip_start_allowed('ip-a', '00000000-0000-0000-0000-000000000023', (select d from today)), true,
  'raising the limit to 25 lets a 21st player count'
);

set local role authenticated;
select throws_ok(
  $$select public.ip_start_allowed('ip-a', '00000000-0000-0000-0000-000000000001', current_date)$$,
  '42501', null, 'clients cannot call the check'
);
reset role;

select * from finish();
rollback;
