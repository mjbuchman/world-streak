import type { Locator, Page } from "@playwright/test";
import { COLS, ROWS } from "../../../src/challenges/echo-path/engine";
import { boardLayout } from "../../../src/challenges/echo-path/render";
import { MIN_WORD_PX, wordLayout } from "../../../src/challenges/ink/render";
import { paramsFromSeed, type StackingParams } from "../../../src/challenges/stacking/engine";
import { FALL_MS } from "../../../src/challenges/stacking/render";
import { expect, test } from "../support/fixtures";
import { countdownOffsets, gotoReady, hasSessionCookie, signInViaForm, signUpViaForm } from "../support/pages";
import { pinSeed, playTaps, skipCountdown, tapsForAMiss } from "../support/tower";

// Runs on the phone projects only (playwright.config.ts): Pixel 7 and a 390 x 844 touch screen.

/** The page scrolls only vertically, and every button and link is at least 44 x 44 CSS px. */
async function expectPhoneFriendly(page: Page) {
  const layout = await page.evaluate(() => ({
    // The body too, in case it hides an overflow the page itself does not show.
    scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    clientWidth: document.documentElement.clientWidth,
    // Rendered controls only (fixed ones included); hidden ones have no boxes.
    small: [...document.querySelectorAll<HTMLElement>("a[href], button")]
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => ({ name: (element.getAttribute("aria-label") ?? element.textContent ?? "").trim(), box: element.getBoundingClientRect() }))
      .filter(({ box }) => box.width < 44 || box.height < 44)
      .map(({ name, box }) => `${name} (${Math.round(box.width)} x ${Math.round(box.height)})`),
  }));
  expect(layout.scrollWidth, "no horizontal scroll").toBeLessThanOrEqual(layout.clientWidth);
  expect(layout.small, "buttons and links under 44 x 44 px").toEqual([]);
}

/**
 * The board fits the screen and quick taps on it never zoom: `manipulation` turns off double-tap
 * zoom, and the Tower's `none` (it is tapped fastest) also turns off pinch-zoom on the board.
 */
async function expectBoardFits(page: Page, board: Locator) {
  const box = (await board.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  expect(["manipulation", "none"]).toContain(await board.evaluate((element) => getComputedStyle(element).touchAction));
}

/** The bank gauge's bar is at least 16 px tall and inside the screen, with its reading shown (T197). */
async function expectReadableBank(page: Page, name: string) {
  const bar = page.getByRole("meter", { name });
  const box = (await bar.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(16);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await expect(page.getByText(/ left of /)).toBeVisible();
}

/**
 * A game's main control lies wholly on screen without scrolling (T229), with `marginBelow` px of
 * room under it so a thumb does not catch the browser's bottom bar (T228).
 */
async function expectControlOnScreen(page: Page, control: Locator, marginBelow = 0) {
  const box = (await control.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(box.x, "left edge on screen").toBeGreaterThanOrEqual(0);
  expect(box.y, "top edge on screen").toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, "right edge on screen").toBeLessThanOrEqual(viewport.width);
  expect(box.y + box.height, `bottom edge at least ${marginBelow} px above the screen's foot`).toBeLessThanOrEqual(viewport.height - marginBelow);
}

async function tap(page: Page, target: Locator) {
  // A touch lands on screen coordinates, so the target must be on screen first.
  await target.scrollIntoViewIfNeeded();
  const box = (await target.boundingBox())!;
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}

/** A one-finger drag through Chromium's touch input, as a phone sends it. */
async function touchDrag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from] });
  for (let step = 1; step <= 8; step++) {
    const point = { x: from.x + ((to.x - from.x) * step) / 8, y: from.y + ((to.y - from.y) * step) / 8 };
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [point] });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

for (const path of [
  "/",
  "/practice",
  "/practice/stacking",
  "/practice/inner-clock",
  "/practice/flash-count",
  "/practice/echo-path",
  "/practice/fair-split",
  "/practice/ink",
  "/rules",
  "/terms",
  "/privacy",
  "/signin",
]) {
  test(`${path} fits the phone and every control is big enough to tap`, async ({ page }) => {
    await gotoReady(page, path);
    await expectPhoneFriendly(page);
  });
}

test("/play fits the phone for a signed-in player, who can sign in again (T275)", async ({ page, accounts }) => {
  const email = accounts.uniqueEmail();
  await signUpViaForm(page, { email });
  await expect(page).toHaveURL("/");
  await gotoReady(page, "/play");
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
  await expectPhoneFriendly(page);

  // Sign-in on the phone, with Turnstile unset as in CI.
  await page.context().clearCookies();
  await gotoReady(page, "/signin");
  await expectPhoneFriendly(page);
  await signInViaForm(page, email);
  await expect(page).toHaveURL("/");
  expect(await hasSessionCookie(page)).toBe(true);
});

