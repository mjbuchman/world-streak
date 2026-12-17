// Anonymous players (T293): a signed cookie names the player, so anyone can play without an account.
import { createHmac, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { serverSecret } from "@/lib/serverSecret";
import type { Database } from "@/lib/supabase/database.types";

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export type CookieOptions = {
  httpOnly: boolean;
  secure: boolean;
  sameSite: "lax";
  path: string;
  maxAge: number;
};

/** The parts of Next's cookie store this needs: `await cookies()` in a route handler. */
export type CookieJar = {
  get(name: string): { value: string } | undefined;
  set(name: string, value: string, options: CookieOptions): unknown;
};

const isProduction = () => process.env.NODE_ENV === "production";

/** `__Host-` makes the browser refuse the cookie unless it is secure, host-only and on path /. */
export const playerCookieName = () => (isProduction() ? "__Host-player" : "player");

const signature = (id: string, secret: string) => createHmac("sha256", secret).update(id).digest("base64url");

/** The cookie value: the player ID and its HMAC, so a client cannot choose or alter its ID. */
export function signPlayerId(id: string, secret: string): string {
  return `${id}.${signature(id, secret)}`;
}

/** The player ID a cookie value carries, or null when it is unsigned, malformed or tampered with. */
export function verifyPlayerCookie(value: string | undefined, secret: string): string | null {
  if (!value) return null;
  const dot = value.indexOf(".");
  const id = value.slice(0, dot);
  if (dot < 0 || !UUID.test(id)) return null;
  const given = Buffer.from(value.slice(dot + 1));
  const expected = Buffer.from(signature(id, secret));
  return given.length === expected.length && timingSafeEqual(given, expected) ? id : null;
}

/**
 * The player a valid cookie names, without creating one or checking it still exists: for pages,
 * which cannot set cookies. A player ID with no rows simply reads as a fresh day.
 */
export function readPlayerId(cookies: Pick<CookieJar, "get">): string | null {
  return verifyPlayerCookie(cookies.get(playerCookieName())?.value, serverSecret("PLAYER_COOKIE_SECRET"));
}

async function playerExists(db: Pick<SupabaseClient<Database>, "from">, id: string): Promise<boolean> {
  const { data, error } = await db.from("players").select("id").eq("id", id).maybeSingle();
  if (error) throw new Error(`Player lookup failed: ${error.message}`);
  return data !== null;
}

/**
 * The caller's player ID. A valid cookie for a player that still exists keeps its player;
 * anything else gets a new player row and a fresh cookie. `db` must be the service-role
 * client: clients hold no privileges on players. Throws when the cookie secret is missing in
 * production, so no unsigned player is ever handed out.
 */
export async function getOrCreatePlayer(cookies: CookieJar, db: Pick<SupabaseClient<Database>, "from">): Promise<string> {
  const known = readPlayerId(cookies);
  if (known !== null && (await playerExists(db, known))) return known;

  const { data, error } = await db.from("players").insert({}).select("id").single();
  if (error) throw new Error(`Creating a player failed: ${error.message}`);
  cookies.set(playerCookieName(), signPlayerId(data.id, serverSecret("PLAYER_COOKIE_SECRET")), {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax",
    path: "/",
    maxAge: ONE_YEAR_SECONDS,
  });
  return data.id;
}
