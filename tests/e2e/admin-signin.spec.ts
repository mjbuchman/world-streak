import { expect, test } from "./support/fixtures";
import { E2E_PASSWORD, gotoReady, hasSessionCookie, submitAndWait } from "./support/pages";
import { adminClient, deleteUsersByEmail } from "./support/supabase";

// Signing in and compiling the admin pages on a cold dev server can pass the 30 s default.
test.describe.configure({ timeout: 60_000 });

// The local-only admin from supabase/seed.sql.
const ADMIN = { email: "admin@local.test", password: "admin-local-only" };

test("the seeded admin signs in at /admin/signin and lands on /admin (T299)", async ({ page }) => {
  await gotoReady(page, "/admin/signin");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await page.getByLabel("Email").fill(ADMIN.email);
  await page.getByLabel("Password").fill(ADMIN.password);
  await submitAndWait(page, page.getByRole("main").getByRole("button", { name: "Sign in" }));
  await expect(page).toHaveURL("/admin", { timeout: 15_000 });
  await expect(page.getByRole("region", { name: "Coming game days" })).toBeVisible();
});

test("a non-admin account is refused at /admin/signin and left signed out (T299)", async ({ page }) => {
  const email = `not-admin-${Date.now()}@e2e.test`;
  const created = await adminClient().auth.admin.createUser({ email, password: E2E_PASSWORD, email_confirm: true });
  if (created.error) throw created.error;
  try {
    await gotoReady(page, "/admin/signin");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(E2E_PASSWORD);
    await submitAndWait(page, page.getByRole("main").getByRole("button", { name: "Sign in" }));
    await expect(page.getByRole("main").getByRole("alert")).toHaveText("This sign-in is for admins only.");
    await expect(page).toHaveURL("/admin/signin");
    expect(await hasSessionCookie(page)).toBe(false);
    expect((await page.goto("/admin"))?.status()).toBe(404);
  } finally {
    await deleteUsersByEmail([email]);
  }
});

test("no page links to /admin/signin (T299)", async ({ page }) => {
  for (const path of ["/", "/signin", "/vault", "/practice"]) {
    await gotoReady(page, path);
    await expect(page.locator('a[href*="/admin"]')).toHaveCount(0);
  }
});
