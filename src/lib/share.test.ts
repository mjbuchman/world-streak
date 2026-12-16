import { describe, expect, it } from "vitest";
import { CHALLENGE_NAMES } from "@/config/challenges";
import type { MeterBody } from "./meter";
import { buildShareText, isPerfectDay, meterBar, type ShareGame } from "./share";

const closesAt = "2026-11-13T00:00:00.000Z";
const streak = { current: 12, best: 30 };
const open = (passRate: number | null, threshold: number | null = 0.6): MeterBody => ({
  gameDate: "2026-11-12",
  status: "open",
  passRate,
  completed: 1234,
  threshold,
  closesAt,
  streak,
});
const base = {
  passed: true,
  games: ["won", "lost", "won"] as ShareGame[],
  gameDate: "2026-11-12",
  streak: 12,
  vaultCents: 1250,
  siteUrl: "https://example.test",
};

describe("meterBar", () => {
  it.each([
    [0.7, 0.6, "🟩🟩🟩🟩🟩🟩🟩⬜⬜⬜"],
    [0.6, 0.6, "🟩🟩🟩🟩🟩🟩⬜⬜⬜⬜"],
    [0.52, 0.6, "🟧🟧🟧🟧🟧⬜⬜⬜⬜⬜"],
    [0.04, 0.6, "⬜⬜⬜⬜⬜⬜⬜⬜⬜⬜"],
    [1, 0.6, "🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩"],
  ])("at %s with %s needed: %s", (passRate, threshold, bar) => {
    expect(meterBar(passRate, threshold)).toBe(bar);
  });

  it("colours by the real comparison, not the rounded squares", () => {
    // 0.598 fills 6 squares, like the line itself, but is below it.
    expect(meterBar(0.598, 0.6)).toBe("🟧🟧🟧🟧🟧🟧⬜⬜⬜⬜");
  });
});

describe("isPerfectDay", () => {
  it.each([
    [["won", "won", "won"], true],
    [["won", "won", "not-played"], false],
    [["won", "won", "lost"], false],
    [["won", "won"], false],
    [[], false],
  ] as [ShareGame[], boolean][])("%j: %s", (games, perfect) => {
    expect(isPerfectDay(games)).toBe(perfect);
  });
});

