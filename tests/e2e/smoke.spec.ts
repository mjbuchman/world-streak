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

test("home page uses the v4 poster tokens and fonts", async ({ page }) => {
  await page.goto("/");
  const look = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    return {
      cream: root.getPropertyValue("--fs-color-cream").trim(),
      red: root.getPropertyValue("--fs-color-red").trim(),
      bodyFont: getComputedStyle(document.body).fontFamily,
      // The h1 is for screen readers only (T104); today's challenge is the first visible heading.
      headingFont: getComputedStyle(document.querySelector("h2")!).fontFamily,
      background: getComputedStyle(document.body).backgroundImage,
    };
  });
  expect(look.cream.toLowerCase()).toBe("#ede6d6");
  expect(look.red.toLowerCase()).toBe("#e5322b");
  expect(look.bodyFont).toMatch(/Work Sans/i);
  expect(look.headingFont).toMatch(/Big Shoulders/i);
  // The grain and the vignette (T308).
  expect(look.background).toMatch(/radial-gradient.*radial-gradient/);
});

// T282, T308: the tokens must not break the layout on a narrow phone. The screenshots are kept for a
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
    test(`${path} renders with the v4 tokens and no sideways scroll`, async ({ page }) => {
      await page.goto(path);
      const layout = await page.evaluate(() => ({
        scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
        clientWidth: document.documentElement.clientWidth,
        ground: getComputedStyle(document.documentElement).getPropertyValue("--fs-color-ground").trim(),
      }));
      expect(layout.ground.toLowerCase()).toBe("#0c0c0c");
      expect(layout.scrollWidth, "no horizontal scroll").toBeLessThanOrEqual(layout.clientWidth);
      await page.screenshot({ path: `test-results/v4-360-${name}.png`, fullPage: true });
    });
  }
});
