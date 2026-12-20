import { MIN_PERCENTILE_SAMPLE } from "../../../src/config/crowd";
import { gameDateAt } from "../../../src/lib/gameDay";
import { removeFakePlayers, runSeed, supabaseSeedDeps } from "../../../src/lib/devData";
import { holdToday, missEchoPath, missSwiftSum, must, rushSecondSense, type TodayLineup } from "../support/days";
import { expect, test } from "../support/fixtures";
import { gotoReady } from "../support/pages";
import { deletePlayerOf, playerIdOf } from "../support/player";
import { adminClient } from "../support/supabase";

/**
 * The crowd percentile on the results page (T328): hidden while too few counted players played a
 * game today, shown once enough have. Seeded players score just past each target (devData), so a
 * score of 0 is the lowest at every game here.
 */
test.describe.configure({ mode: "serial" });

const db = adminClient();
// Targets the player's runs (score 0) all miss; seeded players land 1 either side of them, so not
// 0, where a seeded loss would also score 0 and pass.
const LINEUP = ["flash-count", "inner-clock", "echo-path"];
const TARGETS = [1, 1000, 1];

let today: TodayLineup;

test.beforeAll(async () => {
  today = await holdToday();
  await removeFakePlayers(db);
});

test.afterAll(async () => {
  // The seeded attempts lock today's lineup, so they go first.
  await removeFakePlayers(db);
  await today.restore();
});

test.afterEach(async ({ context }) => {
  await deletePlayerOf(context);
});

test("the results page compares the player with tonight's crowd only once enough have played (T328)", async ({ page, context }) => {
  test.setTimeout(180_000);
  await today.save(LINEUP, TARGETS);

  await gotoReady(page, "/play");
  await page.getByRole("button", { name: "Start" }).click();
  await missSwiftSum(page);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await rushSecondSense(page);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Play it anyway" }).click();
  await missEchoPath(page);
  await page.getByRole("link", { name: "See results" }).click();
  await expect(page).toHaveURL("/play/results");

  const crowd = page.getByRole("region", { name: "Against tonight's crowd" });
  const sample = async () => {
    const rows = await must(db.rpc("crowd_percentile", { p_user: (await playerIdOf(context))!, p_date: gameDateAt(new Date()), p_challenge: "flash-count" }));
    return (rows as { sample: number }[])[0].sample;
  };
  expect(await sample(), "a fresh crowd before seeding").toBeLessThan(MIN_PERCENTILE_SAMPLE);
  await expect(page.getByRole("heading", { name: /^Not today/ })).toBeVisible();
  await expect(crowd).toHaveCount(0);

  await runSeed({ players: MIN_PERCENTILE_SAMPLE, passRate: 0.5, date: gameDateAt(new Date()) },`crowd-${Date.now()}`, supabaseSeedDeps(db, () => undefined));
  expect(await sample()).toBeGreaterThanOrEqual(MIN_PERCENTILE_SAMPLE);
  await page.reload();
  await expect(crowd.getByRole("listitem")).toHaveText([
    "Nobody scored lower at Swift Sum. Cynic notes it.",
    "Nobody scored lower at Second Sense. Cynic notes it.",
    "Nobody scored lower at Trail Trace. Cynic notes it.",
  ]);
});
