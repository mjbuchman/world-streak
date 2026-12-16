import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase } from "@/lib/testing/fakeSupabase";
import { hashIp, startAllowed } from "./ipLimit";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("hashIp", () => {
  it("gives the same hash for the same IP and day, and never contains the IP", () => {
    const hash = hashIp("203.0.113.7", "2026-12-18");
    expect(hash).toBe(hashIp(" 203.0.113.7 ", "2026-12-18"));
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain("203.0.113.7");
  });

  it("gives a different hash on another day, for another IP, or with another salt", () => {
    const hash = hashIp("203.0.113.7", "2026-12-18");
    expect(hashIp("203.0.113.7", "2026-12-19")).not.toBe(hash);
    expect(hashIp("203.0.113.8", "2026-12-18")).not.toBe(hash);
    vi.stubEnv("IP_HASH_SALT", "another salt");
    expect(hashIp("203.0.113.7", "2026-12-18")).not.toBe(hash);
  });

  it("puts every start without an IP in one bucket, with a warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const bucket = hashIp("unknown", "2026-12-18");
    expect(hashIp("", "2026-12-18")).toBe(bucket);
    expect(hashIp("  ", "2026-12-18")).toBe(bucket);
    expect(warn).toHaveBeenCalledTimes(3);
    expect(hashIp("203.0.113.7", "2026-12-18")).not.toBe(bucket);
    expect(warn).toHaveBeenCalledTimes(3);
  });

  it("refuses to hash without the salt in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("IP_HASH_SALT", "");
    expect(() => hashIp("203.0.113.7", "2026-12-18")).toThrow("IP_HASH_SALT is not set");
  });
});

describe("startAllowed", () => {
  it("asks the database for the IP, player and day", async () => {
    const { db, queries } = fakeSupabase([{ data: true, error: null }]);
    expect(await startAllowed(db, "hash", "player-1", "2026-12-18")).toBe(true);
    expect(queries[0][0]).toEqual(["rpc", "ip_start_allowed", { p_ip_hash: "hash", p_player: "player-1", p_day: "2026-12-18" }]);
  });

  it("passes on a refusal, and throws when the check fails", async () => {
    expect(await startAllowed(fakeSupabase([{ data: false, error: null }]).db, "hash", "p", "2026-12-18")).toBe(false);
    expect(await startAllowed(fakeSupabase([{ data: null, error: null }]).db, "hash", "p", "2026-12-18")).toBe(false);
    await expect(startAllowed(fakeSupabase([{ data: null, error: { message: "down" } }]).db, "hash", "p", "2026-12-18")).rejects.toThrow(
      "IP start check failed: down",
    );
  });
});
