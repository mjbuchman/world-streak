import type { Page } from "@playwright/test";
import { addDays, gameDateAt } from "../../src/lib/gameDay";
import { dayLabel } from "../../src/lib/streak/streak";
import { expect, test } from "./support/fixtures";
import { gotoReady, signUpViaForm, submitAndWait } from "./support/pages";
import { playerIdOf } from "./support/player";
import { adminClient, findUserByEmail } from "./support/supabase";

// Each test signs in and loads several admin pages; a cold local dev server under a full parallel
// run can take longer than the default 30 s to compile them.
test.describe.configure({ timeout: 60_000 });

// The local-only admin from supabase/seed.sql.
const ADMIN = { email: "admin@local.test", password: "admin-local-only" };

async function signInAsAdmin(page: Page) {
  await gotoReady(page, "/signin");
  await page.getByLabel("Email").fill(ADMIN.email);
  await page.getByLabel("Password").fill(ADMIN.password);
  await submitAndWait(page, page.getByRole("button", { name: "Sign in" }));
  // Six workers signing in at once against the dev server can take longer than the 5 s default
  // (the form was still busy, not refused); a wrong password still fails, on the sign-in page.
  await expect(page).toHaveURL("/", { timeout: 15_000 });
}

test("the seeded admin sees today and the next 7 game days", async ({ page }) => {
  await signInAsAdmin(page);

  const response = await page.goto("/admin");
  expect(response?.status()).toBe(200);
  const days = page.getByRole("region", { name: "Coming game days" });
  // A header row plus the 8 days.
  await expect(days.getByRole("row")).toHaveCount(9);
  await expect(days.getByRole("button", { name: "Save" })).toHaveCount(8);
});

test("an admin changes tomorrow's survival threshold to 55%, and it stays saved", async ({ page }) => {
  const tomorrow = addDays(gameDateAt(new Date()), 1);
  const db = adminClient();
  const before = await db.from("game_days").select("survival_threshold, edited").eq("game_date", tomorrow).maybeSingle();
  if (before.error) throw before.error;
  try {
    await signInAsAdmin(page);
    await gotoReady(page, "/admin");
    const threshold = page.getByRole("spinbutton", { name: `Survival threshold in percent for ${dayLabel(tomorrow)}` });
    await threshold.fill("55");
    const row = page.getByRole("row").filter({ has: threshold });
    await submitAndWait(page, row.getByRole("button", { name: "Save" }));
    await expect(row.getByRole("status")).toHaveText(`Saved ${dayLabel(tomorrow)}.`);

    await page.reload();
    await expect(page.getByRole("spinbutton", { name: `Survival threshold in percent for ${dayLabel(tomorrow)}` })).toHaveValue("55");
  } finally {
    // Tomorrow becomes today for other tests: put it back as it was (the page created it if missing).
    if (before.data) {
      await db.from("game_days").update(before.data).eq("game_date", tomorrow);
    } else {
      await db.from("game_days").update({ edited: false }).eq("game_date", tomorrow);
    }
  }
});

test("an admin swaps the first two games of a coming day, and the new order stays saved", async ({ page }) => {
  // The last day listed, so no other test plays it.
  const day = addDays(gameDateAt(new Date()), 7);
  const label = dayLabel(day);
  const db = adminClient();
  try {
    await signInAsAdmin(page);
    await gotoReady(page, "/admin");
    const game = (n: number) => page.getByRole("combobox", { name: `Game ${n} for ${label}` });
    const [first, second] = [await game(1).inputValue(), await game(2).inputValue()];
    await game(1).selectOption(second);
    await game(2).selectOption(first);
    const row = page.getByRole("row").filter({ has: game(1) });
    await submitAndWait(page, row.getByRole("button", { name: "Save" }));
    await expect(row.getByRole("status")).toContainText(`Saved ${label}. Its games are now`);

    const after = await db.from("game_day_games").select("position, challenge_type").eq("game_date", day).order("position");
    if (after.error) throw after.error;
    expect(after.data.slice(0, 2)).toEqual([
      { position: 1, challenge_type: second },
      { position: 2, challenge_type: first },
    ]);
    await page.reload();
    await expect(game(1)).toHaveValue(second);
    await expect(game(2)).toHaveValue(first);
  } finally {
    // Back on the lineup rule: no longer edited, so preparing the day rebuilds its lineup.
    await db.from("game_days").update({ edited: false }).eq("game_date", day);
    await db.rpc("ensure_game_day", { d: day });
  }
});

