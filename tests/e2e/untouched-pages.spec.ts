import { test } from "./support/fixtures";
import { expectMainFitsWidth } from "./support/pages";

/**
 * The pages M12 did not redesign still work on the v4 tokens (T319): each one's main content shows
 * and nothing scrolls sideways on a desktop screen. Their text contrast is covered by the palette's
 * token test. The hidden account and rules pages redirect while those features are off, so they
 * are loaded at their public URL and checked wherever they land. The admin pages are checked in
 * admin.spec.ts, inside a test that already signs in: one more admin sign-in would pass the
 * per-email limit (SIGN_IN_PER_EMAIL) during a full run.
 */
test.use({ viewport: { width: 1280, height: 800 } });

const HIDDEN_PAGES = ["/signin", "/signup", "/complete-profile", "/rules", "/admin/signin"];

test("the hidden pages load at their public URL and fit a 1280 px screen", async ({ page }) => {
  for (const path of HIDDEN_PAGES) await expectMainFitsWidth(page, path);
});
