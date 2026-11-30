-- The prize draw picked inside the database (T269). Before, the app picked a ticket and
-- `admin_record_winner` stored any entrant it was given, so a compromised admin session could
-- choose the winner. Now one function lists the tickets, draws one with pgcrypto and stores the
-- result, with the ticket count and drawn index kept for audit.

create extension if not exists pgcrypto with schema extensions;

-- Private like winner_user_id: no client grant (column grants on cycles are explicit).
alter table public.cycles
  add column draw_ticket_count integer check (draw_ticket_count > 0),
  add column draw_ticket_index integer check (draw_ticket_index >= 0 and draw_ticket_index < draw_ticket_count);

-- The old pair: the app no longer lists tickets or names a winner.
drop function public.admin_record_winner(integer, uuid);
drop function public.admin_draw_tickets(integer);

/** A uniform random integer in [0, n), from 4 random bytes with rejection (no modulo bias). */
create function public.uniform_random_below(n integer) returns integer
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_range constant bigint := 4294967296;
  v_limit bigint;
  v_value bigint;
begin
  if n is null or n < 1 then
    raise exception 'n must be at least 1' using errcode = '22023';
  end if;
  -- The largest multiple of n that fits: values at or above it would favour low indexes.
  v_limit := v_range - (v_range % n);
  loop
    v_value := ('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint;
    exit when v_value < v_limit;
  end loop;
  return (v_value % n)::integer;
end;
$$;
revoke all on function public.uniform_random_below(integer) from public, anon, authenticated;

/**
 * Draws cycle `p_cycle`'s winner: one ticket per drawable entry, ordered by player, game date
 * and entry id so an index always means the same ticket. Returns 'drawn', 'already-drawn',
 * 'not-ready' (not won, or not ended) or 'no-tickets'.
 */
create function public.admin_draw_winner(p_cycle integer)
returns text
language plpgsql
volatile
-- Definer: cycles' winner columns and drawable_entries are closed to clients; the admin check guards them.
security definer
set search_path = ''
as $$
declare
  v_cycle public.cycles;
  v_count integer;
  v_index integer;
  v_winner uuid;
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  -- Locked, so two admins drawing at once cannot both store a winner.
  select * into v_cycle from public.cycles where number = p_cycle for update;
  if not found or not public.cycle_drawable(v_cycle) then
    return 'not-ready';
  end if;
  if v_cycle.winner_user_id is not null then
    return 'already-drawn';
  end if;

  select count(*)::integer into v_count from public.drawable_entries where cycle_number = p_cycle;
  if v_count = 0 then
    return 'no-tickets';
  end if;
  v_index := public.uniform_random_below(v_count);
  select user_id into v_winner
    from public.drawable_entries
   where cycle_number = p_cycle
   order by user_id, game_date, id
  offset v_index limit 1;

  update public.cycles
     set winner_user_id = v_winner, drawn_at = now(), draw_ticket_count = v_count, draw_ticket_index = v_index
   where number = p_cycle;
  return 'drawn';
end;
$$;
revoke all on function public.admin_draw_winner(integer) from public, anon;
grant execute on function public.admin_draw_winner(integer) to authenticated;

-- The winners list gains the audit values (a changed return type needs drop and create).
drop function public.admin_cycle_winners();
create function public.admin_cycle_winners()
returns table (cycle_number integer, email text, email_verified boolean, ticket_count integer, ticket_index integer)
language plpgsql
stable
-- Definer: the winner and auth.users are closed to clients; the admin check guards them.
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  return query
    select c.number, u.email::text, u.email_confirmed_at is not null, c.draw_ticket_count, c.draw_ticket_index
      from public.cycles c
      join auth.users u on u.id = c.winner_user_id
     order by c.number;
end;
$$;
revoke all on function public.admin_cycle_winners() from public, anon;
grant execute on function public.admin_cycle_winners() to authenticated;