test("the Tower can be played to the end with taps, on a board that fits", async ({ page }) => {
  const seed = 777;
  await pinSeed(page, seed);
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await gotoReady(page, "/practice/stacking");
  await page.clock.pauseAt(new Date("2026-01-01T00:00:30Z"));
  await tap(page, page.getByRole("button", { name: "Start" }));
  const board = page.getByRole("img", { name: /game area/ });
  await expect(page.getByRole("status")).toHaveText("Row 1");
  await expectBoardFits(page, board);
  await expectControlOnScreen(page, board);

  await skipCountdown(page);
  let now = 0;
  for (const at of tapsForAMiss(paramsFromSeed(seed))) {
    await page.clock.runFor(at - now);
    await tap(page, board);
    now = at;
  }
  await page.clock.runFor(FALL_MS + 50);
  await expect(page.getByRole("heading", { name: /^You reached row \d+$/ })).toBeVisible();
  await expectPhoneFriendly(page);
});

test("Second Sense can be played with a tap, on an area that fits", async ({ page }) => {
  await gotoReady(page, "/practice/inner-clock");
  await tap(page, page.getByRole("button", { name: "Start" }));
  const area = page.getByRole("button", { name: /Tap when you think [\d.]+ seconds have passed/ });
  await expectBoardFits(page, area);
  await expectControlOnScreen(page, area);
  await expectReadableBank(page, "Time bank");
  await expect(page.locator("[data-clock]")).toHaveAttribute("data-clock", "shown");
  await tap(page, area);
  // A tap at once misses round 1's 10 s or longer target by more than the 4 s bank.
  await expect(page.getByRole("heading", { level: 2, name: "0 rounds survived" })).toBeVisible();
  await expectPhoneFriendly(page);
});

test("Second Sense keeps its target text clear of the 3-2-1 on the phone (T197)", async ({ page }) => {
  await gotoReady(page, "/practice/inner-clock");
  await tap(page, page.getByRole("button", { name: "Start" }));
  await expect(page.locator("[data-countdown]")).toBeVisible();
  const target = (await page.getByText(/^Tap when you think [\d.]+ seconds have passed$/).boundingBox())!;
  const number = (await page.locator("[data-countdown]").boundingBox())!;
  const overlaps = target.x < number.x + number.width && number.x < target.x + target.width && target.y < number.y + number.height && number.y < target.y + target.height;
  expect(overlaps).toBe(false);
});

for (const [game, path] of [
  ["Second Sense", "/practice/inner-clock"],
  ["Swift Sum", "/practice/flash-count"],
]) {
  test(`${game} centres its 3-2-1 on the phone (T203, T213)`, async ({ page }) => {
    // No pop animation, so the glyph is measured at its resting size.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoReady(page, path);
    await tap(page, page.getByRole("button", { name: "Start" }));
    await expect(page.locator("[data-countdown]")).toBeVisible();
    const off = await countdownOffsets(page);
    expect(Math.max(off.slotX, off.slotY, off.boardX)).toBeLessThanOrEqual(2);
  });
}

