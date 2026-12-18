import type { EchoPathColors } from "@/challenges/echo-path/render";
import type { FairSplitColors } from "@/challenges/fair-split/render";
import type { FlashCountFrame } from "@/challenges/flash-count/render";
import { BOARD_TOKEN as INK_BOARD_TOKEN, OUTLINE_TOKEN as INK_OUTLINE_TOKEN, INK_SWATCHES } from "@/challenges/ink/palette";
import type { InkColors } from "@/challenges/ink/render";
import type { StackingColors } from "@/challenges/stacking/render";

/**
 * The poster palette token behind each canvas colour (T317: cream for the good, red for action and
 * misses). A plain module, so the e2e look check can import the same lists without loading the
 * components' CSS.
 */
export const FLASH_COUNT_COLOR_TOKENS: Record<keyof FlashCountFrame["colors"], string> = {
  board: "--fs-color-track",
  dot: "--fs-color-cream",
};

export const ECHO_PATH_COLOR_TOKENS: Record<keyof EchoPathColors, string> = {
  board: "--fs-color-track",
  tile: "--fs-color-surface-strong",
  lit: "--fs-color-cream",
  trail: "--fs-color-cream",
  pressed: "--fs-color-cream-light",
  miss: "--fs-color-red",
  start: "--fs-color-cream-dark",
  finish: "--fs-color-red",
  focus: "--fs-color-text",
};

export const FAIR_SPLIT_COLOR_TOKENS: Record<keyof FairSplitColors, string> = {
  board: "--fs-color-track",
  shape: "--fs-color-cream",
  left: "--fs-color-cream",
  right: "--fs-color-cream-light",
  line: "--fs-color-red",
  ring: "--fs-color-red",
  track: "--fs-color-surface-strong",
  miss: "--fs-color-red",
  text: "--fs-color-text",
};

export const INK_COLOR_TOKENS: Record<keyof InkColors, string> = {
  board: INK_BOARD_TOKEN,
  outline: INK_OUTLINE_TOKEN,
  red: INK_SWATCHES.red.token,
  blue: INK_SWATCHES.blue.token,
  yellow: INK_SWATCHES.yellow.token,
  black: INK_SWATCHES.black.token,
  right: "--fs-color-cream",
  wrong: "--fs-color-red",
  bar: "--fs-color-cream",
  track: "--fs-color-surface-strong",
  text: "--fs-color-text",
};

export const CANVAS_COLOR_TOKENS: Record<keyof StackingColors, string> = {
  empty: "--fs-color-surface-strong",
  tower: "--fs-color-cream",
  moving: "--fs-color-red",
  falling: "--fs-color-cream-dark",
  target: "--fs-color-cream-light",
};
