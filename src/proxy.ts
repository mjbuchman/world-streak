import { type NextRequest, NextResponse } from "next/server";
import { ACCOUNTS_ENABLED } from "@/config/accounts";
import { PRIZE_ENABLED } from "@/config/prize";
import { updateSession } from "@/lib/supabase/session";

const PLAYER_ACCOUNT_PAGES = new Set(["/signin", "/signup", "/complete-profile"]);

/** True for a player account page while accounts are hidden (T300). */
export function hidesAccountPage(pathname: string, accountsEnabled = ACCOUNTS_ENABLED): boolean {
  return !accountsEnabled && PLAYER_ACCOUNT_PAGES.has(pathname);
}

const PRIZE_PAGE_REDIRECTS = new Map([
  ["/rules", "/vault"],
  ["/admin/draw", "/admin"],
]);

/** Where a prize page sends its visitors while the prize is off (T301), or null to serve it. */
export function prizePageRedirect(pathname: string, prizeEnabled = PRIZE_ENABLED): string | null {
  return prizeEnabled ? null : (PRIZE_PAGE_REDIRECTS.get(pathname) ?? null);
}

// Next.js 16 renamed "middleware" to "proxy"; this runs before every matched request.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // Redirected before any session work: a hidden page has nothing to do with the session.
  const hiddenTo = hidesAccountPage(pathname) ? "/" : prizePageRedirect(pathname);
  if (hiddenTo !== null) return NextResponse.redirect(new URL(hiddenTo, request.url));
  return updateSession(request);
}

export const config = {
  // Skip static files, images and the public meter (its answers are cached for everyone, so it
  // must never refresh a session or set a cookie); everything else gets a fresh session. The `$`
  // after api/meter matters: without it /api/meters or a future /api/meter/... would skip too.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/meter$|api/vault$|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
