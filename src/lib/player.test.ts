import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, type FakeResult } from "@/lib/testing/fakeSupabase";
import { getOrCreatePlayer, playerCookieName, readPlayerId, signPlayerId, verifyPlayerCookie, type CookieJar, type CookieOptions } from "./player";
import { serverSecret } from "./serverSecret";

const OLD = "11111111-1111-4111-8111-111111111111";
const NEW = "22222222-2222-4222-8222-222222222222";

afterEach(() => vi.unstubAllEnvs());

/** A cookie store holding `value` under the player cookie, recording what is set. */
function jar(value?: string) {
  const set: [string, string, CookieOptions][] = [];
  const cookies: CookieJar = {
    get: (name) => (name === playerCookieName() && value !== undefined ? { value } : undefined),
    set: (name, next, options) => set.push([name, next, options]),
  };
  return { cookies, set };
}

const found: FakeResult = { data: { id: OLD }, error: null };
const missing: FakeResult = { data: null, error: null };
const created: FakeResult = { data: { id: NEW }, error: null };
const validCookie = () => signPlayerId(OLD, serverSecret("PLAYER_COOKIE_SECRET"));

describe("verifyPlayerCookie", () => {
  it("returns the ID only for a value signed with the secret", () => {
    expect(verifyPlayerCookie(signPlayerId(OLD, "s"), "s")).toBe(OLD);
    expect(verifyPlayerCookie(signPlayerId(OLD, "s"), "other")).toBeNull();
    expect(verifyPlayerCookie(signPlayerId(OLD, "s").replace(OLD, NEW), "s")).toBeNull();
    expect(verifyPlayerCookie(OLD, "s")).toBeNull();
    expect(verifyPlayerCookie(`${OLD}.`, "s")).toBeNull();
    expect(verifyPlayerCookie(`${signPlayerId(OLD, "s")}x`, "s")).toBeNull();
    expect(verifyPlayerCookie(signPlayerId("not-a-uuid", "s"), "s")).toBeNull();
    expect(verifyPlayerCookie("", "s")).toBeNull();
    expect(verifyPlayerCookie(undefined, "s")).toBeNull();
  });
});

describe("readPlayerId", () => {
  it("returns the signed player's ID, or null for no cookie or a bad one, without touching the database", () => {
    expect(readPlayerId(jar(validCookie()).cookies)).toBe(OLD);
    expect(readPlayerId(jar().cookies)).toBeNull();
    expect(readPlayerId(jar(OLD).cookies)).toBeNull();
    expect(readPlayerId(jar(`${NEW}.${validCookie().split(".")[1]}`).cookies)).toBeNull();
  });
});

describe("getOrCreatePlayer", () => {
  it("returns the same player for a valid cookie, without a new row or cookie", async () => {
    const { cookies, set } = jar(validCookie());
    const { db, queries } = fakeSupabase([found]);
    expect(await getOrCreatePlayer(cookies, db)).toBe(OLD);
    expect(queries).toEqual([[["from", "players"], ["select", "id"], ["eq", "id", OLD], ["maybeSingle"]]]);
    expect(set).toEqual([]);
  });

  it.each([
    ["no cookie", undefined],
    ["an unsigned cookie", OLD],
    ["a tampered cookie", `${NEW}.${validCookie().split(".")[1]}`],
  ])("makes a new player and cookie for %s", async (_, value) => {
    const { cookies, set } = jar(value);
    const { db, queries } = fakeSupabase([created]);
    expect(await getOrCreatePlayer(cookies, db)).toBe(NEW);
    expect(queries).toEqual([[["from", "players"], ["insert", {}], ["select", "id"], ["single"]]]);
    expect(set).toEqual([
      ["player", signPlayerId(NEW, serverSecret("PLAYER_COOKIE_SECRET")), { httpOnly: true, secure: false, sameSite: "lax", path: "/", maxAge: 31_536_000 }],
    ]);
  });

  it("makes a new player when the cookie's player no longer exists", async () => {
    const { cookies, set } = jar(validCookie());
    expect(await getOrCreatePlayer(cookies, fakeSupabase([missing, created]).db)).toBe(NEW);
    expect(set).toHaveLength(1);
  });

  it("uses a secure __Host- cookie in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("PLAYER_COOKIE_SECRET", "production secret");
    const { cookies, set } = jar();
    await getOrCreatePlayer(cookies, fakeSupabase([created]).db);
    expect(set[0][0]).toBe("__Host-player");
    expect(set[0][1]).toBe(signPlayerId(NEW, "production secret"));
    expect(set[0][2]).toMatchObject({ httpOnly: true, secure: true, sameSite: "lax", path: "/" });
  });

  it("fails closed without the secret in production, creating nothing", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("PLAYER_COOKIE_SECRET", "");
    const { cookies, set } = jar();
    const { db, queries } = fakeSupabase([created]);
    await expect(getOrCreatePlayer(cookies, db)).rejects.toThrow("PLAYER_COOKIE_SECRET is not set");
    expect(queries).toEqual([]);
    expect(set).toEqual([]);
  });

  it("throws when the lookup or the insert fails", async () => {
    const down: FakeResult = { data: null, error: { message: "down" } };
    await expect(getOrCreatePlayer(jar(validCookie()).cookies, fakeSupabase([down]).db)).rejects.toThrow("Player lookup failed: down");
    await expect(getOrCreatePlayer(jar().cookies, fakeSupabase([down]).db)).rejects.toThrow("Creating a player failed: down");
  });
});

describe("serverSecret", () => {
  it("uses the environment value, and a development value outside production", () => {
    vi.stubEnv("PLAYER_COOKIE_SECRET", "set");
    expect(serverSecret("PLAYER_COOKIE_SECRET")).toBe("set");
    vi.stubEnv("PLAYER_COOKIE_SECRET", "");
    expect(serverSecret("PLAYER_COOKIE_SECRET")).toBe("development-only-PLAYER_COOKIE_SECRET");
  });
});
