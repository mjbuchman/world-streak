// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { PersonalStats } from "@/lib/streak/personal";
import { gameRows, nightRows, PersonalStatsPanel } from "./PersonalStatsPanel";

afterEach(cleanup);

const STATS: PersonalStats = { daysPlayed: 4, daysPassed: 3, passRate: 75, currentStreak: 2, bestStreak: 3, games: [] };

describe("nightRows", () => {
  it("states nights played and passed, and a running streak as still running", () => {
    expect(nightRows(STATS)).toEqual([
      { label: "Nights played", figure: "4", caption: "3 passed, 75%." },
      { label: "Your streak", figure: "2 nights", caption: "Still running." },
      { label: "Your best streak", figure: "3 nights", caption: "" },
    ]);
  });

  it("invites a new streak when none is running, and gives no rate with no nights", () => {
    const rows = nightRows({ ...STATS, daysPlayed: 0, daysPassed: 0, passRate: null, currentStreak: 0, bestStreak: 1 });
    expect(rows.map((row) => [row.figure, row.caption])).toEqual([
      ["0", "0 passed."],
      ["0 nights", "Pass tonight to start one."],
      ["1 night", ""],
    ]);
  });
});

describe("gameRows", () => {
  it("shows a best score only where players see it, and games won elsewhere", () => {
    expect(
      gameRows([
        { challenge: "stacking", played: 3, won: 2, best: 9 },
        { challenge: "echo-path", played: 1, won: 1, best: 1 },
        { challenge: "ink", played: 2, won: 1, best: null },
      ]),
    ).toEqual([
      { label: "Teetering Tower", figure: "Row 9", caption: "Your best. Won 2 of 3." },
      { label: "Trail Trace", figure: "1 tile", caption: "Your best. Won 1 of 1." },
      { label: "Confusing Colors", figure: "1 of 2", caption: "Won." },
    ]);
  });
});

describe("PersonalStatsPanel", () => {
  it("shows the nights panel, and the games panel only once a game is played", () => {
    render(<PersonalStatsPanel stats={STATS} />);
    expect(screen.getByRole("region", { name: "Your nights" }).textContent).toContain("Still running.");
    expect(screen.queryByRole("region", { name: "Your games" })).toBeNull();
    cleanup();
    render(<PersonalStatsPanel stats={{ ...STATS, games: [{ challenge: "stacking", played: 1, won: 1, best: 4 }] }} />);
    expect(screen.getByRole("region", { name: "Your games" }).textContent).toContain("Row 4");
  });
});
