// The admin's daily crowd stats (T357): aggregates only, for the owner's daily video. No player id
// or per-player row leaves this file. Server only: pass the service-role client, and only after
// requireAdminPage has said yes.
import type { SupabaseClient } from "@supabase/supabase-js";
import { CHALLENGE_TYPES, type ChallengeType } from "@/challenges/shared/types";
import { dbNumber } from "@/lib/db/numeric";
import { dataOrThrow, dbOneOf } from "@/lib/db/rows";
import { addDays, deadlineFor, HOUR_MS } from "@/lib/gameDay";
import type { Database } from "@/lib/supabase/database.types";

export type Direction = "higher-better" | "lower-better";
export type StatsGame = { position: number; challengeType: ChallengeType; passTarget: number; direction: Direction };
export type StatsAttempt = {
  userId: string;
  position: number;
  passed: boolean | null;
  score: number | null;
  startedAt: string;
  submittedAt: string | null;
  overLimit: boolean;
};
export type StatsResult = { userId: string; wins: number; outcome: "passed" | "failed" | null };
export type StatsInput = {
  gameDate: string;
  threshold: number;
  outcome: "survived" | "broken" | null;
  finalPassRate: number | null;
  games: StatsGame[];
  attempts: StatsAttempt[];
  results: StatsResult[];
  newPlayers: number;
  previousPlayers: number;
};

export type Spread = { min: number; p10: number; median: number; mean: number; p90: number; max: number };

export type GameStats = StatsGame & {
  started: number;
  finished: number;
  quit: number;
  passed: number;
  passRate: number | null;
  scores: Spread | null;
  nearMisses: number;
  scrapedThrough: number;
  seconds: Spread | null;
  fastestPassSeconds: number | null;
};

export type DayStats = {
  gameDate: string;
  threshold: number;
  outcome: "survived" | "broken" | null;
  finalPassRate: number | null;
  players: number;
  newPlayers: number;
  previousPlayers: number;
  decided: number;
  passedDay: number;
  failedDay: number;
  dayPassRate: number | null;
  /** Players by games won, index = wins. */
  winsSpread: number[];
  /** Players by games started, index = games. */
  gamesSpread: number[];
  comebacks: number;
  collapses: number;
  overLimit: number;
  /** Starts by UTC hour, index = hour. */
  startsByHour: number[];
  finalHourPlayers: number;
  games: GameStats[];
};

/** A score within this share of the pass target counts as a near miss (failed) or a scrape (passed). */
export const NEAR_SHARE = 0.1;

const ratio = (part: number, whole: number) => (whole === 0 ? null : part / whole);

/** Nearest-rank percentile of an ascending list. */
const rank = (sorted: number[], p: number) => sorted[Math.max(0, Math.ceil(p * sorted.length) - 1)];

export function spread(values: number[]): Spread | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mean = sorted.reduce((sum, v) => sum + v, 0) / sorted.length;
  return { min: sorted[0], p10: rank(sorted, 0.1), median: rank(sorted, 0.5), mean, p90: rank(sorted, 0.9), max: sorted[sorted.length - 1] };
}

/** Whether `score` sits within NEAR_SHARE of the target, on either side. */
function nearTarget(score: number, game: StatsGame): boolean {
  return Math.abs(score - game.passTarget) <= NEAR_SHARE * Math.abs(game.passTarget);
}

const secondsOf = (a: StatsAttempt) => (a.submittedAt === null ? null : (Date.parse(a.submittedAt) - Date.parse(a.startedAt)) / 1000);

function gameStats(game: StatsGame, attempts: StatsAttempt[]): GameStats {
  const mine = attempts.filter((a) => a.position === game.position);
  const finished = mine.filter((a) => a.submittedAt !== null);
  const passed = finished.filter((a) => a.passed === true);
  const scored = finished.filter((a): a is StatsAttempt & { score: number } => a.score !== null);
  const passSeconds = passed.map(secondsOf).filter((s) => s !== null);
  return {
    ...game,
    started: mine.length,
    finished: finished.length,
    quit: mine.length - finished.length,
    passed: passed.length,
    passRate: ratio(passed.length, finished.length),
    scores: spread(scored.map((a) => a.score)),
    nearMisses: scored.filter((a) => a.passed !== true && nearTarget(a.score, game)).length,
    scrapedThrough: scored.filter((a) => a.passed === true && nearTarget(a.score, game)).length,
    seconds: spread(finished.map(secondsOf).filter((s) => s !== null)),
    fastestPassSeconds: passSeconds.length === 0 ? null : Math.min(...passSeconds),
  };
}

