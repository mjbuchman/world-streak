-- Anonymous players (T292). A player is whoever plays the scored day, identified by a server-issued
-- ID in a cookie (T293); accounts remain only for admins. Attempts, day results, entries and cheat
-- flags now point at players instead of profiles. Nothing is dropped: every profile becomes a
-- player with the same ID, so existing rows keep their owner.

create table public.players (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- As profiles.weight and profiles.flagged were (T46, T41): a manual weight and the cheat flag.
  weight numeric not null default 1 check (weight >= 0),
  flagged boolean not null default false
);
-- Server only: players are read and written through route handlers with the service role.
alter table public.players enable row level security;
revoke all on public.players from anon, authenticated;
grant select, insert, update, delete on public.players to service_role;

insert into public.players (id, created_at, weight, flagged)
  select id, created_at, weight, flagged from public.profiles;

-- Until accounts are hidden (T300), a profile is its own player: a new account gets one, an edit
-- to its weight, flag or age reaches it, and a deleted account takes its player (and, as before,
-- its attempts) with it.
create function public.mirror_profile_player() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    delete from public.players where id = old.id;
    return null;
  end if;
  insert into public.players (id, created_at, weight, flagged)
  values (new.id, new.created_at, new.weight, new.flagged)
  on conflict (id) do update
    set created_at = excluded.created_at, weight = excluded.weight, flagged = excluded.flagged;
  return null;
end;
$$;
revoke all on function public.mirror_profile_player() from public, anon, authenticated;
create trigger profiles_mirror_player
  after insert or update of created_at, weight, flagged or delete on public.profiles
  for each row execute function public.mirror_profile_player();

-- The owner columns keep their name (user_id) and now reference players.
alter table public.attempts drop constraint attempts_user_id_fkey,
  add constraint attempts_user_id_fkey foreign key (user_id) references public.players on delete cascade;
alter table public.day_results drop constraint day_results_user_id_fkey,
  add constraint day_results_user_id_fkey foreign key (user_id) references public.players on delete cascade;
alter table public.entries drop constraint entries_user_id_fkey,
  add constraint entries_user_id_fkey foreign key (user_id) references public.players on delete cascade;
alter table public.cheat_flags drop constraint cheat_flags_user_id_fkey,
  add constraint cheat_flags_user_id_fkey foreign key (user_id) references public.players on delete cascade;

-- Recorded per attempt (T294); null for attempts from before it.
alter table public.attempts add column ip_hash text;

-- stamp_attempt_weight as in T46, from the player.
create or replace function public.stamp_attempt_weight()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  s public.game_settings;
begin
  select * into s from public.game_settings;
  if not found then
    raise exception 'game_settings has no row';
  end if;
  select p.weight * case
           when now() - p.created_at >= make_interval(days => s.full_weight_after_days) then 1
           else s.new_account_weight
         end
    into new.counted_weight
    from public.players p
   where p.id = new.user_id;
  return new;
end;
$$;
revoke all on function public.stamp_attempt_weight() from public, anon, authenticated;

-- record_cheat_flags as in T41, flagging the player (and its account, while accounts exist).
create or replace function public.record_cheat_flags(p_attempt_id uuid, p_reasons text[]) returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  if cardinality(p_reasons) = 0 then
    return;
  end if;
  select user_id into v_user_id from public.attempts where id = p_attempt_id;
  if not found then
    raise exception 'no attempt %', p_attempt_id;
  end if;
  insert into public.cheat_flags (user_id, attempt_id, reason)
  select v_user_id, p_attempt_id, r from unnest(p_reasons) as r
  on conflict (attempt_id, reason) do nothing;
  update public.players set flagged = true where id = v_user_id;
  update public.profiles set flagged = true where id = v_user_id;
end;
$$;
revoke all on function public.record_cheat_flags(uuid, text[]) from public, anon, authenticated;
grant execute on function public.record_cheat_flags(uuid, text[]) to service_role;

-- admin_open_flags as in T124; a player without an account shows as "Player <first 8 of its ID>".
create or replace function public.admin_open_flags()
returns table (flag_id bigint, email text, reason text, created_at timestamptz, game_date date, score numeric)
language plpgsql
stable
-- Definer: flags and auth.users are closed to clients; the admin check below guards them.
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  return query
    select f.id, coalesce(u.email::text, 'Player ' || left(f.user_id::text, 8)), f.reason, f.created_at, a.game_date, a.score
      from public.cheat_flags f
      join public.attempts a on a.id = f.attempt_id
      left join auth.users u on u.id = f.user_id
     where f.status = 'open'
     order by f.created_at, f.id;
end;
$$;
revoke all on function public.admin_open_flags() from public, anon;
grant execute on function public.admin_open_flags() to authenticated;

-- review_cheat_flag as in T124, on the player (and its account, while accounts exist).
create or replace function public.review_cheat_flag(p_flag_id bigint, p_decision text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_flagged boolean;
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  if p_decision not in ('dismissed', 'confirmed') then
    raise exception 'unknown decision %', p_decision using errcode = '22023';
  end if;

  update public.cheat_flags set status = p_decision
   where id = p_flag_id and status = 'open'
  returning user_id into v_user_id;
  if not found then
    return 'not-found';
  end if;
  -- Locked, so two admins reviewing this player's flags at once see each other's decisions.
  perform 1 from public.players where id = v_user_id for update;
  v_flagged := exists (select 1 from public.cheat_flags where user_id = v_user_id and status in ('open', 'confirmed'));
  update public.players set flagged = v_flagged where id = v_user_id;
  update public.profiles set flagged = v_flagged where id = v_user_id;
  return p_decision;
end;
$$;
revoke all on function public.review_cheat_flag(bigint, text) from public, anon;
grant execute on function public.review_cheat_flag(bigint, text) to authenticated;

-- drawable_entries as in T41, by the player's flag.
create or replace view public.drawable_entries with (security_invoker = true) as
  select e.id, e.user_id, e.cycle_number, e.game_date
    from public.entries e
    join public.players p on p.id = e.user_id
   where not p.flagged;
revoke all on public.drawable_entries from anon, authenticated;
