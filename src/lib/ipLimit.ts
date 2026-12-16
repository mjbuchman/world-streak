// The per-IP daily start limit (T294): raw IPs are never stored, only a salted hash per game day.
import { createHmac } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { serverSecret } from "@/lib/serverSecret";
import type { Database } from "@/lib/supabase/database.types";

/** What `clientIp` returns without an address; every such caller shares one limited bucket. */
const NO_IP = "unknown";

/**
 * A salted hash of the IP for one game day. The day is part of the input, so hashes cannot be
 * linked across days, and the secret salt stops anyone hashing candidate IPs to match them.
 */
export function hashIp(ip: string, gameDate: string): string {
  let address = ip.trim();
  if (address === "" || address === NO_IP) {
    console.warn("A start without a client IP is limited in the shared no-IP bucket");
    address = NO_IP;
  }
  return createHmac("sha256", serverSecret("IP_HASH_SALT")).update(`${gameDate}|${address}`).digest("hex");
}

/**
 * Whether this player's start counts for the IP today: true for a player the IP already
 * counted, or while fewer distinct players than the limit have. The attempts trigger applies
 * the same rule when the attempt is stored; this lets a route ask first. Service role only.
 */
export async function startAllowed(
  db: Pick<SupabaseClient<Database>, "rpc">,
  ipHash: string,
  playerId: string,
  gameDate: string,
): Promise<boolean> {
  const { data, error } = await db.rpc("ip_start_allowed", { p_ip_hash: ipHash, p_player: playerId, p_day: gameDate });
  if (error) throw new Error(`IP start check failed: ${error.message}`);
  return data === true;
}
