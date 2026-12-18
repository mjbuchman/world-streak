import { describe, expect, it } from "vitest";
import { CYNIC_LINES, HERO } from "./cynic";
import { GAME_PITCH } from "./game";

// Emoji and pictographs, the way the share-text test finds them.
const EMOJI = /\p{Extended_Pictographic}/u;

describe("Cynic's lines (T283)", () => {
  it("has a line for each moment DESIGN.md gives him, a fresh day's (T296) and the missing and broken pages' (T319)", () => {
    expect(Object.keys(CYNIC_LINES).sort()).toEqual(
      ["broken", "closeCall", "deposit", "firstVisit", "freshDay", "notFound", "pageError", "playerFailed", "playerPassed", "stake", "survived"].sort(),
    );
  });

  it.each([...Object.entries(CYNIC_LINES), ...Object.entries(HERO)])("%s is short, plain text: no em dash, no emoji, under 140 characters", (_, line) => {
    expect(line.trim()).not.toBe("");
    expect(line).not.toContain(String.fromCharCode(0x2014));
    expect(line).not.toMatch(EMOJI);
    expect(line.length).toBeLessThan(140);
  });

  it("speaks to adults: no exclamation marks and no childish words", () => {
    for (const line of Object.values(CYNIC_LINES)) {
      expect(line).not.toContain("!");
      expect(line).not.toMatch(/\b(yay|woohoo|awesome|super|kiddo|buddy)\b/i);
    }
  });
});

describe("the one-sentence explanation", () => {
  it("is the design doc's sentence, with Cynic and the Vault", () => {
    expect(GAME_PITCH).toBe(
      "Play today's three games; win two to pass; if enough of the world passes, the streak survives and Cynic pays into the Vault.",
    );
  });
});
