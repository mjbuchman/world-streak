-- Clients keep execute only on the functions they call or that run as them (T272).
--
-- Found by listing every public function anon or authenticated could execute, then checking
-- `.rpc(` calls in src/, row-level security policies, check constraints and invoker functions:
--   check_pool()                  trigger; triggers fire without the caller's execute right
--   cycle_drawable(cycles)        only definer functions call it (and PostgREST would expose it
--                                 as a computed column of cycles)
--   cycle_for(date)               only definer functions call it
--   pass_targets_are_valid(jsonb) game_settings' check constraint: admins (authenticated) update
--                                 that row, so they keep it; visitors never write it
-- check_rotation() was dropped in 20261117040000. supabase/tests/function_grants.test.sql pins
-- the remaining list, so a migration that exposes another function fails until it is added there.

revoke all on function public.check_pool() from public, anon, authenticated;
revoke all on function public.cycle_drawable(public.cycles) from public, anon, authenticated;
revoke all on function public.cycle_for(date) from public, anon, authenticated;
revoke all on function public.pass_targets_are_valid(jsonb) from public, anon;
grant execute on function public.pass_targets_are_valid(jsonb) to authenticated;
