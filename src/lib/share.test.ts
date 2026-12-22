import { describe, expect, it } from "vitest";
import { CHALLENGE_NAMES } from "@/config/challenges";
import { CYNIC_LINES } from "@/config/cynic";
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
  it("survived comfortably: the game, date, result with wins, the world's bar, the streak in nights and the site (T341)", () => {
    expect(buildShareText({ ...base, meter: open(0.7) })).toBe(
      [
        "Cynic's World Streak · Nov 12, 2026",
        "✅❌✅ I passed, 2 of 3.",
        "🌍 🟩🟩🟩🟩🟩🟩🟩⬜⬜⬜ 70% passing, 60% needed",
        "🔥 World streak: 12 nights",
        "https://example.test",
      ].join("\n"),
    );
  });

  it("near the threshold: adds a plain call to play (T341)", () => {
    expect(buildShareText({ ...base, meter: open(0.63) })).toBe(
      [
        "Cynic's World Streak · Nov 12, 2026",
        "✅❌✅ I passed, 2 of 3.",
        "🌍 🟩🟩🟩🟩🟩🟩⬜⬜⬜⬜ 63% passing, 60% needed",
        "🔥 World streak: 12 nights",
        "🆘 Too close to call. Play before the deadline.",
        "https://example.test",
      ].join("\n"),
    );
  });

  it("player failed: the fail result with its wins (T341)", () => {
    expect(buildShareText({ ...base, passed: false, games: ["lost", "won", "lost"], meter: open(0.7) }).split("\n")[1]).toBe(
      "❌✅❌ I didn't make it, 1 of 3.",
    );
  });

  it("says 0 nights at streak 0", () => {
    expect(buildShareText({ ...base, streak: 0, meter: null })).toContain("🔥 World streak: 0 nights");
  });

  it("carries no Vault amount and no Cynic line (T341)", () => {
    const lines = [CYNIC_LINES.playerPassed, CYNIC_LINES.playerFailed, CYNIC_LINES.closeCall];
    for (const passed of [true, false]) {
      for (const meter of [open(0.7), open(0.63), null]) {
        const text = buildShareText({ ...base, passed, meter });
        expect(text).not.toMatch(/Vault|\$/);
        for (const line of lines) expect(text).not.toContain(line);
      }
    }
  });

  it("uses no em dashes and no emoji beyond the share glyphs", () => {
    for (const passed of [true, false]) {
      for (const meter of [open(0.7), open(0.63), null]) {
        const text = buildShareText({ ...base, passed, meter });
        expect(text).not.toContain(String.fromCharCode(0x2014));
        const glyphs = text.match(/\p{Extended_Pictographic}/gu) ?? [];
        for (const glyph of glyphs) expect(["✅", "❌", "⬜", "🔥", "🟩", "🟧", "🆘", "🙈", "🌍"]).toContain(glyph);
      }
    }
  });

  it.each([
    [["won", "won", "not-played"], "✅✅⬜ I passed, 2 of 3."],
    [["lost", "won", "lost"], "❌✅❌ I passed, 1 of 3."],
    [["lost", "lost", "not-played"], "❌❌⬜ I passed, 0 of 3."],
  ] as [ShareGame[], string][])("shows %j in game order: %s", (games, line) => {
    expect(buildShareText({ ...base, games, meter: null }).split("\n")[1]).toBe(line);
  });

  it("differs between a pass and a fail only in the result line", () => {
    const pass = buildShareText({ ...base, games: ["won", "won", "not-played"], meter: open(0.63) }).split("\n");
    const fail = buildShareText({ ...base, passed: false, games: ["lost", "lost", "not-played"], meter: open(0.63) }).split("\n");
    expect(fail.filter((line, i) => line !== pass[i])).toEqual(["❌❌⬜ I didn't make it, 0 of 3."]);
    expect(pass.length).toBe(fail.length);
  });

  it("calls a day of three wins a perfect day, and only that day", () => {
    expect(buildShareText({ ...base, games: ["won", "won", "won"], meter: null }).split("\n")[1]).toBe("✅✅✅ Perfect day, 3 of 3.");
    for (const games of [["won", "won", "not-played"], ["won", "won", "lost"], ["won", "lost", "won"]] as ShareGame[][]) {
      expect(buildShareText({ ...base, games, meter: null })).not.toContain("Perfect");
    }
  });

  it.each([0.63, 0.52, 0.649])("at %d passing with 0.6 needed, calls for help", (passRate) => {
    const lines = buildShareText({ ...base, meter: open(passRate) }).split("\n");
    expect(lines[2]).toBe(`🌍 ${meterBar(passRate, 0.6)} ${Math.round(passRate * 100)}% passing, 60% needed`);
    expect(lines[4]).toBe("🆘 Too close to call. Play before the deadline.");
  });

  it.each([0.65, 0.7])("at %d passing with 0.6 needed, does not call for help", (passRate) => {
    expect(buildShareText({ ...base, meter: open(passRate) })).not.toMatch(/🆘|deadline/);
  });

  it("shows no rate or bar while the meter is hidden", () => {
    const hidden: MeterBody = { gameDate: "2026-11-12", status: "hidden", threshold: 0.6, closesAt, streak };
    const text = buildShareText({ ...base, games: ["won", "won", "won"], meter: hidden });
    expect(text.split("\n")[2]).toBe("🙈 The meter is hidden tonight. Every play counts.");
    expect(text).not.toMatch(/%|🟩|🟧|⬜|🆘/);
  });

  it("leaves out the world's line when the meter has nothing to say yet, or could not be read", () => {
    for (const meter of [open(null), open(0.7, null), null]) {
      expect(buildShareText({ ...base, meter }).split("\n")).toEqual([
        "Cynic's World Streak · Nov 12, 2026",
        "✅❌✅ I passed, 2 of 3.",
        "🔥 World streak: 12 nights",
        "https://example.test",
      ]);
    }
  });

  it("leaves out the streak when it could not be read", () => {
    expect(buildShareText({ ...base, streak: null, meter: null })).not.toMatch(/World streak/);
  });

  it("says 1 night, not 1 nights", () => {
    const text = buildShareText({ ...base, streak: 1, meter: null });
    expect(text).toContain("🔥 World streak: 1 night");
    expect(text).not.toContain("1 nights");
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
