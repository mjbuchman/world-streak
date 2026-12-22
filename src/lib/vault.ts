// Loaded by the browser too (the Vault panel), so it holds no database code; see vaultRead.ts.
import { deadlineFor, gameDateAt } from "./gameDay";
import { cacheSecondsBefore } from "./meter";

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

/** A ladder step with the last streak day it covers (null for the top step), for showing the ladder. */
export type LadderRow = LadderStep & { toStreakDay: number | null };

/** The ladder lowest step first, each with the day before the next step as its last day. */
export function ladderRows(ladder: readonly LadderStep[]): LadderRow[] {
  const sorted = [...ladder].sort((a, b) => a.fromStreakDay - b.fromStreakDay);
  return sorted.map((step, i) => ({ ...step, toStreakDay: i + 1 < sorted.length ? sorted[i + 1].fromStreakDay - 1 : null }));
}

/** A finished cycle's donation, as recorded on its `cycles` row (T289, T291). */
export type Donation = { cycleNumber: number; charityName: string; donatedOn: string; amountCents: number; receiptUrl: string | null; note: string | null };

export type VaultDeposit = { gameDate: string; streakDay: number; amountCents: number };
/** A cycle, with the charity its Vault goes to once an admin has set it (T291). */
export type VaultCycle = { number: number; startDate: string; endDate: string; charityName: string | null };

/** What GET /api/vault answers (T287): public, the same for every viewer. */
export type VaultBody = {
  gameDate: string;
  /** Today's deadline: the close may deposit then, so the reading is out of date from that moment. */
  closesAt: string;
  /** Today's cycle, or null before the first one starts. */
  cycle: VaultCycle | null;
  totalCents: number;
  /** What tonight's close deposits if the world survives. */
  stakeCents: number;
  /** The next higher rung and how many survived days (tonight included) reach it; null at the top. */
  nextStep: { streakDay: number; amountCents: number; inDays: number } | null;
  /** This cycle's deposits, newest first. */
  deposits: VaultDeposit[];
  /** The most recent recorded donation, from an earlier cycle (T291); null before the first. */
  lastDonation: Donation | null;
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Days left in the cycle, today and its last day included; its whole length before it starts (T347). */
export function cycleDaysLeft(cycle: VaultCycle, gameDate: string): number {
  const from = gameDate > cycle.startDate ? gameDate : cycle.startDate;
  return Math.round((Date.parse(cycle.endDate) - Date.parse(from)) / DAY_MS) + 1;
}

/**
 * The Vault as of `now`. `streak` is the open run's length (world_streak().current). A run from
 * the previous cycle ends at the new cycle's first close (T286), so only the part of it inside this
 * cycle counts; before the first cycle, tonight would be streak day 1.
 */
export function vaultBody(input: {
  now: Date;
  ladder: readonly LadderStep[];
  streak: number;
  cycle: VaultCycle | null;
  deposits: readonly VaultDeposit[];
  lastDonation: Donation | null;
}): VaultBody {
  const gameDate = gameDateAt(input.now);
  const daysIntoCycle = input.cycle ? Math.round((Date.parse(gameDate) - Date.parse(input.cycle.startDate)) / DAY_MS) : 0;
  const before = Math.max(0, Math.min(input.streak, daysIntoCycle));
  const tonight = before + 1;
  const next = input.ladder.filter((step) => step.fromStreakDay > tonight).sort((a, b) => a.fromStreakDay - b.fromStreakDay)[0];
  const deposits = input.cycle ? [...input.deposits].sort((a, b) => b.gameDate.localeCompare(a.gameDate)) : [];
  return {
    gameDate,
    closesAt: deadlineFor(gameDate).toISOString(),
    cycle: input.cycle,
    totalCents: deposits.reduce((sum, deposit) => sum + deposit.amountCents, 0),
    stakeCents: ladderAmount(input.ladder, tonight),
    nextStep: next ? { streakDay: next.fromStreakDay, amountCents: next.amountCents, inDays: next.fromStreakDay - before } : null,
    deposits,
    lastDonation: input.lastDonation,
  };
}

/** How long a CDN may keep `body`: as the meter, but never past the deadline (the close may deposit). */
export function vaultCacheSeconds(body: VaultBody, now: Date): number {
  return cacheSecondsBefore(new Date(body.closesAt), now);
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const isCount = (value: unknown): value is number => Number.isInteger(value);
const isText = (value: unknown): value is string => typeof value === "string";

const isDeposit = (value: unknown) => isRecord(value) && isText(value.gameDate) && isCount(value.streakDay) && isCount(value.amountCents);
const isTextOrNull = (value: unknown) => value === null || isText(value);
const isCycle = (value: unknown) =>
  isRecord(value) && isCount(value.number) && isText(value.startDate) && isText(value.endDate) && isTextOrNull(value.charityName);
const isStep = (value: unknown) => isRecord(value) && isCount(value.streakDay) && isCount(value.amountCents) && isCount(value.inDays);
const isDonation = (value: unknown) =>
  isRecord(value) &&
  isCount(value.cycleNumber) &&
  isText(value.charityName) &&
  isText(value.donatedOn) &&
  isCount(value.amountCents) &&
  isTextOrNull(value.receiptUrl) &&
  isTextOrNull(value.note);

/** Checks a reply from /api/vault before the browser shows it. */
export function isVaultBody(value: unknown): value is VaultBody {
  return (
    isRecord(value) &&
    isText(value.gameDate) &&
    isText(value.closesAt) &&
    (value.cycle === null || isCycle(value.cycle)) &&
    isCount(value.totalCents) &&
    isCount(value.stakeCents) &&
    (value.nextStep === null || isStep(value.nextStep)) &&
    Array.isArray(value.deposits) &&
    value.deposits.every(isDeposit) &&
    (value.lastDonation === null || isDonation(value.lastDonation))
  );
}
