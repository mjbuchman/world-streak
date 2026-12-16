import { VAULT_FUNDING_STATEMENT } from "../../src/config/vault";
import { expect, test } from "./support/fixtures";
import { adminClient } from "./support/supabase";

// Before Jan 1, 2027 no cycle has started; after it (or while another test moves cycle 1) one
// has. These checks accept either, since the seeded data depends on today's date.
const PANEL_READING = /The Vault opens on|Tonight, if the world survives: \$\d/;
const NO_DONATION = { charity_name: null, donated_on: null, donation_cents: null, receipt_url: null, charity_note: null };

test("the Vault answers anyone with this cycle's Vault, cached publicly (T287)", async ({ request }) => {
  const response = await request.get("/api/vault");
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toMatch(/^(?:public, s-maxage=(\d+), stale-while-revalidate=\1|no-store)$/);
  expect(response.headers()["set-cookie"]).toBeUndefined();
  const body = await response.json();
  expect(Object.keys(body).sort()).toEqual(["closesAt", "cycle", "deposits", "gameDate", "lastDonation", "nextStep", "stakeCents", "totalCents"]);
  expect(Number.isInteger(body.stakeCents) && body.stakeCents > 0).toBe(true);
});

test("the home page shows the Vault panel, linked to how it works (T288)", async ({ page }) => {
  await page.goto("/");
  const panel = page.getByRole("region", { name: "The Vault" });
  await expect(panel.getByText(PANEL_READING)).toBeVisible();
  await panel.getByRole("link", { name: "How the Vault works" }).click();
  await expect(page).toHaveURL(/\/vault$/);
  await expect(page.getByRole("heading", { level: 1, name: "How the Vault works" })).toBeVisible();
});

test("/vault explains the ladder and the funding, and every page says ads never fund the Vault (T289)", async ({ page }) => {
  await page.goto("/vault");
  const ladder = page.getByRole("region", { name: "The ladder" });
  await expect(ladder.getByRole("row", { name: "Days 1 to 9 $2" })).toBeVisible();
  await expect(ladder.getByRole("row", { name: "Day 40 on $5" })).toBeVisible();
  await expect(page.getByRole("main")).not.toContainText(/sweepstake|prize|entry|\bwin\b/i);
  await expect(page.getByRole("contentinfo").getByText(VAULT_FUNDING_STATEMENT)).toBeVisible();

  await page.goto("/terms");
  await expect(page.getByRole("contentinfo").getByText(VAULT_FUNDING_STATEMENT)).toBeVisible();
  await page.getByRole("contentinfo").getByRole("link", { name: "The Vault" }).click();
  await expect(page).toHaveURL(/\/vault$/);
});

test("/vault lists a recorded donation, and says none before the first (T289)", async ({ page }) => {
  // Deposits are final (a trigger refuses deleting them), so this test seeds only a donation,
  // which it can take back; the deposit list is covered by the page's component tests.
  const db = adminClient();
  const reset = async () => {
    const updated = await db.from("cycles").update(NO_DONATION).eq("number", 1);
    if (updated.error) throw updated.error;
  };
  await reset();
  try {
    await page.goto("/vault");
    await expect(page.getByRole("region", { name: "Where it goes" }).getByText("No donations yet.")).toBeVisible();

    const donated = await db
      .from("cycles")
      .update({ charity_name: "Test Food Bank", donated_on: "2027-03-20", donation_cents: 19_900, receipt_url: "https://example.org/receipt", charity_note: null })
      .eq("number", 1);
    if (donated.error) throw donated.error;
    await page.reload();
    const donations = page.getByRole("region", { name: "Where it goes" });
    await expect(donations.getByText("Cycle 1: $199 to Test Food Bank on March 20, 2027.")).toBeVisible();
    await expect(donations.getByRole("link", { name: "Receipt for cycle 1" })).toHaveAttribute("href", "https://example.org/receipt");
  } finally {
    await reset();
  }
});
