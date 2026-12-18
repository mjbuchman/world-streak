// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PracticeHub from "./page";

afterEach(cleanup);

describe("/practice", () => {
  it("lists every challenge with one line each, linking to each practice page", () => {
    render(<PracticeHub />);
    const items = within(screen.getByRole("list", { name: "Challenges" })).getAllByRole("listitem");
    expect(items).toHaveLength(6);
    const entries = items.map((item) => {
      const link = within(item).getByRole("link");
      return [link.textContent, link.getAttribute("href"), within(item).getByRole("paragraph").textContent];
    });
    expect(entries).toEqual([
      ["Teetering Tower", "/practice/stacking", "Stack the sliding rows as high as you can."],
      ["Second Sense", "/practice/inner-clock", "Four rounds: tap when each target time has passed. Targets of 10 to 20 seconds; every miss drains your 4-second time bank."],
      ["Swift Sum", "/practice/flash-count", "Five rounds of 10 to 25 dots, a new count every round: say how many. Every dot you miss drains your 10-dot bank."],
      ["Trail Trace", "/practice/echo-path", "A path of up to 12 tiles climbs the board. Tap it back, one tile longer each time, all the way to the top, with one extra life."],
      ["Clean Cut", "/practice/fair-split", "Five irregular blobs and polygons: place one straight line to cut each in half. Every point off 50% drains your 8-point bank."],
      ["Confusing Colors", "/practice/ink", "30 colour words in a row: tap the colour of the ink, not the word. Slow and wrong answers drain your time bank."],
    ]);
  });

  it("numbers the challenges like tonight's orders: an ordered list with red slab numerals and dividers, no cards (T317)", () => {
    render(<PracticeHub />);
    const list = screen.getByRole("list", { name: "Challenges" });
    expect(list.tagName).toBe("OL");
    expect(list.querySelector("[class*='surface']")).toBeNull();
    const css = readFileSync(path.join(import.meta.dirname, "hub.module.css"), "utf8");
    expect(css).toMatch(/\.list \{[^}]*counter-reset: challenge;/);
    expect(css).toMatch(/\.item \{[^}]*border-bottom: 1px solid var\(--fs-color-border-soft\);/);
    expect(css).toMatch(/\.item::before \{[^}]*content: counter\(challenge\);[^}]*font-family: var\(--fs-font-poster\);[^}]*font-size: 24px;[^}]*color: var\(--fs-color-red\);/);
  });

  it("styles the practice pages and every game with v4 tokens only, no v2 aliases (T317)", () => {
    const modules = [
      "src/components/practice/PracticeShell.module.css",
      "src/app/practice/hub.module.css",
      ...["stacking/StackingGame", "inner-clock/InnerClockGame", "inner-clock/InnerClockTap", "flash-count/FlashCountGame", "flash-count/FlashCountShowing", "echo-path/EchoPathGame", "fair-split/FairSplitGame", "ink/InkGame"].map(
        (name) => `src/components/${name}.module.css`,
      ),
    ];
    for (const file of modules) expect(readFileSync(path.join(process.cwd(), file), "utf8"), file).not.toMatch(/mint|tangerine|meter-surface/);
  });

  it("marks no game New once Confusing Colors is registered (T239)", () => {
    render(<PracticeHub />);
    expect(screen.queryByText("New")).toBeNull();
  });

  it("says practice never counts, under a page title with a way back home", () => {
    render(<PracticeHub />);
    expect(screen.getByRole("heading", { level: 1, name: "Practice" })).toBeTruthy();
    expect(screen.getByText(/Practice never counts/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back" }).getAttribute("href")).toBe("/");
  });
});
