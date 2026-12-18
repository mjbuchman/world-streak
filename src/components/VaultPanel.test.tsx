// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CYNIC_LINES } from "@/config/cynic";
import type { VaultBody } from "@/lib/vault";
import { VaultPanel } from "./VaultPanel";

const vault = (over: Partial<VaultBody> = {}): VaultBody => ({
  gameDate: "2027-01-04",
  closesAt: "2027-01-05T00:00:00.000Z",
  cycle: { number: 1, startDate: "2027-01-01", endDate: "2027-03-01", charityName: null },
  totalCents: 600,
  stakeCents: 200,
  nextStep: { streakDay: 10, amountCents: 300, inDays: 7 },
  deposits: [{ gameDate: "2027-01-03", streakDay: 3, amountCents: 200 }],
  lastDonation: null,
  ...over,
});

let fetchSpy: ReturnType<typeof vi.fn<typeof fetch>>;
let visibility: DocumentVisibilityState = "visible";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const advance = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const flush = () => advance(0);
const panel = () => screen.getByRole("region", { name: "The Vault" });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2027-01-04T12:00:00Z"));
  visibility = "visible";
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visibility });
  fetchSpy = vi.fn<typeof fetch>(async () => json(vault()));
  vi.stubGlobal("fetch", fetchSpy);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("VaultPanel (T288)", () => {
  it("shows the cycle's total, tonight's stake, the next step, Cynic's line and the link to how it works", async () => {
    render(<VaultPanel />);
    await flush();
    expect(fetchSpy).toHaveBeenCalledWith("/api/vault");
    expect(panel().textContent).toContain("Cycle 1");
    expect(screen.getByText("$6")).toBeTruthy();
    expect(screen.getByText("+$2 tonight, if you survive.")).toBeTruthy();
    expect(screen.getByText("7 more days until Cynic pays $3")).toBeTruthy();
    expect(screen.getByText(CYNIC_LINES.stake)).toBeTruthy();
    expect(screen.getByRole("link", { name: "How the Vault works" }).getAttribute("href")).toBe("/vault");
  });

  it("says plainly when a new cycle's Vault is still empty", async () => {
    fetchSpy.mockImplementation(async () => json(vault({ totalCents: 0, deposits: [] })));
    render(<VaultPanel />);
    await flush();
    expect(screen.getByText("$0")).toBeTruthy();
    expect(screen.getByText("Nothing in the Vault yet this cycle.")).toBeTruthy();
    expect(screen.getByText("+$2 tonight, if you survive.")).toBeTruthy();
  });

  it("at the top step, says the top rate instead of a next step", async () => {
    fetchSpy.mockImplementation(async () => json(vault({ totalCents: 15_000, stakeCents: 500, nextStep: null })));
    render(<VaultPanel />);
    await flush();
    expect(screen.getByText("$150")).toBeTruthy();
    expect(screen.getByText("+$5 tonight, if you survive.")).toBeTruthy();
    expect(screen.getByText("Top rate. Cynic pays $5 for every night the world survives.")).toBeTruthy();
    expect(screen.queryByText(/more days? until/)).toBeNull();
  });

  it("before the first cycle, says when the Vault opens and promises no stake", async () => {
    fetchSpy.mockImplementation(async () => json(vault({ gameDate: "2026-12-20", cycle: null, totalCents: 0, deposits: [] })));
    render(<VaultPanel />);
    await flush();
    expect(screen.getByText("The Vault opens on January 1, 2027. Nothing is deposited before then.")).toBeTruthy();
    expect(screen.queryByText(/tonight, if you survive/)).toBeNull();
  });

  it("draws the vault door with a glowing keyhole in every state, the loading and failed ones too (T311)", async () => {
    fetchSpy.mockImplementationOnce(async () => json({ error: "unavailable" }, 503));
    const { container } = render(<VaultPanel />);
    const door = () => container.querySelector("section > div > svg[aria-hidden='true']");
    expect(door()).toBeTruthy();
    await flush();
    expect(screen.getByText("The Vault is unavailable right now.")).toBeTruthy();
    expect(door()?.getAttribute("class")).toMatch(/glow/);
  });

  it("shows a spinner while loading", () => {
    fetchSpy.mockImplementation(() => new Promise(() => undefined));
    render(<VaultPanel />);
    expect(screen.getByRole("status").textContent).toBe("Loading the Vault");
  });

  it("says the Vault is unavailable when the first read fails, and keeps a good reading after a later failure", async () => {
    fetchSpy.mockImplementationOnce(async () => json({ error: "unavailable" }, 503));
    render(<VaultPanel />);
    await flush();
    expect(screen.getByText("The Vault is unavailable right now.")).toBeTruthy();

    await advance(60_000);
    expect(screen.getByText("$6")).toBeTruthy();
    fetchSpy.mockImplementation(async () => json({ nonsense: true }));
    await advance(60_000);
    expect(screen.getByText("$6")).toBeTruthy();
  });

  it("polls about once a minute, only while the tab is visible", async () => {
    render(<VaultPanel />);
    await flush();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    await advance(60_000);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    visibility = "hidden";
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    await advance(180_000);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("names this cycle's charity once chosen, and the last donation with its receipt once recorded (T291)", async () => {
    fetchSpy.mockImplementation(async () =>
      json(
        vault({
          cycle: { number: 2, startDate: "2027-03-02", endDate: "2027-04-30", charityName: "Shelter" },
          lastDonation: { cycleNumber: 1, charityName: "Food Bank", donatedOn: "2027-03-05", amountCents: 9_900, receiptUrl: "https://example.org/r", note: null },
        }),
      ),
    );
    render(<VaultPanel />);
    await flush();
    expect(screen.getByText("This cycle's Vault goes to Shelter.")).toBeTruthy();
    expect(screen.getByText("Cycle 1 gave $99 to Food Bank on March 5, 2027.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Receipt for cycle 1" }).getAttribute("href")).toBe("https://example.org/r");
  });

  it("names no charity and no donation before they are recorded", async () => {
    render(<VaultPanel />);
    await flush();
    expect(panel().textContent).not.toMatch(/goes to|gave/);
    expect(screen.queryByRole("link", { name: /Receipt/ })).toBeNull();
  });

  it("uses one day, not days, when the step is a single night away", async () => {
    fetchSpy.mockImplementation(async () => json(vault({ nextStep: { streakDay: 10, amountCents: 300, inDays: 1 } })));
    render(<VaultPanel />);
    await flush();
    expect(screen.getByText("1 more day until Cynic pays $3")).toBeTruthy();
  });
});