/** Counts of `values` by value, from 0 up to `top`. */
const tally = (values: number[], top: number) => Array.from({ length: top + 1 }, (_, n) => values.filter((v) => v === n).length);

export function dayStats(input: StatsInput): DayStats {
  const { attempts, results, games } = input;
  const byPlayer = new Map<string, StatsAttempt[]>();
  for (const a of attempts) byPlayer.set(a.userId, [...(byPlayer.get(a.userId) ?? []), a]);
  const firstGame = new Map(attempts.filter((a) => a.position === 1).map((a) => [a.userId, a.passed === true]));
  const finalHourFrom = deadlineFor(input.gameDate).getTime() - HOUR_MS;

  const passedDay = results.filter((r) => r.outcome === "passed").length;
  const failedDay = results.filter((r) => r.outcome === "failed").length;
  const startsByHour = Array.from({ length: 24 }, () => 0);
  for (const a of attempts) startsByHour[new Date(a.startedAt).getUTCHours()] += 1;

  return {
    gameDate: input.gameDate,
    threshold: input.threshold,
    outcome: input.outcome,
    finalPassRate: input.finalPassRate,
    players: byPlayer.size,
    newPlayers: input.newPlayers,
    previousPlayers: input.previousPlayers,
    decided: passedDay + failedDay,
    passedDay,
    failedDay,
    dayPassRate: ratio(passedDay, passedDay + failedDay),
    winsSpread: tally(
      results.map((r) => r.wins),
      games.length,
    ),
    gamesSpread: tally(
      [...byPlayer.values()].map((mine) => mine.length),
      games.length,
    ),
    comebacks: results.filter((r) => r.outcome === "passed" && firstGame.get(r.userId) === false).length,
    collapses: results.filter((r) => r.outcome === "failed" && firstGame.get(r.userId) === true).length,
    overLimit: attempts.filter((a) => a.overLimit).length,
    startsByHour,
    finalHourPlayers: [...byPlayer.values()].filter((mine) => Math.min(...mine.map((a) => Date.parse(a.startedAt))) >= finalHourFrom).length,
    games: games.map((game) => gameStats(game, attempts)),
  };
}

const percentText = (fraction: number) => `${Math.round(fraction * 100)}%`;

/** Ready-to-say lines for the video, the most telling first; only lines the day's numbers support. */
export function talkingPoints(stats: DayStats, names: Record<ChallengeType, string>): string[] {
  const lines: string[] = [];
  const rated = stats.games.filter((g): g is GameStats & { passRate: number } => g.passRate !== null);
  if (rated.length > 1) {
    const hardest = rated.reduce((a, b) => (b.passRate < a.passRate ? b : a));
    const easiest = rated.reduce((a, b) => (b.passRate > a.passRate ? b : a));
    lines.push(`Hardest game: ${names[hardest.challengeType]}, only ${percentText(hardest.passRate)} passed.`);
    if (easiest !== hardest) lines.push(`Easiest game: ${names[easiest.challengeType]}, ${percentText(easiest.passRate)} passed.`);
  }
  const near = stats.games.reduce((sum, g) => sum + g.nearMisses, 0);
  if (near > 0) lines.push(`${near} ${near === 1 ? "run" : "runs"} failed within ${percentText(NEAR_SHARE)} of the target.`);
  const perfect = stats.winsSpread[stats.games.length] ?? 0;
  if (stats.games.length > 0 && perfect > 0) lines.push(`${perfect} ${perfect === 1 ? "player" : "players"} won all ${stats.games.length} games.`);
  const shutOut = stats.winsSpread[0];
  if (stats.decided > 0 && shutOut > 0) lines.push(`${shutOut} ${shutOut === 1 ? "player" : "players"} won nothing at all.`);
  if (stats.comebacks > 0) lines.push(`${stats.comebacks} lost the first game and still passed the night.`);
  if (stats.collapses > 0) lines.push(`${stats.collapses} won the first game and still failed the night.`);
  const busiest = Math.max(...stats.startsByHour);
  if (busiest > 0) lines.push(`Busiest hour: ${String(stats.startsByHour.indexOf(busiest)).padStart(2, "0")}:00 UTC, ${busiest} game starts.`);
  if (stats.finalHourPlayers > 0) lines.push(`${stats.finalHourPlayers} showed up in the final hour.`);
  if (stats.previousPlayers > 0 && stats.players > 0) {
    const change = (stats.players - stats.previousPlayers) / stats.previousPlayers;
    lines.push(`${stats.players} players, ${change >= 0 ? "up" : "down"} ${percentText(Math.abs(change))} on the night before.`);
  }
  return lines;
}

