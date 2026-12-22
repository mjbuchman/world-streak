// The spoiler-free share text (T32, T341). Client-safe: the result screen builds it in the browser.
import { GAMES_PER_DAY } from "@/config/attempts";
import { GAME_NAME } from "@/config/game";
import { NEAR_THRESHOLD_MARGIN } from "@/config/share";
import { dayLabel as dateLabel } from "@/lib/dates";
import type { MeterBody } from "@/lib/meter";

/** How one of the day's games went, as the share text shows it. */
export type ShareGame = "won" | "lost" | "not-played";

export type ShareInput = {
  passed: boolean;
  /** The day's games in lineup order. */
  games: ShareGame[];
  gameDate: string;
  /** The world streak (current run), or null if it could not be read. */
  streak: number | null;
  /** Today's meter reading, or null if it could not be read. */
  meter: MeterBody | null;
  siteUrl: string;
};

const percent = (fraction: number) => `${Math.round(fraction * 100)}%`;

const BAR_SQUARES = 10;

/**
 * The meter as 10 emoji squares: filled to the pass rate, green at or above the line and orange
 * below it (by the real comparison, so a rate just under the line is orange however it rounds).
 */
export function meterBar(passRate: number, threshold: number): string {
  const filled = Math.round(passRate * BAR_SQUARES);
  const fill = passRate >= threshold ? "🟩" : "🟧";
  return fill.repeat(filled) + "⬜".repeat(BAR_SQUARES - filled);
}

/** Near the line, a plain call to play (T341). */
export const CALL_FOR_HELP = "🆘 Too close to call. Play before the deadline.";

/** Whether the world's pass rate is near (or under) the line; false while unknown or hidden. */
function isNearTheLine(meter: MeterBody | null): boolean {
  if (!meter || meter.status === "hidden" || meter.passRate === null || meter.threshold === null) return false;
  return meter.passRate < meter.threshold + NEAR_THRESHOLD_MARGIN;
}

/** How the world is doing; none if unknown. */
function worldLine(meter: MeterBody | null): string | null {
  if (!meter) return null;
  if (meter.status === "hidden") return "🙈 The meter is hidden tonight. Every play counts.";
  const { passRate, threshold } = meter;
  if (passRate === null || threshold === null) return null;
  return `🌍 ${meterBar(passRate, threshold)} ${percent(passRate)} passing, ${percent(threshold)} needed`;
}

const SQUARES: Record<ShareGame, string> = { won: "✅", lost: "❌", "not-played": "⬜" };

/** Every game of the day won (T159): derived from the games, never stored or counted. */
export function isPerfectDay(games: ShareGame[]): boolean {
  return games.length === GAMES_PER_DAY && games.every((game) => game === "won");
}

/** The squares, then the day's result and its wins out of three, on one line. */
function resultLine(passed: boolean, games: ShareGame[]): string {
  const squares = games.map((game) => SQUARES[game]).join("");
  const wins = `${games.filter((game) => game === "won").length} of ${GAMES_PER_DAY}`;
  if (isPerfectDay(games)) return `${squares} Perfect day, ${wins}.`;
  return `${squares} ${passed ? "I passed" : "I didn't make it"}, ${wins}.`;
}

/**
 * What a player shares after their decided day: the result with a square per game, never a
 * score, a target or a game's name, so nobody is spoiled (it is not given them). A pass and a
 * fail differ only in the result line (design principle 3).
 */
export function buildShareText({ passed, games, gameDate, streak, meter, siteUrl }: ShareInput): string {
  const lines = [
    `${GAME_NAME} · ${dateLabel(gameDate)}`,
    resultLine(passed, games),
    worldLine(meter),
    streak === null ? null : `🔥 World streak: ${streak} ${streak === 1 ? "night" : "nights"}`,
    isNearTheLine(meter) ? CALL_FOR_HELP : null,
    siteUrl,
  ];
  return lines.filter((line): line is string => line !== null).join("\n");
}
