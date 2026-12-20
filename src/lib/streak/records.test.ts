import { describe, expect, it } from "vitest";
import { fakeSupabase, type FakeResult } from "@/lib/testing/fakeSupabase";
import { computeRecords, readRecords, type RecordDay } from "./records";

const day = (gameDate: string, over: Partial<RecordDay> = {}): RecordDay => ({ gameDate, outcome: "survived", finalPassRate: 0.7, threshold: 0.6, players: 10, ...over });
const EMPTY = { runs: [], deposits: [], days: [] };

describe("computeRecords", () => {
  it("gives every record as null with no data", () => {
    expect(computeRecords(EMPTY)).toEqual({ longestStreak: null, biggestVault: null, totalDepositedCents: null, busiestNight: null, hardestSurvived: null });
  });

  it("picks the longer of two closed runs, as ended", () => {
    const runs = [
      { startDate: "2027-01-01", length: 3, endDate: "2027-01-03" },
      { startDate: "2027-01-05", length: 7, endDate: "2027-01-11" },
    ];
    expect(computeRecords({ ...EMPTY, runs }).longestStreak).toEqual({ nights: 7, startDate: "2027-01-05", running: false });
  });

  it("picks an open run longer than every closed one, as still running", () => {
    const runs = [
      { startDate: "2027-01-20", length: 9, endDate: null },
      { startDate: "2027-01-01", length: 7, endDate: "2027-01-07" },
    ];
    expect(computeRecords({ ...EMPTY, runs }).longestStreak).toEqual({ nights: 9, startDate: "2027-01-20", running: true });
  });

  it("keeps the earlier run on a tie", () => {
    const runs = [
      { startDate: "2027-02-01", length: 4, endDate: null },
      { startDate: "2027-01-01", length: 4, endDate: "2027-01-04" },
    ];
    expect(computeRecords({ ...EMPTY, runs }).longestStreak?.startDate).toBe("2027-01-01");
  });

  it("sums deposits per cycle for the biggest Vault and the total", () => {
    const deposits = [
      { cycleNumber: 1, amountCents: 200 },
      { cycleNumber: 2, amountCents: 300 },
      { cycleNumber: 1, amountCents: 200 },
      { cycleNumber: 2, amountCents: 50 },
    ];
    const records = computeRecords({ ...EMPTY, deposits });
    expect(records.biggestVault).toEqual({ cycleNumber: 1, amountCents: 400 });
    expect(records.totalDepositedCents).toBe(750);
  });

  it("names the busiest night, the earlier date on a tie, and skips nights nobody played", () => {
    const days = [day("2027-01-03", { players: 40 }), day("2027-01-02", { players: 40 }), day("2027-01-01", { players: 12 })];
    expect(computeRecords({ ...EMPTY, days }).busiestNight).toEqual({ gameDate: "2027-01-02", players: 40 });
    expect(computeRecords({ ...EMPTY, days: [day("2027-01-01", { players: 0, finalPassRate: null, outcome: "broken" })] }).busiestNight).toBeNull();
  });

  it("names the hardest night survived, ignoring a broken day with a lower rate", () => {
    const days = [
      day("2027-01-01", { finalPassRate: 0.8 }),
      day("2027-01-02", { finalPassRate: 0.61, threshold: 0.6 }),
      day("2027-01-03", { outcome: "broken", finalPassRate: 0.3 }),
      day("2027-01-04", { outcome: "broken", finalPassRate: null }),
    ];
    expect(computeRecords({ ...EMPTY, days }).hardestSurvived).toEqual({ gameDate: "2027-01-02", passRate: 0.61, threshold: 0.6 });
  });

  it("keeps the earlier night when two survived at the same rate", () => {
    const days = [day("2027-01-05", { finalPassRate: 0.65 }), day("2027-01-04", { finalPassRate: 0.65 })];
    expect(computeRecords({ ...EMPTY, days }).hardestSurvived?.gameDate).toBe("2027-01-04");
  });
});

const RUNS: FakeResult = { data: [{ start_date: "2027-01-01", length: 2, end_date: null }], error: null };
const DEPOSITS: FakeResult = { data: [{ cycle_number: 1, amount_cents: 200 }], error: null };
const DAYS: FakeResult = {
  data: [
    { game_date: "2027-01-01", outcome: "survived", final_pass_rate: 0.65, survival_threshold: 0.6 },
    { game_date: "2027-01-02", outcome: "survived", final_pass_rate: 0.9, survival_threshold: 0.6 },
  ],
  error: null,
};
const COUNTERS: FakeResult = { data: [{ game_date: "2027-01-02", completed_days: 31 }, { game_date: "2027-01-03", completed_days: 99 }], error: null };
type Table = "streak_runs" | "vault_deposits" | "game_days" | "game_day_counters";

function fakeDb(answers: Partial<Record<Table, FakeResult>> = {}) {
  const all = { streak_runs: RUNS, vault_deposits: DEPOSITS, game_days: DAYS, game_day_counters: COUNTERS, ...answers };
  return fakeSupabase((first) => all[first[1] as Table]);
}

describe("readRecords", () => {
  it("reads closed days only and joins each day's counted players", async () => {
    const { db, queries } = fakeDb();
    expect(await readRecords(db)).toEqual({
      longestStreak: { nights: 2, startDate: "2027-01-01", running: true },
      biggestVault: { cycleNumber: 1, amountCents: 200 },
      totalDepositedCents: 200,
      // The open day 2027-01-03 has counters but is not a closed day.
      busiestNight: { gameDate: "2027-01-02", players: 31 },
      hardestSurvived: { gameDate: "2027-01-01", passRate: 0.65, threshold: 0.6 },
    });
    const days = queries.find((query) => query[0][1] === "game_days");
    expect(days).toContainEqual(["not", "closed_at", "is", null]);
  });

  it.each(["streak_runs", "vault_deposits", "game_days", "game_day_counters"] as const)("throws when %s fails", async (table) => {
    const { db } = fakeDb({ [table]: { data: null, error: { message: "boom" } } });
    await expect(readRecords(db)).rejects.toThrow(/boom/);
  });

  it("throws on an unknown outcome", async () => {
    const { db } = fakeDb({ game_days: { data: [{ game_date: "2027-01-01", outcome: "maybe", final_pass_rate: null, survival_threshold: 0.6 }], error: null } });
    await expect(readRecords(db)).rejects.toThrow(/outcome/);
  });
});
