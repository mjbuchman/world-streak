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
const CYCLE: FakeResult = { data: { number: 1, start_date: "2027-01-01", end_date: "2027-03-01", charity_name: "Food Bank" }, error: null };
const DONATIONS: FakeResult = {
  data: [
    { number: 3, charity_name: "Shelter", donated_on: "2027-07-02", donation_cents: 12_000, receipt_url: "https://example.org/3", charity_note: null },
    { number: 2, charity_name: "Food Bank", donated_on: "2027-05-10", donation_cents: 9_900, receipt_url: null, charity_note: null },
  ],
  error: null,
};
const DEPOSITS: FakeResult = {
  data: [
    { game_date: "2027-01-03", streak_day: 3, amount_cents: 200 },
    { game_date: "2027-01-02", streak_day: 2, amount_cents: 200 },
    { game_date: "2027-01-01", streak_day: 1, amount_cents: 200 },
  ],
  error: null,
};

type Read = "vault_ladder" | "world_streak" | "cycles_public" | "donations" | "vault_deposits";

/**
 * Answers each read by what it starts with: the table name, or the RPC. cycles_public is read
 * twice, today's cycle first and then the donations.
 */
function fakeDb(answers: Partial<Record<Read, FakeResult>> = {}) {
  const all = { vault_ladder: LADDER, world_streak: STREAK, cycles_public: CYCLE, donations: DONATIONS, vault_deposits: DEPOSITS, ...answers };
  let cycleReads = 0;
  return fakeSupabase((first) => (first[1] === "cycles_public" && cycleReads++ > 0 ? all.donations : all[first[1] as Read]));
}

describe("readVault (T287)", () => {
  it("reads the ladder, the streak, today's cycle with its charity, that cycle's deposits and the last donation", async () => {
    const { db, queries } = fakeDb();
    expect(await readVault(db, NOW)).toEqual({
      gameDate: "2027-01-04",
      closesAt: "2027-01-05T00:00:00.000Z",
      cycle: { number: 1, startDate: "2027-01-01", endDate: "2027-03-01", charityName: "Food Bank" },
      totalCents: 600,
      stakeCents: 200,
      nextStep: { streakDay: 10, amountCents: 300, inDays: 7 },
      deposits: [
        { gameDate: "2027-01-03", streakDay: 3, amountCents: 200 },
        { gameDate: "2027-01-02", streakDay: 2, amountCents: 200 },
        { gameDate: "2027-01-01", streakDay: 1, amountCents: 200 },
      ],
      lastDonation: { cycleNumber: 3, charityName: "Shelter", donatedOn: "2027-07-02", amountCents: 12_000, receiptUrl: "https://example.org/3", note: null },
    });
    const log = (start: string) => queries.find((query) => query[0][1] === start);
    // Today's cycle, or the next one to start (T343): the earliest cycle not yet over.
    expect(log("cycles_public")).toEqual(
      expect.arrayContaining([
        ["gte", "end_date", "2027-01-04"],
        ["order", "start_date", { ascending: true }],
        ["limit", 1],
      ]),
    );
    expect(log("cycles_public")).not.toEqual(expect.arrayContaining([expect.arrayContaining(["lte"])]));
    expect(log("vault_deposits")).toEqual(expect.arrayContaining([["eq", "cycle_number", 1]]));
  });

  it("before cycle 1 starts, shows cycle 1 open with nothing in it and tonight at streak day 1 (T343)", async () => {
    // The world streak (3 here) runs before the cycle, so none of it counts towards the ladder.
    const { db } = fakeDb({ vault_deposits: { data: [], error: null } });
    expect(await readVault(db, new Date("2026-12-21T12:00:00Z"))).toMatchObject({
      cycle: { number: 1, startDate: "2027-01-01" },
      totalCents: 0,
      stakeCents: 200,
      nextStep: { streakDay: 10, inDays: 10 },
      deposits: [],
    });
  });

  it("with no cycle left to come, reads no deposits", async () => {
    const { db, queries } = fakeDb({ cycles_public: { data: null, error: null }, donations: { data: [], error: null } });
    expect(await readVault(db, NOW)).toMatchObject({ cycle: null, totalCents: 0, deposits: [], lastDonation: null });
    expect(queries.some((query) => query[0][1] === "vault_deposits")).toBe(false);
  });

  it.each(["vault_ladder", "world_streak", "cycles_public", "donations", "vault_deposits"] as const)("throws when the %s read fails", async (name) => {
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
