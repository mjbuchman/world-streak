import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { HIGHLIGHT_TINT, METER_TINTS, PALETTE, TEXT_PAIRS, composite, contrastRatio, luminance } from "./palette";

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

describe("Fresh Sport palette", () => {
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

  // UI_GUIDELINES v3 (T282): the roles keep their v2 names, mint for brass and tangerine for oxblood.
  it("is the restrained v3 noir palette: near-black ground, brass and oxblood accents", () => {
    expect(PALETTE).toMatchObject({ mint: "#D4B46C", tangerine: "#C85A4A", text: "#F8F6F2", groundDeep: "#0B0B0D" });
    for (const ground of [PALETTE.groundTop, PALETTE.groundBottom, PALETTE.groundDeep]) expect(luminance(ground)).toBeLessThan(0.02);
  });
});
