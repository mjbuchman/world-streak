begin;
select plan(4);

-- Every client privilege on public tables and views (T278). A new Supabase cloud project grants
-- none by default, so each one must come from a migration; a new table fails here until its
-- grants are listed on purpose. s, i, u, d = select, insert, update, delete (table-wide).
select results_eq(
  $$select c.relname::text collate "default", r.role::text,
           concat(case when has_table_privilege(r.role, c.oid, 'select') then 's' end,
                  case when has_table_privilege(r.role, c.oid, 'insert') then 'i' end,
                  case when has_table_privilege(r.role, c.oid, 'update') then 'u' end,
                  case when has_table_privilege(r.role, c.oid, 'delete') then 'd' end)
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     cross join (values ('anon'), ('authenticated'), ('service_role')) r(role)
     where n.nspname = 'public' and c.relkind in ('r', 'v', 'p', 'm')
       and (has_any_column_privilege(r.role, c.oid, 'select, insert, update')
            or has_table_privilege(r.role, c.oid, 'delete'))
     order by c.relname::text collate "C", r.role::text collate "C"$$,
  $$values
    ('attempts', 'anon', 'siud'), ('attempts', 'authenticated', 'siud'), ('attempts', 'service_role', 'siud'),
    ('challenge_types', 'anon', 's'), ('challenge_types', 'authenticated', 's'), ('challenge_types', 'service_role', 'siud'),
    ('cheat_flags', 'service_role', 'siud'),
    ('cycles', 'anon', ''), ('cycles', 'authenticated', ''), ('cycles', 'service_role', 'siud'),
    ('cycles_public', 'anon', 'siud'), ('cycles_public', 'authenticated', 'siud'), ('cycles_public', 'service_role', 'siud'),
    ('day_results', 'authenticated', 's'), ('day_results', 'service_role', 'siud'),
    ('drawable_entries', 'service_role', 'siud'),
    ('entries', 'authenticated', 's'), ('entries', 'service_role', 'siud'),
    ('game_day_counters', 'service_role', 'siud'),
    ('game_day_games', 'anon', 'siud'), ('game_day_games', 'authenticated', 'siud'), ('game_day_games', 'service_role', 'siud'),
    ('game_days', 'anon', 'sid'), ('game_days', 'authenticated', 'sid'), ('game_days', 'service_role', 'siud'),
    ('game_settings', 'anon', 'siud'), ('game_settings', 'authenticated', 'siud'), ('game_settings', 'service_role', 'siud'),
    ('players', 'service_role', 'siud'),
    ('profiles', 'anon', 'siud'), ('profiles', 'authenticated', 'siud'), ('profiles', 'service_role', 'siud'),
    ('rate_limits', 'service_role', 'siud'),
    ('streak_runs', 'anon', 's'), ('streak_runs', 'authenticated', 's'), ('streak_runs', 'service_role', 'siud'),
    ('vault_deposits', 'anon', 's'), ('vault_deposits', 'authenticated', 's'), ('vault_deposits', 'service_role', 'siud'),
    ('vault_ladder', 'anon', 's'), ('vault_ladder', 'authenticated', 's'), ('vault_ladder', 'service_role', 'siud'),
    ('vault_ladder_changes', 'service_role', 'siud')$$,
  'clients hold exactly the listed privileges on each public table and view (row-level security still applies)'
);

-- Column-only grants: the public columns of cycles (the charity and donation too, T284), and the admin-editable columns of game days.
select results_eq(
  $$select c.relname::text collate "default", a.attname::text collate "default",
           has_column_privilege('anon', c.oid, a.attnum, 'select'),
           has_column_privilege('authenticated', c.oid, a.attnum, 'select'),
           has_column_privilege('authenticated', c.oid, a.attnum, 'update')
      from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and a.attacl is not null
     order by c.relname::text collate "C", a.attname::text collate "C"$$,
  $$values
    ('cycles', 'base_prize_cents', true, true, false),
    ('cycles', 'charity_name', true, true, false),
    ('cycles', 'charity_note', true, true, false),
    ('cycles', 'donated_on', true, true, false),
    ('cycles', 'donation_cents', true, true, false),
    ('cycles', 'drawn_at', true, true, false),
    ('cycles', 'end_date', true, true, false),
    ('cycles', 'goal_reached_on', true, true, false),
    ('cycles', 'number', true, true, false),
    ('cycles', 'paid_on', true, true, false),
    ('cycles', 'receipt_url', true, true, false),
    ('cycles', 'rollover_in_cents', true, true, false),
    ('cycles', 'start_date', true, true, false),
    ('game_day_games', 'challenge_type', true, true, true),
    ('game_day_games', 'pass_target', true, true, true),
    ('game_days', 'edited', true, true, true),
    ('game_days', 'survival_threshold', true, true, true)$$,
  'column grants: public cycle columns, and the game day columns admins edit'
);

select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
     cross join (values ('anon'), ('authenticated'), ('service_role')) r(role)
    where n.nspname = 'public' and c.relkind = 'S'
      and has_sequence_privilege(r.role, c.oid, 'usage')),
  (select count(*)::int * 3 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'S'),
  'every client role can use every public sequence'
);

-- Default privileges, so a table a later migration adds behaves the same locally and in the cloud.
select results_eq(
  $$select d.defaclobjtype::text, g.rolname::text collate "default",
           bool_and(x.privilege_type in ('SELECT', 'INSERT', 'UPDATE', 'DELETE', 'USAGE', 'REFERENCES', 'TRIGGER', 'MAINTAIN'))
             and count(*) filter (where x.privilege_type in ('SELECT', 'INSERT', 'UPDATE', 'DELETE', 'USAGE'))
                 = case d.defaclobjtype when 'r' then 4 else 3 end
      from pg_default_acl d
      join pg_namespace n on n.oid = d.defaclnamespace
      join pg_roles o on o.oid = d.defaclrole
      cross join lateral aclexplode(d.defaclacl) x
      join pg_roles g on g.oid = x.grantee
     where n.nspname = 'public' and o.rolname = 'postgres' and d.defaclobjtype in ('r', 'S')
       and g.rolname in ('anon', 'authenticated')
     group by d.defaclobjtype, g.rolname
     order by d.defaclobjtype::text collate "C", g.rolname::text collate "C"$$,
  $$values ('S', 'anon', true), ('S', 'authenticated', true), ('r', 'anon', true), ('r', 'authenticated', true)$$,
  'new public tables and sequences get the client privileges local Supabase gives by default, and never truncate'
);

select * from finish();
rollback;
