import { cookies } from "next/headers";
import { supabaseAttemptStore } from "@/lib/attempts/store";
import { submitAttempt } from "@/lib/attempts/submit";
import { errorResponse, jsonNoStore, readJsonBody, withServerErrors } from "@/lib/http/route";
import { readPlayerId } from "@/lib/player";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// A full stacking run (at most 200 taps) is a few KB; anything far larger is refused unparsed.
const MAX_BODY_BYTES = 64 * 1024;

/**
 * POST /api/attempts/submit with `{ attemptId, inputs }`: the server replays the engine on the
 * attempt's seed, decides pass or fail, and stores the result once. Only the player cookie that
 * started the attempt may submit it (T295); see `submitAttempt` for every status it can answer.
 */
export const POST = withServerErrors("Submitting an attempt failed", async (request: Request) => {
  // Without a player there is no attempt of theirs, so it answers as for anyone else's.
  const playerId = readPlayerId(await cookies());
  if (playerId === null) return errorResponse(404, "not-found");

  const read = await readJsonBody(request, MAX_BODY_BYTES);
  if ("response" in read) return read.response;

  const { status, body } = await submitAttempt({
    userId: playerId,
    body: read.body,
    now: new Date(),
    store: supabaseAttemptStore(createSupabaseAdminClient()),
  });
  return jsonNoStore(body, status);
});
