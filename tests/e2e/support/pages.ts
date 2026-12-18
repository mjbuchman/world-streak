import { expect, type Locator, type Page } from "@playwright/test";
import { AUTH_COOKIE } from "./session";

export const E2E_PASSWORD = "e2e-password-123";

/**
 * Opens `path` and waits until React has hydrated it (HydrationMarker), so typed values are not
 * wiped and clicks are not lost while a cold dev server is still compiling (T78).
 */
export async function gotoReady(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
}

/**
 * Clicks a form's submit button and waits for its server action to answer (Next.js marks every
 * server action request with a `Next-Action` header). Under parallel load the dev server can take
 * longer than an assertion's few seconds to answer; waiting on the real reply, not a guess, keeps
 * the checks after it short (T78). Only for a submit that reaches the server: one the browser
 * blocks (a mismatch, a missing field) would leave it waiting until the test times out.
 */
export async function submitAndWait(page: Page, button: Locator): Promise<void> {
  const reply = page.waitForResponse((response) => response.request().headers()["next-action"] !== undefined);
  await button.click();
  await reply;
}

/**
 * How far the 3-2-1's glyph sits from the centre of its slot and of the board below it, in px (T203).
 * The span fills its stage whatever happens to the glyph, so the text itself is measured.
 */
export async function countdownOffsets(page: Page): Promise<{ slotX: number; slotY: number; boardX: number }> {
  return page.locator("[data-countdown]").evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const centre = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    const stage = el.parentElement!;
    const [glyph, slot, board] = [range.getBoundingClientRect(), stage.getBoundingClientRect(), stage.parentElement!.parentElement!.getBoundingClientRect()].map(centre);
    return { slotX: Math.abs(glyph.x - slot.x), slotY: Math.abs(glyph.y - slot.y), boardX: Math.abs(glyph.x - board.x) };
  });
}

// The local-only admin from supabase/seed.sql.
const ADMIN = { email: "admin@local.test", password: "admin-local-only" };

/** Signs the admin in through the admin sign-in form (T299), landing on /admin. */
export async function signInAsAdmin(page: Page): Promise<void> {
  await gotoReady(page, "/admin/signin");
  await page.getByLabel("Email").fill(ADMIN.email);
  await page.getByLabel("Password").fill(ADMIN.password);
  await submitAndWait(page, page.getByRole("main").getByRole("button", { name: "Sign in" }));
  await page.waitForURL((url) => url.pathname === "/admin");
}

/** Opens `path` and checks that its main content shows and nothing scrolls sideways (T319). */
export async function expectMainFitsWidth(page: Page, path: string): Promise<void> {
  await gotoReady(page, path);
  await expect(page.getByRole("main"), `main content on ${path}`).toBeVisible();
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, `no horizontal scroll on ${path}`).toBeLessThanOrEqual(clientWidth);
}

/** True when the browser holds a Supabase session cookie. */
export async function hasSessionCookie(page: Page): Promise<boolean> {
  const cookies = await page.context().cookies();
  return cookies.some((cookie) => AUTH_COOKIE.test(cookie.name));
}

/** The top bar with the account state. */
export const header = (page: Page): Locator => page.getByRole("banner");
