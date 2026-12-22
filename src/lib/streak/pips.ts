/** One pip in the streak panel's row: a run beyond the row, a night held, or the latest one. */
export type Pip = "+" | "past" | "latest";

/** At most this many pips; a longer run shows "+" in place of its oldest pip (T313, please confirm in DECISIONS). */
export const MAX_PIPS = 15;

/**
 * The pip row for a streak of `current` nights: the nights held, oldest first, the latest glowing.
 * Past the cap, the left-most pip becomes "+". No pip for tonight: the owner found it unclear (T339).
 */
export function pipsFor(current: number): Pip[] {
  const held = Math.min(current, MAX_PIPS);
  const pips: Pip[] = [...Array<Pip>(Math.max(held - 1, 0)).fill("past"), ...(held > 0 ? (["latest"] as const) : [])];
  if (current > MAX_PIPS) pips[0] = "+";
  return pips;
}
