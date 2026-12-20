-- How a player's score at one game of one day compares with tonight's crowd (T326). Only counts
-- come back, never another player's row or score: the crowd size, how many did worse (by the
-- game's direction) and how many others tied. The crowd is the submitted, scored attempts
-- at that game and day of players whose day counts (day_results.counted, so flagged and
-- over-limit days are left out, as for the meter). The player's own score is read from their
-- attempt, never passed in. No row when the player has no such attempt or their day does not count.

create index attempts_game_date_challenge_idx on public.attempts (game_date, challenge_type);

create function public.crowd_percentile(p_user uuid, p_date date, p_challenge text)
returns table (sample integer, below integer, equal integer)
language sql
stable
-- Definer: it reads every player's attempt; only the counts leave the function.
security definer
set search_path = ''
as $$
  with crowd as (
    select a.user_id, a.score
      from public.attempts a
      join public.day_results r on r.user_id = a.user_id and r.game_date = a.game_date
     where a.game_date = p_date
       and a.challenge_type = p_challenge
       and a.submitted_at is not null
       and a.score is not null
       and r.counted
  ),
  mine as (select score from crowd where user_id = p_user),
  -- "Below" means worse: a lower score at a higher-better game, a higher one at a lower-better one.
  higher as (select t.direction = 'higher-better' as better from public.challenge_types t where t.type = p_challenge)
  select count(*)::integer,
         (count(*) filter (where case when h.better then c.score < m.score else c.score > m.score end))::integer,
         (count(*) filter (where c.score = m.score and c.user_id <> p_user))::integer
    from crowd c cross join mine m cross join higher h
  group by m.score;
$$;
revoke all on function public.crowd_percentile(uuid, date, text) from public, anon, authenticated;
grant execute on function public.crowd_percentile(uuid, date, text) to service_role;
