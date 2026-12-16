// The Vault's admin page (T290, T291): the ladder, each cycle's charity and its donation. The
// database checks the admin and every rule again; this parses the forms and words the answers.
// Server only.
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { isAdmin } from "@/lib/admin";
import { refuse, type EditState } from "@/lib/adminForm";
import { dbInteger } from "@/lib/db/numeric";
import type { Database } from "@/lib/supabase/database.types";
import type { LadderStep } from "@/lib/vault";

type Db = SupabaseClient<Database>;

/** The ladder form's row count cap: well past any sensible ladder, so a crafted form stays small. */
export const MAX_LADDER_ROWS = 50;
export const CHARITY_NAME_MAX = 200;
export const CHARITY_NOTE_MAX = 1000;
const MAX_CENTS = 2_147_483_647;

/** One cycle as the admin page shows it; `vaultCents`: its deposits' total, until its donation is recorded. */
export type AdminVaultCycle = {
  number: number;
  startDate: string;
  endDate: string;
  charityName: string | null;
  charityNote: string | null;
  donatedOn: string | null;
  donationCents: number | null;
  receiptUrl: string | null;
  vaultCents: number | null;
};

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
};

const wholeNumber = (value: string) => (/^\d+$/.test(value) ? Number(value) : null);

/** Reads the ladder form's `day-<i>`/`cents-<i>` rows; a row left blank is a step removed. */
export function parseLadderForm(form: FormData): LadderStep[] | string {
  const steps: LadderStep[] = [];
  for (let i = 0; form.has(`day-${i}`); i++) {
    if (i >= MAX_LADDER_ROWS) return `The ladder has at most ${MAX_LADDER_ROWS} steps.`;
    const dayText = text(form, `day-${i}`);
    const centsText = text(form, `cents-${i}`);
    if (!dayText && !centsText) continue;
    if (!dayText || !centsText) return `Row ${i + 1} needs both a streak day and an amount, or neither.`;
    const day = wholeNumber(dayText);
    const cents = wholeNumber(centsText);
    if (day === null || day < 1 || day > MAX_CENTS) return `Row ${i + 1}: the streak day must be a whole number from 1.`;
    if (cents === null || cents > MAX_CENTS) return `Row ${i + 1}: the amount must be a whole number of cents, 0 or more.`;
    steps.push({ fromStreakDay: day, amountCents: cents });
  }
  if (!steps.some((step) => step.fromStreakDay === 1)) return "The ladder needs a step for day 1.";
  if (new Set(steps.map((step) => step.fromStreakDay)).size !== steps.length) return "Each streak day may appear only once.";
  return steps.sort((a, b) => a.fromStreakDay - b.fromStreakDay);
}

const LADDER_MESSAGES: Record<string, string> = {
  "bad-step": "Each step needs a whole streak day from 1 and an amount of 0 or more.",
  "no-day-one": "The ladder needs a step for day 1.",
  "duplicate-day": "Each streak day may appear only once.",
};

const unexpected = (status: unknown) => `Unexpected answer: ${String(status)}`;

/** Replaces the Vault ladder (T290). Past deposits keep their amounts. */
export async function saveVaultLadder(db: Pick<Db, "rpc">, form: FormData): Promise<EditState> {
  if (!(await isAdmin(db))) return refuse("Only admins can edit the Vault ladder.");
  const steps = parseLadderForm(form);
  if (typeof steps === "string") return refuse(steps);
  const { data, error } = await db.rpc("admin_save_vault_ladder", {
    p_steps: steps.map((step) => ({ from_streak_day: step.fromStreakDay, amount_cents: step.amountCents })),
  });
  if (error) throw new Error(`Saving the Vault ladder failed: ${error.message}`);
  if (data === "saved") return { ok: true, message: "Ladder saved. It applies from tonight's close." };
  return refuse(LADDER_MESSAGES[data] ?? unexpected(data));
}

const cycleSchema = z.coerce.number().int().positive();

const CHARITY_MESSAGES: Record<string, (cycle: number) => string> = {
  "missing-charity": () => "Enter the charity's name.",
  "too-long": () => `The name is at most ${CHARITY_NAME_MAX} characters and the note at most ${CHARITY_NOTE_MAX}.`,
  "unknown-cycle": () => "Unknown cycle.",
  "already-donated": (cycle) => `Cycle ${cycle}'s donation is recorded; its charity can no longer change.`,
};

/** Sets a cycle's charity and an optional note (T291), until its donation is recorded. */
export async function setCycleCharity(db: Pick<Db, "rpc">, form: FormData): Promise<EditState> {
  if (!(await isAdmin(db))) return refuse("Only admins can set a cycle's charity.");
  const cycle = cycleSchema.safeParse(form.get("cycle") || undefined);
  if (!cycle.success) return refuse("Unknown cycle.");
  const name = text(form, "charity");
  const note = text(form, "note");
  if (!name) return refuse(CHARITY_MESSAGES["missing-charity"](cycle.data));
  if (name.length > CHARITY_NAME_MAX || note.length > CHARITY_NOTE_MAX) return refuse(CHARITY_MESSAGES["too-long"](cycle.data));
  const { data, error } = await db.rpc("admin_set_cycle_charity", { p_cycle: cycle.data, p_charity_name: name, p_note: note });
  if (error) throw new Error(`Saving the charity failed: ${error.message}`);
  if (data === "saved") return { ok: true, message: `Cycle ${cycle.data}'s charity saved.` };
  return refuse(CHARITY_MESSAGES[data]?.(cycle.data) ?? unexpected(data));
}

