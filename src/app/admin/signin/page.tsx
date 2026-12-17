import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { adminSignInAction } from "@/app/auth/actions";
import styles from "@/app/auth/authPage.module.css";
import { SignInForm } from "@/app/signin/SignInForm";
import { FormAlert } from "@/components/form/FormParts";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { PageShell } from "@/components/ui/PageShell";
import { Surface } from "@/components/ui/Surface";
import { isAdmin } from "@/lib/admin";
import { ADMINS_ONLY } from "@/lib/signin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin sign-in", robots: { index: false } };

/** Set by /auth/callback after a Google sign-in for this page. */
const ERRORS: Record<string, string> = {
  oauth: "Google sign-in didn't complete. Please try again.",
  refused: ADMINS_ONLY,
};

type AdminSignInPageProps = { searchParams: Promise<{ error?: string | string[] }> };

/**
 * The admin sign-in (T299), at an address no page links to. It is open to everyone, since signing
 * in is how an admin session starts; the admin pages keep their own guard.
 */
export default async function AdminSignInPage({ searchParams }: AdminSignInPageProps) {
  const db = await createSupabaseServerClient();
  if (await isAdmin(db).catch(() => false)) redirect("/admin");
  const { error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : undefined;

  return (
    <PageShell title="Admin sign-in" backHref="/">
      {message && <FormAlert message={message} />}
      <Surface>
        <GoogleSignInButton forAdmin />
        <p className={styles.divider}>or use your email</p>
        <SignInForm action={adminSignInAction} />
      </Surface>
    </PageShell>
  );
}
