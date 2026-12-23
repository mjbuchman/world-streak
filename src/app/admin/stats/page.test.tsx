// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dayStats, type DayStats } from "@/lib/adminStats";
import { gameDateAt } from "@/lib/gameDay";

const isAdmin = vi.hoisted(() => vi.fn<() => Promise<boolean>>());
const readDayStats = vi.hoisted(() => vi.fn<() => Promise<DayStats | null>>());
const notFound = vi.hoisted(() =>
  vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
);
const serviceClient = vi.hoisted(() => ({ kind: "service" }));
vi.mock("next/navigation", () => ({ notFound }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn(async () => ({ kind: "session" })) }));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn(() => serviceClient) }));
vi.mock("@/lib/admin", () => ({ isAdmin }));
vi.mock("@/lib/adminStats", async (original) => ({ ...(await original<typeof import("@/lib/adminStats")>()), readDayStats }));

import StatsPage from "./page";

const open = (date?: string) => StatsPage({ searchParams: Promise.resolve(date === undefined ? {} : { date }) });

const stats = dayStats({
  gameDate: "2026-12-20",
  threshold: 0.6,
  outcome: "survived",
  finalPassRate: 0.7,
  games: [{ position: 1, challengeType: "stacking", passTarget: 10, direction: "higher-better" }],
  attempts: [
    { userId: "secret-player-id", position: 1, passed: true, score: 12, startedAt: "2026-12-20T20:00:00Z", submittedAt: "2026-12-20T20:00:30Z", overLimit: false },
    { userId: "other-player-id", position: 1, passed: false, score: 9.5, startedAt: "2026-12-20T20:10:00Z", submittedAt: "2026-12-20T20:10:20Z", overLimit: false },
  ],
  results: [
    { userId: "secret-player-id", wins: 1, outcome: "passed" },
    { userId: "other-player-id", wins: 0, outcome: "failed" },
  ],
  newPlayers: 1,
  previousPlayers: 4,
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("/admin/stats", () => {
  it("is not found for anyone who is not an admin, before any stats are read", async () => {
    isAdmin.mockResolvedValue(false);
    await expect(open("2026-12-20")).rejects.toThrow("NEXT_NOT_FOUND");
    expect(readDayStats).not.toHaveBeenCalled();
  });

  it("shows the chosen day's crowd numbers, read with the service role, and no player ids", async () => {
    isAdmin.mockResolvedValue(true);
    readDayStats.mockResolvedValue(stats);
    const { container } = render(await open("2026-12-20"));
    expect(readDayStats).toHaveBeenCalledWith(serviceClient, "2026-12-20");
    expect(within(screen.getByRole("region", { name: "Dec 20, 2026: talking points" })).getByText("1 run failed within 10% of the target.")).toBeTruthy();
    const night = screen.getByRole("region", { name: "The night" });
    expect(within(night).getByRole("row", { name: "Players 2" })).toBeTruthy();
    expect(within(night).getByRole("row", { name: "Players the night before 4 (change -50%)" })).toBeTruthy();
    const games = screen.getByRole("region", { name: "Each game" });
    expect(within(games).getByRole("columnheader", { name: "1. Teetering Tower" })).toBeTruthy();
    expect(within(games).getByRole("row", { name: "Pass rate 50%" })).toBeTruthy();
    expect(within(games).getByRole("row", { name: "Fastest pass 30.0 s" })).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "Spread" })).getByRole("row", { name: "20:00 UTC 2" })).toBeTruthy();
    expect(container.textContent).not.toMatch(/player-id/);
  });

  it("falls back to today for a missing or impossible date, and says when the day does not exist", async () => {
    isAdmin.mockResolvedValue(true);
    readDayStats.mockResolvedValue(null);
    render(await open("2026-02-31"));
    const today = gameDateAt(new Date());
    expect(readDayStats).toHaveBeenCalledWith(serviceClient, today);
    expect(screen.getByText(/^No game day on /)).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Day after" })).toBeNull();
    expect(screen.getByRole("link", { name: "Day before" })).toBeTruthy();
  });

  it("says when nobody has played the day yet", async () => {
    isAdmin.mockResolvedValue(true);
    readDayStats.mockResolvedValue({ ...stats, players: 0, games: [], startsByHour: Array(24).fill(0), winsSpread: [0], gamesSpread: [0], previousPlayers: 0, comebacks: 0, collapses: 0 });
    render(await open());
    expect(screen.getByText("Nobody has played yet.")).toBeTruthy();
    expect(screen.getByText("No starts.")).toBeTruthy();
  });
});
