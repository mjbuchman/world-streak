// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TodaysGames, type HomeGame } from "./TodaysGames";

afterEach(cleanup);

const games: HomeGame[] = [
  { challengeType: "stacking", status: "won" },
  { challengeType: "flash-count", status: "lost" },
  { challengeType: "inner-clock", status: "to-play" },
];
const card = () => screen.getByRole("region", { name: "Tonight's orders" });
const css = readFileSync("src/components/TodaysGames.module.css", "utf8");
const ui = readFileSync("src/components/ui/ui.module.css", "utf8");

describe("TodaysGames", () => {
  it("is tonight's orders, with the pitch", () => {
    render(<TodaysGames games={games} />);
    expect(within(card()).getByRole("heading", { level: 2, name: "Tonight's orders" })).toBeTruthy();
    expect(
      within(card()).getByText("Play today's three games; win two to pass; if enough of the world passes, the streak survives and Cynic pays into the Vault."),
    ).toBeTruthy();
  });

  it("lists the games in order, each with its status", () => {
    render(<TodaysGames games={games} />);
    const items = within(card()).getAllByRole("listitem");
    expect(items.map((item) => [item.textContent, item.dataset.status])).toEqual([
      ["Teetering TowerWon", "won"],
      ["Swift SumLost", "lost"],
      ["Second SenseTo play", "to-play"],
    ]);
  });

  it("offers Report for duty, then one practice link and the player's stats (T338, T340)", () => {
    render(<TodaysGames games={games} />);
    const links = within(card())
      .getAllByRole("link")
      .map((link) => [link.textContent, link.getAttribute("href")]);
    expect(links).toEqual([
      ["Report for duty", "/play"],
      ["Practice", "/practice"],
      ["Your stats", "/me"],
    ]);
  });

  it("numbers the rows in red slab numerals drawn by the stylesheet", () => {
    const numeral = css.match(/\.game::before \{([^}]*)\}/)?.[1] ?? "";
    expect(numeral).toContain("counter(order)");
    expect(numeral).toContain("var(--fs-font-poster)");
    expect(numeral).toContain("var(--fs-color-red)");
    expect(Number(numeral.match(/font-size: (\d+)px/)?.[1])).toBeGreaterThanOrEqual(24);
  });

  it("draws Report for duty as the red slab button with its haze", () => {
    const { container } = render(<TodaysGames games={games} />);
    expect(container.querySelector('a[href="/play"]')?.className).toContain("duty");
    const duty = ui.match(/\.primary,\s*\.duty \{([^}]*)\}/)?.[1] ?? "";
    for (const rule of ["var(--fs-color-red)", "var(--fs-color-on-red)", "var(--fs-font-poster)", "font-size: 20px", "uppercase", "var(--fs-shadow-action)"]) {
      expect(duty).toContain(rule);
    }
  });
});
