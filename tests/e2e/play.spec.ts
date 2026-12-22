import type { Page } from "@playwright/test";
import { simulate, type StackingParams } from "../../src/challenges/stacking/engine";
import { FALL_MS } from "../../src/challenges/stacking/render";
import { expect, test } from "./support/fixtures";
import { gotoReady } from "./support/pages";
import { reachedRow, targetRow } from "../../src/components/stacking/rows";
import { playTaps, skipCountdown, tapsForAMiss } from "./support/tower";
import { adminClient } from "./support/supabase";
import { CYNIC_LINES } from "../../src/config/cynic";

test("the home page lists tonight's orders and offers Report for duty", async ({ page }) => {
  await gotoReady(page, "/");
  const card = page.getByRole("region", { name: "Tonight's orders" });
  const games = card.getByRole("listitem");
  await expect(games).toHaveCount(3);
  for (const game of await games.all()) await expect(game).toHaveText(/^.+To play$/);
  await expect(games.first()).toHaveText("Teetering TowerTo play");
  await card.getByRole("link", { name: "Report for duty" }).click();
  await expect(page).toHaveURL("/play");
});

/** The page scrolls only vertically. */
async function expectNoSideScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, "no horizontal scroll").toBeLessThanOrEqual(clientWidth);
}

test("/play in the poster look at 360 px: no side scroll before or after Start, and the board holds still (T315)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await gotoReady(page, "/play");
  await expectNoSideScroll(page);
  await page.clock.pauseAt(new Date("2026-01-01T00:00:30Z"));
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("status")).toHaveText("Row 1");
  const board = page.locator("canvas");
  const during = await board.boundingBox();
  await skipCountdown(page);
  await page.clock.runFor(500);
  expect(await board.boundingBox(), "the board does not move when the countdown ends").toEqual(during);
  await expectNoSideScroll(page);
});

test("a run finished after the attempt was submitted elsewhere shows the stored result (T69)", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await gotoReady(page, "/play");
  await page.clock.pauseAt(new Date("2026-01-01T00:00:30Z"));
  const started = page.waitForResponse("**/api/attempts/start");
  await page.getByRole("button", { name: "Start" }).click();
  const instance = (await (await started).json()) as { attemptId: string; params: StackingParams };
  await expect(page.getByRole("status")).toHaveText("Row 1");

  // The same attempt is submitted from "another tab" while this one still runs.
  const taps = tapsForAMiss(instance.params);
  // The server refuses taps later than the attempt has really run (plus 2 s); the page's clock is
  // paused, so wait in real time (as attempts.spec.ts does).
  await page.waitForTimeout(Math.max(0, taps.at(-1)! - 1_000));
  const elsewhere = await page.request.post("/api/attempts/submit", { data: { attemptId: instance.attemptId, inputs: { tapsMs: taps } } });
  expect(elsewhere.status()).toBe(200);

  // This tab finishes its run; its own submission is refused as already submitted, and the
  // refreshed page shows the stored result instead of hanging on "Checking your result".
  await skipCountdown(page);
  await playTaps(page, taps);
  await page.clock.runFor(FALL_MS + 50);
  // The refreshed day lists game 1 as stored, with game 2 next.
  const games = page.getByRole("list", { name: "Today's games" }).getByRole("listitem");
  await expect(games.first()).toHaveText(/^Game 1: Teetering Tower(Won|Lost)$/);
  await expect(page.getByRole("heading", { name: /^Game 2 of 3: / })).toBeVisible();
  const { data: stored } = await adminClient().from("attempts").select("score").eq("id", instance.attemptId).single();
  expect(stored?.score).toBe(simulate(instance.params, taps).score);
});

