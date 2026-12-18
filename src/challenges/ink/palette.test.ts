import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PALETTE, contrastRatio, luminance } from "@/lib/theme/palette";
import { COLOURS } from "./engine";
import { BOARD_TOKEN, INK_SWATCHES, MIN_LUMINANCE_GAP, OUTLINE_CSS_PX, OUTLINE_TOKEN } from "./palette";

const hex = (token: string) => PALETTE[token.replace("--fs-color-", "").replace(/-(\w)/g, (_, c: string) => c.toUpperCase()) as keyof typeof PALETTE];
const board = hex(BOARD_TOKEN);

/** The smallest CIE76 distance between two inks: clearly different colours, not shades of one. */
const MIN_DELTA_E = 25;

/** CIE L*a*b* (D65) of an sRGB hex colour. */
function lab(color: string): [number, number, number] {
  const n = Number.parseInt(color.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const xyz = [
    (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047,
    0.2126 * r + 0.7152 * g + 0.0722 * b,
    (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883,
  ].map((t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116));
  return [116 * xyz[1] - 16, 500 * (xyz[0] - xyz[1]), 200 * (xyz[1] - xyz[2])];
}
const outline = hex(OUTLINE_TOKEN);

describe("Ink palette (T250, T255)", () => {
  it("names the four inks in the buttons' order, with no green", () => {
    expect(COLOURS.map((c) => INK_SWATCHES[c].label)).toEqual(["Red", "Blue", "Yellow", "Black"]);
    expect(JSON.stringify(INK_SWATCHES)).not.toMatch(/green/i);
    for (const c of COLOURS) expect(hex(INK_SWATCHES[c].token), c).toMatch(/^#[0-9A-F]{6}$/);
  });

  it("has no halo any more: one thin light outline of 1 to 2 px for every ink", () => {
    const source = readFileSync(new URL("./palette.ts", import.meta.url), "utf8");
    expect(source).not.toMatch(/halo:/);
    for (const c of COLOURS) expect(INK_SWATCHES[c]).not.toHaveProperty("halo");
    expect(OUTLINE_CSS_PX).toBe(1.5);
    expect(luminance(outline)).toBeGreaterThan(0.8);
  });

  it("keeps every pair of inks at least the minimum apart in lightness", () => {
    const lums = COLOURS.map((c) => luminance(hex(INK_SWATCHES[c].token)));
    for (let i = 0; i < lums.length; i++) for (let j = i + 1; j < lums.length; j++) expect(Math.abs(lums[i] - lums[j]), `${COLOURS[i]}/${COLOURS[j]}`).toBeGreaterThanOrEqual(MIN_LUMINANCE_GAP);
  });

  /*
   * The contrast rule since T255: the outline is decorative, so ink-on-board contrast is no longer
   * asserted for red and black (the old halo guaranteed it; owner to confirm they still read well).
   * Yellow and black stay checked against both backgrounds: yellow reads on the dark board, black on
   * the light outline, and the outline itself stands out from the board.
   */
  it("checks yellow and black against both the dark board and the light outline", () => {
    expect(contrastRatio(hex(INK_SWATCHES.yellow.token), board)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(hex(INK_SWATCHES.yellow.token), outline)).toBeLessThan(4.5);
    expect(contrastRatio(hex(INK_SWATCHES.black.token), outline)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(hex(INK_SWATCHES.black.token), board)).toBeLessThan(4.5);
    expect(contrastRatio(outline, board)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps every pair of inks at least a CIE76 delta E of 25 apart (T317)", () => {
    const inks = COLOURS.map((c) => lab(hex(INK_SWATCHES[c].token)));
    for (let i = 0; i < inks.length; i++) {
      for (let j = i + 1; j < inks.length; j++) {
        const distance = Math.hypot(inks[i][0] - inks[j][0], inks[i][1] - inks[j][1], inks[i][2] - inks[j][2]);
        expect(distance, `${COLOURS[i]}/${COLOURS[j]}`).toBeGreaterThanOrEqual(MIN_DELTA_E);
      }
    }
  });

  it("shows every ink on the v4 ground: red, blue and yellow by contrast, black by its light outline (T317)", () => {
    for (const c of ["red", "blue", "yellow"] as const) expect(contrastRatio(hex(INK_SWATCHES[c].token), PALETTE.ground), c).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(outline, PALETTE.ground)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps the answer buttons' focus ring a neutral cream, since the red ink is close to the accent red (T317)", () => {
    expect(contrastRatio(hex(INK_SWATCHES.red.token), PALETTE.red)).toBeLessThan(1.5);
    const css = readFileSync(new URL("../../components/ink/InkGame.module.css", import.meta.url), "utf8");
    expect(css).toMatch(/\.pad button:focus-visible \{\s*outline: 3px solid var\(--fs-color-cream\);/);
    expect(css).not.toMatch(/--fs-color-(red|mint|tangerine)\b/);
  });

  it("keeps each button's label at least 4.5:1 on its button", () => {
    for (const c of COLOURS) expect(contrastRatio(hex(INK_SWATCHES[c].labelToken), hex(INK_SWATCHES[c].token)), c).toBeGreaterThanOrEqual(4.5);
  });
});
