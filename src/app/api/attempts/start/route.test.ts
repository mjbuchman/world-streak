import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hashIp } from "@/lib/ipLimit";

const startAttempt = vi.hoisted(() => vi.fn());
const getOrCreatePlayer = vi.hoisted(() => vi.fn());
const cookieJar = vi.hoisted(() => ({ jar: true }));
const adminClient = vi.hoisted(() => ({ admin: true }));
const store = vi.hoisted(() => ({ store: true }));
const supabaseAttemptStore = vi.hoisted(() => vi.fn(() => store));

vi.mock("next/headers", () => ({ cookies: async () => cookieJar }));
vi.mock("@/lib/player", () => ({ getOrCreatePlayer }));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => adminClient }));
vi.mock("@/lib/attempts/start", () => ({ startAttempt }));
vi.mock("@/lib/attempts/store", () => ({ supabaseAttemptStore }));
const verifyDayStart = vi.hoisted(() => vi.fn());
vi.mock("@/lib/turnstile", async (original) => ({ ...(await original<typeof import("@/lib/turnstile")>()), verifyDayStart }));

import { POST } from "./route";

const post = (ip = "203.0.113.7", token?: string) =>
  POST(
    new Request("http://localhost/api/attempts/start", {
      method: "POST",
      headers: { "x-forwarded-for": ip, ...(token ? { "x-turnstile-token": token } : {}) },
    }),
  );

beforeEach(() => {
  startAttempt.mockReset();
  getOrCreatePlayer.mockReset();
  getOrCreatePlayer.mockResolvedValue("player-1");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("POST /api/attempts/start", () => {
  it("starts the cookie player's attempt with no sign-in, using the admin store, and passes the result through", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-08T12:34:56Z"));
    const fill = (array: Uint32Array) => {
      array[0] = 3_000_000_000;
      return array;
    };
    vi.spyOn(crypto, "getRandomValues").mockImplementation(fill as typeof crypto.getRandomValues);
    startAttempt.mockResolvedValue({ status: 409, body: { error: "day-complete" } });
    const response = await post();
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "day-complete" });

    // The player comes from the request's cookies, found or made with the admin client.
    expect(getOrCreatePlayer).toHaveBeenCalledWith(cookieJar, adminClient);
    expect(supabaseAttemptStore).toHaveBeenCalledWith(adminClient);
    const [{ userId, ipHash, now, store: usedStore, randomSeed }] = startAttempt.mock.calls[0];
    expect(userId).toBe("player-1");
    expect(usedStore).toBe(store);
    expect(now.toISOString()).toBe("2026-11-08T12:34:56.000Z");
    // The seed comes from the platform's secure random source.
    expect(randomSeed()).toBe(3_000_000_000);
    // The caller's IP, hashed for whichever game day the start works out.
    expect(ipHash("2026-11-08")).toBe(hashIp("203.0.113.7", "2026-11-08"));
  });

  it.each([
    ["ok", true],
    ["skipped", true],
    ["failed", false],
  ])("checks the header's Turnstile token and the caller's IP for the day's first start (%s)", async (verdict, passes) => {
    startAttempt.mockResolvedValue({ status: 200, body: {} });
    verifyDayStart.mockResolvedValue(verdict);
    await post("198.51.100.9", "tok-1");
    const [{ humanCheck }] = startAttempt.mock.calls[0];
    expect(await humanCheck()).toBe(passes);
    expect(verifyDayStart).toHaveBeenCalledWith("tok-1", "198.51.100.9");
  });

  it("checks no token when the header is missing", async () => {
    startAttempt.mockResolvedValue({ status: 200, body: {} });
    verifyDayStart.mockResolvedValue("failed");
    await post();
    await startAttempt.mock.calls[0][0].humanCheck();
    expect(verifyDayStart).toHaveBeenCalledWith(null, "203.0.113.7");
  });

  it("starts each cookie's own player", async () => {
    startAttempt.mockResolvedValue({ status: 200, body: {} });
    getOrCreatePlayer.mockResolvedValueOnce("player-1").mockResolvedValueOnce("player-2");
    await post();
    await post();
    expect(startAttempt.mock.calls.map(([input]) => input.userId)).toEqual(["player-1", "player-2"]);
  });

  it("returns 500 without details when making the player or starting fails", async () => {
    startAttempt.mockRejectedValue(new Error("connection refused"));
    const response = await post();
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "server-error" });

    getOrCreatePlayer.mockRejectedValue(new Error("PLAYER_COOKIE_SECRET is not set"));
    startAttempt.mockReset();
    expect((await post()).status).toBe(500);
    expect(startAttempt).not.toHaveBeenCalled();
  });

  it("tells caches not to store the response", async () => {
    startAttempt.mockResolvedValue({ status: 200, body: {} });
    expect((await post()).headers.get("cache-control")).toBe("no-store");
  });
});
