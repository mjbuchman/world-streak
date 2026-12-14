-- Explicit client privileges on every public table, view and sequence (T278).
--
-- Earlier migrations relied on Supabase's default privileges, which give anon, authenticated and
-- service_role broad table access, and only revoked what clients must not have. New Supabase
-- cloud projects no longer set those defaults, so production refused every table read
-- ("permission denied for table profiles"). This restates the final privileges of the local
-- database exactly, so both environments match; locally every statement is a no-op.
-- Row-level security still decides which rows each role sees. Pinned by table_grants.test.sql.

-- Tables and views clients read and write (row-level security limits the rows).
grant select, insert, update, delete, references, trigger
  on public.attempts, public.cycles_public, public.game_day_games, public.game_settings, public.profiles
  to anon, authenticated;

-- Game days: admins edit two columns only; no table-wide update.
grant select, insert, delete, references, trigger on public.game_days to anon, authenticated;
grant update (survival_threshold, edited) on public.game_days to authenticated;
grant update (challenge_type, pass_target) on public.game_day_games to authenticated;

-- Read-only to clients.
grant select on public.challenge_types, public.streak_runs to anon, authenticated;
grant select on public.day_results, public.entries to authenticated;

-- Cycles: only the public columns (the winner and the draw details stay private).
grant select (number, start_date, end_date, base_prize_cents, rollover_in_cents, goal_reached_on, drawn_at, paid_on)
  on public.cycles to anon, authenticated;

-- cheat_flags, drawable_entries, game_day_counters and rate_limits stay closed to clients.

-- The server's service role reaches everything (it also bypasses row-level security).
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;

-- Tables and sequences later migrations add get the same defaults as local Supabase; each
-- migration still revokes what clients must not have. Truncate stays revoked (20261115000000).
alter default privileges for role postgres in schema public
  grant select, insert, update, delete, references, trigger on tables to anon, authenticated;
alter default privileges for role postgres in schema public grant all on tables to service_role;
alter default privileges for role postgres in schema public
  grant all on sequences to anon, authenticated, service_role;
