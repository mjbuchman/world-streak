// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The meter and the streak panel have their own tests; here they are stand-ins.
vi.mock("@/components/WorldStreak", () => ({ WorldStreak: () => <section aria-label="World streak" /> }));
vi.mock("@/components/Meter", () => ({ Meter: () => <section aria-label="Today's meter" /> }));
const m = vi.hoisted(() => ({
  readPlayerId: vi.fn<() => string | null>(),
  todaysLineup: vi.fn(),
  todaysDay: vi.fn(),
  serverClient: { server: true },
  adminClient: { admin: true },
}));
vi.mock("next/headers", () => ({ cookies: async () => ({}) }));
vi.mock("@/lib/player", () => ({ readPlayerId: m.readPlayerId }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn(async () => m.serverClient) }));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => m.adminClient }));
vi.mock("@/lib/attempts/today", () => ({ todaysLineup: m.todaysLineup, todaysDay: m.todaysDay, DEFAULT_CHALLENGE: "stacking" }));

import { CYNIC_LINES } from "@/config/cynic";
import { GAME_PITCH } from "@/config/game";
import Home from "./page";

const lineup = ["stacking", "flash-count", "inner-clock"];
const game = (position: number, status: string, score?: number) => ({
  position,
  challengeType: lineup[position - 1],
  passTarget: 5,
  status,
  ...(score === undefined ? {} : { score }),
});

/** Each listed game's name and status, in order. */
const listed = () =>
  within(screen.getByRole("region", { name: "Tonight's orders" }))
    .getAllByRole("listitem")
    .map((item) => item.textContent);

beforeEach(() => {
  vi.clearAllMocks();
  m.readPlayerId.mockReturnValue(null);
  m.todaysLineup.mockResolvedValue(lineup);
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("Home", () => {
  it("has Cynic's dare as its one h1, and leaves the countdown to the header bar (T310, T311)", async () => {
    const { container } = render(await Home());
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Humanity will fail. Prove me wrong."]);
    expect(container.querySelector("main > header")).toBeNull();
    expect(screen.queryByRole("timer")).toBeNull();
  });

  it("explains the game in one sentence and signs off in Cynic's voice after the orders (T283, T314)", async () => {
    render(await Home());
    const signOff = screen.getByRole("region", { name: "A word from Cynic" });
    expect(within(signOff).getByText(CYNIC_LINES.firstVisit)).toBeTruthy();
    expect(screen.getByText(GAME_PITCH)).toBeTruthy();
  });

  it("stacks the poster: hero, then tonight's orders first, meter, streak, Vault, sign-off, with no prize panel (T281, T349)", async () => {
    const { container } = render(await Home());
    expect(container.querySelector("main")?.firstElementChild?.querySelector("h1")).toBeTruthy();
    const order = screen.getAllByRole("region").map((region) => region.getAttribute("aria-label") ?? region.querySelector("h2")?.textContent);
    expect(order).toEqual(["Tonight's orders", "Today's meter", "World streak", "The Vault", "A word from Cynic"]);
  });

  it("lists today's three games in order, all to play, for a visitor with no player cookie", async () => {
    render(await Home());
    expect(listed()).toEqual(["Teetering TowerTo play", "Swift SumTo play", "Second SenseTo play"]);
    expect(m.todaysDay).not.toHaveBeenCalled();
    expect(m.todaysLineup).toHaveBeenCalledWith(m.serverClient, expect.any(Date));
  });

  it("shows the cookie player's progress (T296), a game left unfinished as lost", async () => {
    m.readPlayerId.mockReturnValue("player-1");
    m.todaysDay.mockResolvedValue({ games: [game(1, "won", 12), game(2, "in-progress"), game(3, "not-started")] });
    render(await Home());
    expect(listed()).toEqual(["Teetering TowerWon", "Swift SumLost", "Second SenseTo play"]);
    expect(m.todaysDay).toHaveBeenCalledWith(m.adminClient, "player-1", expect.any(Date));
    expect(m.todaysLineup).not.toHaveBeenCalled();
  });

  it("falls back to the lineup rule when the cookie player's day does not exist yet", async () => {
    m.readPlayerId.mockReturnValue("player-1");
    m.todaysDay.mockResolvedValue({ games: [] });
    render(await Home());
    expect(listed()).toEqual(["Teetering TowerTo play", "Swift SumTo play", "Second SenseTo play"]);
  });

  it("shows the default game, not an error page, when today's cannot be read", async () => {
    m.todaysLineup.mockRejectedValue(new Error("down"));
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    render(await Home());
    expect(listed()).toEqual(["Teetering TowerTo play"]);
    expect(logged).toHaveBeenCalledWith(new Error("down"));
    logged.mockRestore();
  });

  it("has an ad slot at the end of the page (T44)", async () => {
    vi.stubEnv("NEXT_PUBLIC_ADS_PLACEHOLDER", "true");
    vi.stubEnv("NODE_ENV", "development");
    const { container } = render(await Home());
    expect(container.querySelector("main")?.lastElementChild?.getAttribute("data-ad-slot")).toBe("home");
  });
});
