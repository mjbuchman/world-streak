import { NextResponse } from "next/server";
import { errorResponse, withServerErrors } from "@/lib/http/route";
import { createReadCache } from "@/lib/meterCache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { vaultCacheSeconds } from "@/lib/vault";
import { readVault } from "@/lib/vaultRead";

// One per server instance, like the meter's: a spike past the CDN reads the database once per window.
const cache = createReadCache({
  read: () => readVault(createSupabaseAdminClient(), new Date()),
  now: () => new Date(),
  freshSeconds: vaultCacheSeconds,
  outOfDateAt: (body) => new Date(body.closesAt),
  failure: "Reading the Vault failed",
});

/**
 * GET /api/vault (T287): this cycle's Vault, tonight's stake and the next rung. Public and the same
 * for every viewer, so it needs no sign-in, takes no input and is cached at the edge briefly, like
 * the meter (the proxy skips this path too). While the database fails it answers the last good
 * reading with `stale: true` (never cached) for a few minutes, then 503.
 */
export const GET = withServerErrors("Reading the Vault failed", async () => {
  const answer = await cache.get();
  if (!answer) return errorResponse(503, "unavailable");
  if (answer.stale) return NextResponse.json({ ...answer.body, stale: true }, { headers: { "cache-control": "no-store" } });
  const seconds = vaultCacheSeconds(answer.body, new Date());
  const cacheControl = seconds > 0 ? `public, s-maxage=${seconds}, stale-while-revalidate=${seconds}` : "no-store";
  return NextResponse.json(answer.body, { headers: { "cache-control": cacheControl } });
});
