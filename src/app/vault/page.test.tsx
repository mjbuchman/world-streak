// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VAULT_FUNDING_STATEMENT } from "@/config/vault";
import type { Donation, LadderStep, VaultBody } from "@/lib/vault";

const reads = vi.hoisted(() => ({ readLadder: vi.fn(), readVault: vi.fn(), readDonations: vi.fn() }));
vi.mock("@/lib/vaultRead", () => reads);
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn(async () => ({})) }));

import VaultPage from "./page";

const LADDER: LadderStep[] = [
  { fromStreakDay: 10, amountCents: 300 },
  { fromStreakDay: 1, amountCents: 200 },
];
const CYCLE = { number: 1, startDate: "2027-01-01", endDate: "2027-03-01", charityName: null };
const vault = (over: Partial<VaultBody> = {}): VaultBody => ({
  gameDate: "2027-01-04",
  closesAt: "2027-01-05T00:00:00.000Z",
  cycle: CYCLE,
  totalCents: 0,
  stakeCents: 200,
  nextStep: { streakDay: 10, amountCents: 300, inDays: 10 },
  deposits: [],
  lastDonation: null,
  ...over,
});
const DONATION: Donation = {
  cycleNumber: 1,
  charityName: "Food Bank",
  donatedOn: "2027-03-20",
  amountCents: 19_900,
  receiptUrl: "https://example.org/receipt",
  note: "Chosen by a vote on social media.",
};

beforeEach(() => {
  reads.readLadder.mockResolvedValue(LADDER);
  reads.readVault.mockResolvedValue(vault());
  reads.readDonations.mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const section = (name: string) => screen.getByRole("region", { name });

describe("/vault (T289)", () => {
  it("explains the ladder, that broken days add nothing and money is never removed, and who pays", async () => {
    render(await VaultPage());
    expect(screen.getByRole("heading", { level: 1, name: "How the Vault works" })).toBeTruthy();
    const rows = within(section("The ladder")).getAllByRole("row").map((row) => row.textContent);
    expect(rows).toEqual(["Streak dayCynic pays per survived day", "Days 1 to 9$2", "Day 10 on$3"]);
    expect(screen.getByText("A broken day adds nothing. Money added to the Vault is never taken out.")).toBeTruthy();
    expect(within(section("Who pays")).getByText(VAULT_FUNDING_STATEMENT)).toBeTruthy();
    expect(section("Where it goes").textContent).toContain("community votes on social media");
  });

  it("with no deposits and no donations, says so", async () => {
    render(await VaultPage());
    expect(within(section("This cycle: $0")).getByText("No deposits yet this cycle.")).toBeTruthy();
    expect(within(section("Where it goes")).getByText("No donations yet.")).toBeTruthy();
  });

  it("lists each deposit of the current cycle with its date, streak day and amount", async () => {
    const deposits = [
      { gameDate: "2027-01-03", streakDay: 2, amountCents: 200 },
      { gameDate: "2027-01-02", streakDay: 1, amountCents: 200 },
    ];
    reads.readVault.mockResolvedValue(vault({ totalCents: 400, deposits }));
    render(await VaultPage());
    const rows = within(section("This cycle: $4")).getAllByRole("row").map((row) => row.textContent);
    expect(rows).toEqual(["DateStreak dayAmount", "January 3, 20272$2", "January 2, 20271$2"]);
  });

  it("lists a recorded donation with its charity, amount, date and receipt", async () => {
    reads.readDonations.mockResolvedValue([DONATION]);
    render(await VaultPage());
    const donations = section("Where it goes");
    expect(within(donations).getByText("Cycle 1: $199 to Food Bank on March 20, 2027.")).toBeTruthy();
    expect(within(donations).getByText("Chosen by a vote on social media.")).toBeTruthy();
    expect(within(donations).getByRole("link", { name: "Receipt for cycle 1" }).getAttribute("href")).toBe("https://example.org/receipt");
    expect(within(donations).queryByText("No donations yet.")).toBeNull();
  });

  it("names this cycle's charity once an admin has set it (T291)", async () => {
    reads.readVault.mockResolvedValue(vault({ cycle: { ...CYCLE, charityName: "Shelter" } }));
    render(await VaultPage());
    expect(within(section("Where it goes")).getByText("This cycle's Vault goes to Shelter.")).toBeTruthy();
  });

  it("before the first cycle, says when deposits start", async () => {
    reads.readVault.mockResolvedValue(vault({ cycle: null, gameDate: "2026-12-20" }));
    render(await VaultPage());
    expect(within(section("This cycle")).getByText("The first cycle starts on January 1, 2027. Nothing is deposited before then.")).toBeTruthy();
  });

  it("opens with the home page's Vault card, with no link back to this page (T318)", async () => {
    reads.readVault.mockResolvedValue(vault({ totalCents: 400 }));
    const { container } = render(await VaultPage());
    const card = screen.getByRole("region", { name: "The Vault" });
    expect(container.querySelector("section")).toBe(card);
    expect(within(card).getByText("$4")).toBeTruthy();
    expect(within(card).getByText("+$2 tonight, if you survive.")).toBeTruthy();
    expect(within(card).queryByRole("link", { name: "How the Vault works" })).toBeNull();
  });

  it("sets the ladder, deposits, donations and funding as bordered poster panels (T318)", async () => {
    const css = readFileSync(path.join(process.cwd(), "src/components/VaultExplainer.module.css"), "utf8");
    const rule = (selector: string) => css.match(new RegExp(`^${selector.replace(/\./g, "\\.")} \\{([^}]*)\\}`, "m"))?.[1] ?? "";
    render(await VaultPage());
    for (const name of ["The ladder", "This cycle: $0", "Where it goes", "Who pays"]) expect(section(name).className).toMatch(/section/);
    expect(rule(".section")).toContain("var(--fs-color-border)");
    expect(rule(".section h2")).toContain("var(--fs-font-poster)");
  });

  it("never mentions a sweepstakes, a prize, an entry or winning money", async () => {
    reads.readVault.mockResolvedValue(vault({ totalCents: 200, deposits: [{ gameDate: "2027-01-02", streakDay: 1, amountCents: 200 }] }));
    reads.readDonations.mockResolvedValue([DONATION]);
    const { container } = render(await VaultPage());
    expect(container.textContent).not.toMatch(/sweepstake|prize|entry|entries|\bwin\b|winner/i);
  });
});
