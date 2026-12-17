import type { Page } from "@playwright/test";
import { longDayLabel } from "../../../src/lib/dates";
import { removeFakePlayers, runSeed, supabaseSeedDeps } from "../../../src/lib/devData";
import { dollars } from "../../../src/lib/prize";
import { holdToday, missEchoPath, missSwiftSum, must, reopenYesterday, rushSecondSense, shareFromResults, stubShare, type TodayLineup } from "../support/days";
import { expect, test } from "../support/fixtures";
import { gotoReady, signInAsAdmin, submitAndWait } from "../support/pages";
import { adminClient } from "../support/supabase";

/**
 * The game after the pivot end to end (T305): a visitor with no account plays the day's three games
 * on a 360 px phone, then an admin closes a survived day and the Vault shows its deposit. A day
 * closes only after its deadline, so the close is yesterday's, reopened and seeded here (as in
 * day-close.spec.ts). Before the first cycle starts, cycle 1 is moved to start yesterday for the
 * test, so the deposit lands in today's cycle. A deposit is final (no role can delete one), so on a
 * local database it stays in cycle 1 afterwards; CI starts from a fresh one.
 */
test.describe.configure({ mode: "serial" });
test.use({ viewport: { width: 360, height: 740 } });

const db = adminClient();
const LINEUP = ["flash-count", "inner-clock", "echo-path"];
// A target of 0 makes any run a win and 1000 a loss (as in daily-three.spec.ts).
const WIN = 0;
const LOSE = 1000;
/** Smallest font size, in CSS px, counted as readable on a phone. */
const MIN_TEXT_PX = 12;
/**
 * Contest and account words no public page may show since the pivot. The terms' "nothing can be
 * won" uses none of them, so it needs no exception.
 */
const CONTEST_WORDS = /\b(prizes?|sweepstakes?|entry|entries|winners?|sign[ -]?(in|up)|rules)\b/i;

let today: TodayLineup;
let yesterday: string;
let cycleStart: string;

test.beforeAll(async () => {
  today = await holdToday();
  yesterday = await reopenYesterday();
  cycleStart = (await must(db.from("cycles").select("start_date").eq("number", 1).single()))!.start_date;
  if (cycleStart > yesterday) await must(db.from("cycles").update({ start_date: yesterday }).eq("number", 1));
});

test.afterAll(async () => {
  await must(db.from("cycles").update({ start_date: cycleStart }).eq("number", 1));
  await today.restore();
  await removeFakePlayers(db);
});

const heading = (page: Page, name: string | RegExp) => page.getByRole("heading", { name, exact: typeof name === "string" });

/** No horizontal scroll, and no visible text under MIN_TEXT_PX. */
async function expectFitsPhone(page: Page) {
  const layout = await page.evaluate(() => ({
    scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    clientWidth: document.documentElement.clientWidth,
    // Each rendered element holding text of its own, with its font size.
    texts: [...document.body.querySelectorAll<HTMLElement>("*")]
      .filter((element) => element.getClientRects().length > 0)
      .filter((element) => [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim() !== ""))
      .map((element) => ({ text: element.textContent!.trim().slice(0, 40), px: parseFloat(getComputedStyle(element).fontSize) })),
  }));
  expect(layout.scrollWidth, `no horizontal scroll on ${page.url()}`).toBeLessThanOrEqual(layout.clientWidth);
  expect(layout.texts.length).toBeGreaterThan(0);
  const small = layout.texts.filter(({ px }) => px < MIN_TEXT_PX).map(({ text, px }) => `${text} (${px}px)`);
  expect(small, `text under ${MIN_TEXT_PX}px on ${page.url()}`).toEqual([]);
}

async function expectNoContestWords(page: Page) {
  const text = await page.locator("body").innerText();
  expect(text.match(CONTEST_WORDS)?.[0], `contest wording on ${page.url()}`).toBeUndefined();
}

async function expectPublicPage(page: Page) {
  await expectFitsPhone(page);
  await expectNoContestWords(page);
}

/** With today's games scrolled to the top of the screen, the Vault panel starts on screen too. */
async function expectVaultPanelBelowLineup(page: Page) {
  const lineup = page.getByRole("region", { name: "Today's three games" });
  await lineup.evaluate((element) => window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY));
  const panel = (await page.getByRole("region", { name: "The Vault" }).boundingBox())!;
  expect(panel.y, "the Vault panel's top edge on screen").toBeLessThan(page.viewportSize()!.height);
  await page.evaluate(() => window.scrollTo(0, 0));
}

test("a visitor with no account plays the day on a phone, and a closed survived day shows in the Vault (T305)", async ({ page }) => {
  test.setTimeout(180_000);
  await today.save(LINEUP, [WIN, LOSE, WIN]);
  await stubShare(page);

  // The panel's text comes from /api/vault, which each server caches for a while, so it may not
  // show the moved cycle yet; /vault below reads the database directly.
  await gotoReady(page, "/");
  await expect(page.getByRole("region", { name: "The Vault" }).getByRole("link", { name: "How the Vault works" })).toBeVisible();
  await expectPublicPage(page);
  await expectVaultPanelBelowLineup(page);

  await gotoReady(page, "/play");
  await expect(heading(page, "Game 1 of 3: Swift Sum")).toBeVisible();
  await expectPublicPage(page);
  await page.getByRole("button", { name: "Start" }).click();
  await missSwiftSum(page);
  await expect(heading(page, "Game 1 of 3: won")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await rushSecondSense(page);
  await expect(heading(page, "Game 2 of 3: lost")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(heading(page, "Game 3 of 3: Trail Trace")).toBeVisible();
  await page.getByRole("button", { name: "Start" }).click();
  await missEchoPath(page);
  await expect(heading(page, "Game 3 of 3: won")).toBeVisible();
  // Words only here: the pass that decides the day throws confetti, which may cross the edges.
  await expectNoContestWords(page);

  await page.getByRole("link", { name: "See results" }).click();
  await expect(page).toHaveURL("/play/results");
  await expect(heading(page, /^You passed today/)).toBeVisible();
  expect(await shareFromResults(page)).toContain("I passed today.\n✅❌✅");
  await expectPublicPage(page);

  for (const path of ["/vault", "/history", "/privacy", "/terms"]) {
    await gotoReady(page, path);
    await expectPublicPage(page);
  }

  // Yesterday survives on seeded players; the admin closes it with the local tools.
  await runSeed({ players: 10, passRate: 0.7, date: yesterday }, `pivot-${Date.now()}`, supabaseSeedDeps(db, () => undefined));
  await signInAsAdmin(page);
  const tools = page.getByRole("region", { name: "Local tools" });
  const close = tools.getByRole("form", { name: "Close a day" });
  await expect(close.getByLabel("Day")).toHaveValue(yesterday);
  await submitAndWait(page, close.getByRole("button", { name: "Close day" }));
  await expect(tools.getByRole("status")).toContainText("survived");

  const deposit = (await must(db.from("vault_deposits").select("amount_cents").eq("game_date", yesterday).single()))!;
  const deposits = (await must(db.from("vault_deposits").select("amount_cents").eq("cycle_number", 1)))!;
  const total = deposits.reduce((sum, row) => sum + row.amount_cents, 0);
  expect(deposit.amount_cents).toBeGreaterThan(0);

  await gotoReady(page, "/vault");
  await expect(heading(page, `This cycle: ${dollars(total)}`)).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: longDayLabel(yesterday) })).toContainText(dollars(deposit.amount_cents));
});
