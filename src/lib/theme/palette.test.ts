import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { HIGHLIGHT_TINT, METER_PANEL_TINT, METER_TINTS, PALETTE, TEXT_PAIRS, composite, contrastRatio, luminance } from "./palette";

const tokensCss = readFileSync(path.resolve(import.meta.dirname, "../../app/tokens.css"), "utf8");

describe("contrastRatio", () => {
  it("matches the WCAG formula at the extremes and for a known pair", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    // WCAG's own example: #767676 on white is just over 4.5:1.
    expect(contrastRatio("#767676", "#ffffff")).toBeGreaterThan(4.5);
    expect(contrastRatio("#777777", "#ffffff")).toBeLessThan(4.5);
  });
});

describe("composite", () => {
  it("lays a translucent white over a colour", () => {
    expect(composite("rgba(255,255,255,0.5)", "#000000")).toBe("#808080");
    expect(composite("rgba(255,255,255,0)", "#123456")).toBe("#123456");
    expect(composite("#abcdef", "#000000")).toBe("#abcdef");
  });

  it("refuses a colour format it cannot read", () => {
    expect(() => composite("teal", "#000000")).toThrow(/Unsupported colour: teal/);
  });
});

describe("poster palette", () => {
  it.each(TEXT_PAIRS)("$name is readable: at least $min:1", ({ text, background, min }) => {
    expect(contrastRatio(text, background)).toBeGreaterThanOrEqual(min);
  });

  it("is the palette tokens.css uses (one source, no drift)", () => {
    for (const [name, value] of Object.entries(PALETTE)) {
      const token = name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
      expect(tokensCss, `--fs-color-${token}`).toContain(`--fs-color-${token}: ${value};`);
    }
  });

  it("has snappy motion durations that drop to zero for reduced motion", () => {
    expect(tokensCss).toContain("--fs-duration-fast: 150ms;");
    expect(tokensCss).toContain("--fs-duration-medium: 250ms;");
    expect(tokensCss).toContain("--fs-duration-slow: 400ms;");
    const reduced = /@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/.exec(tokensCss);
    expect(reduced, "a reduced-motion block").not.toBeNull();
    for (const name of ["fast", "medium", "slow"]) expect(reduced![1]).toContain(`--fs-duration-${name}: 0ms;`);
  });

  it("has the guideline shapes: pill buttons, 24 px surfaces, 8 px game cells", () => {
    expect(tokensCss).toContain("--fs-radius-pill: 999px;");
    expect(tokensCss).toContain("--fs-radius-surface: 24px;");
    expect(tokensCss).toContain("--fs-radius-cell: 8px;");
  });

  it("checks the highlight surface at the tint tokens.css actually uses", () => {
    expect(tokensCss).toContain(`--fs-gradient-highlight: linear-gradient(150deg, ${HIGHLIGHT_TINT},`);
  });

  it("checks the gauge at the tints and glows tokens.css actually uses", () => {
    for (const [name, value] of Object.entries(METER_TINTS)) expect(tokensCss).toContain(`--fs-${name}: ${value};`);
  });

  it("checks the poster meter panel at the tint tokens.css actually uses (T312)", () => {
    expect(tokensCss).toContain(`--fs-meter-panel: linear-gradient(180deg, rgba(0,0,0,0.5), ${METER_PANEL_TINT});`);
  });

  // UI_GUIDELINES v4 (T308): near-black grainy ground, cream text, one loud blackout red.
  it("is the v4 poster palette: near-black ground, cream text, blackout red", () => {
    expect(PALETTE).toMatchObject({ ground: "#0C0C0C", cream: "#EDE6D6", text: "#D9D2C3", red: "#E5322B", monocle: "#FFC800" });
    expect(luminance(PALETTE.ground)).toBeLessThan(0.01);
  });

  it("keeps the v2 role names only as aliases of cream and red", () => {
    const aliases = {
      "--fs-color-mint": "--fs-color-cream",
      "--fs-color-mint-light": "--fs-color-cream-light",
      "--fs-color-mint-dark": "--fs-color-cream-dark",
      "--fs-color-tangerine": "--fs-color-red",
      "--fs-color-tangerine-light": "--fs-color-red-light",
      "--fs-color-on-tangerine": "--fs-color-on-red",
    };
    for (const [alias, target] of Object.entries(aliases)) expect(tokensCss).toContain(`${alias}: var(${target});`);
  });

  it("names which pairs are large-text pairs: only they may drop to 3:1", () => {
    const large = TEXT_PAIRS.filter((pair) => pair.min < 4.5);
    expect(large.map((pair) => pair.name)).toEqual(["red text on the ground (large text)", "cream headline on the red banner (large text)"]);
    for (const pair of large) expect(pair.min).toBe(3);
  });
});
