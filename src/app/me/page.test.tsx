// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PersonalStats } from "@/lib/streak/personal";

const readPlayerId = vi.hoisted(() => vi.fn<() => string | null>());
const readPersonalStats = vi.hoisted(() => vi.fn<(db: unknown, playerId: string, today: string) => Promise<PersonalStats>>());
vi.mock("next/headers", () => ({ cookies: vi.fn(async () => ({ get: () => undefined })) }));
vi.mock("@/lib/player", () => ({ readPlayerId }));
vi.mock("@/lib/streak/personal", () => ({ readPersonalStats }));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn(() => ({})) }));

import MePage, { metadata } from "./page";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const NOTE = "These stats live in this browser. Clear your cookies or use a private window and they start over.";
const NONE: PersonalStats = { daysPlayed: 0, daysPassed: 0, passRate: null, currentStreak: 0, bestStreak: 0, games: [] };

describe("/me", () => {
  it("is kept out of search engines", () => {
    expect(metadata.robots).toEqual({ index: false });
  });

  it("shows the empty state with no valid cookie, reading nothing", async () => {
    readPlayerId.mockReturnValue(null);
    render(await MePage());
    expect(screen.getByText("Nothing yet. Play tonight's games.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Play tonight" }).getAttribute("href")).toBe("/play");
    expect(screen.getByText(NOTE)).toBeTruthy();
    expect(readPersonalStats).not.toHaveBeenCalled();
  });

  it("shows the empty state for a player with nothing played yet", async () => {
    readPlayerId.mockReturnValue("player-a");
    readPersonalStats.mockResolvedValue(NONE);
    render(await MePage());
    expect(screen.getByText("Nothing yet. Play tonight's games.")).toBeTruthy();
  });

  it("shows the cookie player's stats for today's game date", async () => {
    vi.useFakeTimers({ now: new Date("2027-01-05T12:00:00Z"), toFake: ["Date"] });
    readPlayerId.mockReturnValue("player-a");
    readPersonalStats.mockResolvedValue({ ...NONE, daysPlayed: 2, daysPassed: 2, passRate: 100, currentStreak: 2, bestStreak: 2 });
    render(await MePage());
    vi.useRealTimers();
    expect(readPersonalStats).toHaveBeenCalledWith(expect.anything(), "player-a", expect.stringMatching(/^2027-01-0[45]$/));
    expect(screen.getByRole("region", { name: "Your nights" }).textContent).toContain("Still running.");
    expect(screen.queryByText("Nothing yet. Play tonight's games.")).toBeNull();
    expect(screen.getByText(NOTE)).toBeTruthy();
  });
});
