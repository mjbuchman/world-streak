// The spoiler-free share text (T32). Client-safe: the result screen builds it in the browser.
import { GAMES_PER_DAY } from "@/config/attempts";
import { CYNIC_LINES } from "@/config/cynic";
import { GAME_NAME } from "@/config/game";
import { NEAR_THRESHOLD_MARGIN } from "@/config/share";
import { dayLabel as dateLabel } from "@/lib/dates";
import type { MeterBody } from "@/lib/meter";
import { dollars } from "@/lib/prize";

/** How one of the day's games went, as the share text shows it. */
export type ShareGame = "won" | "lost" | "not-played";

export type ShareInput = {
  passed: boolean;
  /** The day's games in lineup order. */
  games: ShareGame[];
  gameDate: string;
  /** The world streak (current run), or null if it could not be read. */
  streak: number | null;
  /** What the Vault stands at, in cents, or null if it could not be read (T302). */
  vaultCents: number | null;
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

/** Near the line, Cynic's close-call line becomes a plain call for help (T302). */
export const CALL_FOR_HELP = `🆘 ${CYNIC_LINES.closeCall} Play before the deadline if you want to prove me wrong.`;

/** Whether the world's pass rate is near (or under) the line; false while unknown or hidden. */
function isNearTheLine(meter: MeterBody | null): boolean {
  if (!meter || meter.status === "hidden" || meter.passRate === null || meter.threshold === null) return false;
  return meter.passRate < meter.threshold + NEAR_THRESHOLD_MARGIN;
}

/** How the world is doing; none if unknown. */
function worldLine(meter: MeterBody | null): string | null {
  if (!meter) return null;
  if (meter.status === "hidden") return "🙈 The meter is hidden. Every attempt counts!";
  const { passRate, threshold } = meter;
  if (passRate === null || threshold === null) return null;
  return `${meterBar(passRate, threshold)} ${percent(passRate)} today, ${percent(threshold)} needed`;
}

const SQUARES: Record<ShareGame, string> = { won: "✅", lost: "❌", "not-played": "⬜" };

/** Every game of the day won (T159): derived from the games, never stored or counted. */
export function isPerfectDay(games: ShareGame[]): boolean {
  return games.length === GAMES_PER_DAY && games.every((game) => game === "won");
}

/**
 * What a player shares after their decided day: the outcome and a square per game, never a
 * score, a target or a game's name, so nobody is spoiled (it is not given them). Near the line a
 * pass and a fail differ only in the outcome line and the squares (design principle 3); otherwise
 * Cynic's line for the player's day closes it (T302).
 */
export function buildShareText({ passed, games, gameDate, streak, vaultCents, meter, siteUrl }: ShareInput): string {
  const lines = [
    `${GAME_NAME} · ${dateLabel(gameDate)}`,
    passed ? "I passed today." : "I didn't make it today.",
    games.map((game) => SQUARES[game]).join(""),
    isPerfectDay(games) ? "⭐ Perfect day" : null,
    streak === null ? null : `🔥 World streak: ${streak} ${streak === 1 ? "day" : "days"}`,
    vaultCents === null ? null : `The Vault stands at ${dollars(vaultCents)}.`,
    worldLine(meter),
    isNearTheLine(meter) ? CALL_FOR_HELP : passed ? CYNIC_LINES.playerPassed : CYNIC_LINES.playerFailed,
    siteUrl,
  ];
  return lines.filter((line): line is string => line !== null).join("\n");
}
