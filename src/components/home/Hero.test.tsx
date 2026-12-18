// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { HERO } from "@/config/cynic";
import { Hero } from "./Hero";

afterEach(cleanup);

const css = readFileSync(path.join(import.meta.dirname, "Hero.module.css"), "utf8");

describe("Hero (T311)", () => {
  it("is the page's one h1: both headline lines as written, read as two sentences", () => {
    render(<Hero />);
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0].textContent).toBe("Humanity will fail. Prove me wrong.");
    expect(screen.getByText(HERO.fail).tagName).toBe("SPAN");
    expect(screen.getByText(HERO.dare).tagName).toBe("SPAN");
  });

  it("has the subtitle under the headline, and only a decorative keyhole", () => {
    const { container } = render(<Hero />);
    expect(screen.getByText("Every day the world holds its streak, Cynic pays into the Vault.").tagName).toBe("P");
    const keyhole = container.querySelector("svg");
    expect(keyhole?.getAttribute("aria-hidden")).toBe("true");
    expect(keyhole?.getAttribute("fill")).toBe("var(--fs-color-cream)");
  });

  it("is a red banner with a torn edge, uppercase by CSS, and a headline that shrinks on narrow phones", () => {
    expect(css).toMatch(/\.hero \{[^}]*background: var\(--fs-color-red\);/);
    expect(css).toMatch(/\.hero \{[^}]*clip-path: polygon\(/);
    expect(css).toMatch(/\.title \{[^}]*text-transform: uppercase;/);
    expect(css).toMatch(/\.title \{[^}]*font-size: clamp\([^)]*46px\);/);
    expect(css).toMatch(/\.dare \{[^}]*color: var\(--fs-color-cream\);/);
  });
});
