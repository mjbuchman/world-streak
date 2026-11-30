/** The form field the Turnstile widget fills with its token. */
export const TURNSTILE_TOKEN_FIELD = "cf-turnstile-response";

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
    console.warn("Turnstile keys are not set, so sign-up runs without a CAPTCHA.");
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
