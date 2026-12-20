import { readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  readPlayerId: vi.fn<() => string | null>(),
  todaysDay: vi.fn(),
  readCrowdPercentiles: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
  adminClient: { admin: true },
}));

vi.mock("next/headers", () => ({ cookies: async () => ({}) }));
vi.mock("@/lib/player", () => ({ readPlayerId: m.readPlayerId }));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => m.adminClient }));
vi.mock("@/lib/attempts/today", () => ({ todaysDay: m.todaysDay }));
vi.mock("next/navigation", () => ({ redirect: m.redirect }));
vi.mock("@/lib/crowd", async (actual) => ({ ...(await actual<typeof import("@/lib/crowd")>()), readCrowdPercentiles: m.readCrowdPercentiles }));
// Stand-ins that show what they were given; the meter and share card fetch on their own.
vi.mock("@/components/Meter", () => ({ Meter: () => <section data-meter /> }));
vi.mock("@/components/ShareCard", () => ({
  ShareCard: ({ passed, games }: { passed: boolean; games: string[] }) => <section data-share={String(passed)} data-games={games.join(",")} />,
}));
vi.mock("@/components/AdSlot", () => ({ AdSlot: ({ name }: { name: string }) => <div data-ad-slot={name} /> }));

import { CYNIC_LINES } from "@/config/cynic";
import ResultsPage from "./page";

const render = async () => renderToStaticMarkup(await ResultsPage());
const lineup = [
  { position: 1, challengeType: "stacking", passTarget: 10 },
  { position: 2, challengeType: "flash-count", passTarget: 5 },
  { position: 3, challengeType: "inner-clock", passTarget: 4 },
];
const passedDay = {
  gameDate: "2026-11-08",
  games: [
    { ...lineup[0], status: "won", score: 12 },
    { ...lineup[1], status: "won", score: 6 },
    { ...lineup[2], status: "not-started" },
  ],
  wins: 2,
  losses: 0,
  outcome: "passed",
  nextPosition: 3,
};
const failedDay = {
  ...passedDay,
  games: [
    { ...lineup[0], status: "lost", score: 3 },
    { ...lineup[1], status: "in-progress" },
    { ...lineup[2], status: "won", score: 4.7 },
  ],
  wins: 1,
  losses: 2,
  outcome: "failed",
  nextPosition: null,
};

/** The text of each game row, in order. */
const rows = (html: string) =>
  [...html.matchAll(/<li[^>]*data-status="([^"]+)"[^>]*>(.*?)<\/li>/g)].map(([, status, inner]) => ({
    status,
    text: inner.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim(),
  }));

beforeEach(() => {
  vi.clearAllMocks();
  m.readPlayerId.mockReturnValue("player-1");
  m.todaysDay.mockResolvedValue(passedDay);
  m.readCrowdPercentiles.mockResolvedValue([]);
});

