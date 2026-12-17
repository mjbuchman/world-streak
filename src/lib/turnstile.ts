import { isLocalSupabaseUrl } from "@/lib/supabase/local";

/** The form field the Turnstile widget fills with its token. */
export const TURNSTILE_TOKEN_FIELD = "cf-turnstile-response";

/** The request header /play sends the token in, since the start endpoint takes no body (T297). */
export const TURNSTILE_TOKEN_HEADER = "x-turnstile-token";

// Cloudflare's tokens are at most 2048 characters; anything longer is not one.
const MAX_TOKEN_LENGTH = 2048;

/** The token a request carries in its header, or null when it has none or not a plausible one. */
export function turnstileToken(headers: Headers): string | null {
  const token = headers.get(TURNSTILE_TOKEN_HEADER);
  return token && token.length <= MAX_TOKEN_LENGTH ? token : null;
}

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Turnstile is on only when both keys are set, so local development and e2e run without it. */
function keys(): { siteKey: string; secretKey: string } | undefined {
  const siteKey = process.env.TURNSTILE_SITE_KEY;
  const secretKey = process.env.TURNSTILE_SECRET_KEY;
  return siteKey && secretKey ? { siteKey, secretKey } : undefined;
}

/** The public key for the sign-up widget, or undefined when Turnstile is off. */
export function turnstileSiteKey(): string | undefined {
  return keys()?.siteKey;
}

/** Checks a sign-up's Turnstile token with Cloudflare (T52). Any doubt refuses. */
export async function verifyTurnstile(
  token: string | null,
  ip: string,
  fetchImpl: typeof fetch = fetch,
): Promise<"ok" | "failed" | "skipped"> {
  const configured = keys();
  if (!configured) {
    console.warn("Turnstile keys are not set, so the CAPTCHA is skipped.");
    return "skipped";
  }
  if (!token) return "failed";
  try {
    const response = await fetchImpl(VERIFY_URL, {
      method: "POST",
      body: new URLSearchParams({ secret: configured.secretKey, response: token, remoteip: ip }),
    });
    if (!response.ok) throw new Error(`Turnstile answered ${response.status}`);
    const result = (await response.json()) as { success?: unknown };
    return result.success === true ? "ok" : "failed";
  } catch (thrown) {
    console.error("Turnstile verification failed", thrown);
    return "failed";
  }
}

/**
 * Only a local build may play scored days without Turnstile: development, or a production build
 * on the local Supabase with LOCAL_TOOLS=1 (the CI e2e run). A deployment never qualifies.
 */
function mayRunWithoutKeys(): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  return process.env.LOCAL_TOOLS === "1" && isLocalSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
}

/**
 * The human check before a player's first scored game of a day (T297). Like sign-up, but a
 * deployment missing its keys refuses every scored day instead of quietly letting bots in.
 */
export async function verifyDayStart(
  token: string | null,
  ip: string,
  fetchImpl: typeof fetch = fetch,
): Promise<"ok" | "failed" | "skipped"> {
  if (!keys() && !mayRunWithoutKeys()) {
    console.error("Turnstile keys are not set in production, so scored days cannot start.");
    return "failed";
  }
  return verifyTurnstile(token, ip, fetchImpl);
}
