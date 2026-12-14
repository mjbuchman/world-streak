/** At most `max` calls per key in each fixed window of `windowSeconds` (T266). */
export type RateLimit = { max: number; windowSeconds: number };

/** Sign-ups from one IP address (T52). Confirmed by the owner Dec 14, 2026 (docs/DECISIONS.md). */
export const SIGN_UP_PER_IP: RateLimit = { max: 5, windowSeconds: 60 * 60 };

/** Password sign-ins from one IP address, high enough for a shared network (T267). */
export const SIGN_IN_PER_IP: RateLimit = { max: 30, windowSeconds: 15 * 60 };

/** Password sign-ins for one email from anywhere, to slow password guessing (T267). */
export const SIGN_IN_PER_EMAIL: RateLimit = { max: 10, windowSeconds: 15 * 60 };
