import { describe, expect, it } from "vitest";
import { fakeSupabase, type FakeResult } from "@/lib/testing/fakeSupabase";
import {
  dollarsToCents,
  isHttpsUrl,
  MAX_LADDER_ROWS,
  parseLadderForm,
  readVaultAdmin,
  recordDonation,
  saveVaultLadder,
  setCycleCharity,
} from "./adminVault";

const ADMIN: FakeResult = { data: true, error: null };
const NOT_ADMIN: FakeResult = { data: false, error: null };
const answer = (data: unknown): FakeResult => ({ data, error: null });

const formOf = (fields: Record<string, string>) => {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return form;
};
const ladderForm = (rows: [string, string][]) =>
  formOf(Object.fromEntries(rows.flatMap(([day, cents], i) => [[`day-${i}`, day], [`cents-${i}`, cents]])));

describe("parseLadderForm (T290)", () => {
  it("reads the filled rows lowest day first and skips blank rows (a removed step)", () => {
    expect(parseLadderForm(ladderForm([["10", "300"], ["", ""], [" 1 ", "200"]]))).toEqual([
      { fromStreakDay: 1, amountCents: 200 },
      { fromStreakDay: 10, amountCents: 300 },
    ]);
  });

  it.each([
    [[["1", "200"], ["10", ""]], "Row 2 needs both a streak day and an amount, or neither."],
    [[["1", "200"], ["0", "300"]], "Row 2: the streak day must be a whole number from 1."],
    [[["1", "200"], ["2.5", "300"]], "Row 2: the streak day must be a whole number from 1."],
    [[["1", "-1"]], "Row 1: the amount must be a whole number of cents, 0 or more."],
    [[["1", "2.5"]], "Row 1: the amount must be a whole number of cents, 0 or more."],
    [[["1", "99999999999"]], "Row 1: the amount must be a whole number of cents, 0 or more."],
    [[["2", "200"]], "The ladder needs a step for day 1."],
    [[["", ""]], "The ladder needs a step for day 1."],
    [[["1", "200"], ["1", "300"]], "Each streak day may appear only once."],
  ] as [[string, string][], string][])("refuses %j", (rows, message) => {
    expect(parseLadderForm(ladderForm(rows))).toBe(message);
  });

  it("refuses more rows than the cap", () => {
    const rows = Array.from({ length: MAX_LADDER_ROWS + 1 }, (_, i): [string, string] => [String(i + 1), "100"]);
    expect(parseLadderForm(ladderForm(rows))).toBe(`The ladder has at most ${MAX_LADDER_ROWS} steps.`);
  });
});

describe("saveVaultLadder (T290)", () => {
  const good = ladderForm([["1", "200"], ["10", "300"]]);

  it("sends the steps to the database as the signed-in admin", async () => {
    const { db, queries } = fakeSupabase([ADMIN, answer("saved")]);
    expect(await saveVaultLadder(db, good)).toEqual({ ok: true, message: "Ladder saved. It applies from tonight's close." });
    expect(queries[1]).toEqual([
      [
        "rpc",
        "admin_save_vault_ladder",
        {
          p_steps: [
            { from_streak_day: 1, amount_cents: 200 },
            { from_streak_day: 10, amount_cents: 300 },
          ],
        },
      ],
    ]);
  });

  it("refuses a non-admin and a bad form without writing", async () => {
    const notAdmin = fakeSupabase([NOT_ADMIN]);
    expect(await saveVaultLadder(notAdmin.db, good)).toEqual({ ok: false, message: "Only admins can edit the Vault ladder." });
    expect(notAdmin.queries).toHaveLength(1);
    const bad = fakeSupabase([ADMIN]);
    expect(await saveVaultLadder(bad.db, ladderForm([["2", "200"]]))).toEqual({ ok: false, message: "The ladder needs a step for day 1." });
    expect(bad.queries).toHaveLength(1);
  });

  it.each([
    ["bad-step", "Each step needs a whole streak day from 1 and an amount of 0 or more."],
    ["no-day-one", "The ladder needs a step for day 1."],
    ["duplicate-day", "Each streak day may appear only once."],
    ["maybe", "Unexpected answer: maybe"],
  ])("words the database's %s", async (status, message) => {
    expect(await saveVaultLadder(fakeSupabase([ADMIN, answer(status)]).db, good)).toEqual({ ok: false, message });
  });

  it("throws on a database error", async () => {
    await expect(saveVaultLadder(fakeSupabase([ADMIN, { data: null, error: { message: "down" } }]).db, good)).rejects.toThrow(
      "Saving the Vault ladder failed: down",
    );
  });
});

