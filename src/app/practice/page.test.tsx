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
      ["Teetering Tower", "/practice/stacking", "A tower of sliding rows that narrows with every miss."],
      ["Second Sense", "/practice/inner-clock", "A test of the clock in your head."],
      ["Swift Sum", "/practice/flash-count", "Counting dots at a glance."],
      ["Trail Trace", "/practice/echo-path", "A memory test of growing paths."],
      ["Clean Cut", "/practice/fair-split", "Halving odd shapes by eye."],
      ["Confusing Colors", "/practice/ink", "Reading the ink, not the word."],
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
