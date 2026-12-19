import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CYCLE_LENGTH_DAYS, FIRST_CYCLE_START, PAYOUT_WITHIN_DAYS, PRIZE_PER_CYCLE_CENTS, STREAK_GOAL_DAYS } from "@/config/prize";
import { addDays } from "@/lib/gameDay";
import { dollars } from "./prize";

describe("prize config", () => {
  it("is a flat $200 for a 30-day streak inside a 60-day cycle from 2027-01-01, paid within 45 days", () => {
    expect({ PRIZE_PER_CYCLE_CENTS, CYCLE_LENGTH_DAYS, STREAK_GOAL_DAYS, FIRST_CYCLE_START, PAYOUT_WITHIN_DAYS }).toEqual({
      PRIZE_PER_CYCLE_CENTS: 20_000,
      CYCLE_LENGTH_DAYS: 60,
      STREAK_GOAL_DAYS: 30,
      FIRST_CYCLE_START: "2027-01-01",
      PAYOUT_WITHIN_DAYS: 45,
    });
  });

  it("matches the cycles migration, which repeats the prize and cycle 1's dates", () => {
    const migration = readFileSync("supabase/migrations/20261113000000_cycles.sql", "utf8");
    expect(migration).toContain(`base_prize_cents integer not null default ${PRIZE_PER_CYCLE_CENTS} `);
    const lastDay = addDays(FIRST_CYCLE_START, CYCLE_LENGTH_DAYS - 1);
    expect(migration).toContain(`values (1, '${FIRST_CYCLE_START}', '${lastDay}')`);
  });

  it("matches the close job, which repeats the cycle length and the goal", () => {
    const close = readFileSync("supabase/migrations/20261113010000_cycle_close.sql", "utf8");
    expect(close).toContain(`end_date + 1, end_date + ${CYCLE_LENGTH_DAYS},`);
    expect(close).toContain(`if v_run_length >= ${STREAK_GOAL_DAYS} then`);
  });
});

describe("dollars", () => {
  it.each([
    [20_000, "$200"],
    [40_000, "$400"],
    [1_234_500, "$12,345"],
    [20_050, "$200.50"],
  ])("writes %i cents as %s", (cents, text) => {
    expect(dollars(cents)).toBe(text);
  });
});
