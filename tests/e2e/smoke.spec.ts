import { expect, test } from "@playwright/test";
import { CYNIC_LINES } from "../../src/config/cynic";
import { GAME_PITCH } from "../../src/config/game";

test("home page loads with the game name, the one-sentence explanation and Cynic's greeting", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Cynic's World Streak" })).toBeAttached();
  await expect(page).toHaveTitle("Cynic's World Streak");
  await expect(page.getByText(GAME_PITCH)).toBeVisible();
  await expect(page.getByText(CYNIC_LINES.firstVisit)).toBeVisible();
});

test("home page uses the v3 noir tokens and fonts", async ({ page }) => {
  await page.goto("/");
  const look = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    return {
      mint: root.getPropertyValue("--fs-color-mint").trim(),
      tangerine: root.getPropertyValue("--fs-color-tangerine").trim(),
      bodyFont: getComputedStyle(document.body).fontFamily,
      // The h1 is for screen readers only (T104); today's challenge is the first visible heading.
      headingFont: getComputedStyle(document.querySelector("h2")!).fontFamily,
      background: getComputedStyle(document.body).backgroundImage,
    };
  });
  expect(look.mint.toLowerCase()).toBe("#d4b46c");
  expect(look.tangerine.toLowerCase()).toBe("#c85a4a");
  expect(look.bodyFont).toMatch(/Manrope/i);
  expect(look.headingFont).toMatch(/Oswald/i);
  expect(look.background).toMatch(/linear-gradient/);
});

// T282: the v3 tokens must not break the layout on a narrow phone. The screenshots are kept for a
// human look in test-results/ and are not compared pixel by pixel.
test.describe("at 360 px wide", () => {
  test.use({ viewport: { width: 360, height: 780 } });

  for (const [name, path] of [
    ["home", "/"],
    ["practice-hub", "/practice"],
    ["play", "/play"],
    ["history", "/history"],
    ["vault", "/vault"],
  ]) {
    test(`${path} renders with the v3 tokens and no sideways scroll`, async ({ page }) => {
      await page.goto(path);
      const layout = await page.evaluate(() => ({
        scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
        clientWidth: document.documentElement.clientWidth,
        ground: getComputedStyle(document.documentElement).getPropertyValue("--fs-color-ground-deep").trim(),
      }));
      expect(layout.ground.toLowerCase()).toBe("#0b0b0d");
      expect(layout.scrollWidth, "no horizontal scroll").toBeLessThanOrEqual(layout.clientWidth);
      await page.screenshot({ path: `test-results/v3-360-${name}.png`, fullPage: true });
    });
  }
});
