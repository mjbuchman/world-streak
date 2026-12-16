import { addDays, gameDateAt } from "../../src/lib/gameDay";
import { expect, test } from "./support/fixtures";
import { adminClient } from "./support/supabase";

// The sweepstakes was dropped (T281): the prize panel stays in the code but is hidden, even mid-cycle.
const CYCLE_1 = { start_date: "2027-01-01", end_date: "2027-03-01" };

async function setCycle1(values: Record<string, string>) {
  const updated = await adminClient().from("cycles").update(values).eq("number", 1);
  if (updated.error) throw updated.error;
}

test.afterAll(async () => {
  await setCycle1(CYCLE_1);
});

test("mid-cycle, the home page shows no prize", async ({ page }) => {
  const start = addDays(gameDateAt(new Date()), -9);
  await setCycle1({ start_date: start, end_date: addDays(start, 59) });
  await page.goto("/");
  await expect(page.getByRole("region", { name: "World streak" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Prize" })).toHaveCount(0);
  await expect(page.getByRole("main")).not.toContainText(/prize/i);
});
