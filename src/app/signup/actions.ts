"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SIGN_UP_PER_IP } from "@/config/rateLimits";
import { eligibilityToday } from "@/lib/dates";
import { textValue } from "@/lib/forms";
import { insertProfile } from "@/lib/profiles";
import { clientIp, withinLimit } from "@/lib/rateLimit";
import { type SignUpState, signUp } from "@/lib/signup";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { TURNSTILE_TOKEN_FIELD, verifyTurnstile } from "@/lib/turnstile";

// Public by design: this action creates the account, so there is no session to check yet.
// All input is validated by signUp before anything is written.
export async function signUpAction(_previous: SignUpState | null, formData: FormData): Promise<SignUpState> {
  // Created on first use, so invalid submissions never depend on server configuration.
  let adminClient: ReturnType<typeof createSupabaseAdminClient> | undefined;
  const admin = () => (adminClient ??= createSupabaseAdminClient());

  const ip = clientIp(await headers());
  const result = await signUp(formData, {
    today: eligibilityToday(new Date()),
    async admit() {
      if (!(await withinLimit(`sign-up:ip:${ip}`, SIGN_UP_PER_IP))) return "rate-limited";
      const token = textValue(formData.get(TURNSTILE_TOKEN_FIELD)) || null;
      return (await verifyTurnstile(token, ip)) === "failed" ? "captcha-failed" : "ok";
    },
    async createUser(email, password) {
      // email_confirm: email confirmation is off for the MVP (DESIGN.md, Auth).
      const { data, error } = await admin().auth.admin.createUser({ email, password, email_confirm: true });
      if (error || !data.user) return { error: error?.code === "email_exists" ? "email-taken" : "unknown" };
      return { userId: data.user.id };
    },
    async createProfile(profile) {
      // A brand-new account cannot already have a profile, so "exists" is a failure here too.
      return (await insertProfile(admin(), profile)) === "ok";
    },
    async deleteUser(userId) {
      // An account without a profile must not linger silently; log it for manual clean-up.
      const logFailure = (reason: string) =>
        console.error(`Sign-up clean-up failed: could not delete auth user ${userId}`, reason);
      try {
        const { error } = await admin().auth.admin.deleteUser(userId);
        if (error) logFailure(error.message);
      } catch (thrown) {
        logFailure(thrown instanceof Error ? thrown.message : String(thrown));
      }
    },
    async signIn(email, password) {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return !error;
    },
  });

  if (result.ok) redirect("/");
  return result;
}
