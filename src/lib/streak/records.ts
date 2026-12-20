// The whole crowd's records (T329): best world streak, biggest Vault, busiest night and hardest
// night survived. Only aggregate columns are read; no player ever appears in a record.
import type { SupabaseClient } from "@supabase/supabase-js";
import { dbInteger, dbNumber } from "@/lib/db/numeric";
import type { Database } from "@/lib/supabase/database.types";

export type RunRow = { startDate: string; length: number; endDate: string | null };
export type DepositRow = { cycleNumber: number; amountCents: number };
/** A closed day with its counted completed players (0 when it has no counters row). */
export type RecordDay = { gameDate: string; outcome: "survived" | "broken"; finalPassRate: number | null; threshold: number; players: number };

export type Records = {
  longestStreak: { nights: number; startDate: string; running: boolean } | null;
  biggestVault: { cycleNumber: number; amountCents: number } | null;
  totalDepositedCents: number | null;
  busiestNight: { gameDate: string; players: number } | null;
  hardestSurvived: { gameDate: string; passRate: number; threshold: number } | null;
};

/** The first item with the highest key; ties keep the earlier one, so callers sort to pick the winner. */
function best<T>(items: readonly T[], key: (item: T) => number): T | null {
  return items.reduce<T | null>((top, item) => (top === null || key(item) > key(top) ? item : top), null);
}

const byDate = <T extends { gameDate: string }>(days: readonly T[]) => [...days].sort((a, b) => a.gameDate.localeCompare(b.gameDate));

export function computeRecords({ runs, deposits, days }: { runs: readonly RunRow[]; deposits: readonly DepositRow[]; days: readonly RecordDay[] }): Records {
  const run = best(
    [...runs].sort((a, b) => a.startDate.localeCompare(b.startDate)),
    (r) => r.length,
  );

  const perCycle = new Map<number, number>();
  for (const d of deposits) perCycle.set(d.cycleNumber, (perCycle.get(d.cycleNumber) ?? 0) + d.amountCents);
  const cycles = [...perCycle].sort(([a], [b]) => a - b).map(([cycleNumber, amountCents]) => ({ cycleNumber, amountCents }));
  const vault = best(cycles, (c) => c.amountCents);

  const busiest = best(
    byDate(days).filter((d) => d.players > 0),
    (d) => d.players,
  );
  const survived = byDate(days).flatMap((d) => (d.outcome === "survived" && d.finalPassRate !== null ? [{ ...d, passRate: d.finalPassRate }] : []));
  const hardest = best(survived, (d) => -d.passRate);

  return {
    longestStreak: run && run.length > 0 ? { nights: run.length, startDate: run.startDate, running: run.endDate === null } : null,
    biggestVault: vault,
    totalDepositedCents: deposits.length > 0 ? cycles.reduce((sum, c) => sum + c.amountCents, 0) : null,
    busiestNight: busiest && { gameDate: busiest.gameDate, players: busiest.players },
    hardestSurvived: hardest && { gameDate: hardest.gameDate, passRate: hardest.passRate, threshold: hardest.threshold },
  };
}

function dbOutcome(value: unknown): RecordDay["outcome"] {
  if (value === "survived" || value === "broken") return value;
  throw new Error(`Expected an outcome, got ${JSON.stringify(value)}`);
}

/** Reads the four tables (closed days only). Needs the service-role client: `game_day_counters` is not public. */
export async function readRecords(db: Pick<SupabaseClient<Database>, "from">): Promise<Records> {
  const [runReply, depositReply, dayReply, counterReply] = await Promise.all([
    db.from("streak_runs").select("start_date, length, end_date"),
    db.from("vault_deposits").select("cycle_number, amount_cents"),
    db.from("game_days").select("game_date, outcome, final_pass_rate, survival_threshold").not("closed_at", "is", null),
    db.from("game_day_counters").select("game_date, completed_days"),
  ]);
  if (runReply.error) throw new Error(`Streak runs lookup failed: ${runReply.error.message}`);
  if (depositReply.error) throw new Error(`Vault deposits lookup failed: ${depositReply.error.message}`);
  if (dayReply.error) throw new Error(`Closed days lookup failed: ${dayReply.error.message}`);
  if (counterReply.error) throw new Error(`Day counters lookup failed: ${counterReply.error.message}`);

  const players = new Map(counterReply.data.map((row) => [row.game_date, dbInteger(row.completed_days, "completed_days")]));
  return computeRecords({
    runs: runReply.data.map((row) => ({ startDate: row.start_date, length: dbInteger(row.length, "length"), endDate: row.end_date })),
    deposits: depositReply.data.map((row) => ({ cycleNumber: dbInteger(row.cycle_number, "cycle_number"), amountCents: dbInteger(row.amount_cents, "amount_cents") })),
    days: dayReply.data.map((row) => ({
      gameDate: row.game_date,
      outcome: dbOutcome(row.outcome),
      finalPassRate: row.final_pass_rate === null ? null : dbNumber(row.final_pass_rate, "final_pass_rate"),
      threshold: dbNumber(row.survival_threshold, "survival_threshold"),
      players: players.get(row.game_date) ?? 0,
    })),
  });
}
