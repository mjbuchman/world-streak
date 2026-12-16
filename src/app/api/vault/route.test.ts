import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const readVault = vi.hoisted(() => vi.fn());
const adminClient = vi.hoisted(() => ({ admin: true }));

vi.mock("@/lib/vaultRead", () => ({ readVault }));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => adminClient }));
// The shared route helpers import the cookie client; the Vault never uses it (fails if it does).
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => {
    throw new Error("the Vault must not read the session");
  },
}));

let GET: () => Promise<Response>;

const vault = {
  gameDate: "2027-01-04",
  closesAt: "2027-01-05T00:00:00.000Z",
  cycle: { number: 1, startDate: "2027-01-01", endDate: "2027-03-01", charityName: null },
  totalCents: 600,
  stakeCents: 200,
  nextStep: { streakDay: 10, amountCents: 300, inDays: 7 },
  deposits: [{ gameDate: "2027-01-03", streakDay: 3, amountCents: 200 }],
  lastDonation: null,
};

beforeEach(async () => {
  readVault.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.useFakeTimers({ toFake: ["Date"] });
  // A fresh module per test, so the endpoint's own cache starts empty.
  vi.resetModules();
  ({ GET } = await import("./route"));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("GET /api/vault (T287)", () => {
  it("answers the Vault for now, read with the service role, cached publicly for 30 s", async () => {
    vi.setSystemTime(new Date("2027-01-04T12:00:00Z"));
    readVault.mockResolvedValue(vault);

    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(vault);
    expect(response.headers.get("cache-control")).toBe("public, s-maxage=30, stale-while-revalidate=30");

    const [client, now] = readVault.mock.calls[0];
    expect(client).toBe(adminClient);
    expect(now.toISOString()).toBe("2027-01-04T12:00:00.000Z");
  });

  it("is not cached in the final second before the deadline, when the close changes it", async () => {
    vi.setSystemTime(new Date("2027-01-04T23:59:59.500Z"));
    readVault.mockResolvedValue(vault);
    expect((await GET()).headers.get("cache-control")).toBe("no-store");
  });

  it("reads the database once for many requests in one window", async () => {
    vi.setSystemTime(new Date("2027-01-04T12:00:00Z"));
    readVault.mockResolvedValue(vault);
    await Promise.all(Array.from({ length: 50 }, () => GET()));
    expect(readVault).toHaveBeenCalledTimes(1);
  });

  it("answers the last good reading as stale, uncached, while the database fails, then 503", async () => {
    vi.setSystemTime(new Date("2027-01-04T12:00:00Z"));
    readVault.mockResolvedValueOnce(vault).mockRejectedValue(new Error("connection refused"));
    await GET();
    vi.setSystemTime(new Date("2027-01-04T12:01:00Z"));
    const stale = await GET();
    expect(await stale.json()).toEqual({ ...vault, stale: true });
    expect(stale.headers.get("cache-control")).toBe("no-store");

    vi.setSystemTime(new Date("2027-01-04T12:05:01Z"));
    const gone = await GET();
    expect(gone.status).toBe(503);
    expect(await gone.json()).toEqual({ error: "unavailable" });
  });
});
