import { describe, expect, it } from "vitest";
import { dayStats, PAGE_ROWS, readDayStats, spread, talkingPoints, type StatsAttempt, type StatsInput } from "./adminStats";
import { fakeSupabase } from "./testing/fakeSupabase";

// Game date 2026-12-20 closes at the deadline hour on Dec 21 (UTC), so its final hour starts one hour before.
const DEADLINE = new Date("2026-12-21T00:00:00Z");
const at = (hour: number, minute = 0) => new Date(Date.UTC(2026, 11, 20, hour, minute)).toISOString();

const attempt = (userId: string, position: number, passed: boolean | null, score: number | null, startedAt: string, seconds: number | null): StatsAttempt => ({
  userId,
  position,
  passed,
  score,
  startedAt,
  submittedAt: seconds === null ? null : new Date(Date.parse(startedAt) + seconds * 1000).toISOString(),
  overLimit: false,
});

const base: StatsInput = {
  gameDate: "2026-12-20",
  threshold: 0.6,
  outcome: "survived",
  finalPassRate: 0.66,
  games: [
    { position: 1, challengeType: "stacking", passTarget: 10, direction: "higher-better" },
    { position: 2, challengeType: "ink", passTarget: 100, direction: "lower-better" },
  ],
  attempts: [],
  results: [],
  newPlayers: 0,
  previousPlayers: 0,
};

describe("spread", () => {
  it("is null for no values, and gives nearest-rank percentiles and the mean", () => {
    expect(spread([])).toBeNull();
    expect(spread([5, 1, 3, 2, 4, 6, 7, 8, 9, 10])).toEqual({ min: 1, p10: 1, median: 5, mean: 5.5, p90: 9, max: 10 });
    expect(spread([7])).toEqual({ min: 7, p10: 7, median: 7, mean: 7, p90: 7, max: 7 });
  });
});

describe("dayStats", () => {
  it("is all zeros and nulls for a day nobody played", () => {
    const stats = dayStats(base);
    expect(stats).toMatchObject({ players: 0, decided: 0, dayPassRate: null, winsSpread: [0, 0, 0], gamesSpread: [0, 0, 0], finalHourPlayers: 0 });
    expect(stats.games[0]).toMatchObject({ started: 0, passRate: null, scores: null, seconds: null, fastestPassSeconds: null });
  });

  it("counts players, day results, wins, comebacks, collapses, quits and near misses", () => {
    const stats = dayStats({
      ...base,
      newPlayers: 2,
      previousPlayers: 5,
      attempts: [
        attempt("a", 1, true, 12, at(1), 30),
        attempt("a", 2, true, 95, at(1, 5), 60),
        attempt("b", 1, false, 9.5, at(3), 40),
        attempt("b", 2, true, 105, at(3, 5), 20),
        attempt("c", 1, true, 10.5, at(23, 10), 50),
        attempt("c", 2, false, 150, at(23, 20), 70),
        attempt("d", 1, null, null, at(23, 30), null),
        { ...attempt("e", 1, false, 2, at(3, 30), 10), overLimit: true },
      ],
      results: [
        { userId: "a", wins: 2, outcome: "passed" },
        { userId: "b", wins: 1, outcome: "passed" },
        { userId: "c", wins: 1, outcome: "failed" },
        { userId: "d", wins: 0, outcome: null },
        { userId: "e", wins: 0, outcome: "failed" },
      ],
    });
    expect(stats).toMatchObject({
      players: 5,
      newPlayers: 2,
      previousPlayers: 5,
      decided: 4,
      passedDay: 2,
      failedDay: 2,
      dayPassRate: 0.5,
      winsSpread: [2, 2, 1],
      gamesSpread: [0, 2, 3],
      comebacks: 1,
      collapses: 1,
      overLimit: 1,
      finalHourPlayers: 2,
    });
    expect(stats.startsByHour[1]).toBe(2);
    expect(stats.startsByHour[3]).toBe(3);
    expect(stats.startsByHour[23]).toBe(3);
    expect(stats.startsByHour.reduce((sum, n) => sum + n, 0)).toBe(8);

    const [tower, ink] = stats.games;
    // Within 10% of 10: 9.5 failed (near miss) and 10.5 passed (scraped); 12 and 2 are not near.
    expect(tower).toMatchObject({ started: 5, finished: 4, quit: 1, passed: 2, passRate: 0.5, nearMisses: 1, scrapedThrough: 1, fastestPassSeconds: 30 });
    expect(tower.scores).toMatchObject({ min: 2, max: 12, median: 9.5 });
    expect(tower.seconds).toMatchObject({ min: 10, max: 50 });
    // Within 10% of 100: 95 and 105 passed (scraped); 150 failed but is not near.
    expect(ink).toMatchObject({ started: 3, finished: 3, passed: 2, nearMisses: 0, scrapedThrough: 2, fastestPassSeconds: 20 });
  });

  it("counts a player's final-hour start from their first game only", () => {
    const stats = dayStats({
      ...base,
      attempts: [attempt("a", 1, true, 12, at(22, 0), 30), attempt("a", 2, true, 90, new Date(DEADLINE.getTime() - 60_000).toISOString(), 30)],
    });
    expect(stats.finalHourPlayers).toBe(0);
  });
});

