import { describe, expect, it } from "vitest";
import { ladderAmount, type LadderStep } from "./vault";

// The default ladder from the M11 plan: $2 for days 1-9, $3 for 10-19, $4 for 20-39, $5 from 40.
const LADDER: LadderStep[] = [
  { fromStreakDay: 1, amountCents: 200 },
  { fromStreakDay: 10, amountCents: 300 },
  { fromStreakDay: 20, amountCents: 400 },
  { fromStreakDay: 40, amountCents: 500 },
];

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
