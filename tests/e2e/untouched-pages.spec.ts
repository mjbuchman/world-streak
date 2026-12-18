import type { Page } from "@playwright/test";
import { expect, test } from "./support/fixtures";
import { gotoReady, signInAsAdmin } from "./support/pages";

/**
 * The pages M12 did not redesign still work on the v4 tokens (T319): each one's main content shows
 * and nothing scrolls sideways on a desktop screen. Their text contrast is covered by the palette's
 * token test. The hidden account and rules pages redirect while those features are off, so they
 * are loaded at their public URL and checked wherever they land.
 */
test.use({ viewport: { width: 1280, height: 800 } });

const HIDDEN_PAGES = ["/signin", "/signup", "/complete-profile", "/rules", "/admin/signin"];
const ADMIN_PAGES = ["/admin", "/admin/settings", "/admin/vault", "/admin/flags", "/admin/draw"];

async function expectMainShowsWithoutSideScroll(page: Page, path: string) {
  await gotoReady(page, path);
  await expect(page.getByRole("main"), `main content on ${path}`).toBeVisible();
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, `no horizontal scroll on ${path}`).toBeLessThanOrEqual(clientWidth);
}

test("the hidden pages load at their public URL and fit a 1280 px screen", async ({ page }) => {
  for (const path of HIDDEN_PAGES) await expectMainShowsWithoutSideScroll(page, path);
});

test("the admin pages load for the admin and fit a 1280 px screen", async ({ page }) => {
  await signInAsAdmin(page);
  for (const path of ADMIN_PAGES) await expectMainShowsWithoutSideScroll(page, path);
});
