import { randomBytes } from "node:crypto";
import type { User } from "@supabase/supabase-js";

/** Set in app_metadata once an account's password was locked out after Google joined it. */
export const LINK_SECURED_FLAG = "google_link_secured";

/**
 * Whether this Google sign-in landed in an account first made with an email and password, and that
 * account was not secured yet. Supabase links a Google identity into an existing account with the
 * same email, and email confirmation is off (DESIGN.md), so anyone could have made that account with
 * a stranger's email and a password of their own (a pre-account takeover). Both identities can only
 * come about that way: sign-up refuses a taken email and manual linking is off.
 */
export function needsLinkSecuring(user: Pick<User, "identities" | "app_metadata">): boolean {
  if (user.app_metadata?.[LINK_SECURED_FLAG] === true) return false;
  const providers = new Set((user.identities ?? []).map((identity) => identity.provider));
  return providers.has("email") && providers.has("google");
}

type SecureDeps = {
  replacePassword: (userId: string, password: string) => Promise<void>;
  /** Ends every session but the Google sign-in's own. */
  signOutOthers: () => Promise<void>;
  /** Sets LINK_SECURED_FLAG. */
  markSecured: (userId: string) => Promise<void>;
};

/**
 * Locks out whoever set the password: the Google owner of the email keeps the account and signs in
 * with Google from now on. A failure throws, so the caller refuses the sign-in; the account is marked
 * only after every step, so a failed attempt runs again at the next Google sign-in.
 */
export async function secureGoogleLink(userId: string, { replacePassword, signOutOthers, markSecured }: SecureDeps): Promise<void> {
  // Never shown or stored anywhere: the password stops working for everyone.
  await replacePassword(userId, randomBytes(32).toString("base64url"));
  await signOutOthers();
  await markSecured(userId);
}
