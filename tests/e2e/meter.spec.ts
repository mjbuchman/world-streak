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

test.describe("on a 360 x 780 phone", () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test("Report for duty is on the first screen, before the meter, with no horizontal scroll (T314, T349)", async ({ page }) => {
    await page.goto("/");
    // Wait for the reading, so the check runs against the meter's full height.
    await expect(page.getByRole("meter", { name: "Today's pass rate" })).toBeVisible();
    const card = page.getByRole("region", { name: "Tonight's orders" });
    const button = (await card.getByRole("link", { name: "Report for duty" }).boundingBox())!;
    expect(button.y + button.height, "the button's bottom edge").toBeLessThanOrEqual(780);
    const meterBox = (await page.getByRole("region", { name: "Today's meter" }).boundingBox())!;
    expect(button.y).toBeLessThan(meterBox.y);
    // The Vault header, with the cycle and its days left, stays on one line (T347).
    const header = page.getByText(/^The Vault · Cycle \d+ · \d+ days? left$/);
    const lineHeight = await header.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight) || 1.5 * parseFloat(getComputedStyle(el).fontSize));
    expect((await header.boundingBox())!.height, "one line").toBeLessThan(1.5 * lineHeight);
    const width = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(width[0], "no horizontal scroll").toBeLessThanOrEqual(width[1]);
  });

  test("the streak and meter cards put the title top left and the big number top right (T352, T353)", async ({ page }) => {
    // A reading with a percent: with no finishes yet, the empty text sits under the title instead (T356).
    const closesAt = new Date(Date.now() + 3_600_000).toISOString();
    const reading = { gameDate: "2026-11-18", status: "open", passRate: 0.72, completed: 12, threshold: 0.6, closesAt, streak: { current: 1, best: 1 } };
    await page.route("/api/meter", (route) => route.fulfill({ json: reading }));
    await page.goto("/");
    const cards = [
      { region: "World streak", title: "The world streak", number: page.getByText(/^\d+ nights?$/) },
      { region: "Today's meter", title: "The world is passing", number: page.getByRole("meter", { name: "Today's pass rate" }) },
    ];
    for (const card of cards) {
      const region = page.getByRole("region", { name: card.region });
      await expect(card.number).toBeVisible();
      const box = (await region.boundingBox())!;
      const title = (await region.getByText(card.title, { exact: true }).boundingBox())!;
      const number = (await card.number.boundingBox())!;
      expect(title.x - box.x, `${card.title} at the left`).toBeLessThanOrEqual(20);
      expect(title.y - box.y, `${card.title} at the top`).toBeLessThanOrEqual(20);
      expect(number.x, `${card.region} number right of the title`).toBeGreaterThanOrEqual(title.x + title.width);
      expect(box.x + box.width - (number.x + number.width), `${card.region} number at the right`).toBeLessThanOrEqual(20);
      expect(number.y - box.y, `${card.region} number at the top`).toBeLessThanOrEqual(20);
      // Smaller numbers keep the cards short (T354).
      expect(number.height, `${card.region} number's height`).toBeLessThanOrEqual(62);
    }
    // The best run sits right under the streak title, beside the count (T355).
    const streak = page.getByRole("region", { name: "World streak" });
    const title = (await streak.getByText("The world streak", { exact: true }).boundingBox())!;
    const best = (await streak.getByText(/^Best \d+$/).boundingBox())!;
    const count = (await cards[0].number.boundingBox())!;
    expect(best.y - (title.y + title.height), "the gap under the title").toBeLessThanOrEqual(8);
    expect(best.y, "the best run beside the count").toBeLessThan(count.y + count.height);
  });

  test("the Vault card's lines sit evenly apart (T351)", async ({ page }) => {
    await page.goto("/");
    const vault = page.getByRole("region", { name: "The Vault" });
    const link = vault.getByRole("link", { name: "How the Vault works" });
    await expect(link).toBeVisible();
    expect((await link.boundingBox())!.height, "the link's tap target").toBeGreaterThanOrEqual(48);
    // The facts beside the door: each paragraph's top against the one before's bottom.
    const gaps = await link.evaluate((el) => {
      const lines = [...el.parentElement!.children].filter((child) => child.tagName === "P").map((child) => child.getBoundingClientRect());
      return lines.slice(1).map((line, index) => Math.round(line.top - lines[index].bottom));
    });
    for (const gap of gaps) expect(gap, "an even gap between the Vault's lines").toBe(8);
  });

  test("'No one has finished yet' stays on one line, inside the panel (T356)", async ({ page }) => {
    const closesAt = new Date(Date.now() + 3_600_000).toISOString();
    const reading = { gameDate: "2026-11-18", status: "open", passRate: null, completed: 0, threshold: 0.6, closesAt, streak: { current: 1, best: 1 } };
    await page.route("/api/meter", (route) => route.fulfill({ json: reading }));
    await page.goto("/");
    const empty = page.getByRole("meter", { name: "Today's pass rate" }).getByText("No one has finished yet");
    await expect(empty).toBeVisible();
    const lineHeight = await empty.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
    const box = (await empty.boundingBox())!;
    expect(box.height, "one line").toBeLessThan(1.5 * lineHeight);
    const panel = (await page.getByRole("region", { name: "Today's meter" }).boundingBox())!;
    expect(box.x + box.width, "inside the panel").toBeLessThanOrEqual(panel.x + panel.width);
  });
});

// The wordmark and the countdown once overran a 360 px bar by 5 px, hidden inside the side
// padding until CI's text rendering (about 12 px wider than a desktop browser's) tipped the
// page into a sideways scroll (T315).
test.describe("on a 360 px phone", () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test("the header countdown sits inside the header bar's padding", async ({ page }) => {
    await page.goto("/");
    const timer = (await page.getByRole("banner").getByRole("timer").boundingBox())!;
    expect(timer.x + timer.width, "the countdown's right edge").toBeLessThanOrEqual(360 - 16);
  });
});

test.describe("on a 1280 x 720 screen", () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test("the home page is a centred column at most 480 px wide, with the grain on both sides (T314)", async ({ page }) => {
    await page.goto("/");
    const main = (await page.getByRole("main").boundingBox())!;
    expect(main.width).toBeLessThanOrEqual(480);
    expect(Math.abs(main.x - (1280 - main.x - main.width)), "equal margins").toBeLessThanOrEqual(1);
    const ground = await page.evaluate(() => getComputedStyle(document.body).backgroundImage);
    expect(ground, "the grain covers the whole page behind the column").toContain("radial-gradient");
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
