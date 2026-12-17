"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SIGN_IN_PER_EMAIL, SIGN_IN_PER_IP } from "@/config/rateLimits";
import { isAdmin } from "@/lib/admin";
import { landingPath } from "@/lib/profiles";
import { clientIp, hashedKey, withinLimit } from "@/lib/rateLimit";
import { ADMINS_ONLY, type SignInState, signIn } from "@/lib/signin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Public by design: signing in is how a session starts. Input is validated by signIn.
export async function signInAction(_previous: SignInState | null, formData: FormData): Promise<SignInState> {
  const { result, supabase, userId } = await passwordSignIn(formData);
  if (result.ok) redirect(userId ? await landingPath(supabase, userId) : "/");
  return result;
}

// Public by design, like signInAction: the same sign-in and limits, then admins only (T299).
// Anyone else is signed straight back out, so the session never outlives the refusal.
export async function adminSignInAction(_previous: SignInState | null, formData: FormData): Promise<SignInState> {
  const { result, supabase } = await passwordSignIn(formData);
  if (!result.ok) return result;
  if (await isAdmin(supabase).catch(() => false)) redirect("/admin");
  await supabase.auth.signOut({ scope: "local" });
  return { ok: false, message: ADMINS_ONLY, values: { email: String(formData.get("email") ?? "") } };
}

async function passwordSignIn(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  const ip = clientIp(await headers());
  let userId: string | undefined;
  const result = await signIn(formData, {
    // Supabase's own limits see only this server's address, so the per-player limits live here.
    async allow(email) {
      return (
        (await withinLimit(`sign-in:ip:${ip}`, SIGN_IN_PER_IP)) &&
        (await withinLimit(hashedKey("sign-in:email", email), SIGN_IN_PER_EMAIL))
      );
    },
    async authenticate(email, password) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (!error) {
        userId = data.user?.id;
        return "ok";
      }
      // Supabase uses one code for an unknown email and a wrong password, so this still
      // never reveals whether an account exists. It checks the password before confirmation.
      if (error.code === "invalid_credentials") return "invalid-credentials";
      return error.code === "email_not_confirmed" ? "email-not-confirmed" : "error";
    },
  });
  return { result, supabase, userId };
}

// Signing out without a session is harmless, so no auth check is needed. "local" signs out
// this browser only; a player's other devices stay signed in.
export async function signOutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
