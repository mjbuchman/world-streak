import { describe, expect, it } from "vitest";
import { fakeSupabase, type FakeResult } from "@/lib/testing/fakeSupabase";
import { readDonations, readLadder, readVault } from "./vaultRead";

const NOW = new Date("2027-01-04T12:00:00Z");
const LADDER: FakeResult = {
  data: [
    { from_streak_day: 1, amount_cents: 200 },
    { from_streak_day: 10, amount_cents: 300 },
  ],
  error: null,
};
const STREAK: FakeResult = { data: { current: 3, best: 3, current_start_date: "2027-01-01" }, error: null };
const CYCLE: FakeResult = { data: { number: 1, start_date: "2027-01-01", end_date: "2027-03-01" }, error: null };
const DEPOSITS: FakeResult = {
  data: [
    { game_date: "2027-01-03", streak_day: 3, amount_cents: 200 },
    { game_date: "2027-01-02", streak_day: 2, amount_cents: 200 },
    { game_date: "2027-01-01", streak_day: 1, amount_cents: 200 },
  ],
  error: null,
};

/** Answers each read by what it starts with: the table name, or the RPC. */
function fakeDb(answers: Partial<Record<"vault_ladder" | "world_streak" | "cycles_public" | "vault_deposits", FakeResult>> = {}) {
  const all = { vault_ladder: LADDER, world_streak: STREAK, cycles_public: CYCLE, vault_deposits: DEPOSITS, ...answers };
  return fakeSupabase((first) => all[first[1] as keyof typeof all]);
}

describe("readVault (T287)", () => {
  it("reads the ladder, the streak, today's cycle and that cycle's deposits", async () => {
    const { db, queries } = fakeDb();
    expect(await readVault(db, NOW)).toEqual({
      gameDate: "2027-01-04",
      closesAt: "2027-01-05T00:00:00.000Z",
      cycle: { number: 1, startDate: "2027-01-01", endDate: "2027-03-01" },
      totalCents: 600,
      stakeCents: 200,
      nextStep: { streakDay: 10, amountCents: 300, inDays: 7 },
      deposits: [
        { gameDate: "2027-01-03", streakDay: 3, amountCents: 200 },
        { gameDate: "2027-01-02", streakDay: 2, amountCents: 200 },
        { gameDate: "2027-01-01", streakDay: 1, amountCents: 200 },
      ],
    });
    const log = (start: string) => queries.find((query) => query[0][1] === start);
    expect(log("cycles_public")).toEqual(
      expect.arrayContaining([
        ["lte", "start_date", "2027-01-04"],
        ["gte", "end_date", "2027-01-04"],
      ]),
    );
    expect(log("vault_deposits")).toEqual(expect.arrayContaining([["eq", "cycle_number", 1]]));
  });

  it("before the first cycle, reads no deposits", async () => {
    const { db, queries } = fakeDb({ cycles_public: { data: null, error: null } });
    expect(await readVault(db, NOW)).toMatchObject({ cycle: null, totalCents: 0, deposits: [] });
    expect(queries.some((query) => query[0][1] === "vault_deposits")).toBe(false);
  });

  it.each(["vault_ladder", "world_streak", "cycles_public", "vault_deposits"] as const)("throws when the %s read fails", async (name) => {
    const { db } = fakeDb({ [name]: { data: null, error: { message: "boom" } } });
    await expect(readVault(db, NOW)).rejects.toThrow(/boom/);
  });

  it("reads the ladder as steps", async () => {
    const { db } = fakeDb();
    expect(await readLadder(db)).toEqual([
      { fromStreakDay: 1, amountCents: 200 },
      { fromStreakDay: 10, amountCents: 300 },
    ]);
  });

  it("refuses a malformed amount rather than reading it as zero", async () => {
    const { db } = fakeDb({ vault_deposits: { data: [{ game_date: "2027-01-01", streak_day: 1, amount_cents: "2" }], error: null } });
    await expect(readVault(db, NOW)).rejects.toThrow(/amount_cents/);
  });
});

describe("readDonations (T289)", () => {
  const donated = {
    number: 2,
    charity_name: "Food Bank",
    donated_on: "2027-05-10",
    donation_cents: 9_900,
    receipt_url: "https://example.org/receipt",
    charity_note: "Chosen by vote.",
  };

  it("reads recorded donations newest cycle first, skipping a cycle with its record only half filled in", async () => {
    const half = { ...donated, number: 1, charity_name: null };
    const { db, queries } = fakeSupabase([{ data: [donated, half], error: null }]);
    expect(await readDonations(db)).toEqual([
      { cycleNumber: 2, charityName: "Food Bank", donatedOn: "2027-05-10", amountCents: 9_900, receiptUrl: "https://example.org/receipt", note: "Chosen by vote." },
    ]);
    expect(queries[0]).toEqual(
      expect.arrayContaining([
        ["not", "donated_on", "is", null],
        ["order", "number", { ascending: false }],
      ]),
    );
  });

  it.each(["javascript:alert(1)", "http://example.org/receipt", "not a url"])("drops a receipt link that is not https (%s)", async (receipt_url) => {
    const { db } = fakeSupabase([{ data: [{ ...donated, receipt_url }], error: null }]);
    expect((await readDonations(db))[0].receiptUrl).toBeNull();
  });

  it("throws when the read fails", async () => {
    const { db } = fakeSupabase([{ data: null, error: { message: "boom" } }]);
    await expect(readDonations(db)).rejects.toThrow(/boom/);
  });
});