describe("setCycleCharity (T291)", () => {
  const charity = (over: Record<string, string> = {}) => formOf({ cycle: "2", charity: " Food Bank ", note: " Won the vote. ", ...over });

  it("saves the trimmed charity and note", async () => {
    const { db, queries } = fakeSupabase([ADMIN, answer("saved")]);
    expect(await setCycleCharity(db, charity())).toEqual({ ok: true, message: "Cycle 2's charity saved." });
    expect(queries[1]).toEqual([["rpc", "admin_set_cycle_charity", { p_cycle: 2, p_charity_name: "Food Bank", p_note: "Won the vote." }]]);
  });

  it("refuses a non-admin, an unknown cycle, a missing charity and overlong text without writing", async () => {
    expect(await setCycleCharity(fakeSupabase([NOT_ADMIN]).db, charity())).toEqual({ ok: false, message: "Only admins can set a cycle's charity." });
    for (const [over, message] of [
      [{ cycle: "x" }, "Unknown cycle."],
      [{ charity: "   " }, "Enter the charity's name."],
      [{ charity: "x".repeat(201) }, "The name is at most 200 characters and the note at most 1000."],
      [{ note: "x".repeat(1001) }, "The name is at most 200 characters and the note at most 1000."],
    ] as const) {
      const { db, queries } = fakeSupabase([ADMIN]);
      expect(await setCycleCharity(db, charity(over))).toEqual({ ok: false, message });
      expect(queries).toHaveLength(1);
    }
  });

  it.each([
    ["already-donated", "Cycle 2's donation is recorded; its charity can no longer change."],
    ["unknown-cycle", "Unknown cycle."],
    ["missing-charity", "Enter the charity's name."],
    ["maybe", "Unexpected answer: maybe"],
  ])("words the database's %s", async (status, message) => {
    expect(await setCycleCharity(fakeSupabase([ADMIN, answer(status)]).db, charity())).toEqual({ ok: false, message });
  });

  it("throws on a database error", async () => {
    await expect(setCycleCharity(fakeSupabase([ADMIN, { data: null, error: { message: "down" } }]).db, charity())).rejects.toThrow(
      "Saving the charity failed: down",
    );
  });
});

describe("recordDonation (T291)", () => {
  const donation = (over: Record<string, string> = {}) =>
    formOf({ cycle: "2", donatedOn: "2027-05-10", amount: "99.50", receipt: "https://example.org/r", ...over });

  it("records the date, the amount in cents and the receipt", async () => {
    const { db, queries } = fakeSupabase([ADMIN, answer("recorded")]);
    expect(await recordDonation(db, donation())).toEqual({ ok: true, message: "Cycle 2's donation recorded." });
    expect(queries[1]).toEqual([
      ["rpc", "admin_record_donation", { p_cycle: 2, p_donated_on: "2027-05-10", p_donation_cents: 9_950, p_receipt_url: "https://example.org/r" }],
    ]);
  });

  it("sends no amount when it is left blank, so the database uses the Vault total", async () => {
    const { db, queries } = fakeSupabase([ADMIN, answer("recorded")]);
    await recordDonation(db, donation({ amount: "" }));
    expect(queries[1][0][2]).toMatchObject({ p_donation_cents: null });
  });

  it("refuses a non-admin and bad input without writing", async () => {
    expect(await recordDonation(fakeSupabase([NOT_ADMIN]).db, donation())).toEqual({ ok: false, message: "Only admins can record a donation." });
    for (const [over, message] of [
      [{ cycle: "0" }, "Unknown cycle."],
      [{ donatedOn: "May 10" }, "Enter the donation date as YYYY-MM-DD."],
      [{ donatedOn: "2027-02-30" }, "Enter the donation date as YYYY-MM-DD."],
      [{ amount: "-5" }, "The amount must be 0 or more."],
      [{ amount: "ten" }, "The amount must be 0 or more."],
      [{ receipt: "http://example.org/r" }, "The receipt must be an https link."],
      [{ receipt: "javascript:alert(1)" }, "The receipt must be an https link."],
      [{ receipt: "" }, "The receipt must be an https link."],
    ] as const) {
      const { db, queries } = fakeSupabase([ADMIN]);
      expect(await recordDonation(db, donation(over))).toEqual({ ok: false, message });
      expect(queries).toHaveLength(1);
    }
  });

  it.each([
    ["unknown-cycle", "Unknown cycle."],
    ["already-donated", "Cycle 2's donation is already recorded."],
    ["not-ended", "Cycle 2 has not ended yet."],
    ["no-charity", "Set cycle 2's charity first."],
    ["bad-amount", "The amount must be 0 or more."],
    ["bad-date", "The date must be after cycle 2 ended, and not in the future."],
    ["bad-receipt", "The receipt must be an https link."],
    ["maybe", "Unexpected answer: maybe"],
  ])("words the database's %s", async (status, message) => {
    expect(await recordDonation(fakeSupabase([ADMIN, answer(status)]).db, donation())).toEqual({ ok: false, message });
  });

  it("throws on a database error", async () => {
    await expect(recordDonation(fakeSupabase([ADMIN, { data: null, error: { message: "down" } }]).db, donation())).rejects.toThrow(
      "Recording the donation failed: down",
    );
  });
});

