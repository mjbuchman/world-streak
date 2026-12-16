-- The Vault (T284, T285; DESIGN.md "The Vault"). Each survived day in a cycle, the close job
-- deposits the ladder's amount for that streak day. Amounts are in cents. Deposits are a ledger:
-- one per game day, never updated or deleted. The charity and donation are recorded per cycle.

-- The ladder: the amount for a streak day is the one of the highest step not above it.
create table public.vault_ladder (
  from_streak_day integer primary key check (from_streak_day >= 1),
  amount_cents integer not null check (amount_cents >= 0)
);
insert into public.vault_ladder (from_streak_day, amount_cents) values (1, 200), (10, 300), (20, 400), (40, 500);

create table public.vault_deposits (
  game_date date primary key,
  cycle_number integer not null references public.cycles (number),
  streak_day integer not null check (streak_day >= 1),
  amount_cents integer not null check (amount_cents >= 0),
  created_at timestamptz not null default now()
);
create index vault_deposits_cycle_number on public.vault_deposits (cycle_number);

-- Public data: everyone reads both; only the close job (definer) and the service role write.
alter table public.vault_ladder enable row level security;
alter table public.vault_deposits enable row level security;
create policy vault_ladder_select_all on public.vault_ladder for select to anon, authenticated using (true);
create policy vault_deposits_select_all on public.vault_deposits for select to anon, authenticated using (true);
revoke all on public.vault_ladder, public.vault_deposits from anon, authenticated;
grant select on public.vault_ladder, public.vault_deposits to anon, authenticated;
grant select, insert, update, delete on public.vault_ladder, public.vault_deposits to service_role;

-- A deposit is final: the trigger stops changes from every role, the table's owner included.
create function public.reject_vault_deposit_change() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'vault deposits are final; % is not allowed', tg_op;
end;
$$;
revoke all on function public.reject_vault_deposit_change() from public, anon, authenticated;
create trigger vault_deposits_final before update or delete on public.vault_deposits
  for each row execute function public.reject_vault_deposit_change();
create trigger vault_deposits_no_truncate before truncate on public.vault_deposits
  for each statement execute function public.reject_vault_deposit_change();

/** The ladder's amount for a streak day (as ladderAmount in src/lib/vault.ts). */
create function public.vault_ladder_amount(streak_day integer) returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_amount integer;
begin
  if not exists (select 1 from public.vault_ladder where from_streak_day = 1) then
    raise exception 'the vault ladder has no step for day 1';
  end if;
  select amount_cents into v_amount from public.vault_ladder
   where from_streak_day <= streak_day order by from_streak_day desc limit 1;
  if v_amount is null then
    raise exception 'no vault ladder step for streak day %', streak_day;
  end if;
  return v_amount;
end;
$$;
revoke all on function public.vault_ladder_amount(integer) from public, anon, authenticated;

-- The charity each cycle's Vault goes to, and the donation once made. Public, like the rest of a
-- cycle but the winner; set by an admin (T291).
alter table public.cycles
  add column charity_name text,
  add column donated_on date,
  add column donation_cents integer check (donation_cents >= 0),
  add column receipt_url text,
  add column charity_note text;
grant select (charity_name, donated_on, donation_cents, receipt_url, charity_note) on public.cycles to anon, authenticated;
create or replace view public.cycles_public with (security_invoker = true) as
  select number, start_date, end_date, base_prize_cents, rollover_in_cents, goal_reached_on, drawn_at, paid_on,
         charity_name, donated_on, donation_cents, receipt_url, charity_note
  from public.cycles;

-- close_game_day_unchecked as in T106, with the Vault step marked "Vault". A cycle's first day
-- ends the run from before it (T34), so the open run's length is the streak day inside the cycle
-- (T286). Days in no cycle (before the first) deposit nothing.
create or replace function public.close_game_day_unchecked(d date)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_day public.game_days;
  v_counters public.game_day_counters;
  v_cycle public.cycles;
  v_rate numeric;
  v_outcome text;
  v_run_length integer;
begin
  -- A day nobody started has no row yet; it closes like any other (broken, with no attempts).
  perform public.ensure_game_day(d);
  -- Lock the day before reading its counters: a start holds a share lock on the day row while
  -- it counts, so this order cannot miss a start or deadlock with one (T93). The lock also makes
  -- concurrent closes of the same day wait, then see it closed.
  select * into v_day from public.game_days where game_date = d for update;
  if v_day.closed_at is not null then
    perform public.prepare_next_cycle(d);
    perform public.ensure_game_day(d + 1);
    return v_day.outcome;
  end if;

  if exists (select 1 from public.game_days where game_date < d and closed_at is null) then
    raise exception 'an earlier game day is still open; close days in order';
  end if;

  select * into v_counters from public.game_day_counters where game_date = d;
  -- No weighted completed days (nobody finished, or only zero-weight accounts): no rate, and
  -- the day is broken. A judgment call (docs/DECISIONS.md, T21).
  if coalesce(v_counters.weighted_completed_days, 0) > 0 then
    v_rate := v_counters.weighted_passed_days / v_counters.weighted_completed_days;
  end if;
  v_outcome := case when v_rate is not null and v_rate >= v_day.survival_threshold then 'survived' else 'broken' end;

  update public.game_days
    set final_pass_rate = v_rate, outcome = v_outcome, closed_at = now()
    where game_date = d;

  -- Cycle: the first day of a cycle ends the run from before it, whatever this day's outcome.
  select * into v_cycle from public.cycles where d between start_date and end_date for update;
  if v_cycle.start_date = d then
    update public.streak_runs set end_date = start_date + length - 1 where end_date is null;
  end if;

  -- A survived day extends the open run only if that run's last day is the day before. A day
  -- with no row at all (never prepared, so never closed) is a gap, which counts as not survived:
  -- the open run ends on its last survived day, as it does on a broken day.
  update public.streak_runs set length = length + 1
    where end_date is null and v_outcome = 'survived' and start_date + length = d;
  if not found then
    update public.streak_runs set end_date = start_date + length - 1 where end_date is null;
    if v_outcome = 'survived' then
      insert into public.streak_runs (start_date, length) values (d, 1);
    end if;
  end if;

  select length into v_run_length from public.streak_runs where end_date is null;

  -- Vault: a survived day in a cycle pays the ladder's amount for its streak day, at today's
  -- ladder. The day lock above already stops a second close; the conflict clause is a backstop.
  if v_outcome = 'survived' and v_cycle.number is not null then
    insert into public.vault_deposits (game_date, cycle_number, streak_day, amount_cents)
    values (d, v_cycle.number, v_run_length, public.vault_ladder_amount(v_run_length))
    on conflict (game_date) do nothing;
  end if;

  -- Cycle: the run started inside the cycle, so its length is days inside it. Only the first
  -- time counts; the cycle then runs on to its last day.
  if v_cycle.number is not null and v_cycle.goal_reached_on is null and v_run_length >= 30 then
    update public.cycles set goal_reached_on = d where number = v_cycle.number;
  end if;
  perform public.prepare_next_cycle(d);

  -- The next day, with the streak as it now stands.
  perform public.ensure_game_day(d + 1);
  return v_outcome;
end;
$$;
revoke all on function public.close_game_day_unchecked(date) from public, anon, authenticated;
grant execute on function public.close_game_day_unchecked(date) to service_role;
