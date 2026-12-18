import { describe, expect, it } from "vitest";
import { PALETTE, composite, contrastRatio } from "@/lib/theme/palette";
import { CANVAS_COLOR_TOKENS, ECHO_PATH_COLOR_TOKENS, FAIR_SPLIT_COLOR_TOKENS, FLASH_COUNT_COLOR_TOKENS, INK_COLOR_TOKENS } from "./canvasTokens";

/** A palette token's opaque colour on the ground (translucent tokens are laid over it). */
function onGround(token: string): string {
  const name = token.replace("--fs-color-", "").replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
  const value = PALETTE[name as keyof typeof PALETTE];
  if (value === undefined) throw new Error(`${token} is not a v4 palette colour`);
  return composite(value, PALETTE.ground);
}

/*
 * Every renderer's colours, and the roles that are backgrounds rather than things drawn on them.
 * The documented exceptions: the board, an empty cell or tile and a bar's track are the surfaces
 * the shapes sit on, so they are meant to stay close to the ground; Ink's black ink is drawn with
 * a thin light outline (ink/palette.ts), which is what shows it on the dark board.
 */
const RENDERERS: { game: string; tokens: Record<string, string>; backgrounds: string[]; outlined?: string[] }[] = [
  { game: "Teetering Tower", tokens: CANVAS_COLOR_TOKENS, backgrounds: ["empty"] },
  { game: "Swift Sum", tokens: FLASH_COUNT_COLOR_TOKENS, backgrounds: ["board"] },
  { game: "Trail Trace", tokens: ECHO_PATH_COLOR_TOKENS, backgrounds: ["board", "tile"] },
  { game: "Clean Cut", tokens: FAIR_SPLIT_COLOR_TOKENS, backgrounds: ["board", "track"] },
  { game: "Confusing Colors", tokens: INK_COLOR_TOKENS, backgrounds: ["board", "track"], outlined: ["black"] },
];

describe("canvas colours on the v4 ground (T317)", () => {
  it.each(RENDERERS)("draws $game only in v4 palette colours, none of them a v2 alias", ({ tokens }) => {
    for (const token of Object.values(tokens)) {
      expect(token).not.toMatch(/mint|tangerine|meter-surface/);
      expect(() => onGround(token)).not.toThrow();
    }
  });

  it.each(RENDERERS)("gives every $game shape at least 3:1 against the ground and its board", ({ tokens, backgrounds, outlined = [] }) => {
    const board = onGround(tokens.board ?? "--fs-color-ground");
    for (const [role, token] of Object.entries(tokens)) {
      if (backgrounds.includes(role) || outlined.includes(role)) continue;
      expect(contrastRatio(onGround(token), PALETTE.ground), `${role} on the ground`).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(onGround(token), board), `${role} on the board`).toBeGreaterThanOrEqual(3);
    }
  });

  it("keeps each background role close to the ground, so it reads as a surface and not a shape", () => {
    for (const { tokens, backgrounds } of RENDERERS) {
      for (const role of backgrounds) expect(contrastRatio(onGround(tokens[role]), PALETTE.ground), role).toBeLessThan(1.6);
    }
  });
});
