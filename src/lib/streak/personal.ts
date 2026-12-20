// The player's own stats for /me (T331). Their own record over every day they played, counted
// or not: it is not the meter. Read only for the cookie's player, and changes nothing.
import type { SupabaseClient } from "@supabase/supabase-js";
import { CHALLENGES, isChallengeType } from "@/challenges/registry";
import { CHALLENGE_TYPES, type ChallengeType } from "@/challenges/shared/types";
import { SCORE_SHOWN } from "@/config/challenges";
import { dbNumber } from "@/lib/db/numeric";
import { addDays } from "@/lib/gameDay";
import { passes } from "@/lib/scoring/pass";
import type { Database } from "@/lib/supabase/database.types";

export type PersonalDay = { gameDate: string; outcome: "passed" | "failed" | null };
export type PersonalAttempt = { challenge: ChallengeType; score: number; passed: boolean };
/** `best` is null for games whose score players never see; they get days won and played instead. */
export type GameStats = { challenge: ChallengeType; played: number; won: number; best: number | null };
export type PersonalStats = {
  daysPlayed: number;
  daysPassed: number;
  passRate: number | null;
  currentStreak: number;
  bestStreak: number;
  games: GameStats[];
};

/** Longest run of consecutive passed dates. */
function bestRun(passed: readonly string[]): number {
  let best = 0;
  let run = 0;
  let previous: string | null = null;
  for (const date of [...passed].sort()) {
    run = previous !== null && addDays(previous, 1) === date ? run + 1 : 1;
    best = Math.max(best, run);
    previous = date;
  }
  return best;
}

/** Passed dates counting back from today; today without an outcome yet does not break the run. */
function currentRun(outcomes: ReadonlyMap<string, PersonalDay["outcome"]>, today: string): number {
  let date = outcomes.get(today) == null ? addDays(today, -1) : today;
  let run = 0;
  while (outcomes.get(date) === "passed") {
    run += 1;
    date = addDays(date, -1);
  }
  return run;
}

function gameStats(attempts: readonly PersonalAttempt[]): GameStats[] {
  return CHALLENGE_TYPES.flatMap((challenge) => {
    const mine = attempts.filter((attempt) => attempt.challenge === challenge);
    if (mine.length === 0) return [];
    const { direction } = CHALLENGES[challenge];
    // `passes` is "at least as good as" in the game's direction, as the scoring uses it.
    const best = mine.map((attempt) => attempt.score).reduce((top, score) => (passes(score, top, direction) ? score : top));
    return [
      {
        challenge,
        played: mine.length,
        won: mine.filter((attempt) => attempt.passed).length,
        best: SCORE_SHOWN[challenge] ? best : null,
      },
    ];
  });
}

export function personalStats({ days, attempts, today }: { days: readonly PersonalDay[]; attempts: readonly PersonalAttempt[]; today: string }): PersonalStats {
  const decided = days.filter((day) => day.outcome !== null);
  const passed = decided.filter((day) => day.outcome === "passed").map((day) => day.gameDate);
  return {
    daysPlayed: decided.length,
    daysPassed: passed.length,
    passRate: decided.length === 0 ? null : Math.round((100 * passed.length) / decided.length),
    currentStreak: currentRun(new Map(days.map((day) => [day.gameDate, day.outcome])), today),
    bestStreak: bestRun(passed),
    games: gameStats(attempts),
  };
}

function dbDayOutcome(value: unknown): PersonalDay["outcome"] {
  if (value === null || value === "passed" || value === "failed") return value;
  throw new Error(`Expected a day outcome, got ${JSON.stringify(value)}`);
}

/** Reads only `playerId`'s own rows (service-role client), then computes their stats. */
export async function readPersonalStats(db: Pick<SupabaseClient<Database>, "from">, playerId: string, today: string): Promise<PersonalStats> {
  const [dayReply, attemptReply] = await Promise.all([
    db.from("day_results").select("game_date, outcome").eq("user_id", playerId),
    db.from("attempts").select("challenge_type, score, passed").eq("user_id", playerId).not("submitted_at", "is", null),
  ]);
  if (dayReply.error) throw new Error(`Your days lookup failed: ${dayReply.error.message}`);
  if (attemptReply.error) throw new Error(`Your games lookup failed: ${attemptReply.error.message}`);
  return personalStats({
    days: dayReply.data.map((row) => ({ gameDate: row.game_date, outcome: dbDayOutcome(row.outcome) })),
    attempts: attemptReply.data.flatMap((row) =>
      // A submitted attempt always has its score; a game this build does not know is left out.
      isChallengeType(row.challenge_type) && row.score !== null
        ? [{ challenge: row.challenge_type, score: dbNumber(row.score, "score"), passed: row.passed === true }]
        : [],
    ),
    today,
  });
}
