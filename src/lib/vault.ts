/** One rung of the Vault ladder: from this streak day on, a survived day deposits this much. */
export type LadderStep = { fromStreakDay: number; amountCents: number };

/**
 * The deposit for a survived day at `streakDay` (T284): the amount of the highest step not above
 * it. Mirrors public.vault_ladder_amount, which the close job uses.
 */
export function ladderAmount(ladder: readonly LadderStep[], streakDay: number): number {
  if (!Number.isInteger(streakDay) || streakDay < 1) {
    throw new Error(`A streak day is a whole number from 1, not ${streakDay}.`);
  }
  if (!ladder.some((step) => step.fromStreakDay === 1)) {
    throw new Error("The Vault ladder has no step for day 1.");
  }
  let best: LadderStep | undefined;
  for (const step of ladder) {
    if (step.fromStreakDay <= streakDay && (!best || step.fromStreakDay > best.fromStreakDay)) best = step;
  }
  // A step for day 1 exists, so some step is never above `streakDay`.
  return (best as LadderStep).amountCents;
}