/** A receipt is shown as a link, so only an https URL is accepted. */
export function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:" && !/\s/.test(value);
  } catch {
    return false;
  }
}

/** A real calendar date written YYYY-MM-DD (2027-02-30 is not one). */
function isDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

const DONATION_MESSAGES: Record<string, (cycle: number) => string> = {
  "unknown-cycle": () => "Unknown cycle.",
  "already-donated": (cycle) => `Cycle ${cycle}'s donation is already recorded.`,
  "not-ended": (cycle) => `Cycle ${cycle} has not ended yet.`,
  "no-charity": (cycle) => `Set cycle ${cycle}'s charity first.`,
  "bad-amount": () => "The amount must be 0 or more.",
  "bad-date": (cycle) => `The date must be after cycle ${cycle} ended, and not in the future.`,
  "bad-receipt": () => "The receipt must be an https link.",
};

/**
 * Records a cycle's donation once (T291): its date, its amount in dollars (blank means the
 * cycle's Vault total) and the receipt link.
 */
export async function recordDonation(db: Pick<Db, "rpc">, form: FormData): Promise<EditState> {
  if (!(await isAdmin(db))) return refuse("Only admins can record a donation.");
  const cycle = cycleSchema.safeParse(form.get("cycle") || undefined);
  if (!cycle.success) return refuse("Unknown cycle.");
  const date = text(form, "donatedOn");
  const amount = text(form, "amount");
  const receipt = text(form, "receipt");
  if (!isDate(date)) return refuse("Enter the donation date as YYYY-MM-DD.");
  const cents = amount ? dollarsToCents(amount) : null;
  if (cents === undefined) return refuse(DONATION_MESSAGES["bad-amount"](cycle.data));
  if (!isHttpsUrl(receipt)) return refuse(DONATION_MESSAGES["bad-receipt"](cycle.data));
  const { data, error } = await db.rpc("admin_record_donation", {
    p_cycle: cycle.data,
    p_donated_on: date,
    // Null makes the database use the cycle's Vault total; the generated argument type omits null.
    p_donation_cents: cents as number,
    p_receipt_url: receipt,
  });
  if (error) throw new Error(`Recording the donation failed: ${error.message}`);
  if (data === "recorded") return { ok: true, message: `Cycle ${cycle.data}'s donation recorded.` };
  return refuse(DONATION_MESSAGES[data]?.(cycle.data) ?? unexpected(data));
}

/** "12", "12.5" or "12.50" dollars as cents; undefined for anything else, a negative included. */
export function dollarsToCents(value: string): number | undefined {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value.replace(/^\$/, ""));
  if (!match) return undefined;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return cents <= MAX_CENTS ? cents : undefined;
}

/**
 * Every cycle newest first, with its charity, its donation and its Vault total. Totals are read
 * only for cycles without a donation (the form prefills them), which keeps the read small.
 */
export async function readVaultAdmin(db: Pick<Db, "from">): Promise<AdminVaultCycle[]> {
  const cycles = await db
    .from("cycles_public")
    .select("number, start_date, end_date, charity_name, charity_note, donated_on, donation_cents, receipt_url")
    .order("number", { ascending: false });
  if (cycles.error) throw new Error(`Cycle lookup failed: ${cycles.error.message}`);
  const open = cycles.data.filter((row) => row.donated_on === null).map((row) => dbInteger(row.number, "number"));
  const deposits = open.length
    ? await db.from("vault_deposits").select("cycle_number, amount_cents").in("cycle_number", open)
    : { data: [], error: null };
  if (deposits.error) throw new Error(`Vault deposits lookup failed: ${deposits.error.message}`);
  const totals = new Map<number, number>();
  for (const row of deposits.data) {
    const cycle = dbInteger(row.cycle_number, "cycle_number");
    totals.set(cycle, (totals.get(cycle) ?? 0) + dbInteger(row.amount_cents, "amount_cents"));
  }
  return cycles.data.map((row) => {
    const number = dbInteger(row.number, "number");
    return {
      number,
      startDate: row.start_date,
      endDate: row.end_date,
      charityName: row.charity_name,
      charityNote: row.charity_note,
      donatedOn: row.donated_on,
      donationCents: row.donation_cents === null ? null : dbInteger(row.donation_cents, "donation_cents"),
      receiptUrl: row.receipt_url,
      vaultCents: row.donated_on === null ? (totals.get(number) ?? 0) : null,
    };
  });
}
