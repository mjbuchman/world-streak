begin;
select plan(12);

-- Three calls a minute for one key: the fourth is refused, another key is unaffected.
select ok(public.rate_limit_hit('t:a', 3, 60), 'first call allowed');
select ok(public.rate_limit_hit('t:a', 3, 60), 'second call allowed');
select ok(public.rate_limit_hit('t:a', 3, 60), 'third call allowed (the max)');
select ok(not public.rate_limit_hit('t:a', 3, 60), 'fourth call refused');
select ok(public.rate_limit_hit('t:b', 3, 60), 'another key has its own count');

-- now() is fixed inside a transaction, so move the window into the past instead of waiting.
update public.rate_limits
   set window_start = window_start - interval '2 minutes', expires_at = expires_at - interval '2 minutes'
 where key = 't:a';
select ok(public.rate_limit_hit('t:a', 3, 60), 'allowed again once the window has passed');
select is(
  (select count(*) from public.rate_limits where key = 't:a' and expires_at <= now()),
  0::bigint,
  'expired rows are pruned by the function'
);

-- Only the server (service role) may count or read.
set local role anon;
select throws_ok($$select public.rate_limit_hit('t:c', 3, 60)$$, '42501', null, 'anon cannot call it');
reset role;
select ok(
  not has_function_privilege('authenticated', 'public.rate_limit_hit(text, integer, integer)', 'EXECUTE')
    and not has_table_privilege('anon', 'public.rate_limits', 'SELECT')
    and not has_table_privilege('authenticated', 'public.rate_limits', 'SELECT'),
  'authenticated cannot call it, and no client role can read the table'
);
select ok(
  has_function_privilege('service_role', 'public.rate_limit_hit(text, integer, integer)', 'EXECUTE')
    and (select relrowsecurity from pg_class where oid = 'public.rate_limits'::regclass),
  'the service role can call it, and the table has row-level security on'
);
select throws_ok($$select public.rate_limit_hit('', 3, 60)$$, '22023', null, 'an empty key is rejected');
select throws_ok($$select public.rate_limit_hit('t:d', 0, 60)$$, '22023', null, 'a max below 1 is rejected');

select * from finish();
rollback;
