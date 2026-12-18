import { describe, expect, it } from "vitest";
import { MAX_PIPS, pipsFor } from "./pips";

const past = (n: number) => Array<string>(n).fill("past");

describe("pipsFor", () => {
  it.each([
    [0, ["tonight"]],
    [1, ["latest", "tonight"]],
    [2, ["past", "latest", "tonight"]],
    [14, [...past(13), "latest", "tonight"]],
    [15, ["+", ...past(12), "latest", "tonight"]],
    [100, ["+", ...past(12), "latest", "tonight"]],
    [365, ["+", ...past(12), "latest", "tonight"]],
  ])("a streak of %i gives %j", (current, expected) => {
    expect(pipsFor(current)).toEqual(expected);
  });

  it("for every streak from 0 to 1000: min(current, 14) + 1 pips, tonight last, latest before it, + only past 14", () => {
    for (let current = 0; current <= 1000; current++) {
      const pips = pipsFor(current);
      expect(pips, `${current}`).toHaveLength(Math.min(current, 14) + 1);
      expect(pips.length).toBeLessThanOrEqual(MAX_PIPS);
      expect(pips.at(-1)).toBe("tonight");
      if (current > 0) expect(pips.at(-2), `${current}`).toBe("latest");
      expect(pips.includes("+"), `${current}`).toBe(current > 14);
      expect(pips.filter((pip) => pip === "+" || pip === "tonight" || pip === "latest").length).toBe(1 + Number(current > 0) + Number(current > 14));
    }
  });
});
