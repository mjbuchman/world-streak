import { expect, test } from "./support/fixtures";
import {
  gotoReady,
  hasSessionCookie,
  header,
  signInViaForm,
  signOutViaHeader,
  signUpViaForm,
} from "./support/pages";
import { readSession, writeSession } from "./support/session";

test("sign up, sign out, then sign in again and see the email in the header", async ({ page, accounts }) => {
  const email = accounts.uniqueEmail();
  await signUpViaForm(page, { email });
  await expect(page).toHaveURL("/");
  await expect(header(page)).toContainText(email);

  // A signed-in player has no use for the sign-in and sign-up pages (T131).
  for (const path of ["/signin", "/signup"]) {
    await page.goto(path);
    await expect(page).toHaveURL("/");
  }

  // Sign out from another page, so the redirect home is really exercised.
  await gotoReady(page, "/rules");
  await expect(header(page)).toContainText(email);
  await signOutViaHeader(page);
  await expect(page).toHaveURL("/");
  await expect(header(page)).not.toContainText(email);
  expect(await hasSessionCookie(page)).toBe(false);

  // The header re-renders as the sign-out settles, which can swallow a click on the fresh link
  // under load: click again until it navigates.
  await expect(async () => {
    await header(page).getByRole("link", { name: "Sign in" }).click();
    await expect(page).toHaveURL("/signin", { timeout: 2000 });
  }).toPass();
  await signInViaForm(page, email);

  await expect(page).toHaveURL("/");
  await expect(header(page)).toContainText(email);
  await expect(header(page).getByRole("button", { name: "Sign out" })).toBeVisible();
});

test("a wrong password and an unknown email get the same message", async ({ page, accounts }) => {
  const email = accounts.uniqueEmail();
  await signUpViaForm(page, { email });
  await signOutViaHeader(page);

  const message = page.getByRole("alert").filter({ hasText: "incorrect" });
  await signInViaForm(page, email, "not-the-password");
  await expect(message).toHaveText("Email or password is incorrect");
  await expect(page).toHaveURL("/signin");
  expect(await hasSessionCookie(page)).toBe(false);

  await signInViaForm(page, accounts.uniqueEmail(), "not-the-password");
  await expect(message).toHaveText("Email or password is incorrect");
  expect(await hasSessionCookie(page)).toBe(false);
});

test("repeated bad sign-ins for one email hit the limit message (T267, T275)", async ({ page, accounts }) => {
  const email = accounts.uniqueEmail();
  const alert = page.getByRole("alert").filter({ hasText: /incorrect|Too many/ });
  // SIGN_IN_PER_EMAIL allows 10 tries in 15 minutes; the eleventh is refused before Supabase.
  for (let i = 0; i < 10; i++) {
    await signInViaForm(page, email, "not-the-password");
    await expect(alert).toHaveText("Email or password is incorrect");
  }
  await signInViaForm(page, email, "not-the-password");
  await expect(alert).toHaveText("Too many attempts, try again in a few minutes.");
  expect(await hasSessionCookie(page)).toBe(false);
});

test("the header offers sign-in to visitors on every page", async ({ page }) => {
  for (const path of ["/", "/signup", "/rules"]) {
    await page.goto(path);
    await expect(header(page).getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/signin");
  }
});

test("an expired access token is refreshed on the next page load, without signing out", async ({
  page,
  accounts,
}) => {
  const email = accounts.uniqueEmail();
  await signUpViaForm(page, { email });
  await expect(header(page)).toContainText(email);

  // Mark the access token as expired so the next request must use the refresh token.
  const context = page.context();
  const before = await readSession(context);
  await writeSession(context, { ...before, expires_at: Math.floor(Date.now() / 1000) - 60 });

  const response = await page.goto("/");
  expect(response?.headers()["cache-control"]).toContain("no-store");
  await expect(header(page)).toContainText(email);

  const after = await readSession(context);
  expect(after.access_token).not.toBe(before.access_token);
  expect(after.expires_at).toBeGreaterThan(Math.floor(Date.now() / 1000));
});
