// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminVaultCycle } from "@/lib/adminVault";

const mocks = vi.hoisted(() => ({
  requireAdminPage: vi.fn(async () => ({ kind: "session" })),
  readVaultAdmin: vi.fn<() => Promise<AdminVaultCycle[]>>(),
  readLadder: vi.fn(async () => [
    { fromStreakDay: 10, amountCents: 300 },
    { fromStreakDay: 1, amountCents: 200 },
  ]),
}));
vi.mock("@/lib/adminPage", () => ({ requireAdminPage: mocks.requireAdminPage }));
vi.mock("@/lib/adminVault", () => ({ readVaultAdmin: mocks.readVaultAdmin }));
vi.mock("@/lib/vaultRead", () => ({ readLadder: mocks.readLadder }));
vi.mock("@/app/admin/actions", () => ({ saveVaultLadderAction: vi.fn(), setCycleCharityAction: vi.fn(), recordDonationAction: vi.fn() }));

import VaultAdminPage, { metadata } from "./page";

const cycle = (over: Partial<AdminVaultCycle>): AdminVaultCycle => ({
  number: 1,
  startDate: "2027-01-01",
  endDate: "2027-03-01",
  charityName: null,
  charityNote: null,
  donatedOn: null,
  donationCents: null,
  receiptUrl: null,
  vaultCents: 0,
  ...over,
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-05-15T12:00:00Z"));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

const section = (name: string) => screen.getByRole("region", { name });

describe("/admin/vault (T290, T291)", () => {
  it("is admin only and kept out of search engines", async () => {
    mocks.readVaultAdmin.mockResolvedValue([]);
    render(await VaultAdminPage());
    expect(mocks.requireAdminPage).toHaveBeenCalled();
    expect(metadata.robots).toEqual({ index: false });
  });

  it("shows the ladder lowest step first", async () => {
    mocks.readVaultAdmin.mockResolvedValue([]);
    render(await VaultAdminPage());
    expect(within(section("Ladder")).getByLabelText("Step 1: from streak day")).toHaveProperty("value", "1");
    expect(within(section("Ladder")).getByLabelText("Step 2: cents per survived day")).toHaveProperty("value", "300");
  });

  it("per cycle: charity form, then the donation form once ended with a charity, prefilled with the total", async () => {
    mocks.readVaultAdmin.mockResolvedValue([
      cycle({ number: 4, startDate: "2027-05-01", endDate: "2027-06-29" }),
      cycle({ number: 3, startDate: "2027-03-02", endDate: "2027-04-30", vaultCents: 12_350 }),
      cycle({ number: 2, startDate: "2027-03-02", endDate: "2027-04-30", charityName: "Shelter", vaultCents: 12_300 }),
    ]);
    render(await VaultAdminPage());
    expect(within(section("Cycle 4")).getByText("The donation can be recorded after the cycle ends.")).toBeTruthy();
    expect(within(section("Cycle 3")).getByText("Set the charity before recording the donation.")).toBeTruthy();
    expect(within(section("Cycle 3")).getByRole("button", { name: "Save cycle 3's charity" })).toBeTruthy();
    expect(within(section("Cycle 2")).getByLabelText("Amount in dollars")).toHaveProperty("value", "123");
    expect(within(section("Cycle 2")).getByText(/Vault: \$123/)).toBeTruthy();
  });

  it("shows a recorded donation read only, with its receipt", async () => {
    mocks.readVaultAdmin.mockResolvedValue([
      cycle({ charityName: "Food Bank", charityNote: "Won the vote.", donatedOn: "2027-03-10", donationCents: 9_950, receiptUrl: "https://example.org/r", vaultCents: null }),
    ]);
    render(await VaultAdminPage());
    const done = section("Cycle 1");
    expect(within(done).queryByRole("textbox")).toBeNull();
    expect(within(done).queryByRole("button")).toBeNull();
    expect(done.textContent).toContain("Won the vote.");
    expect(within(done).getByRole("link", { name: "Receipt" }).getAttribute("href")).toBe("https://example.org/r");
  });
});
