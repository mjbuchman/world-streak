// How a player did against tonight's crowd, one game at a time (T327). The counts come from
// `crowd_percentile` (T326), which reads the player's own stored score; no score or other
// player's row ever reaches this code.
import type { SupabaseClient } from "@supabase/supabase-js";
import { CHALLENGE_NAMES } from "@/config/challenges";
import { MIN_PERCENTILE_SAMPLE } from "@/config/crowd";
import type { ChallengeType } from "@/challenges/shared/types";
import type { Database } from "@/lib/supabase/database.types";

export type CrowdCounts = { sample: number; below: number };
export type CrowdPercentile = { challenge: ChallengeType; percentile: number };

/** The share of the other counted players who scored strictly lower, rounded down; null while the crowd is too small. */
export function percentileOf({ sample, below }: CrowdCounts): number | null {
  if (sample < MIN_PERCENTILE_SAMPLE) return null;
  return Math.floor((100 * below) / (sample - 1));
}

/** The results-page line; while the day is open the crowd is still growing, so it says "so far". */
export function crowdLine(percentile: number, challenge: ChallengeType, dayOpen: boolean): string {
  const game = CHALLENGE_NAMES[challenge];
  const players = dayOpen ? "tonight's players so far" : "tonight's players";
  if (percentile === 0) return `Nobody scored lower at ${game}. Cynic notes it.`;
  if (percentile === 100) return `You beat all of ${players} at ${game}.`;
  return `You beat ${percentile}% of ${players} at ${game}.`;
}

/** The player's percentile at each game of the day that has one, in the order given. Needs the service-role client. */
export async function readCrowdPercentiles(
  db: Pick<SupabaseClient<Database>, "rpc">,
  playerId: string,
  gameDate: string,
  games: readonly ChallengeType[],
): Promise<CrowdPercentile[]> {
  const rows = await Promise.all(
    games.map(async (challenge) => {
      const { data, error } = await db.rpc("crowd_percentile", { p_user: playerId, p_date: gameDate, p_challenge: challenge });
      if (error) throw new Error(`Crowd percentile failed: ${error.message}`);
      const row = data[0];
      const percentile = row ? percentileOf(row) : null;
      return percentile === null ? null : { challenge, percentile };
    }),
  );
  return rows.filter((row) => row !== null);
}
