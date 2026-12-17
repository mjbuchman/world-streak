import { expect, test } from "./support/fixtures";
import { gotoReady, header, submitAndWait } from "./support/pages";
import { readSession, writeSession } from "./support/session";

// Player accounts are hidden (T300): play needs no account, so the account pages send visitors
// home and nothing links to them. The admin sign-in (T299) is the one sign-in left.
const ACCOUNT_PAGES = ["/signin", "/signup", "/complete-profile"];

// The local-only admin from supabase/seed.sql.
const ADMIN = { email: "admin@local.test", password: "admin-local-only" };

test.describe.configure({ timeout: 60_000 });

for (const path of ACCOUNT_PAGES) {
  test(`${path} lands on the home page (T300)`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("heading", { level: 1, name: "Cynic's World Streak" })).toBeVisible();
  });
}

test("no link on the home page leads to an account page, and the header offers no sign-in (T300)", async ({ page }) => {
  await gotoReady(page, "/");
  for (const path of ACCOUNT_PAGES) await expect(page.locator(`a[href^="${path}"]`)).toHaveCount(0);
  await expect(header(page).getByRole("link", { name: "Sign in" })).toHaveCount(0);
});

test("a failed Google callback for a player lands on the home page", async ({ page }) => {
  await page.goto("/auth/callback?error=access_denied");
  await expect(page).toHaveURL("/");
});

test("/rules has a back button home and its page title", async ({ page }) => {
  await page.goto("/rules");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(main.getByRole("link", { name: "Back", exact: true })).toHaveAttribute("href", "/");
});

test("the footer links to the terms and privacy, and no longer to the official rules (T281)", async ({ page }) => {
  await gotoReady(page, "/");
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "Official rules" })).toHaveCount(0);
  await footer.getByRole("link", { name: "Terms" }).click();
  await expect(page).toHaveURL("/terms");
});

test("Continue with Google on the admin sign-in goes to Google through local Supabase, returning to our callback", async ({ page }) => {
  // Stop at Google's door: the test checks the hand-off, never contacts Google.
  await page.route("https://accounts.google.com/**", (route) => route.fulfill({ body: "Google" }));
  await gotoReady(page, "/admin/signin");
  const toGoogle = page.waitForRequest((request) => request.url().startsWith("https://accounts.google.com/"));
  await page.getByRole("button", { name: "Continue with Google" }).click();

  const url = new URL((await toGoogle).url());
  const redirectTo = url.searchParams.get("redirect_to") ?? "";
  expect(new URL(redirectTo).pathname).toBe("/auth/callback");
  // The client ID comes from env() in supabase/config.toml; an empty one would mean it was not read.
  expect(url.searchParams.get("client_id")).toBeTruthy();
});

test("an expired access token is refreshed on the next page load, and the admin can sign out", async ({ page }) => {
  await gotoReady(page, "/admin/signin");
  await page.getByLabel("Email").fill(ADMIN.email);
  await page.getByLabel("Password").fill(ADMIN.password);
  await submitAndWait(page, page.getByRole("main").getByRole("button", { name: "Sign in" }));
  await expect(page).toHaveURL("/admin", { timeout: 15_000 });

  // Mark the access token as expired so the next request must use the refresh token.
  const context = page.context();
  const before = await readSession(context);
  await writeSession(context, { ...before, expires_at: Math.floor(Date.now() / 1000) - 60 });

  const response = await page.goto("/");
  expect(response?.headers()["cache-control"]).toContain("no-store");
  await expect(header(page)).toContainText(ADMIN.email);

  const after = await readSession(context);
  expect(after.access_token).not.toBe(before.access_token);
  expect(after.expires_at).toBeGreaterThan(Math.floor(Date.now() / 1000));

  // The header's sign-out stays for a signed-in admin (T300).
  await submitAndWait(page, header(page).getByRole("button", { name: "Sign out" }));
  await expect(header(page)).not.toContainText(ADMIN.email);
});
