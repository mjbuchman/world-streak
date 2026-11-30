// The prize draw (T43, T269): one ticket per drawable entry, one winner per won cycle. The
// database draws the ticket and stores the winner once, so no app code can choose who wins.
// Server only.
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { PAYOUT_WITHIN_DAYS } from "@/config/prize";
import { isAdmin } from "@/lib/admin";
import { refuse, type EditState } from "@/lib/adminForm";
import { dbInteger } from "@/lib/db/numeric";
import { addDays } from "@/lib/gameDay";
import type { Database } from "@/lib/supabase/database.types";

type Db = SupabaseClient<Database>;

export type DrawCycle = {
  number: number;
  startDate: string;
  endDate: string;
  goalReachedOn: string | null;
  drawnAt: string | null;
  paidOn: string | null;
};

/** Whether a cycle may be drawn on `today` (a game date): won, ended and not drawn yet. */
export function canDraw(cycle: Pick<DrawCycle, "endDate" | "goalReachedOn" | "drawnAt">, today: string): boolean {
  return cycle.goalReachedOn !== null && cycle.endDate < today && cycle.drawnAt === null;
}

/** Every cycle, newest first. */
export async function readDrawCycles(db: Pick<Db, "from">): Promise<DrawCycle[]> {
  const { data, error } = await db
    .from("cycles_public")
    .select("number, start_date, end_date, goal_reached_on, drawn_at, paid_on")
    .order("number", { ascending: false });
  if (error) throw new Error(`Cycle lookup failed: ${error.message}`);
  return data.map((row) => ({
    number: dbInteger(row.number, "number"),
    startDate: row.start_date,
    endDate: row.end_date,
    goalReachedOn: row.goal_reached_on,
    drawnAt: row.drawn_at,
    paidOn: row.paid_on,
  }));
}

/** The winner must be paid by this game date (DESIGN.md: within 45 days of the cycle ending). */
export const payoutDeadline = (endDate: string) => addDays(endDate, PAYOUT_WITHIN_DAYS);

/** How many tickets the database drew from and which one won (0-based); null before T269. */
export type DrawAudit = { ticketCount: number; ticketIndex: number };

export type Winner = { email: string; verified: boolean; audit: DrawAudit | null };

/** Each drawn cycle's winner, by cycle number (admins only; the database checks). */
export async function readWinners(db: Pick<Db, "rpc">): Promise<Map<number, Winner>> {
  const { data, error } = await db.rpc("admin_cycle_winners");
  if (error) throw new Error(`Winner lookup failed: ${error.message}`);
  return new Map(
    data.map((row) => [
      dbInteger(row.cycle_number, "cycle_number"),
      {
        // An account need not have an email (auth allows phone sign-in); keep the row readable.
        email: row.email ?? "(no email)",
        verified: row.email_verified,
        audit:
          row.ticket_count === null || row.ticket_index === null
            ? null
            : { ticketCount: dbInteger(row.ticket_count, "ticket_count"), ticketIndex: dbInteger(row.ticket_index, "ticket_index") },
      },
    ]),
  );
}

const PAID_MESSAGES: Record<string, (cycle: number) => string> = {
  "not-drawn": (cycle) => `Cycle ${cycle} has no winner yet.`,
  "already-paid": (cycle) => `Cycle ${cycle} is already marked paid.`,
};

/** Marks cycle `form.cycle`'s prize paid today, as the signed-in admin. */
export async function markPaid(db: Pick<Db, "rpc">, form: FormData): Promise<EditState> {
  if (!(await isAdmin(db))) return refuse("Only admins can mark a prize paid.");
  const parsed = cycleSchema.safeParse(form.get("cycle") || undefined);
  if (!parsed.success) return refuse("Unknown cycle.");
  const cycle = parsed.data;
  const { data, error } = await db.rpc("admin_mark_paid", { p_cycle: cycle });
  if (error) throw new Error(`Marking the prize paid failed: ${error.message}`);
  if (data === "paid") return { ok: true, message: `Cycle ${cycle} marked paid.` };
  return refuse((PAID_MESSAGES[data] ?? (() => `Unexpected answer: ${String(data)}`))(cycle));
}

const cycleSchema = z.coerce.number().int().positive();

const STATUS_MESSAGES: Record<string, (cycle: number) => string> = {
  "already-drawn": (cycle) => `Cycle ${cycle} already has a winner.`,
  "not-ready": (cycle) => `Cycle ${cycle} cannot be drawn yet.`,
  "no-tickets": (cycle) => `Cycle ${cycle} has no entries left to draw from.`,
};

/** Has the database draw cycle `form.cycle`, as the signed-in admin (their own client). */
export async function drawCycle(db: Pick<Db, "rpc">, form: FormData): Promise<EditState> {
  if (!(await isAdmin(db))) return refuse("Only admins can draw a winner.");
  const parsed = cycleSchema.safeParse(form.get("cycle") || undefined);
  if (!parsed.success) return refuse("Unknown cycle.");
  const cycle = parsed.data;

  const { data, error } = await db.rpc("admin_draw_winner", { p_cycle: cycle });
  if (error) throw new Error(`Drawing the winner failed: ${error.message}`);
  if (data === "drawn") return { ok: true, message: `Cycle ${cycle} drawn.` };
  return refuse((STATUS_MESSAGES[data] ?? (() => `Unexpected answer: ${String(data)}`))(cycle));
}
