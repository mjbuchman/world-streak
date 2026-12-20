// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Records } from "@/lib/streak/records";
import type { HistoryPage as History } from "@/lib/streak/streak";

const readHistory = vi.hoisted(() => vi.fn<(db: unknown, page: number) => Promise<History | null>>());
const notFound = vi.hoisted(() =>
  vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
);
vi.mock("next/navigation", () => ({ notFound }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn(async () => ({})) }));
vi.mock("@/lib/streak/streak", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/streak/streak")>()),
  readHistory,
}));
const readRecords = vi.hoisted(() => vi.fn<() => Promise<Records>>());
vi.mock("@/lib/streak/records", () => ({ readRecords }));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn(() => ({})) }));
const NO_RECORDS: Records = { longestStreak: null, biggestVault: null, totalDepositedCents: null, busiestNight: null, hardestSurvived: null };

import HistoryPage from "./page";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

const oneDay: History = {
  days: [{ gameDate: "2026-11-10", games: ["stacking"], finalPassRate: 0.52, threshold: 0.6, outcome: "broken" }],
  page: 1,
  pageCount: 1,
};
const visit = (search: Record<string, string | string[] | undefined>) => HistoryPage({ searchParams: Promise.resolve(search) });

describe("/history", () => {
  beforeEach(() => readRecords.mockResolvedValue(NO_RECORDS));

  it("opens page 1 with the records panel above the table (T330)", async () => {
    readHistory.mockResolvedValue(oneDay);
    readRecords.mockResolvedValue({ ...NO_RECORDS, busiestNight: { gameDate: "2026-11-09", players: 40 } });
    render(await visit({}));
    const panel = screen.getByRole("region", { name: "Records" });
    expect(panel.textContent).toContain("40 players");
    expect(panel.compareDocumentPosition(screen.getByRole("table")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows no records panel past page 1, or with no records", async () => {
    readHistory.mockResolvedValue({ ...oneDay, page: 2, pageCount: 2 });
    render(await visit({ page: "2" }));
    expect(readRecords).not.toHaveBeenCalled();
    cleanup();
    readHistory.mockResolvedValue(oneDay);
    render(await visit({}));
    expect(screen.queryByRole("region", { name: "Records" })).toBeNull();
  });

  it("has an ad slot below the table (T44)", async () => {
    vi.stubEnv("NEXT_PUBLIC_ADS_PLACEHOLDER", "true");
    vi.stubEnv("NODE_ENV", "development");
    readHistory.mockResolvedValue(oneDay);
    const { container } = render(await visit({}));
    expect(container.querySelector('[data-ad-slot="history"]')).not.toBeNull();
  });

  it("shows the requested page of closed days", async () => {
    readHistory.mockResolvedValue({ ...oneDay, page: 2, pageCount: 2 });
    render(await visit({ page: "2" }));
    expect(readHistory).toHaveBeenCalledWith(expect.anything(), 2);
    expect(screen.getByRole("heading", { name: "Every day" })).toBeTruthy();
    expect(screen.getByText("Nov 10, 2026")).toBeTruthy();
  });

  it("reads a missing or bad page number as the first page", async () => {
    readHistory.mockResolvedValue(oneDay);
    await visit({});
    await visit({ page: "-1" });
    expect(readHistory.mock.calls.map(([, page]) => page)).toEqual([1, 1]);
  });

  it.each([
    ["past the last page", { ...oneDay, pageCount: 1 }],
    ["starting past the last day", null],
  ])("is not found for a page %s", async (_name, history) => {
    readHistory.mockResolvedValue(history);
    await expect(visit({ page: "5" })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFound).toHaveBeenCalled();
  });
});
