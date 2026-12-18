import { expect, test } from "@playwright/test";
import { CYNIC_LINES } from "../../src/config/cynic";
import { GAME_NAME, GAME_PITCH } from "../../src/config/game";

test("home page loads with the game name, Cynic's dare, the one-sentence explanation and his greeting", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("banner", { name: GAME_NAME }).getByRole("link", { name: GAME_NAME })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Humanity will fail. Prove me wrong." })).toBeVisible();
  await expect(page).toHaveTitle("Cynic's World Streak");
  await expect(page.getByText(GAME_PITCH)).toBeVisible();
  await expect(page.getByText(CYNIC_LINES.firstVisit)).toBeVisible();
});

test("home page uses the v4 poster tokens and fonts", async ({ page }) => {
  await page.goto("/");
  const look = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    // A probe in the display face (big stats), since the page's first panels may still be loading.
    const probe = document.body.appendChild(document.createElement("span"));
    probe.style.fontFamily = "var(--fs-font-display)";
    const displayFont = getComputedStyle(probe).fontFamily;
    probe.remove();
    return {
      cream: root.getPropertyValue("--fs-color-cream").trim(),
      red: root.getPropertyValue("--fs-color-red").trim(),
      bodyFont: getComputedStyle(document.body).fontFamily,
      // The hero's h1, now the page's first heading (T314), is poster type.
      posterFont: getComputedStyle(document.querySelector("h1")!).fontFamily,
      headingFont: displayFont,
      background: getComputedStyle(document.body).backgroundImage,
    };
  });
  expect(look.cream.toLowerCase()).toBe("#ede6d6");
  expect(look.red.toLowerCase()).toBe("#e5322b");
  expect(look.bodyFont).toMatch(/Work Sans/i);
  expect(look.posterFont).toMatch(/Alfa Slab One/i);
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

  test("the header keeps the wordmark and the countdown on one line (T310)", async ({ page }) => {
    await page.goto("/");
    const banner = page.getByRole("banner");
    const wordmark = banner.getByRole("link", { name: GAME_NAME });
    const timer = banner.getByRole("timer");
    await expect(timer).toHaveText(/^Closes in \d{2}:\d{2}:\d{2}$/);
    const [mark, time] = [(await wordmark.boundingBox())!, (await timer.boundingBox())!];
    // One line each, side by side: no wrapped wordmark, the countdown level with it on the right.
    expect(mark.height).toBeLessThan(50);
    expect(time.height).toBeLessThan(30);
    expect(time.x).toBeGreaterThanOrEqual(mark.x + mark.width);
    expect(Math.abs(time.y + time.height / 2 - (mark.y + mark.height / 2))).toBeLessThan(4);
  });
});
