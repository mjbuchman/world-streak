import { type NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { LINK_SECURED_FLAG, needsLinkSecuring, secureGoogleLink } from "@/lib/googleLink";
import { landingPath } from "@/lib/profiles";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Public by design: this is where Google sign-in returns, before there is a session. The only
// input is the one-time code, which Supabase validates against the PKCE verifier cookie.
export async function GET(request: NextRequest): Promise<NextResponse> {
  const { origin, searchParams } = request.nextUrl;
  const go = (path: string) => NextResponse.redirect(new URL(path, origin));
  // The admin sign-in page (T299) asks for next=admin; only that exact value changes anything.
  const forAdmin = searchParams.get("next") === "admin";
  const failed = forAdmin ? "/admin/signin?error=oauth" : "/signin?error=oauth";

  // No code means the player cancelled or Google returned an error.
  const code = searchParams.get("code");
  if (!code) return go(failed);

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) return go(failed);

  if (needsLinkSecuring(data.user)) {
    try {
      const admin = createSupabaseAdminClient();
      const updateUser = async (userId: string, attributes: { password?: string; app_metadata?: object }) => {
        const { error: updateError } = await admin.auth.admin.updateUserById(userId, attributes);
        if (updateError) throw new Error(updateError.message);
      };
      await secureGoogleLink(data.user.id, {
        replacePassword: (userId, password) => updateUser(userId, { password }),
        async signOutOthers() {
          const { error: signOutError } = await supabase.auth.signOut({ scope: "others" });
          if (signOutError) throw new Error(signOutError.message);
        },
        markSecured: (userId) => updateUser(userId, { app_metadata: { [LINK_SECURED_FLAG]: true } }),
      });
    } catch (thrown) {
      // Whoever set the password could still be in: refuse rather than share the account.
      console.error("Securing a Google-linked account failed", thrown);
      await supabase.auth.signOut({ scope: "local" });
      return go(failed);
    }
  }

  if (forAdmin) {
    if (await isAdmin(supabase).catch(() => false)) return go("/admin");
    // Not an admin: end the session at once, so the refusal leaves no one signed in.
    await supabase.auth.signOut({ scope: "local" });
    return go("/admin/signin?error=refused");
  }
  return go(await landingPath(supabase, data.user.id));
}
