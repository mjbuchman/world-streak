import { describe, expect, it } from "vitest";
import { BANK_MS, WORDS } from "@/challenges/ink/engine";
import {
  CHALLENGE_NAMES,
  CHALLENGE_TAGLINES,
  ECHO_PATH_HOW_TO,
  FAIR_SPLIT_HOW_TO,
  FLASH_COUNT_HOW_TO,
  INK_HOW_TO,
  INNER_CLOCK_HOW_TO,
  practicePath,
  STACKING_HOW_TO,
} from "./challenges";

describe("challenge names (T201)", () => {
  it("shows the renamed games under their new names while the stored keys and routes stay", () => {
    expect(CHALLENGE_NAMES["echo-path"]).toBe("Trail Trace");
    expect(CHALLENGE_NAMES["fair-split"]).toBe("Clean Cut");
    expect(Object.keys(CHALLENGE_NAMES)).toEqual(["stacking", "inner-clock", "flash-count", "echo-path", "fair-split", "ink"]);
    expect(practicePath("echo-path")).toBe("/practice/echo-path");
    expect(practicePath("fair-split")).toBe("/practice/fair-split");
  });

  it("shows ink as Confusing Colors (T239)", () => {
    expect(CHALLENGE_NAMES.ink).toBe("Confusing Colors");
    expect(practicePath("ink")).toBe("/practice/ink");
  });

  it("states the engine's own word count and bank, so the text cannot drift from the rules", () => {
    expect(INK_HOW_TO).toContain(`${WORDS} colour words`);
    expect(INK_HOW_TO).toContain(`${(BANK_MS / 1000).toFixed(1)} s time bank`);
  });
});

describe("rules and taglines (T337)", () => {
  const rules = [STACKING_HOW_TO, INNER_CLOCK_HOW_TO, FLASH_COUNT_HOW_TO, ECHO_PATH_HOW_TO, FAIR_SPLIT_HOW_TO, INK_HOW_TO];

  it("keeps every how-to to the rules: short, and free of controls", () => {
    for (const rule of rules) {
      expect(rule.length).toBeLessThanOrEqual(170);
      expect(rule).not.toMatch(/\b(press|Start|tap|click|key|keys|Space|Enter|arrow|drag)\b/i);
    }
  });

  it("describes each game in its tagline rather than repeating the rules", () => {
    for (const tagline of Object.values(CHALLENGE_TAGLINES)) {
      expect(tagline.length).toBeLessThanOrEqual(60);
      expect(tagline).not.toMatch(/\b(bank|rounds?|survive)\b/i);
    }
  });
});
