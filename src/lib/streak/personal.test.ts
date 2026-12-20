import { describe, expect, it, vi } from "vitest";
import { CHALLENGE_TYPES } from "@/challenges/shared/types";
import { SCORE_SHOWN } from "@/config/challenges";
import { fakeSupabase, type FakeResult } from "@/lib/testing/fakeSupabase";
import { personalStats, readPersonalStats, type PersonalDay } from "./personal";

const stats = (days: PersonalDay[], today: string) => personalStats({ days, attempts: [], today });
const pass = (gameDate: string): PersonalDay => ({ gameDate, outcome: "passed" });
const fail = (gameDate: string): PersonalDay => ({ gameDate, outcome: "failed" });

describe("personalStats", () => {
  it("gives zeros and no rate with no days", () => {
    expect(stats([], "2027-01-04")).toEqual({ daysPlayed: 0, daysPassed: 0, passRate: null, currentStreak: 0, bestStreak: 0, games: [] });
  });

  it("counts days, the rate and both streaks", () => {
    const result = stats([pass("2027-01-01"), pass("2027-01-02"), fail("2027-01-03"), pass("2027-01-04")], "2027-01-04");
    expect(result).toMatchObject({ daysPlayed: 4, daysPassed: 3, passRate: 75, currentStreak: 1, bestStreak: 2 });
  });

  it("does not let today without an outcome break the current streak", () => {
    const days = [pass("2027-01-01"), pass("2027-01-02"), { gameDate: "2027-01-03", outcome: null }];
    expect(stats(days, "2027-01-03")).toMatchObject({ daysPlayed: 2, currentStreak: 2 });
    expect(stats(days.slice(0, 2), "2027-01-03").currentStreak).toBe(2);
  });

  it("breaks streaks on a failed today and on a gap day", () => {
    expect(stats([pass("2027-01-01"), fail("2027-01-02")], "2027-01-02").currentStreak).toBe(0);
    const gap = stats([pass("2027-01-01"), pass("2027-01-03"), pass("2027-01-04")], "2027-01-05");
    expect(gap).toMatchObject({ currentStreak: 2, bestStreak: 2 });
    expect(stats([pass("2027-01-01")], "2027-01-03").currentStreak).toBe(0);
  });

  it("runs streaks across a month and a year end", () => {
    const days = ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-31", "2027-02-01"].map(pass);
    expect(stats(days, "2027-02-01")).toMatchObject({ currentStreak: 2, bestStreak: 3 });
  });

  it("counts a date given twice once in the best streak", () => {
    expect(stats([pass("2027-01-01"), pass("2027-01-02"), pass("2027-01-02"), pass("2027-01-03")], "2027-01-03").bestStreak).toBe(3);
  });

  it("gives a best score exactly for the games whose score players see", () => {
    const attempts = CHALLENGE_TYPES.map((challenge) => ({ challenge, score: 3, passed: true }));
    for (const game of personalStats({ days: [], attempts, today: "2027-01-04" }).games) {
      expect(game.best, game.challenge).toBe(SCORE_SHOWN[game.challenge] ? 3 : null);
    }
  });

  it("keeps the best score per game, and none for a game whose score is hidden", () => {
    const attempts = [
      { challenge: "stacking" as const, score: 5, passed: false },
      { challenge: "stacking" as const, score: 9, passed: true },
      { challenge: "stacking" as const, score: 7, passed: true },
      { challenge: "flash-count" as const, score: 4, passed: true },
    ];
    expect(personalStats({ days: [], attempts, today: "2027-01-04" }).games).toEqual([
      { challenge: "stacking", played: 3, won: 2, best: 9 },
      { challenge: "flash-count", played: 1, won: 1, best: null },
    ]);
  });

  it("keeps the lowest score for a lower-is-better game", async () => {
    vi.resetModules();
    vi.doMock("@/challenges/registry", async (load) => {
      const real = await load<typeof import("@/challenges/registry")>();
      return { ...real, CHALLENGES: { ...real.CHALLENGES, stacking: { ...real.CHALLENGES.stacking, direction: "lower-better" } } };
    });
    const { personalStats: lowerStats } = await import("./personal");
    const attempts = [5, 2, 9].map((score) => ({ challenge: "stacking" as const, score, passed: true }));
    expect(lowerStats({ days: [], attempts, today: "2027-01-04" }).games[0]?.best).toBe(2);
    vi.doUnmock("@/challenges/registry");
  });
});

const DAYS: FakeResult = { data: [{ game_date: "2027-01-03", outcome: "passed" }, { game_date: "2027-01-04", outcome: null }], error: null };
const ATTEMPTS: FakeResult = {
  data: [
    { challenge_type: "echo-path", score: 6.5, passed: true },
    { challenge_type: "retired-game", score: 1, passed: true },
    { challenge_type: "echo-path", score: null, passed: null },
  ],
  error: null,
};

function fakeDb(answers: Partial<Record<"day_results" | "attempts", FakeResult>> = {}) {
  const all = { day_results: DAYS, attempts: ATTEMPTS, ...answers };
  return fakeSupabase((first) => all[first[1] as "day_results" | "attempts"]);
}

describe("readPersonalStats", () => {
  it("reads only the player's own rows and submitted attempts", async () => {
    const { db, queries } = fakeDb();
    const result = await readPersonalStats(db, "player-a", "2027-01-04");
    expect(result).toMatchObject({ daysPlayed: 1, currentStreak: 1, games: [{ challenge: "echo-path", played: 1, won: 1, best: 6.5 }] });
    expect(queries).toHaveLength(2);
    for (const query of queries) expect(query).toContainEqual(["eq", "user_id", "player-a"]);
    expect(queries.find((query) => query[0][1] === "attempts")).toContainEqual(["not", "submitted_at", "is", null]);
  });

  it.each(["day_results", "attempts"] as const)("throws when %s fails", async (table) => {
    const { db } = fakeDb({ [table]: { data: null, error: { message: "boom" } } });
    await expect(readPersonalStats(db, "player-a", "2027-01-04")).rejects.toThrow(/boom/);
  });

  it("throws on an unknown outcome", async () => {
    const { db } = fakeDb({ day_results: { data: [{ game_date: "2027-01-04", outcome: "maybe" }], error: null } });
    await expect(readPersonalStats(db, "player-a", "2027-01-04")).rejects.toThrow(/outcome/);
  });
});
