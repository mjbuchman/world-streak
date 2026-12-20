begin;
select plan(2);

-- Every public function a client role can run (T272). A migration that exposes another one
-- fails here until it is added on purpose; new functions are executable by public by default.
select results_eq(
  $$select p.proname::text collate "default",
           has_function_privilege('anon', p.oid, 'execute'),
           has_function_privilege('authenticated', p.oid, 'execute')
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))
     order by p.proname::text collate "C"$$,
  $$values
    ('admin_cycle_winners', false, true),
    ('admin_draw_winner', false, true),
    ('admin_mark_paid', false, true),
    ('admin_open_flags', false, true),
    ('admin_record_donation', false, true),
    ('admin_save_vault_ladder', false, true),
    ('admin_set_cycle_charity', false, true),
    ('challenge_for', true, true),
    ('daily_seed', true, true),
    ('deadline_utc_hour', true, true),
    ('game_date_at', true, true),
    ('health_check', true, true),
    ('is_admin', true, true),
    ('lineup_at', true, true),
    ('lineup_for', true, true),
    ('lineup_of', true, true),
    ('may_see_day', true, true),
    ('my_entry_count', false, true),
    ('pass_targets_are_valid', false, true),
    ('review_cheat_flag', false, true),
    ('save_game_day', false, true),
    ('world_streak', true, true)$$,
  'only the functions clients call, or that run as them, are executable by anon or authenticated'
);

select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('check_pool', 'cycle_drawable', 'cycle_for', 'vault_ladder_amount', 'reject_vault_deposit_change',
                        'mirror_profile_player', 'mark_over_limit', 'ip_start_allowed', 'prize_enabled',
                        'crowd_percentile')
      and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))),
  0,
  'the trigger, draw, Vault, player and crowd helpers are closed to clients'
);

select * from finish();
rollback;