describe("dollarsToCents and isHttpsUrl", () => {
  it("reads dollars with up to two decimals", () => {
    expect(dollarsToCents("12")).toBe(1_200);
    expect(dollarsToCents("$12.5")).toBe(1_250);
    expect(dollarsToCents("0.07")).toBe(7);
    for (const bad of ["", "1.234", "-1", "1e3", "99999999999"]) expect(dollarsToCents(bad)).toBeUndefined();
  });

  it("accepts only an https URL without spaces", () => {
    expect(isHttpsUrl("https://example.org/r?x=1")).toBe(true);
    for (const bad of ["http://example.org", "javascript:alert(1)", "https://exa mple.org", "nope"]) expect(isHttpsUrl(bad)).toBe(false);
  });
});

describe("readVaultAdmin (T290, T291)", () => {
  const cycleRow = (number: number, donated: boolean) => ({
    number,
    start_date: "2027-01-01",
    end_date: "2027-03-01",
    charity_name: donated ? "Food Bank" : null,
    charity_note: null,
    donated_on: donated ? "2027-03-10" : null,
    donation_cents: donated ? 9_900 : null,
    receipt_url: donated ? "https://example.org/r" : null,
  });

  it("lists cycles newest first, with the Vault total of each cycle not yet donated", async () => {
    const { db, queries } = fakeSupabase([
      answer([cycleRow(3, false), cycleRow(2, false), cycleRow(1, true)]),
      answer([
        { cycle_number: 3, amount_cents: 200 },
        { cycle_number: 3, amount_cents: 300 },
      ]),
    ]);
    const cycles = await readVaultAdmin(db);
    expect(cycles.map((cycle) => [cycle.number, cycle.vaultCents])).toEqual([
      [3, 500],
      [2, 0],
      [1, null],
    ]);
    expect(cycles[2]).toMatchObject({ charityName: "Food Bank", donatedOn: "2027-03-10", donationCents: 9_900, receiptUrl: "https://example.org/r" });
    expect(queries[0]).toEqual(expect.arrayContaining([["order", "number", { ascending: false }]]));
    expect(queries[1]).toEqual(expect.arrayContaining([["in", "cycle_number", [3, 2]]]));
  });

  it("reads no deposits when every cycle is donated, and throws when a read fails", async () => {
    const { db, queries } = fakeSupabase([answer([cycleRow(1, true)])]);
    await readVaultAdmin(db);
    expect(queries).toHaveLength(1);
    await expect(readVaultAdmin(fakeSupabase([{ data: null, error: { message: "boom" } }]).db)).rejects.toThrow("Cycle lookup failed: boom");
    await expect(readVaultAdmin(fakeSupabase([answer([cycleRow(2, false)]), { data: null, error: { message: "boom" } }]).db)).rejects.toThrow(
      "Vault deposits lookup failed: boom",
    );
  });
});
