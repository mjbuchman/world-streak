// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { HistoryDay } from "@/lib/streak/streak";
import { HistoryTable } from "./HistoryTable";

afterEach(cleanup);

const days: HistoryDay[] = [
  { gameDate: "2026-11-10", games: ["flash-count", "stacking", "inner-clock"], finalPassRate: 0.52, threshold: 0.6, outcome: "broken" },
  { gameDate: "2026-11-09", games: ["stacking", "future-game", "echo-path"], finalPassRate: null, threshold: 0.6, outcome: "broken" },
  // A backfilled day from before the Daily Three: one game.
  { gameDate: "2026-11-08", games: ["stacking"], finalPassRate: 0.81, threshold: 0.6, outcome: "survived" },
];

const cells = (row: HTMLElement) => [...(row as HTMLTableRowElement).cells].map((cell) => cell.textContent);

describe("HistoryTable", () => {
  it("lists each closed day with its lineup, pass rate, threshold and result, in the order given", () => {
    render(<HistoryTable history={{ days, page: 1, pageCount: 1 }} />);
    expect(cells(screen.getAllByRole("row")[0])).toEqual(["Day", "Games", "Passing", "Needed", "Result"]);
    const rows = screen.getAllByRole("row").slice(1);
    expect(rows.map(cells)).toEqual([
      ["Nov 10, 2026", "Swift Sum, Teetering Tower, Second Sense", "52%", "60%", "Broke"],
      // A game this build does not know shows as itself.
      ["Nov 9, 2026", "Teetering Tower, future-game, Trail Trace", "no attempts", "60%", "Broke"],
      ["Nov 8, 2026", "Teetering Tower", "81%", "60%", "Survived"],
    ]);
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("links to newer and older pages in the middle of the history", () => {
    render(<HistoryTable history={{ days, page: 2, pageCount: 3 }} />);
    const pages = screen.getByRole("navigation", { name: "History pages" });
    expect(within(pages).getByRole("link", { name: "Newer days" }).getAttribute("href")).toBe("/history");
    expect(within(pages).getByRole("link", { name: "Older days" }).getAttribute("href")).toBe("/history?page=3");
    expect(pages.textContent).toMatch(/Page 2 of 3/);
  });

  it("has no newer link on the first page and no older link on the last", () => {
    render(<HistoryTable history={{ days, page: 1, pageCount: 2 }} />);
    expect(screen.queryByRole("link", { name: "Newer days" })).toBeNull();
    expect(screen.getByRole("link", { name: "Older days" }).getAttribute("href")).toBe("/history?page=2");
    cleanup();
    render(<HistoryTable history={{ days, page: 3, pageCount: 3 }} />);
    expect(screen.queryByRole("link", { name: "Older days" })).toBeNull();
    expect(screen.getByRole("link", { name: "Newer days" }).getAttribute("href")).toBe("/history?page=2");
  });

  it("says so when no day has closed yet", () => {
    render(<HistoryTable history={{ days: [], page: 1, pageCount: 1 }} />);
    expect(screen.getByText("No game day has closed yet.")).toBeTruthy();
  });
});

describe("HistoryTable in the poster look (T318)", () => {
  const css = readFileSync(path.join(__dirname, "HistoryTable.module.css"), "utf8");
  const rule = (selector: string) => css.match(new RegExp(`^${selector.replace(/\./g, "\\.")} \\{([^}]*)\\}`, "m"))?.[1] ?? "";

  it("sets the pass rates in cream display numerals", () => {
    render(<HistoryTable history={{ days, page: 1, pageCount: 1 }} />);
    const [, , passing, needed] = (screen.getAllByRole("row")[1] as HTMLTableRowElement).cells;
    expect(passing.className).toMatch(/num/);
    expect(needed.className).toMatch(/num/);
    expect(rule(".num")).toContain("var(--fs-font-display)");
    expect(rule(".num")).toContain("var(--fs-color-cream)");
  });

  it("keeps red for broken days only, and sits in a dark bordered panel", () => {
    expect(rule(".broken")).toContain("var(--fs-color-red-light)");
    expect(rule(".survived")).toContain("var(--fs-color-cream)");
    expect(css).not.toMatch(/mint|tangerine/);
    expect(rule(".panel")).toContain("var(--fs-color-border)");
    expect(rule(".panel")).toContain("var(--fs-color-panel)");
  });
});
