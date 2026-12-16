-- Vault admin (T290, T291): an admin edits the ladder and records each cycle's charity and
-- donation, through admin-only functions. Clients keep read-only access to both tables.

-- Every ladder save, kept whole so a removed step is on record too (T290). Admins and the
-- service role only; there is no existing admin audit trail to add it to.
create table public.vault_ladder_changes (
  id bigint generated always as identity primary key,
  changed_at timestamptz not null default now(),
  changed_by uuid not null,
  steps jsonb not null
);
alter table public.vault_ladder_changes enable row level security;
revoke all on public.vault_ladder_changes from anon, authenticated;
grant select, insert, update, delete on public.vault_ladder_changes to service_role;

/**
 * Replaces the ladder with `p_steps`, a JSON array of {from_streak_day, amount_cents}. Steps not
 * listed are removed. Past deposits keep their amounts (they are final). Returns 'saved',
 * 'bad-step' (not whole numbers, a day below 1 or a negative amount), 'no-day-one' or
 * 'duplicate-day'.
 */
create function public.admin_save_vault_ladder(p_steps jsonb)
returns text
language plpgsql
volatile
-- Definer: clients only read the ladder; the admin check guards the write.
security definer
set search_path = ''
as $$
declare
  v_days integer[];
  v_amounts integer[];
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  if jsonb_typeof(p_steps) is distinct from 'array' or jsonb_array_length(p_steps) = 0 then
    return 'bad-step';
  end if;
  begin
    select array_agg((s ->> 'from_streak_day')::integer order by n), array_agg((s ->> 'amount_cents')::integer order by n)
      into v_days, v_amounts
      from jsonb_array_elements(p_steps) with ordinality as e(s, n);
  exception when invalid_text_representation or numeric_value_out_of_range then
    return 'bad-step';
  end;
  if array_position(v_days, null) is not null or array_position(v_amounts, null) is not null
     or exists (select 1 from unnest(v_days, v_amounts) as t(d, a) where d < 1 or a < 0) then
    return 'bad-step';
  end if;
  if not (1 = any (v_days)) then
    return 'no-day-one';
  end if;
  if (select count(distinct d) from unnest(v_days) as t(d)) <> cardinality(v_days) then
    return 'duplicate-day';
  end if;

  -- Two saves at once must not interleave their delete and insert.
  lock table public.vault_ladder in share row exclusive mode;
  delete from public.vault_ladder where not (from_streak_day = any (v_days));
  insert into public.vault_ladder (from_streak_day, amount_cents)
    select d, a from unnest(v_days, v_amounts) as t(d, a)
    on conflict (from_streak_day) do update set amount_cents = excluded.amount_cents;
  insert into public.vault_ladder_changes (changed_by, steps)
    select auth.uid(), jsonb_agg(jsonb_build_object('from_streak_day', d, 'amount_cents', a) order by d)
      from unnest(v_days, v_amounts) as t(d, a);
  return 'saved';
end;
$$;
revoke all on function public.admin_save_vault_ladder(jsonb) from public, anon;
grant execute on function public.admin_save_vault_ladder(jsonb) to authenticated;

-- What an admin types is bounded, and a receipt is always an https link (it is rendered as one).
alter table public.cycles
  add constraint cycles_charity_name_length check (char_length(charity_name) between 1 and 200),
  add constraint cycles_charity_note_length check (char_length(charity_note) between 1 and 1000),
  add constraint cycles_receipt_url_https check (receipt_url ~ '^https://\S+$');

/**
 * Sets cycle `p_cycle`'s charity and an optional note, any time before its donation is recorded.
 * Returns 'saved', 'missing-charity', 'too-long', 'unknown-cycle' or 'already-donated'.
 */
create function public.admin_set_cycle_charity(p_cycle integer, p_charity_name text, p_note text)
returns text
language plpgsql
volatile
-- Definer: clients cannot update cycles; the admin check guards it.
security definer
set search_path = ''
as $$
declare
  v_name text := nullif(btrim(p_charity_name), '');
  v_note text := nullif(btrim(p_note), '');
  v_cycle public.cycles;
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  if v_name is null then
    return 'missing-charity';
  end if;
  if char_length(v_name) > 200 or char_length(v_note) > 1000 then
    return 'too-long';
  end if;
  select * into v_cycle from public.cycles where number = p_cycle for update;
  if not found then
    return 'unknown-cycle';
  end if;
  if v_cycle.donated_on is not null then
    return 'already-donated';
  end if;
  update public.cycles set charity_name = v_name, charity_note = v_note where number = p_cycle;
  return 'saved';
end;
$$;
revoke all on function public.admin_set_cycle_charity(integer, text, text) from public, anon;
grant execute on function public.admin_set_cycle_charity(integer, text, text) to authenticated;

/**
 * Records cycle `p_cycle`'s donation once: the date, the amount (null means the cycle's Vault
 * total) and the receipt link. Only after the cycle has ended and its charity is set; after that
 * the donation never changes. Returns 'recorded', 'unknown-cycle', 'already-donated',
 * 'not-ended', 'no-charity', 'bad-amount', 'bad-date' (not after the cycle's end, or in the
 * future) or 'bad-receipt' (not an https link).
 */
create function public.admin_record_donation(p_cycle integer, p_donated_on date, p_donation_cents integer, p_receipt_url text)
returns text
language plpgsql
volatile
-- Definer: clients cannot update cycles; the admin check guards it.
security definer
set search_path = ''
as $$
declare
  v_cycle public.cycles;
  v_today date := public.game_date_at(now());
  v_cents integer;
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  -- Locked, so two admins recording at once cannot both write.
  select * into v_cycle from public.cycles where number = p_cycle for update;
  if not found then
    return 'unknown-cycle';
  end if;
  if v_cycle.donated_on is not null then
    return 'already-donated';
  end if;
  if v_cycle.end_date >= v_today then
    return 'not-ended';
  end if;
  if v_cycle.charity_name is null then
    return 'no-charity';
  end if;
  v_cents := coalesce(
    p_donation_cents,
    (select coalesce(sum(amount_cents), 0)::integer from public.vault_deposits where cycle_number = p_cycle)
  );
  if v_cents < 0 then
    return 'bad-amount';
  end if;
  if p_donated_on is null or p_donated_on <= v_cycle.end_date or p_donated_on > v_today then
    return 'bad-date';
  end if;
  if p_receipt_url is null or p_receipt_url !~ '^https://\S+$' then
    return 'bad-receipt';
  end if;
  update public.cycles
     set donated_on = p_donated_on, donation_cents = v_cents, receipt_url = p_receipt_url
   where number = p_cycle;
  return 'recorded';
end;
$$;
revoke all on function public.admin_record_donation(integer, date, integer, text) from public, anon;
grant execute on function public.admin_record_donation(integer, date, integer, text) to authenticated;
