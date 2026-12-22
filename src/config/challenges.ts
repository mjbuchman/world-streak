import type { ChallengeType } from "@/challenges/shared/types";

/**
 * What players see each challenge called. Original names, not those of existing games
 * (DESIGN.md); see docs/DECISIONS.md.
 */
export const CHALLENGE_NAMES: Record<ChallengeType, string> = {
  stacking: "Teetering Tower",
  "inner-clock": "Second Sense",
  "flash-count": "Swift Sum",
  "echo-path": "Trail Trace",
  "fair-split": "Clean Cut",
  // The owner named it (T258); the code name stays `ink`.
  ink: "Confusing Colors",
};

/** What each challenge is, in a few words, for the practice hub; the rules are in each how-to (M14). */
export const CHALLENGE_TAGLINES: Record<ChallengeType, string> = {
  stacking: "A tower of sliding rows that narrows with every miss.",
  "inner-clock": "A test of the clock in your head.",
  "flash-count": "Counting dots at a glance.",
  "echo-path": "A memory test of growing paths.",
  "fair-split": "Halving odd shapes by eye.",
  ink: "Reading the ink, not the word.",
};

/**
 * Whether players ever see the challenge's score (T225); the bank games show only rounds and pass
 * or fail. Server code reads it here (T331); the challenge UI states the same and a test holds them equal.
 */
export const SCORE_SHOWN: Record<ChallengeType, boolean> = {
  stacking: true,
  "inner-clock": false,
  "flash-count": false,
  "echo-path": true,
  "fair-split": false,
  ink: false,
};

/** Each challenge's practice page (the route folders are named after the types). */
export function practicePath(type: ChallengeType): string {
  return `/practice/${type}`;
}

// Each game's rules, shown before a scored game and before a practice run alike: rules only, no
// controls (owner, M14 play-test).

export const INNER_CLOCK_HOW_TO =
  "Four rounds: stop the clock when you think its 10 to 20 second target has passed. It hides after 2 seconds. Misses drain a 4-second time bank. Survive all four.";

export const FLASH_COUNT_HOW_TO =
  "Five rounds: dots flash, say how many. Each round has 10 to 25 dots and a shorter flash. Misses drain a 10-dot bank. Survive all five.";

export const ECHO_PATH_HOW_TO =
  "Watch a path of 4 tiles light up, then repeat it. Each repeat adds a tile, up to 12. You have one extra life; a second mistake ends the run.";

export const FAIR_SPLIT_HOW_TO =
  "Five lopsided shapes: cut each in half with one straight line, 25 seconds a shape. Every point off 50% drains an 8-point bank. Survive all five.";

export const INK_HOW_TO =
  "Pick the colour of the ink, not the word, for 30 colour words. Wrong and slow answers drain a 3.2 s time bank. Survive all 30 words.";

export const STACKING_HOW_TO = "Stack the sliding rows as high as you can. Whatever hangs over the edge falls off, so the tower narrows.";