test("an admin clears their own day with the local tools, and can play again", async ({ page }) => {
  const db = adminClient();
  const today = gameDateAt(new Date());
  try {
    await signInAsAdmin(page);
    // An attempt today for this browser's player (T296): /play then moves past game 1.
    expect((await page.request.post("/api/attempts/start")).status()).toBe(200);
    // Signed in or not, the attempt belongs to the cookie player, never the account (T295).
    const playerId = await playerIdOf(page.context());
    const admin = await findUserByEmail(ADMIN.email);
    expect(playerId).not.toBe(admin!.id);
    const { data: owned } = await db.from("attempts").select("user_id").eq("game_date", today).in("user_id", [playerId!, admin!.id]);
    expect(owned).toEqual([{ user_id: playerId }]);
    await gotoReady(page, "/play");
    await expect(page.getByRole("heading", { name: /^Game 1 of 3: / })).toHaveCount(0);

    await gotoReady(page, "/admin");
    const tools = page.getByRole("region", { name: "Local tools" });
    await submitAndWait(page, tools.getByRole("button", { name: "Clear my day" }));
    await expect(tools.getByRole("status")).toHaveText(/^Your day is cleared \([1-3] games?\)\. You can play it again\.$/);

    await gotoReady(page, "/play");
    await expect(page.getByRole("heading", { name: /^Game 1 of 3: / })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
  } finally {
    // If the tool failed, do not leave this browser's player with an attempt today.
    const playerId = await playerIdOf(page.context());
    if (playerId) await db.from("attempts").delete().eq("user_id", playerId).eq("game_date", today);
  }
});

test("an admin dismisses a player's only flag, and the player's entry is back in the draw", async ({ page, accounts }) => {
  const db = adminClient();
  // A day far ahead, so the attempt below touches no day another test plays or counts.
  const day = addDays(gameDateAt(new Date()), 400);
  const email = accounts.uniqueEmail();
  const created = await db.auth.admin.createUser({ email, password: crypto.randomUUID(), email_confirm: true });
  if (created.error) throw created.error;
  const userId = created.data.user.id;
  try {
    const steps = [
      await db.from("profiles").insert({ id: userId, birth_date: "1990-01-01", country: "US" }),
      await db.rpc("ensure_game_day", { d: day }),
    ];
    for (const step of steps) if (step.error) throw step.error;
    const attempt = await db.from("attempts").insert({ user_id: userId, game_date: day, seed: 1 }).select("id").single();
    if (attempt.error) throw attempt.error;
    const setup = [
      await db.from("attempts").update({ submitted_at: new Date().toISOString(), score: 12, passed: true }).eq("id", attempt.data.id),
      await db.from("entries").insert({ attempt_id: attempt.data.id, user_id: userId, cycle_number: 1, game_date: day }),
      await db.rpc("record_cheat_flags", { p_attempt_id: attempt.data.id, p_reasons: ["timing-mismatch"] }),
    ];
    for (const step of setup) if (step.error) throw step.error;
    const drawable = async () => {
      const { count, error } = await db.from("drawable_entries").select("id", { count: "exact", head: true }).eq("user_id", userId);
      if (error) throw error;
      return count;
    };
    expect(await drawable()).toBe(0);

    await signInAsAdmin(page);
    await gotoReady(page, "/admin");
    await page.getByRole("link", { name: "Cheat flags" }).click();
    await expect(page).toHaveURL("/admin/flags");
    const row = page.getByRole("row").filter({ hasText: email });
    await submitAndWait(page, row.getByRole("button", { name: `Dismiss timing-mismatch for ${email}` }));
    // The page refreshes after a review; a dismissed flag is no longer open, so its row goes.
    await expect(row).toHaveCount(0);
    await expect.poll(drawable).toBe(1);
  } finally {
    // Deleting the player removes the attempt, entry and flag; then the far day itself.
    await db.auth.admin.deleteUser(userId);
    await db.from("game_day_counters").delete().eq("game_date", day);
    await db.from("game_days").delete().eq("game_date", day);
  }
});

test("an admin draws the winner of a finished, won cycle once, sees who won and marks the prize paid", async ({ page, accounts }) => {
  const db = adminClient();
  // A cycle of its own, long past, so it overlaps no real cycle and no test that moves cycle 1.
  const cycle = { number: 900, start_date: "1990-01-01", end_date: "1990-03-01", goal_reached_on: "1990-01-30" };
  const day = "1990-01-05";
  const email = accounts.uniqueEmail();
  const created = await db.auth.admin.createUser({ email, password: crypto.randomUUID(), email_confirm: true });
  if (created.error) throw created.error;
  const userId = created.data.user.id;
  try {
    for (const step of [
      await db.from("profiles").insert({ id: userId, birth_date: "1990-01-01", country: "US" }),
      await db.from("cycles").insert(cycle),
      await db.rpc("ensure_game_day", { d: day }),
    ]) {
      if (step.error) throw step.error;
    }
    const attempt = await db.from("attempts").insert({ user_id: userId, game_date: day, seed: 1 }).select("id").single();
    if (attempt.error) throw attempt.error;
    for (const step of [
      await db.from("attempts").update({ submitted_at: new Date().toISOString(), score: 12, passed: true }).eq("id", attempt.data.id),
      await db.from("entries").insert({ attempt_id: attempt.data.id, user_id: userId, cycle_number: cycle.number, game_date: day }),
      // Closed again, so an open day this early never holds up the daily close.
      await db.from("game_days").update({ closed_at: new Date().toISOString(), outcome: "broken" }).eq("game_date", day),
    ]) {
      if (step.error) throw step.error;
    }

    await signInAsAdmin(page);
    await gotoReady(page, "/admin");
    await expect(page.getByRole("link", { name: "Prize draw" })).toHaveAttribute("href", "/admin/draw");
    // Straight there: the first visit to a route can compile for longer than a click's wait.
    await gotoReady(page, "/admin/draw");
    const draw = page.getByRole("button", { name: "Draw cycle 900" });
    await submitAndWait(page, draw);
    await expect(page.getByRole("row").filter({ has: draw }).getByRole("status")).toHaveText("Cycle 900 drawn.");
    await expect(draw).toBeDisabled();

    const stored = await db.from("cycles").select("winner_user_id, drawn_at").eq("number", cycle.number).single();
    if (stored.error) throw stored.error;
    expect(stored.data.winner_user_id).toBe(userId);
    expect(stored.data.drawn_at).not.toBeNull();

    // T125: the winner's email (confirmed at creation), the payout deadline (end + 45 days), then paid.
    const row = page.getByRole("row").filter({ has: draw });
    await expect(row).toContainText(`${email} · Email verified`);
    await expect(row).toContainText("Pay by Apr 15, 1990.");
    // T270: the database's draw audit, from the cycle's one entry.
    await expect(row).toContainText("Drawn by the database: ticket 1 of 1.");
    await submitAndWait(page, row.getByRole("button", { name: "Mark cycle 900 paid" }));
    await expect(row).toContainText("Paid on");
    await expect(row.getByRole("button", { name: "Mark cycle 900 paid" })).toHaveCount(0);
  } finally {
    await db.from("cycles").update({ winner_user_id: null }).eq("number", cycle.number);
    await db.auth.admin.deleteUser(userId);
    await db.from("cycles").delete().eq("number", cycle.number);
    await db.from("game_day_counters").delete().eq("game_date", day);
    await db.from("game_days").delete().eq("game_date", day);
  }
});

test("a signed-out visitor gets a 404", async ({ page }) => {
  for (const path of ["/admin", "/admin/settings", "/admin/flags", "/admin/draw"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
  }
});

test("a signed-in player who is not an admin gets a 404", async ({ page, accounts }) => {
  await signUpViaForm(page, { email: accounts.uniqueEmail() });
  await expect(page).toHaveURL("/");
  for (const path of ["/admin", "/admin/settings", "/admin/flags", "/admin/draw"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
  }
});

test("an admin opens the settings from /admin and saves them as they are", async ({ page }) => {
  await signInAsAdmin(page);
  await gotoReady(page, "/admin");
  await page.getByRole("link", { name: "Game settings" }).click();
  await expect(page).toHaveURL("/admin/settings");
  await expect(page.getByRole("textbox", { name: "Pool" })).not.toHaveValue("");
  // Six games since T241: Confusing Colors has its own target field, holding the placeholder.
  await expect(page.getByLabel("Confusing Colors default pass target")).toHaveValue("30");
  // Saving the values unchanged leaves the shared local settings as other tests expect them.
  await submitAndWait(page, page.getByRole("button", { name: "Save settings" }));
  await expect(page.getByRole("status")).toHaveText("Settings saved.");
});
