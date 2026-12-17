import { cookies } from "next/headers";
import { startAttempt } from "@/lib/attempts/start";
import { supabaseAttemptStore } from "@/lib/attempts/store";
import { jsonNoStore, withServerErrors } from "@/lib/http/route";
import { hashIp } from "@/lib/ipLimit";
import { getOrCreatePlayer } from "@/lib/player";
import { secureRandomSeed } from "@/lib/random";
import { clientIp } from "@/lib/rateLimit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { turnstileToken, verifyDayStart } from "@/lib/turnstile";

/**
 * POST /api/attempts/start: issues the player's next game of today's lineup (its position, seed,
 * challenge parameters and target). No sign-in: the player cookie names the player, and a visitor
 * without one gets a new player (T295). It takes no body: the player, day, game and seed all come
 * from the server. The day's first start needs a Turnstile token in a header (T297).
 */
export const POST = withServerErrors("Starting an attempt failed", async (request: Request) => {
  const db = createSupabaseAdminClient();
  const ip = clientIp(request.headers);
  const { status, body } = await startAttempt({
    userId: await getOrCreatePlayer(await cookies(), db),
    ipHash: (gameDate) => hashIp(ip, gameDate),
    now: new Date(),
    store: supabaseAttemptStore(db),
    randomSeed: secureRandomSeed,
    // "skipped" only happens on a local build (see verifyDayStart).
    humanCheck: async () => (await verifyDayStart(turnstileToken(request.headers), ip)) !== "failed",
  });
  return jsonNoStore(body, status);
});
