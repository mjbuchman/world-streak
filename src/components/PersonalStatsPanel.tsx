import { FigurePanel, type RecordRow } from "@/components/RecordsPanel";
import type { ChallengeType } from "@/challenges/shared/types";
import { CHALLENGE_NAMES } from "@/config/challenges";
import type { GameStats, PersonalStats } from "@/lib/streak/personal";
import { streakUnit } from "@/lib/streak/streak";

/** A shown best score as players read it; only the Tower and Trail Trace show theirs (T225). */
const BEST_LABEL: Partial<Record<ChallengeType, (score: number) => string>> = {
  stacking: (score) => `Row ${score}`,
  "echo-path": (score) => `${score} ${score === 1 ? "tile" : "tiles"}`,
};

const nights = (n: number) => `${n} ${streakUnit(n, "night")}`;

/** The player's nights: played, passed, and their own streaks (T332). */
export function nightRows({ daysPlayed, daysPassed, passRate, currentStreak, bestStreak }: PersonalStats): RecordRow[] {
  return [
    { label: "Nights played", figure: String(daysPlayed), caption: `${daysPassed} passed${passRate === null ? "" : `, ${passRate}%`}.` },
    { label: "Your streak", figure: nights(currentStreak), caption: currentStreak > 0 ? "Still running." : "Pass tonight to start one." },
    { label: "Your best streak", figure: nights(bestStreak), caption: "" },
  ];
}

/** One row per game played: the best score where players see it, otherwise the games won. */
export function gameRows(games: readonly GameStats[]): RecordRow[] {
  return games.map(({ challenge, played, won, best }) => {
    const label = BEST_LABEL[challenge];
    return best !== null && label
      ? { label: CHALLENGE_NAMES[challenge], figure: label(best), caption: `Your best. Won ${won} of ${played}.` }
      : { label: CHALLENGE_NAMES[challenge], figure: `${won} of ${played}`, caption: "Won." };
  });
}

export function PersonalStatsPanel({ stats }: { stats: PersonalStats }) {
  return (
    <>
      <FigurePanel id="nights-heading" heading="Your nights" rows={nightRows(stats)} />
      {stats.games.length > 0 && <FigurePanel id="games-heading" heading="Your games" rows={gameRows(stats.games)} />}
    </>
  );
}
