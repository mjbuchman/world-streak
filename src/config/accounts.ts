/**
 * Player accounts are hidden (T300): play needs no account, so sign-in, sign-up and profile
 * completion send visitors home, and nothing links to them. Their code and database objects
 * stay, so setting this to true brings the old behaviour back. The admin sign-in (T299) is
 * not affected either way. Turning it on should also restore the e2e specs removed in T300
 * (auth, signup and profile .spec.ts, from git history).
 */
export const ACCOUNTS_ENABLED = false;