describe("buildShareText", () => {
  it("survived comfortably: the game, date, outcome, squares, streak, Vault, meter, a Cynic line and the site (T302)", () => {
    expect(buildShareText({ ...base, meter: open(0.7) })).toBe(
      [
        "Cynic's World Streak · Nov 12, 2026",
        "I passed today.",
        "✅❌✅",
        "🔥 World streak: 12 days",
        "The Vault stands at $12.50.",
        "🟩🟩🟩🟩🟩🟩🟩⬜⬜⬜ 70% today, 60% needed",
        "You passed. One of you had to.",
        "https://example.test",
      ].join("\n"),
    );
  });

  it("near the threshold: a plain call for help in Cynic's voice instead of his usual line (T302)", () => {
    expect(buildShareText({ ...base, meter: open(0.63) })).toBe(
      [
        "Cynic's World Streak · Nov 12, 2026",
        "I passed today.",
        "✅❌✅",
        "🔥 World streak: 12 days",
        "The Vault stands at $12.50.",
        "🟩🟩🟩🟩🟩🟩⬜⬜⬜⬜ 63% today, 60% needed",
        "🆘 Close tonight. I can almost hear it snap. Play before the deadline if you want to prove me wrong.",
        "https://example.test",
      ].join("\n"),
    );
  });

  it("player failed: the fail line and Cynic's line for a failed day (T302)", () => {
    expect(buildShareText({ ...base, passed: false, games: ["lost", "won", "lost"], meter: open(0.7) })).toBe(
      [
        "Cynic's World Streak · Nov 12, 2026",
        "I didn't make it today.",
        "❌✅❌",
        "🔥 World streak: 12 days",
        "The Vault stands at $12.50.",
        "🟩🟩🟩🟩🟩🟩🟩⬜⬜⬜ 70% today, 60% needed",
        "Two losses. The world will have to manage without you today.",
        "https://example.test",
      ].join("\n"),
    );
  });

  it("streak 0: says 0 days and an empty Vault (T302)", () => {
    expect(buildShareText({ ...base, streak: 0, vaultCents: 0, meter: open(0.7) })).toBe(
      [
        "Cynic's World Streak · Nov 12, 2026",
        "I passed today.",
        "✅❌✅",
        "🔥 World streak: 0 days",
        "The Vault stands at $0.",
        "🟩🟩🟩🟩🟩🟩🟩⬜⬜⬜ 70% today, 60% needed",
        "You passed. One of you had to.",
        "https://example.test",
      ].join("\n"),
    );
  });

  it("leaves out the Vault when it could not be read", () => {
    expect(buildShareText({ ...base, vaultCents: null, meter: null })).not.toMatch(/Vault/);
  });

  it("uses no em dashes and no emoji beyond the existing share glyphs (T302)", () => {
    for (const passed of [true, false]) {
      for (const meter of [open(0.7), open(0.63), null]) {
        const text = buildShareText({ ...base, passed, meter });
        expect(text).not.toContain(String.fromCharCode(0x2014));
        const glyphs = text.match(/\p{Extended_Pictographic}/gu) ?? [];
        for (const glyph of glyphs) expect(["✅", "❌", "⬜", "⭐", "🔥", "🟩", "🟧", "🆘", "🙈"]).toContain(glyph);
      }
    }
  });

  it.each([
    [["won", "won", "not-played"], "✅✅⬜"],
    [["lost", "won", "lost"], "❌✅❌"],
    [["lost", "lost", "not-played"], "❌❌⬜"],
  ] as [ShareGame[], string][])("shows %j in game order as %s", (games, squares) => {
    expect(buildShareText({ ...base, games, meter: null }).split("\n")[2]).toBe(squares);
  });

  it("differs between a pass and a fail only in the outcome line and the squares", () => {
    const pass = buildShareText({ ...base, games: ["won", "won", "not-played"], meter: open(0.63) }).split("\n");
    const fail = buildShareText({ ...base, passed: false, games: ["lost", "lost", "not-played"], meter: open(0.63) }).split("\n");
    expect(fail.filter((line, i) => line !== pass[i])).toEqual(["I didn't make it today.", "❌❌⬜"]);
    expect(pass.length).toBe(fail.length);
  });

  it("adds a perfect-day line when all three games were won, and only then", () => {
    const lines = buildShareText({ ...base, games: ["won", "won", "won"], meter: null }).split("\n");
    expect(lines.slice(1, 4)).toEqual(["I passed today.", "✅✅✅", "⭐ Perfect day"]);
    for (const games of [["won", "won", "not-played"], ["won", "won", "lost"], ["won", "lost", "won"]] as ShareGame[][]) {
      expect(buildShareText({ ...base, games, meter: null })).not.toContain("Perfect");
    }
  });

  it.each([0.63, 0.52, 0.649])("at %d passing with 0.6 needed, calls for help", (passRate) => {
    const lines = buildShareText({ ...base, meter: open(passRate) }).split("\n");
    expect(lines[5]).toBe(`${meterBar(passRate, 0.6)} ${Math.round(passRate * 100)}% today, 60% needed`);
    expect(lines[6]).toMatch(/^🆘 Close tonight\./);
    expect(lines).not.toContain("You passed. One of you had to.");
  });

  it.each([0.65, 0.7])("at %d passing with 0.6 needed, does not call for help", (passRate) => {
    const text = buildShareText({ ...base, meter: open(passRate) });
    expect(text).not.toMatch(/🆘|Close tonight|deadline/);
    expect(text).toContain("You passed. One of you had to.");
  });

  it("shows no rate or bar while the meter is hidden", () => {
    const hidden: MeterBody = { gameDate: "2026-11-12", status: "hidden", threshold: 0.6, closesAt, streak };
    const text = buildShareText({ ...base, meter: hidden });
    expect(text.split("\n")[5]).toBe("🙈 The meter is hidden. Every attempt counts!");
    expect(text).not.toMatch(/%|🟩|🟧|⬜/);
  });

  it("leaves out the world's lines when the meter has nothing to say yet, or could not be read", () => {
    for (const meter of [open(null), open(0.7, null), null]) {
      expect(buildShareText({ ...base, meter }).split("\n")).toEqual([
        "Cynic's World Streak · Nov 12, 2026",
        "I passed today.",
        "✅❌✅",
        "🔥 World streak: 12 days",
        "The Vault stands at $12.50.",
        "You passed. One of you had to.",
        "https://example.test",
      ]);
    }
  });

  it("leaves out the streak when it could not be read", () => {
    expect(buildShareText({ ...base, streak: null, meter: null })).not.toMatch(/World streak/);
  });

  it("says 1 day, not 1 days", () => {
    expect(buildShareText({ ...base, streak: 1, meter: null })).toContain("🔥 World streak: 1 day");
    expect(buildShareText({ ...base, streak: 1, meter: null })).not.toContain("1 days");
  });

  it("never gives away the score, the target, the instance or the challenge (it takes none of them)", () => {
    const text = buildShareText({ ...base, meter: open(0.7) });
    // The inputs carry none of these, so the text cannot: check the words people would look for.
    expect(text).not.toMatch(/row|score|target|dots|seconds|level|round/i);
    for (const name of Object.values(CHALLENGE_NAMES)) expect(text).not.toContain(name);
    // @ts-expect-error -- a score is not something the card accepts.
    buildShareText({ ...base, meter: null, score: 7 });
  });
});