describe("ResultsPage", () => {
  it("sends a visitor with no player cookie to /play, with no sign-in and no day lookup (T296)", async () => {
    m.readPlayerId.mockReturnValue(null);
    await expect(ResultsPage()).rejects.toThrow(/^NEXT_REDIRECT \/play$/);
    expect(m.todaysDay).not.toHaveBeenCalled();
  });

  it("sends a player whose day is not decided yet back to /play", async () => {
    m.todaysDay.mockResolvedValueOnce({ ...passedDay, wins: 1, outcome: null });
    await expect(ResultsPage()).rejects.toThrow(/^NEXT_REDIRECT \/play$/);
    expect(m.todaysDay).toHaveBeenCalledWith(m.adminClient, "player-1", expect.any(Date));
  });

  it("shows a passed day's verdict and each game in order with its score, target and status", async () => {
    const html = await render();
    // The bank games show rounds survived, never their fractional score (T225).
    expect(html).not.toMatch(/You scored \d+(\.\d+)? rounds/);
    expect(html).toContain("You passed today: two wins");
    expect(rows(html)).toEqual([
      { status: "won", text: "Game 1: Teetering Tower Won You reached row 12. Today's target was row 10." },
      { status: "won", text: "Game 2: Swift Sum Won You got through 5 of 5 rounds. Today's target was all 5." },
      { status: "not-started", text: "Game 3: Second Sense Not played Today's target was all 4." },
    ]);
    // The remaining game is still offered.
    expect(html).toContain('href="/play"');
  });

  it("shows a failed day, with a game left unfinished as lost, and no game left to play", async () => {
    m.todaysDay.mockResolvedValueOnce(failedDay);
    const html = await render();
    expect(html).toContain("Not today: two losses");
    expect(html).toContain("1 win, 2 losses.");
    expect(rows(html).map((row) => row.text)).toEqual([
      "Game 1: Teetering Tower Lost You reached row 3. Today's target was row 10.",
      "Game 2: Swift Sum Lost Left before finishing. Today's target was all 5.",
      "Game 3: Second Sense Won You got through 4 of 4 rounds. Today's target was all 4.",
    ]);
    expect(html).not.toContain('href="/play"');
  });

  it.each([
    [passedDay, CYNIC_LINES.playerPassed, CYNIC_LINES.playerFailed],
    [failedDay, CYNIC_LINES.playerFailed, CYNIC_LINES.playerPassed],
  ])("adds Cynic's remark on the player's day under the verdict (T283)", async (day, said, notSaid) => {
    m.todaysDay.mockResolvedValueOnce(day);
    const html = (await render()).replace(/&#x27;/g, "'");
    expect(html).toContain(said);
    expect(html).not.toContain(notSaid);
    expect(html.indexOf(said)).toBeGreaterThan(html.indexOf("<h2"));
  });

  it("calls a day with all three games won a perfect day, and shares it", async () => {
    const games = passedDay.games.map((game) => ({ ...game, status: "won", score: 9 }));
    m.todaysDay.mockResolvedValueOnce({ ...passedDay, games, wins: 3, nextPosition: null });
    const html = await render();
    expect(html).toContain("Perfect day: all three games won");
    expect(html).toContain('data-games="won,won,won"');
  });

  it.each([passedDay, failedDay])("does not call a day perfect without three wins", async (day) => {
    m.todaysDay.mockResolvedValueOnce(day);
    expect(await render()).not.toContain("Perfect day");
  });

  it.each([
    [passedDay, "passed"],
    [failedDay, "failed"],
  ])("marks the verdict heading with the day's outcome for the cream or red treatment, beside its words (T316)", async (day, outcome) => {
    m.todaysDay.mockResolvedValueOnce(day);
    expect(await render()).toMatch(new RegExp(`<h2 class="[^"]*verdict[^"]*" data-outcome="${outcome}">`));
  });

  it("styles the verdict as a slab poster heading, cream for a pass and red for a fail, and numbers the games like tonight's orders (T316)", () => {
    const css = readFileSync(path.join(import.meta.dirname, "../play.module.css"), "utf8");
    const rule = (selector: string) => css.match(new RegExp(`(?:^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "";
    expect(rule(".verdict")).toContain("font-family: var(--fs-font-poster);");
    expect(rule('.verdict[data-outcome="passed"]')).toContain("color: var(--fs-color-cream);");
    // Blackout red is for large text only (24 px and up).
    expect(rule(".verdict")).toContain("font-size: 24px;");
    expect(rule('.verdict[data-outcome="failed"]')).toContain("color: var(--fs-color-red);");
    expect(rule(".games")).toContain("counter-reset: game;");
    expect(rule(".game::before")).toMatch(/content: counter\(game\);[\s\S]*font-family: var\(--fs-font-poster\);[\s\S]*font-size: 24px;[\s\S]*color: var\(--fs-color-red\);/);
    expect(rule(".game")).toContain("border-bottom: 1px solid var(--fs-color-border-soft);");
  });

  it("keeps each row's \"Game N:\" for screen readers while the red numeral stands in for it on screen (T316)", async () => {
    const html = await render();
    expect(html).toMatch(/<span class="[^"]*gameName[^"]*"><span class="visually-hidden">Game 1: <\/span>Teetering Tower<\/span>/);
  });

  it.each([
    [passedDay, "true", "won,won,not-played"],
    [failedDay, "false", "lost,lost,won"],
  ])("offers the share card for the day's outcome, then the meter, then the ad slot below everything", async (day, passed, games) => {
    m.todaysDay.mockResolvedValueOnce(day);
    const html = await render();
    expect(html).toContain(`data-share="${passed}" data-games="${games}"`);
    const [verdict, share, meter, ad] = ["<h2", "data-share", "data-meter", 'data-ad-slot="play-result"'].map((mark) => html.indexOf(mark));
    expect(verdict).toBeGreaterThanOrEqual(0);
    expect(verdict < share && share < meter && meter < ad).toBe(true);
  });

  it("asks the crowd percentile, server side, only for the games the player finished (T328)", async () => {
    m.todaysDay.mockResolvedValueOnce(failedDay);
    await render();
    expect(m.readCrowdPercentiles).toHaveBeenCalledWith(m.adminClient, "player-1", "2026-11-08", ["stacking", "inner-clock"]);
  });

  it("shows the crowd lines between the day and the share card, open-day wording (T328)", async () => {
    m.readCrowdPercentiles.mockResolvedValueOnce([{ challenge: "flash-count", percentile: 72 }]);
    const html = (await render()).replace(/&#x27;/g, "'");
    expect(html).toContain("Against tonight's crowd");
    expect(html).toContain("You beat 72% of tonight's players so far at Swift Sum.");
    expect(html.indexOf("Against tonight's crowd")).toBeLessThan(html.indexOf("data-share"));
    expect(html.indexOf("Against tonight's crowd")).toBeGreaterThan(html.indexOf("Game 3:"));
  });

  it("links to the player's own stats (T332)", async () => {
    expect(await render()).toMatch(/<a [^>]*href="\/me"[^>]*>Your stats<\/a>/);
  });

  it("leaves the crowd block out when no game has a percentile (T328)", async () => {
    expect(await render()).not.toContain("tonight&#x27;s crowd");
  });
});
