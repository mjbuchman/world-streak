import { describe, expect, it } from "vitest";
import { fakeSupabase, type FakeResult as Result } from "@/lib/testing/fakeSupabase";
import { canDraw, drawCycle, markPaid, payoutDeadline, readDrawCycles, readWinners } from "./draw";

describe("canDraw", () => {
  const today = "2027-03-05";
  it("is true only for a won cycle that has ended and has no winner yet", () => {
    expect(canDraw({ endDate: "2027-03-01", goalReachedOn: "2027-01-30", drawnAt: null }, today)).toBe(true);
    expect(canDraw({ endDate: "2027-03-05", goalReachedOn: "2027-01-30", drawnAt: null }, today)).toBe(false);
    expect(canDraw({ endDate: "2027-03-01", goalReachedOn: null, drawnAt: null }, today)).toBe(false);
    expect(canDraw({ endDate: "2027-03-01", goalReachedOn: "2027-01-30", drawnAt: "2027-03-02T00:00:00Z" }, today)).toBe(false);
  });
});

/** A client whose calls answer `results` in order, recording each call and its builder steps. */
function fakeDb(results: Result[]) {
  const { db, queries } = fakeSupabase(results);
  return { db, calls: queries };
}

const ADMIN: Result = { data: true, error: null };
const form = (cycle: string) => {
  const data = new FormData();
  data.set("cycle", cycle);
  return data;
};
describe("drawCycle (T269)", () => {
  it("asks the database to draw the cycle; the app picks nothing", async () => {
    const { db, calls } = fakeDb([ADMIN, { data: "drawn", error: null }]);
    expect(await drawCycle(db, form("1"))).toEqual({ ok: true, message: "Cycle 1 drawn." });
    expect(calls).toEqual([[["rpc", "is_admin"]], [["rpc", "admin_draw_winner", { p_cycle: 1 }]]]);
  });

  it("refuses anyone who is not an admin, before drawing", async () => {
    const { db, calls } = fakeDb([{ data: false, error: null }]);
    expect(await drawCycle(db, form("1"))).toEqual({ ok: false, message: "Only admins can draw a winner." });
    expect(calls).toHaveLength(1);
  });

  it.each(["", "zero", "0", "1.5"])("refuses the cycle %j", async (cycle) => {
    const { db, calls } = fakeDb([ADMIN]);
    expect(await drawCycle(db, form(cycle))).toEqual({ ok: false, message: "Unknown cycle." });
    expect(calls).toHaveLength(1);
  });

  it.each([
    ["already-drawn", "Cycle 1 already has a winner."],
    ["not-ready", "Cycle 1 cannot be drawn yet."],
    ["no-tickets", "Cycle 1 has no entries left to draw from."],
    ["maybe", "Unexpected answer: maybe"],
  ])("reports %s", async (status, message) => {
    const { db } = fakeDb([ADMIN, { data: status, error: null }]);
    expect(await drawCycle(db, form("1"))).toEqual({ ok: false, message });
  });

  it("throws on a database error", async () => {
    await expect(drawCycle(fakeDb([ADMIN, { data: null, error: { message: "down" } }]).db, form("1"))).rejects.toThrow(
      "Drawing the winner failed: down",
    );
  });
});

describe("readDrawCycles", () => {
  it("lists every cycle, newest first", async () => {
    const row = { number: 1, start_date: "2027-01-01", end_date: "2027-03-01", goal_reached_on: null, drawn_at: null, paid_on: null };
    const { db, calls } = fakeDb([{ data: [row], error: null }]);
    expect(await readDrawCycles(db)).toEqual([
      { number: 1, startDate: "2027-01-01", endDate: "2027-03-01", goalReachedOn: null, drawnAt: null, paidOn: null },
    ]);
    expect(calls[0]).toEqual([
      ["from", "cycles_public"],
      ["select", "number, start_date, end_date, goal_reached_on, drawn_at, paid_on"],
      ["order", "number", { ascending: false }],
    ]);
    await expect(readDrawCycles(fakeDb([{ data: null, error: { message: "down" } }]).db)).rejects.toThrow("Cycle lookup failed: down");
  });
});

describe("payoutDeadline", () => {
  it("is 45 days after the cycle's last day", () => {
    expect(payoutDeadline("2027-03-01")).toBe("2027-04-15");
  });
});

describe("readWinners (T125)", () => {
  it("maps each drawn cycle to its winner's email, verification and draw audit (T270)", async () => {
    const row = { cycle_number: 1, email: "w@example.com", email_verified: false, ticket_count: 6, ticket_index: 4 };
    const { db, calls } = fakeDb([{ data: [row], error: null }]);
    expect(await readWinners(db)).toEqual(
      new Map([[1, { email: "w@example.com", verified: false, audit: { ticketCount: 6, ticketIndex: 4 } }]]),
    );
    expect(calls[0]).toEqual([["rpc", "admin_cycle_winners"]]);
    // A cycle drawn before T269 stored no audit values.
    const noEmail = fakeDb([{ data: [{ cycle_number: 2, email: null, email_verified: false, ticket_count: null, ticket_index: null }], error: null }]);
    expect((await readWinners(noEmail.db)).get(2)).toEqual({ email: "(no email)", verified: false, audit: null });
    await expect(readWinners(fakeDb([{ data: null, error: { message: "down" } }]).db)).rejects.toThrow("Winner lookup failed: down");
  });
});

describe("markPaid (T125)", () => {
  it("marks a drawn cycle paid", async () => {
    const { db, calls } = fakeDb([ADMIN, { data: "paid", error: null }]);
    expect(await markPaid(db, form("1"))).toEqual({ ok: true, message: "Cycle 1 marked paid." });
    expect(calls[1]).toEqual([["rpc", "admin_mark_paid", { p_cycle: 1 }]]);
  });

  it("refuses anyone who is not an admin, and a malformed cycle", async () => {
    const notAdmin = fakeDb([{ data: false, error: null }]);
    expect(await markPaid(notAdmin.db, form("1"))).toEqual({ ok: false, message: "Only admins can mark a prize paid." });
    expect(notAdmin.calls).toHaveLength(1);
    const bad = fakeDb([ADMIN]);
    expect(await markPaid(bad.db, form("x"))).toEqual({ ok: false, message: "Unknown cycle." });
    expect(bad.calls).toHaveLength(1);
  });

  it.each([
    ["not-drawn", "Cycle 1 has no winner yet."],
    ["already-paid", "Cycle 1 is already marked paid."],
    ["maybe", "Unexpected answer: maybe"],
  ])("reports %s", async (status, message) => {
    expect(await markPaid(fakeDb([ADMIN, { data: status, error: null }]).db, form("1"))).toEqual({ ok: false, message });
  });

  it("throws on a database error", async () => {
    await expect(markPaid(fakeDb([ADMIN, { data: null, error: { message: "down" } }]).db, form("1"))).rejects.toThrow(
      "Marking the prize paid failed: down",
    );
  });
});
