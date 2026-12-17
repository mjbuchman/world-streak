import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  readPlayerId: vi.fn<() => string | null>(),
  todaysDay: vi.fn(),
  todaysChallenge: vi.fn(),
  playToday: vi.fn<(props: unknown) => void>(),
  adminClient: { admin: true },
  cookieJar: { cookies: true },
}));

vi.mock("next/headers", () => ({ cookies: async () => m.cookieJar }));
vi.mock("@/lib/player", () => ({ readPlayerId: m.readPlayerId }));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => m.adminClient }));
vi.mock("@/lib/attempts/today", () => ({ todaysDay: m.todaysDay, todaysChallenge: m.todaysChallenge }));
vi.mock("./PlayToday", () => ({
  PlayToday: (props: unknown) => {
    m.playToday(props);
    return <div data-play-today />;
  },
}));

import { CYNIC_LINES } from "@/config/cynic";
import PlayPage from "./page";

const render = async () => (renderToStaticMarkup(await PlayPage())).replace(/&#x27;/g, "'");
const day = { gameDate: "2026-11-08", games: [], wins: 0, losses: 0, outcome: null, nextPosition: 1 };

beforeEach(() => {
  vi.clearAllMocks();
  m.readPlayerId.mockReturnValue("player-1");
  m.todaysChallenge.mockResolvedValue("stacking");
  m.todaysDay.mockResolvedValue(day);
});

describe("PlayPage", () => {
  it("looks up the cookie player's day with the service role and hands it, with the lineup's first game, to PlayToday", async () => {
    const decided = { ...day, wins: 2, outcome: "passed", nextPosition: 3 };
    m.todaysDay.mockResolvedValueOnce(decided);
    const html = await render();
    expect(m.readPlayerId).toHaveBeenCalledWith(m.cookieJar);
    expect(m.todaysDay).toHaveBeenCalledWith(m.adminClient, "player-1", expect.any(Date));
    expect(m.playToday).toHaveBeenCalledWith({ firstGame: "stacking", initial: decided });
    expect(html).toContain("data-play-today");
    expect(html).not.toContain(CYNIC_LINES.freshDay);
  });

  it("lets a visitor with no player cookie play, with no sign-in, on a fresh day and a word from Cynic (T296)", async () => {
    m.readPlayerId.mockReturnValue(null);
    const html = await render();
    expect(m.todaysDay).toHaveBeenCalledWith(m.adminClient, null, expect.any(Date));
    expect(m.playToday).toHaveBeenCalledWith({ firstGame: "stacking", initial: day });
    expect(html).toContain(CYNIC_LINES.freshDay);
    expect(html).not.toMatch(/sign in|signin|complete-profile/i);
  });

  it("hands PlayToday the Turnstile site key when Turnstile is on (T297)", async () => {
    vi.stubEnv("TURNSTILE_SITE_KEY", "site-key");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret-key");
    await render();
    vi.unstubAllEnvs();
    expect(m.playToday).toHaveBeenCalledWith({ firstGame: "stacking", initial: day, turnstileSiteKey: "site-key" });
  });

  it("lets a failed day lookup reach the error page rather than hiding it", async () => {
    m.todaysDay.mockRejectedValueOnce(new Error("Day attempts lookup failed: timeout"));
    await expect(PlayPage()).rejects.toThrow("Day attempts lookup failed: timeout");
  });
});
