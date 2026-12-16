import { describe, expect, it } from "vitest";
import { CYCLE_LENGTH_DAYS, FIRST_CYCLE_START } from "@/config/cycle";
import { cycleStartDate } from "./cycle";

describe("cycles (T286)", () => {
  it("are 60 days long from Jan 1, 2027", () => {
    expect(CYCLE_LENGTH_DAYS).toBe(60);
    expect(FIRST_CYCLE_START).toBe("2027-01-01");
  });

  it("start back to back: day 1 of cycle 1 is 2027-01-01, of cycle 2 2027-03-02", () => {
    expect(cycleStartDate(1)).toBe("2027-01-01");
    expect(cycleStartDate(2)).toBe("2027-03-02");
    expect(cycleStartDate(3)).toBe("2027-05-01");
  });

  it("has no cycle before the first", () => {
    for (const n of [0, -1, 1.5]) expect(() => cycleStartDate(n)).toThrow(/cycle number/);
  });
});
