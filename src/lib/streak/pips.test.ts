import { describe, expect, it } from "vitest";
import { MAX_PIPS, pipsFor } from "./pips";

const past = (n: number) => Array<string>(n).fill("past");

describe("pipsFor", () => {
  it.each([
    [0, []],
    [1, ["latest"]],
    [2, ["past", "latest"]],
    [15, [...past(14), "latest"]],
    [16, ["+", ...past(13), "latest"]],
    [365, ["+", ...past(13), "latest"]],
  ])("a streak of %i gives %j", (current, expected) => {
    expect(pipsFor(current)).toEqual(expected);
  });

  it("for every streak from 0 to 1000: min(current, 15) pips, latest last, + only past 15, no tonight pip (T339)", () => {
    for (let current = 0; current <= 1000; current++) {
      const pips = pipsFor(current);
      expect(pips, `${current}`).toHaveLength(Math.min(current, MAX_PIPS));
      if (current > 0) expect(pips.at(-1), `${current}`).toBe("latest");
      expect(pips.includes("+"), `${current}`).toBe(current > MAX_PIPS);
      expect(pips.filter((pip) => pip === "+" || pip === "latest").length).toBe(Number(current > 0) + Number(current > MAX_PIPS));
    }
  });
});