test("a visitor with no account plays the day's three games to a result and sees the Vault (T295, T296)", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await gotoReady(page, "/play");
  const main = page.getByRole("main");
  await expect(main.getByText(CYNIC_LINES.freshDay)).toBeVisible();
  await expect(main.getByRole("link", { name: "Sign in" })).toHaveCount(0);
  await expect(main.getByRole("heading", { name: "Game 1 of 3: Teetering Tower" })).toBeVisible();

  // Game 1 played on the page, lost on purpose; the first Start makes this browser's player.
  await page.clock.pauseAt(new Date("2026-01-01T00:00:30Z"));
  const started = page.waitForResponse("**/api/attempts/start");
  await page.getByRole("button", { name: "Start" }).click();
  const instance = (await (await started).json()) as { params: StackingParams };
  await expect(page.getByRole("status")).toHaveText("Row 1");
  await skipCountdown(page);
  await playTaps(page, tapsForAMiss(instance.params));
  await page.clock.runFor(FALL_MS + 50);
  await expect(page.getByRole("heading", { name: "Game 1 of 3: lost" })).toBeVisible();

  // Games 2 and 3 started and left (each a loss): the day is decided with all three games used.
  for (let game = 2; game <= 3; game++) expect((await page.request.post("/api/attempts/start")).status()).toBe(200);
  // Opened again (and hydrated before the click below), the page shows the same player's day.
  await gotoReady(page, "/play");
  await expect(main.getByText(CYNIC_LINES.freshDay)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Not today: two losses" })).toBeVisible();
  await page.getByRole("link", { name: "See results" }).click();
  await expect(page).toHaveURL("/play/results");
  await expect(page.getByRole("heading", { name: "Not today: two losses" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Today's games" }).getByRole("listitem")).toHaveText([/Lost/, /Lost/, /Lost/]);

  // The home page shows the same player's three games and the Vault panel.
  await gotoReady(page, "/");
  await expect(page.getByRole("region", { name: "The Vault" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Tonight's orders" }).getByRole("listitem")).toHaveText([/Lost$/, /Lost$/, /Lost$/]);
});

test("a player loses game 1 on purpose, sees the server's result, and after a reload is offered game 2", async ({ page }) => {
  // A paused clock drives the game, so the taps land at exactly known times however long the
  // start request takes (an installed clock otherwise keeps running in real time).
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await gotoReady(page, "/play");
  await expect(page.getByRole("heading", { name: "Game 1 of 3: Teetering Tower" })).toBeVisible();
  await expect(page.getByText("Win two of three to pass the day.")).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Practice", exact: true })).toHaveAttribute("href", "/practice");
  // A way back before the run, none during it (leaving mid-run would lose the attempt).
  const back = page.getByRole("main").getByRole("link", { name: "Back", exact: true });
  await expect(back).toHaveAttribute("href", "/");
  await page.clock.pauseAt(new Date("2026-01-01T00:00:30Z"));
  const started = page.waitForResponse("**/api/attempts/start");
  await page.getByRole("button", { name: "Start" }).click();
  const instance = (await (await started).json()) as { attemptId: string; gameDate: string; params: StackingParams };
  await expect(page.getByRole("status")).toHaveText("Row 1");
  // The Tower's target, as stored in the lineup of the day the start created.
  const { data: game } = await adminClient()
    .from("game_day_games")
    .select("pass_target")
    .eq("game_date", instance.gameDate)
    .eq("position", 1)
    .single();
  const passTarget = Number(game!.pass_target);
  await expect(page.getByText(`Row ${passTarget} to pass`)).toBeVisible();
  await expect(back).toBeHidden();
  // No header link one stray tap away either (UI rule 8; leaving would lose the attempt).
  await expect(page.getByRole("banner")).toBeHidden();
  // Never an ad while the challenge runs (T44).
  await expect(page.locator("[data-ad-slot]")).toHaveCount(0);

  // A run that ends on a deliberate miss, worked out from the instance the server issued.
  const taps = tapsForAMiss(instance.params);
  const expected = simulate(instance.params, taps);
  expect(expected.endReason).toBe("miss");
  const score = expected.score;
  await skipCountdown(page);
  await playTaps(page, taps);
  // The missed row falls away before the result appears.
  await page.clock.runFor(FALL_MS + 50);

  const verdict = page.getByRole("heading", { name: "Game 1 of 3: lost" });
  await expect(verdict).toBeVisible();
  await expect(verdict).toBeFocused();
  const summary = page.getByText(`${reachedRow(score)}. Today's target was ${targetRow(passTarget)}.`);
  await expect(summary).toBeVisible();
  // The wording itself, independent of rows.ts.
  await expect(summary).toHaveText(/^You reached row \d+\. Today's target was row \d+\.$/);
  await expect(page.locator("[data-big-score]")).toHaveText(String(score));
  // The human's layout (second play-test): the big score above the verdict.
  const bigScore = page.locator("[data-big-score]");
  await expect(bigScore).toBeVisible();
  await expect(verdict).toBeVisible();
  const [scoreBox, verdictBox] = [await bigScore.boundingBox(), await verdict.boundingBox()];
  expect(scoreBox).not.toBeNull();
  expect(verdictBox).not.toBeNull();
  expect(scoreBox?.y ?? Infinity).toBeLessThan(verdictBox?.y ?? -Infinity);
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByText("The day so far: 0 wins, 1 loss.")).toBeVisible();
  // What was shown is what the server stored: the engine's score for exactly those taps.
  const { data: stored } = await adminClient().from("attempts").select("score, passed").eq("id", instance.attemptId).single();
  expect(stored).toEqual({ score, passed: false });

  // After a reload the day resumes from the server: game 1 lost, game 2 offered.
  await page.reload();
  const games = page.getByRole("list", { name: "Today's games" }).getByRole("listitem");
  await expect(games).toHaveCount(3);
  await expect(games.first()).toHaveText("Game 1: Teetering TowerLost");
  await expect(page.getByRole("heading", { name: /^Game 2 of 3: / })).toBeVisible();
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
});

test("a game started and left counts as lost, with the next one offered", async ({ page }) => {
  expect((await page.request.post("/api/attempts/start")).status()).toBe(200);

  await gotoReady(page, "/play");
  await expect(
    page.getByText(
      "You started game 1 but haven't finished it here. If it's still open in another tab, finish it there before the day ends. Otherwise it counts as lost.",
    ),
  ).toBeVisible();
  await expect(page.getByRole("list", { name: "Today's games" }).getByRole("listitem").first()).toHaveText("Game 1: Teetering TowerLost");
  await expect(page.getByRole("heading", { name: /^Game 2 of 3: / })).toBeVisible();
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
});

test("a decided day's results, with no account: the verdict, three rows and the share card, also after a reload", async ({ page }) => {
  // Not decided yet: the results belong to /play.
  await gotoReady(page, "/play/results");
  await expect(page).toHaveURL("/play");
  // A stand-in share sheet that keeps what it was given.
  await page.addInitScript(() => {
    navigator.share = async (data) => {
      (window as unknown as { sharedText?: string }).sharedText = data?.text;
    };
  });

  // Games 1 and 2 started and left: two losses decide the day.
  for (let game = 1; game <= 2; game++) expect((await page.request.post("/api/attempts/start")).status()).toBe(200);
  await gotoReady(page, "/play");
  await expect(page.getByRole("heading", { name: "Not today: two losses" })).toBeVisible();
  await expect(page.getByText(/won't change the result/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Play it anyway" })).toBeVisible();
  await page.getByRole("link", { name: "See results" }).click();

  await expect(page).toHaveURL("/play/results");
  await expect(page.getByRole("heading", { name: "Not today: two losses" })).toBeVisible();
  const rows = page.getByRole("list", { name: "Today's games" }).getByRole("listitem");
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText("Lost");
  await expect(rows.nth(1)).toContainText("Lost");
  await expect(rows.nth(2)).toContainText("Not played");
  await expect(rows.nth(2)).toContainText("Today's target was");
  // The share card (T32, T115, T320): a heading, tonight's stake and the button, never the text
  // it shares, which has the outcome but never a score or a target.
  const share = page.getByRole("region", { name: "Share your day" });
  await expect(share.getByRole("heading", { name: "Tell the others." })).toBeVisible();
  await expect(share.locator("pre")).toHaveCount(0);
  await share.getByRole("button", { name: "Share" }).click();
  const sharedText = () => page.evaluate(() => (window as unknown as { sharedText?: string }).sharedText ?? "");
  await expect.poll(sharedText).toContain("I didn't make it today.\n❌❌⬜");
  expect(await sharedText()).not.toMatch(/row|score|target|Perfect|Teetering Tower/i);

  // A reload shows the same page.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Not today: two losses" })).toBeVisible();
  await expect(rows).toHaveCount(3);
});

test("a visitor with no player cookie is sent from the results to /play (T296)", async ({ page }) => {
  await gotoReady(page, "/play/results");
  await expect(page).toHaveURL("/play");
});
