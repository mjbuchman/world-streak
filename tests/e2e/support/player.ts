import type { BrowserContext } from "@playwright/test";
import { adminClient } from "./supabase";

/**
 * The anonymous player (T293) a browser context plays as, read from its player cookie: the ID
 * before the signature. Null until the first start sets the cookie.
 */
export async function playerIdOf(context: BrowserContext): Promise<string | null> {
  const cookie = (await context.cookies()).find((c) => c.name === "player" || c.name === "__Host-player");
  return cookie ? cookie.value.slice(0, cookie.value.indexOf(".")) : null;
}

/**
 * Deletes the context's player, with its attempts and results (the foreign keys cascade), so test
 * players never pile up or count on a day later specs check.
 */
export async function deletePlayerOf(context: BrowserContext): Promise<void> {
  const id = await playerIdOf(context);
  if (id === null) return;
  const { error } = await adminClient().from("players").delete().eq("id", id);
  if (error) throw error;
}
