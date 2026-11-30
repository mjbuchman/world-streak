import { createHash } from "node:crypto";
import type { RateLimit } from "@/config/rateLimits";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * The caller's IP address. Trusted only behind Vercel, which sets x-forwarded-for to the real
 * client; anywhere else a caller can set the header themselves (docs/DECISIONS.md, T266).
 */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}

/** A limiter key for personal data, such as an email, so the table holds no readable address. */
export function hashedKey(prefix: string, value: string): string {
  return `${prefix}:${createHash("sha256").update(value.trim().toLowerCase()).digest("hex")}`;
}

/** Counts this call for the key and says whether it is within the limit. Fails closed. */
export async function withinLimit(key: string, limit: RateLimit): Promise<boolean> {
  try {
    const { data, error } = await createSupabaseAdminClient().rpc("rate_limit_hit", {
      p_key: key,
      p_max: limit.max,
      p_window_seconds: limit.windowSeconds,
    });
    if (error) throw new Error(error.message);
    return data === true;
  } catch (thrown) {
    console.error("Rate limit check failed, so the request is refused", thrown);
    return false;
  }
}