describe("talkingPoints", () => {
  const names = { stacking: "Tower", ink: "Colors" } as Parameters<typeof talkingPoints>[1];

  it("says nothing about a day nobody played", () => {
    expect(talkingPoints(dayStats(base), names)).toEqual([]);
  });

  it("names the hardest and easiest games, near misses, wins, turnarounds, the busiest hour and the change", () => {
    const stats = dayStats({
      ...base,
      previousPlayers: 5,
      attempts: [
        attempt("d", 2, true, 90, at(21), 30),
        attempt("a", 1, false, 9.5, at(20), 30),
        attempt("a", 2, true, 90, at(20, 5), 30),
        attempt("b", 1, true, 11, at(20, 10), 30),
        attempt("b", 2, true, 90, at(23, 30), 30),
        attempt("c", 1, true, 11, at(23, 40), 30),
        attempt("c", 2, false, 200, at(23, 50), 30),
      ],
      results: [
        { userId: "a", wins: 1, outcome: "passed" },
        { userId: "b", wins: 2, outcome: "passed" },
        { userId: "c", wins: 1, outcome: "failed" },
      ],
    });
    expect(talkingPoints(stats, names)).toEqual([
      "Hardest game: Tower, only 67% passed.",
      "Easiest game: Colors, 75% passed.",
      "1 run failed within 10% of the target.",
      "1 player won all 2 games.",
      "1 lost the first game and still passed the night.",
      "1 won the first game and still failed the night.",
      "Busiest hour: 20:00 UTC, 3 game starts.",
      "1 showed up in the final hour.",
      "4 players, down 20% on the night before.",
    ]);
  });
});

describe("readDayStats", () => {
  const day = { data: { survival_threshold: "0.6", outcome: null, final_pass_rate: null, game_day_games: [{ position: 1, challenge_type: "stacking", pass_target: "10" }] }, error: null };
  const directions = { data: [{ type: "stacking", direction: "higher-better" }], error: null };
  const row = (n: number) => ({ user_id: `u${n}`, position: 1, passed: true, score: "11", started_at: at(2), submitted_at: at(2, 1), over_limit: false });

  it("is null when the game day does not exist", async () => {
    const { db } = fakeSupabase([{ data: null, error: null }]);
    expect(await readDayStats(db, "2026-12-20")).toBeNull();
  });

  it("reads every page of attempts and counts new and previous-day players", async () => {
    // Attempts come in a full page, then a short one; the day's results list comes before yesterday's head count.
    const attemptPages = [Array.from({ length: PAGE_ROWS }, (_, n) => row(n)), [row(PAGE_ROWS)]];
    const resultReplies = [
      { data: [{ user_id: "u0", wins: 1, outcome: "passed" }], error: null },
      { data: null, error: null, count: 9 },
    ];
    const { db, queries } = fakeSupabase((first) => {
      const table = first[1];
      if (table === "game_days") return day;
      if (table === "challenge_types") return directions;
      if (table === "players") return { data: null, error: null, count: 4 };
      if (table === "attempts") return { data: attemptPages.shift(), error: null };
      return resultReplies.shift();
    });
    const stats = await readDayStats(db, "2026-12-20");
    expect(stats).toMatchObject({ players: PAGE_ROWS + 1, newPlayers: 4, previousPlayers: 9, passedDay: 1, threshold: 0.6 });
    expect(stats!.games[0]).toMatchObject({ challengeType: "stacking", passTarget: 10, direction: "higher-better", passed: PAGE_ROWS + 1 });
    const ranges = queries.filter((q) => q[0][1] === "attempts").map((q) => q.find((call) => call[0] === "range"));
    expect(ranges).toEqual([
      ["range", 0, PAGE_ROWS - 1],
      ["range", PAGE_ROWS, 2 * PAGE_ROWS - 1],
    ]);
    const yesterday = queries.find((q) => q[0][1] === "day_results" && q.some((call) => call[0] === "eq" && call[2] === "2026-12-19"));
    expect(yesterday).toBeDefined();
  });

  it("throws when a lookup fails", async () => {
    const { db } = fakeSupabase([{ data: null, error: { message: "down" } }]);
    await expect(readDayStats(db, "2026-12-20")).rejects.toThrow("Stats day lookup failed: down");
  });
});
