import { describe, expect, it } from "vitest";
import {
  cycleDaysLeft,
  type Donation,
  isVaultBody,
  ladderAmount,
  ladderRows,
  type LadderStep,
  vaultBody,
  vaultCacheSeconds,
  type VaultCycle,
  type VaultDeposit,
} from "./vault";

// The default ladder from the M11 plan: $2 for days 1-9, $3 for 10-19, $4 for 20-39, $5 from 40.
const LADDER: LadderStep[] = [
  { fromStreakDay: 1, amountCents: 200 },
  { fromStreakDay: 10, amountCents: 300 },
  { fromStreakDay: 20, amountCents: 400 },
  { fromStreakDay: 40, amountCents: 500 },
];

describe("cycleDaysLeft (T347)", () => {
  const cycle: VaultCycle = { number: 1, startDate: "2027-01-01", endDate: "2027-03-01", charityName: null };
  it.each([
    ["2027-01-04", 57],
    ["2027-02-28", 2],
    ["2027-03-01", 1],
    // Before the cycle starts: its whole length.
    ["2026-12-22", 60],
    ["2027-01-01", 60],
  ])("on %s, %i days left, today included", (gameDate, days) => {
    expect(cycleDaysLeft(cycle, gameDate)).toBe(days);
  });
});

describe("ladderAmount (T284)", () => {
  it.each([
    [1, 200],
    [9, 200],
    [10, 300],
    [19, 300],
    [20, 400],
    [39, 400],
    [40, 500],
    [365, 500],
  ])("streak day %i pays %i cents", (day, cents) => {
    expect(ladderAmount(LADDER, day)).toBe(cents);
  });

  it("does not depend on the order the steps come in", () => {
    expect(ladderAmount([...LADDER].reverse(), 15)).toBe(300);
  });

  it("refuses a ladder with no step for day 1", () => {
    expect(() => ladderAmount(LADDER.slice(1), 25)).toThrow(/day 1/);
  });

  it("refuses a streak day that is not a whole number from 1", () => {
    for (const day of [0, -1, 1.5, Number.NaN]) expect(() => ladderAmount(LADDER, day)).toThrow(/streak day/);
  });
});

const CYCLE: VaultCycle = { number: 1, startDate: "2027-01-01", endDate: "2027-03-01", charityName: null };
const DONATION: Donation = { cycleNumber: 1, charityName: "Food Bank", donatedOn: "2027-03-05", amountCents: 9_900, receiptUrl: null, note: null };
// Day 50 of cycle 1 (2027-02-19), late enough that no streak below 49 is capped by the cycle.
const DAY_50 = new Date("2027-02-19T12:00:00Z");
const body = (streak: number, now = DAY_50, cycle: VaultCycle | null = CYCLE, deposits: VaultDeposit[] = [], lastDonation: Donation | null = null) =>
  vaultBody({ now, ladder: LADDER, streak, cycle, deposits, lastDonation });

