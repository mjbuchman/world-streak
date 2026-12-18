import { METER_CACHE_SECONDS, METER_HIDE_HOURS } from "../../src/config/meter";
import { expect, test } from "./support/fixtures";

// A short public cache, or no-store in the final second before the reading goes out of date.
const PUBLIC_CACHE = /^(?:public, s-maxage=(\d+), stale-while-revalidate=\1|no-store)$/;

// With no hidden window (T103) the meter is open at every hour. If METER_HIDE_HOURS is switched
// back on, its status depends on the hour, so these check whichever applies.
const ALWAYS_OPEN = METER_HIDE_HOURS === 0;

test("the meter answers anyone with today's reading, cached publicly", async ({ request }) => {
  const response = await request.get("/api/meter");
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toMatch(PUBLIC_CACHE);
  expect(response.headers()["set-cookie"]).toBeUndefined();

  const body = await response.json();
  expect(body.gameDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(new Date(body.closesAt).getTime()).toBeGreaterThan(Date.now());
  if (ALWAYS_OPEN) expect(body.status).toBe("open");
  if (body.status === "open") {
    expect(Object.keys(body).sort()).toEqual(["closesAt", "completed", "gameDate", "passRate", "status", "streak", "threshold"]);
    expect(Number.isInteger(body.completed)).toBe(true);
  } else {
    expect(body.status).toBe("hidden");
    expect(Object.keys(body).sort()).toEqual(["closesAt", "gameDate", "status", "streak", "threshold"]);
  }
  // The world streak, from the real world_streak() (T21), in either status.
  expect(Object.keys(body.streak).sort()).toEqual(["best", "current"]);
  expect(Number.isInteger(body.streak.current) && body.streak.best >= body.streak.current).toBe(true);
});

test("the home page shows the live meter, or the hidden message in the final hours", async ({ page }) => {
  await page.goto("/");
  const meter = page.getByRole("region", { name: "Today's meter" });
  const reading = ALWAYS_OPEN ? /% needed|No one has finished yet/ : /% needed|No one has finished yet|The meter is hidden for the final/;
  await expect(meter.getByText(reading).first()).toBeVisible();
  // The countdown sits in the header bar, above the meter (T104, T310).
  const timer = page.getByRole("banner").getByRole("timer");
  await expect(timer).toHaveText(/^Closes in \d{2}:\d{2}:\d{2}$/);
  expect((await timer.boundingBox())!.y).toBeLessThan((await meter.boundingBox())!.y);
});

test.describe("on a 390 x 844 phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the meter comes first and the Play button is visible without scrolling", async ({ page }) => {
    await page.goto("/");
    // Wait for the reading, so the check runs against the meter's full height.
    await expect(page.getByRole("meter", { name: "Today's pass rate" })).toBeVisible();
    const card = page.getByRole("region", { name: "Today's three games" });
    await expect(card.getByRole("link", { name: "Play", exact: true })).toBeInViewport({ ratio: 1 });
    const meterBox = await page.getByRole("region", { name: "Today's meter" }).boundingBox();
    const cardBox = await card.boundingBox();
    expect(meterBox!.y).toBeLessThan(cardBox!.y);
  });
});

// From 0% to 100%, the marker and the line stay inside the bar's ends, and the reading inside the panel (T312).
for (const viewport of [
  { width: 360, height: 780 },
  { width: 1280, height: 720 },
]) {
  test(`the bar's marks and the reading stay inside the panel up to 100% at ${viewport.width} x ${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const closesAt = new Date(Date.now() + 3_600_000).toISOString();
    for (const [passRate, threshold] of [[0, 0.6], [0.09, 0.6], [0.6, 0.6], [1, 0.6], [0.5, 0], [0.5, 1]]) {
      const reading = { gameDate: "2026-11-18", status: "open", passRate, completed: 12, threshold, closesAt, streak: { current: 1, best: 1 } };
      await page.route("/api/meter", (route) => route.fulfill({ json: reading }));
      await page.goto("/");
      const rate = page.getByText(`${Math.round(passRate * 100)}%`, { exact: true });
      await expect(rate).toBeVisible();

      const panel = (await page.getByRole("region", { name: "Today's meter" }).boundingBox())!;
      const bar = (await page.getByRole("img", { name: /^Pass rate/ }).boundingBox())!;
      const marks = [page.locator("[data-meter-marker]"), page.locator("[data-meter-line]"), rate];
      for (const mark of marks) {
        const box = (await mark.boundingBox())!;
        const within = mark === rate ? panel : bar;
        expect(box.x, `${passRate}/${threshold}`).toBeGreaterThanOrEqual(within.x - 0.5);
        expect(box.x + box.width, `${passRate}/${threshold}`).toBeLessThanOrEqual(within.x + within.width + 0.5);
      }
      await page.unroute("/api/meter");
    }
  });
}

test("a player's meter request carries no cookie, and a decided day shows in it", async ({ page }) => {
  test.setTimeout(60_000);
  // page.request sends the player cookie the first start sets; the shared answer must not set any.
  // Two games started and left are two losses, which decide the day (T153): the meter counts it.
  for (let game = 1; game <= 2; game++) expect((await page.request.post("/api/attempts/start")).status()).toBe(200);

  const response = await page.request.get("/api/meter");
  expect(response.status()).toBe(200);
  expect(response.headers()["set-cookie"]).toBeUndefined();
  expect(response.headers()["cache-control"]).toMatch(PUBLIC_CACHE);

  // The endpoint keeps each reading for one cache window (T48), so a reading taken before this
  // day (by another test) may still be served for up to METER_CACHE_SECONDS.
  await expect
    .poll(
      async () => {
        const body = await (await page.request.get("/api/meter")).json();
        if (ALWAYS_OPEN && body.status !== "open") return "hidden";
        // The start created today's game day, so its threshold is known either way; and the
        // counters reach the meter through the server, although players cannot read them.
        const counted = body.status !== "open" || (body.completed >= 1 && body.passRate !== null);
        return body.threshold > 0 && counted ? "shows the day" : "not yet";
      },
      { timeout: (METER_CACHE_SECONDS + 10) * 1000, intervals: [1000] },
    )
    .toBe("shows the day");
});
