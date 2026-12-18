/** One pip in the streak panel's row: a run beyond the row, a night held, the latest one, or tonight. */
export type Pip = "+" | "past" | "latest" | "tonight";

/** At most this many pips; a longer run shows "+" in place of its oldest pip (T313, please confirm in DECISIONS). */
export const MAX_PIPS = 15;

/**
 * The pip row for a streak of `current` nights: the nights held, oldest first, the latest glowing,
 * and tonight's empty pip last. Past the cap, the left-most pip becomes "+".
 */
export function pipsFor(current: number): Pip[] {
  const held = Math.min(current, MAX_PIPS - 1);
  const pips: Pip[] = [...Array<Pip>(Math.max(held - 1, 0)).fill("past"), ...(held > 0 ? (["latest"] as const) : []), "tonight"];
  if (current > MAX_PIPS - 1) pips[0] = "+";
  return pips;
}