describe("vaultBody (T287)", () => {
  it("with no streak, stakes $2 tonight and points at the $3 step on day 10", () => {
    expect(body(0)).toMatchObject({ stakeCents: 200, nextStep: { streakDay: 10, amountCents: 300, inDays: 10 } });
  });

  it("at streak 8, stakes $2 with the next step 2 days away", () => {
    expect(body(8)).toMatchObject({ stakeCents: 200, nextStep: { streakDay: 10, inDays: 2 } });
  });

  it("at streak 9, stakes $3 (tonight is streak day 10)", () => {
    expect(body(9)).toMatchObject({ stakeCents: 300, nextStep: { streakDay: 20, amountCents: 400, inDays: 11 } });
  });

  it("stakes $4 at streak 38 and $5 from streak 39, the night streak day 40 is reached", () => {
    expect(body(38)).toMatchObject({ stakeCents: 400, nextStep: { streakDay: 40, amountCents: 500, inDays: 2 } });
    expect(body(39)).toMatchObject({ stakeCents: 500, nextStep: null });
  });

  it("has no next step at the top of the ladder", () => {
    expect(body(45)).toMatchObject({ stakeCents: 500, nextStep: null });
  });

  it("totals an empty cycle as $0", () => {
    expect(body(0)).toMatchObject({ cycle: CYCLE, totalCents: 0, deposits: [] });
  });

  it("totals the cycle's deposits and lists them newest first", () => {
    const deposits = [
      { gameDate: "2027-01-01", streakDay: 1, amountCents: 200 },
      { gameDate: "2027-01-03", streakDay: 1, amountCents: 200 },
      { gameDate: "2027-01-02", streakDay: 2, amountCents: 200 },
    ];
    const answer = body(2, DAY_50, CYCLE, deposits);
    expect(answer.totalCents).toBe(600);
    expect(answer.deposits.map((deposit) => deposit.gameDate)).toEqual(["2027-01-03", "2027-01-02", "2027-01-01"]);
  });

  it("on a cycle's first day, ignores the previous cycle's run (each cycle starts a fresh streak)", () => {
    const cycle2 = { number: 2, startDate: "2027-03-02", endDate: "2027-04-30", charityName: null };
    expect(body(60, new Date("2027-03-02T12:00:00Z"), cycle2)).toMatchObject({ stakeCents: 200, nextStep: { streakDay: 10, inDays: 10 } });
  });

  it("before the first cycle, has no cycle and stakes day 1", () => {
    expect(body(5, new Date("2026-12-20T12:00:00Z"), null)).toMatchObject({ cycle: null, totalCents: 0, stakeCents: 200, deposits: [] });
  });

  it("carries the game date and its deadline, when the reading goes out of date", () => {
    expect(body(0)).toMatchObject({ gameDate: "2027-02-19", closesAt: "2027-02-20T00:00:00.000Z" });
  });

  it("carries the cycle's charity and the last donation (T291)", () => {
    const cycle = { ...CYCLE, charityName: "Shelter" };
    expect(body(0, DAY_50, cycle, [], DONATION)).toMatchObject({ cycle, lastDonation: DONATION });
  });
});

describe("ladderRows (T289)", () => {
  it("lists the steps lowest first, each ending the day before the next, the top one open", () => {
    expect(ladderRows([...LADDER].reverse())).toEqual([
      { fromStreakDay: 1, toStreakDay: 9, amountCents: 200 },
      { fromStreakDay: 10, toStreakDay: 19, amountCents: 300 },
      { fromStreakDay: 20, toStreakDay: 39, amountCents: 400 },
      { fromStreakDay: 40, toStreakDay: null, amountCents: 500 },
    ]);
  });
});

describe("vaultCacheSeconds (T287)", () => {
  it("caches for 30 s, but never past the deadline (half the time left, for the stale grace)", () => {
    const answer = body(0);
    expect(vaultCacheSeconds(answer, DAY_50)).toBe(30);
    expect(vaultCacheSeconds(answer, new Date("2027-02-19T23:59:40Z"))).toBe(10);
    expect(vaultCacheSeconds(answer, new Date("2027-02-19T23:59:59.500Z"))).toBe(0);
  });
});

describe("isVaultBody (T287)", () => {
  it("accepts a body and rejects anything else", () => {
    const deposits = [{ gameDate: "2027-01-01", streakDay: 1, amountCents: 200 }];
    expect(isVaultBody(body(3, DAY_50, CYCLE, deposits))).toBe(true);
    expect(isVaultBody(body(45))).toBe(true);
    expect(isVaultBody(body(0, new Date("2026-12-20T12:00:00Z"), null))).toBe(true);
    expect(isVaultBody(body(0, DAY_50, { ...CYCLE, charityName: "Shelter" }, [], { ...DONATION, receiptUrl: "https://example.org/r", note: "Voted." }))).toBe(true);
    for (const bad of [
      null,
      "x",
      {},
      { ...body(0), totalCents: "0" },
      { ...body(0), deposits: [{ gameDate: 1 }] },
      { ...body(0), cycle: {} },
      { ...body(0), cycle: { ...CYCLE, charityName: 1 } },
      { ...body(0), lastDonation: { ...DONATION, amountCents: "9900" } },
      { ...body(0), lastDonation: undefined },
    ]) {
      expect(isVaultBody(bad)).toBe(false);
    }
  });
});