test("Swift Sum can be answered with taps, on a board that fits", async ({ page }) => {
  await gotoReady(page, "/practice/flash-count");
  await tap(page, page.getByRole("button", { name: "Start" }));
  const board = page.locator("canvas");
  // The board appears after round 1's 3-2-1.
  await expect(board).toHaveAttribute("data-showing", "dots", { timeout: 10_000 });
  await expectBoardFits(page, board);
  await expectReadableBank(page, "Dot bank");
  await expect(board).toHaveAttribute("data-showing", "clear", { timeout: 10_000 });
  const answer = page.getByRole("textbox", { name: "How many dots were there?" });
  await tap(page, answer);
  // 999 busts the 10-dot bank in round 1; the reveal shows before the result, so the tap's click lands on it.
  await page.keyboard.type("999");
  const submit = page.getByRole("button", { name: "Submit" });
  await expectControlOnScreen(page, submit, 16);
  await tap(page, submit);
  await expect(page.getByRole("heading", { level: 2, name: "0 rounds survived" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Play again" })).toBeVisible();
  await expectPhoneFriendly(page);
});

/** The board never zooms the page, by double tap or by pinch (T166). */
async function expectNoZoom(board: Locator) {
  expect(await board.evaluate((element) => getComputedStyle(element).touchAction)).toBe("none");
}

test("Trail Trace can be played to the end with taps, on tiles big enough to tap", async ({ page }) => {
  await gotoReady(page, "/practice/echo-path");
  await tap(page, page.getByRole("button", { name: "Start" }));
  const board = page.locator("canvas[data-phase]");
  await expectBoardFits(page, board);
  await expectControlOnScreen(page, board);
  await expectNoZoom(board);
  const box = (await board.boundingBox())!;
  const layout = boardLayout(box.width, box.height, COLS, ROWS);
  expect(layout.tileSize).toBeGreaterThanOrEqual(44);
  // The top left tile: on the top row, where a path never starts, so each tap there costs a life.
  const topLeft = { x: box.x + layout.left + layout.gap + layout.tileSize / 2, y: box.y + layout.top + layout.gap + layout.tileSize / 2 };
  const lives = page.getByRole("img", { name: /lives left$/ });
  for (const left of [1, 0]) {
    await expect(board).toHaveAttribute("data-phase", "repeat", { timeout: 15_000 });
    await page.touchscreen.tap(topLeft.x, topLeft.y);
    if (left > 0) await expect(lives).toHaveAccessibleName(`${left} of 2 lives left`);
  }
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("No path repeated");
  await expectPhoneFriendly(page);
});

test("Clean Cut moves its line by touch and cuts with the Cut button, on a board that fits", async ({ page }) => {
  await gotoReady(page, "/practice/fair-split");
  await tap(page, page.getByRole("button", { name: "Start" }));
  const board = page.locator("canvas[data-phase]");
  await expectBoardFits(page, board);
  await expectNoZoom(board);
  // The five-round counter (T224): inside the screen, its numbers at least 24 px tall.
  const counter = page.getByRole("img", { name: "Round 1 of 5" });
  const counterBox = (await counter.boundingBox())!;
  expect(counterBox.x + counterBox.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  for (const number of await counter.locator("[data-step]").all()) expect((await number.boundingBox())!.height).toBeGreaterThanOrEqual(24);
  await expect(board).toHaveAttribute("data-phase", "cut", { timeout: 10_000 });
  const box = (await board.boundingBox())!;
  // Drag the line by its middle; letting go leaves it placed, not cut.
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await touchDrag(page, middle, { x: middle.x - 16, y: middle.y });
  await expect(board).toHaveAttribute("data-phase", "cut");
  const cut = page.getByRole("button", { name: "Cut" });
  await expectControlOnScreen(page, cut);
  await tap(page, cut);
  await expect(page.getByText(/^\d+\.\d% and \d+\.\d%\./)).toBeVisible();
  await expectPhoneFriendly(page);
});

test("Confusing Colors fits the phone: the word, the bank and all four buttons on screen, and a tap answers (T243)", async ({ page }) => {
  await gotoReady(page, "/practice/ink");
  await tap(page, page.getByRole("button", { name: "Start" }));
  const board = page.locator("canvas[data-phase]");
  await expectBoardFits(page, board);
  await expectNoZoom(board);
  await expectControlOnScreen(page, board);
  await expectReadableBank(page, "Time bank");
  const buttons = ["Red", "Blue", "Yellow", "Black"].map((name) => page.getByRole("button", { name }));
  for (const button of buttons) {
    // The lower row also keeps 16 px clear of the screen's foot, out of the browser's bottom bar.
    await expectControlOnScreen(page, button, 16);
    const box = (await button.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  // The word is drawn at least MIN_WORD_PX tall and, at that size, still fits across the board.
  const box = (await board.boundingBox())!;
  const { fontPx, word } = wordLayout(box.width, box.height);
  expect(fontPx).toBeGreaterThanOrEqual(MIN_WORD_PX);
  expect(word.w).toBeLessThanOrEqual(box.width);
  await expect(page.getByRole("img", { name: "Word 1 of 30" })).toBeVisible({ timeout: 10_000 });
  await tap(page, buttons[0]);
  await expect(page.getByText(/^(Correct|Wrong\. It was [A-Z]+\.)$/)).toBeVisible();
  await expect(page.getByRole("img", { name: "Word 2 of 30" })).toBeVisible({ timeout: 2_500 });
  await expectPhoneFriendly(page);
});

test("the /play screens between games, after the day is decided, and the results fit the phone", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await gotoReady(page, "/play");
  await page.clock.pauseAt(new Date("2026-01-01T00:00:30Z"));
  const started = page.waitForResponse("**/api/attempts/start");
  await tap(page, page.getByRole("button", { name: "Start" }));
  const instance = (await (await started).json()) as { params: StackingParams };
  await skipCountdown(page);
  await playTaps(page, tapsForAMiss(instance.params));
  await page.clock.runFor(FALL_MS + 50);
  await expect(page.getByRole("heading", { name: "Game 1 of 3: lost" })).toBeVisible();
  await expectPhoneFriendly(page);
  await page.clock.resume();

  // Game 2 started and left is the second loss, which decides the day.
  expect((await page.request.post("/api/attempts/start")).status()).toBe(200);
  await gotoReady(page, "/play");
  await expect(page.getByRole("button", { name: "Play it anyway" })).toBeVisible();
  await expectPhoneFriendly(page);
  await gotoReady(page, "/play/results");
  await expect(page.getByRole("heading", { name: "Not today: two losses" })).toBeVisible();
  await expectPhoneFriendly(page);
});
