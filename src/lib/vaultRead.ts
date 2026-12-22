// Server side of the Vault (T287): its queries and their strict parsing, kept apart from
// src/lib/vault.ts, which the browser loads.
import type { SupabaseClient } from "@supabase/supabase-js";
import { dbInteger } from "@/lib/db/numeric";
import { gameDateAt } from "@/lib/gameDay";
import type { Database } from "@/lib/supabase/database.types";
import { type Donation, type LadderStep, type VaultCycle, type VaultDeposit, vaultBody, type VaultBody } from "@/lib/vault";

type Db = Pick<SupabaseClient<Database>, "from" | "rpc">;

/** This cycle's deposits; none before the first cycle. */
async function readDeposits(db: Db, cycle: VaultCycle | null): Promise<VaultDeposit[]> {
  if (!cycle) return [];
  const { data, error } = await db
    .from("vault_deposits")
    .select("game_date, streak_day, amount_cents")
    .eq("cycle_number", cycle.number)
    .order("game_date", { ascending: false });
  if (error) throw new Error(`Vault deposits lookup failed: ${error.message}`);
  return data.map((row) => ({
    gameDate: row.game_date,
    streakDay: dbInteger(row.streak_day, "streak_day"),
    amountCents: dbInteger(row.amount_cents, "amount_cents"),
  }));
}

/** The Vault ladder as it stands (public). */
export async function readLadder(db: Db): Promise<LadderStep[]> {
  const { data, error } = await db.from("vault_ladder").select("from_streak_day, amount_cents");
  if (error) throw new Error(`Vault ladder lookup failed: ${error.message}`);
  return data.map((step) => ({
    fromStreakDay: dbInteger(step.from_streak_day, "from_streak_day"),
    amountCents: dbInteger(step.amount_cents, "amount_cents"),
  }));
}

/** The receipt link goes into an href, so anything but an https URL (a `javascript:` one) is dropped. */
function httpsOnly(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

/** Every recorded donation, newest cycle first (T289). A cycle counts once its charity, date and amount are all set. */
export async function readDonations(db: Db): Promise<Donation[]> {
  const { data, error } = await db
    .from("cycles_public")
    .select("number, charity_name, donated_on, donation_cents, receipt_url, charity_note")
    .not("donated_on", "is", null)
    .order("number", { ascending: false });
  if (error) throw new Error(`Donations lookup failed: ${error.message}`);
  return data.flatMap((row) =>
    row.charity_name && row.donated_on && row.donation_cents !== null
      ? [
          {
            cycleNumber: dbInteger(row.number, "number"),
            charityName: row.charity_name,
            donatedOn: row.donated_on,
            amountCents: dbInteger(row.donation_cents, "donation_cents"),
            receiptUrl: httpsOnly(row.receipt_url),
            note: row.charity_note,
          },
        ]
      : [],
  );
}

/**
 * Reads the Vault as of `now`: the ladder, the world streak and the current cycle side by side, then
 * that cycle's deposits. All of it is public; the endpoint passes the service-role client only so
 * that it reads no cookies.
 */
export async function readVault(db: Db, now: Date): Promise<VaultBody> {
  const today = gameDateAt(now);
  const [ladder, streakReply, cycleReply, donations] = await Promise.all([
    readLadder(db),
    db.rpc("world_streak").single(),
    // Today's cycle, or before cycle 1 the one about to start, so the Vault shows open (T343, DECISIONS).
    db
      .from("cycles_public")
      .select("number, start_date, end_date, charity_name")
      .gte("end_date", today)
      .order("start_date", { ascending: true })
      .limit(1)
      .maybeSingle(),
    readDonations(db),
  ]);
  if (streakReply.error) throw new Error(`World streak lookup failed: ${streakReply.error.message}`);
  if (cycleReply.error) throw new Error(`Cycle lookup failed: ${cycleReply.error.message}`);

  const row = cycleReply.data;
  // The view's columns are nullable in the generated types; a cycle row always has all three.
  const cycle = row
    ? { number: dbInteger(row.number, "number"), startDate: String(row.start_date), endDate: String(row.end_date), charityName: row.charity_name }
    : null;
  return vaultBody({
    now,
    ladder,
    streak: dbInteger(streakReply.data.current, "current"),
    cycle,
    deposits: await readDeposits(db, cycle),
    lastDonation: donations[0] ?? null,
  });
}
