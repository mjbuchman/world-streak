import { CYCLE_LENGTH_DAYS, FIRST_CYCLE_START } from "@/config/cycle";
import { addDays } from "./gameDay";

/** The first game date of cycle `n` (1-based); cycles run back to back (T286). */
export function cycleStartDate(n: number): string {
  if (!Number.isInteger(n) || n < 1) throw new Error(`A cycle number is a whole number from 1, not ${n}.`);
  return addDays(FIRST_CYCLE_START, (n - 1) * CYCLE_LENGTH_DAYS);
}