type Db = Pick<SupabaseClient<Database>, "from">;

/** PostgREST returns at most this many rows a request, so longer lists are read in pages. */
export const PAGE_ROWS = 1000;

type PageReply<T> = { data: T[]; error: null } | { data: null; error: { message: string } };

async function allRows<T>(page: (from: number, to: number) => PromiseLike<PageReply<T>>, label: string): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_ROWS) {
    const data = dataOrThrow(await page(from, from + PAGE_ROWS - 1), label);
    rows.push(...data);
    if (data.length < PAGE_ROWS) return rows;
  }
}

function countOf(reply: { count: number | null; error: { message: string } | null }, label: string): number {
  if (reply.error) throw new Error(`${label} failed: ${reply.error.message}`);
  return reply.count ?? 0;
}

/** The crowd's stats for `gameDate`, or null when no such game day exists. */
export async function readDayStats(db: Db, gameDate: string): Promise<DayStats | null> {
  const dayReply = await db
    .from("game_days")
    .select("survival_threshold, outcome, final_pass_rate, game_day_games(position, challenge_type, pass_target)")
    .eq("game_date", gameDate)
    .maybeSingle();
  const day = dataOrThrow(dayReply, "Stats day lookup");
  if (day === null) return null;

  // The same 24 hours that game date covers (gameDateAt), so "new players" matches the attempts' day.
  const dayStart = new Date(deadlineFor(gameDate).getTime() - 24 * HOUR_MS).toISOString();
  const [directions, attempts, results, newPlayers, previousPlayers] = await Promise.all([
    db.from("challenge_types").select("type, direction"),
    allRows(
      (from, to) =>
        db
          .from("attempts")
          .select("user_id, position, passed, score, started_at, submitted_at, over_limit")
          .eq("game_date", gameDate)
          .order("id")
          .range(from, to),
      "Stats attempts lookup",
    ),
    allRows(
      (from, to) => db.from("day_results").select("user_id, wins, outcome").eq("game_date", gameDate).order("user_id").range(from, to),
      "Stats results lookup",
    ),
    db.from("players").select("id", { count: "exact", head: true }).gte("created_at", dayStart).lt("created_at", deadlineFor(gameDate).toISOString()),
    db.from("day_results").select("user_id", { count: "exact", head: true }).eq("game_date", addDays(gameDate, -1)),
  ]);
  const direction = new Map(dataOrThrow(directions, "Stats directions lookup").map((row) => [row.type, row.direction]));

  return dayStats({
    gameDate,
    threshold: dbNumber(day.survival_threshold, "survival_threshold"),
    outcome: dbOneOf(day.outcome, ["survived", "broken", null], "a day outcome"),
    finalPassRate: day.final_pass_rate === null ? null : dbNumber(day.final_pass_rate, "final_pass_rate"),
    games: day.game_day_games
      .map((game) => ({
        position: game.position,
        challengeType: dbOneOf(game.challenge_type, CHALLENGE_TYPES, "a challenge type"),
        passTarget: dbNumber(game.pass_target, "pass_target"),
        direction: dbOneOf(direction.get(game.challenge_type), ["higher-better", "lower-better"], "a score direction"),
      }))
      .sort((a, b) => a.position - b.position),
    attempts: attempts.map((a) => ({
      userId: a.user_id,
      position: a.position,
      passed: a.passed,
      score: a.score === null ? null : dbNumber(a.score, "score"),
      startedAt: a.started_at,
      submittedAt: a.submitted_at,
      overLimit: a.over_limit,
    })),
    results: results.map((r) => ({ userId: r.user_id, wins: r.wins, outcome: dbOneOf(r.outcome, ["passed", "failed", null], "a day result") })),
    newPlayers: countOf(newPlayers, "Stats new players count"),
    previousPlayers: countOf(previousPlayers, "Stats previous day count"),
  });
}
