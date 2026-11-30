import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => ({ rpc: m.rpc }) }));

import { clientIp, hashedKey, withinLimit } from "./rateLimit";

beforeEach(() => {
  vi.clearAllMocks();
  m.rpc.mockResolvedValue({ data: true, error: null });
});

describe("clientIp (T266)", () => {
  it("takes the first x-forwarded-for entry, which the platform sets to the caller", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": " 203.0.113.7 , 10.0.0.1", "x-real-ip": "10.0.0.2" }))).toBe("203.0.113.7");
  });

  it("falls back to x-real-ip, then to unknown", () => {
    expect(clientIp(new Headers({ "x-real-ip": "198.51.100.4" }))).toBe("198.51.100.4");
    expect(clientIp(new Headers({ "x-forwarded-for": " , " }))).toBe("unknown");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});

describe("withinLimit", () => {
  const limit = { max: 5, windowSeconds: 3600 };

  it("asks the database to count the call", async () => {
    expect(await withinLimit("sign-up:ip:1.2.3.4", limit)).toBe(true);
    expect(m.rpc).toHaveBeenCalledWith("rate_limit_hit", { p_key: "sign-up:ip:1.2.3.4", p_max: 5, p_window_seconds: 3600 });
  });

  it("refuses when the database says the limit is reached", async () => {
    m.rpc.mockResolvedValueOnce({ data: false, error: null });
    expect(await withinLimit("k", limit)).toBe(false);
  });

  it("fails closed, and logs, when the database cannot be asked", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    m.rpc.mockResolvedValueOnce({ data: null, error: { message: "down" } });
    expect(await withinLimit("k", limit)).toBe(false);
    m.rpc.mockRejectedValueOnce(new Error("network"));
    expect(await withinLimit("k", limit)).toBe(false);
    expect(log).toHaveBeenCalledTimes(2);
    log.mockRestore();
  });
});

describe("hashedKey", () => {
  it("keeps emails out of the table but gives one key per lowercased email", () => {
    const key = hashedKey("sign-in:email", "Player@Example.com");
    expect(key).toBe(hashedKey("sign-in:email", "player@example.com"));
    expect(key).toMatch(/^sign-in:email:[0-9a-f]{64}$/);
    expect(key).not.toBe(hashedKey("sign-in:email", "other@example.com"));
  });
});
