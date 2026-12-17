import { chromium, type FullConfig, type Page } from "@playwright/test";
import { gameDateAt } from "../../src/lib/gameDay";
import { uniqueClientIp } from "./support/fixtures";
import { gotoReady, submitAndWait } from "./support/pages";
import { deletePlayerOf } from "./support/player";
import { adminClient } from "./support/supabase";

/** Pages a visitor opens (play needs no account, T296). */
export const VISITOR_PATHS = ["/", "/play", "/rules", "/terms", "/privacy", "/practice", "/practice/stacking", "/practice/inner-clock", "/practice/flash-count", "/practice/echo-path", "/practice/fair-split", "/practice/ink", "/history", "/vault", "/admin", "/admin/signin", "/auth/callback?error=warmup"] as const;
/** Pages the admin opens. */
export const ADMIN_PATHS = ["/admin", "/admin/settings", "/admin/flags", "/admin/draw"] as const;

// The local-only admin from supabase/seed.sql (as in admin.spec.ts). Without the seed, the
// warm-up fails at this sign-in; apply it with `npx supabase db query -f supabase/seed.sql`.
const ADMIN = { email: "admin@local.test", password: "admin-local-only" };

/** Opens each path in turn and waits for it to hydrate (so its server and client code are compiled). */
export async function warm(page: Page, paths: readonly string[]): Promise<void> {
  for (const path of paths) await gotoReady(page, path);
}

/** Signs the admin in through the admin sign-in form (T299), landing on /admin. */
async function signInAsAdmin(page: Page): Promise<void> {
  await gotoReady(page, "/admin/signin");
  await page.getByLabel("Email").fill(ADMIN.email);
  await page.getByLabel("Password").fill(ADMIN.password);
  await submitAndWait(page, page.getByRole("main").getByRole("button", { name: "Sign in" }));
  await page.waitForURL((url) => url.pathname === "/admin");
}

/** Before the workers start: pin today to the Tower, and warm the dev server locally. Playwright runs the returned step after them. */
export default async function globalSetup(config: FullConfig): Promise<() => Promise<void>> {
  const restoreToday = await pinTowerToday();
  if (!process.env.CI) await warmUp(config);
  return restoreToday;
}

/**
 * Most specs play today as the Tower, so the run makes it today's first game (the one /play
 * plays until T154), in CI too, marked edited as an admin's choice would be so the lineup rule
 * (T151) leaves it alone. Specs about another challenge set their day themselves
 * (tests/e2e/after/). Returns the step that puts it back once the specs' accounts are gone.
 */
async function pinTowerToday(): Promise<() => Promise<void>> {
  const db = adminClient();
  const today = gameDateAt(new Date());
  const ensured = await db.rpc("ensure_game_day", { d: today });
  if (ensured.error) throw ensured.error;
  const day = await db.from("game_days").select("survival_threshold, edited").eq("game_date", today).single();
  if (day.error) throw day.error;
  const lineup = await db.from("game_day_games").select("challenge_type, pass_target").eq("game_date", today).order("position");
  if (lineup.error) throw lineup.error;
  const games = lineup.data.map((game) => game.challenge_type);
  const targets = lineup.data.map((game) => Number(game.pass_target));
  const save = async (lineupGames: string[]) => {
    // A slot whose game changes while its target stays gets the new game's default (T161).
    const saved = await db.rpc("save_game_day", { d: today, games: lineupGames, targets, threshold: day.data.survival_threshold });
    if (saved.error) throw saved.error;
  };
  await save(["stacking", ...games.filter((game) => game !== "stacking")].slice(0, 3));
  return async () => {
    // A day still holding attempts has its games locked (T111), so it stays the Tower.
    const left = await db.from("attempts").select("id", { count: "exact", head: true }).eq("game_date", today);
    if (left.error) throw left.error;
    if (left.count) return;
    await save(games);
    const restored = await db.from("game_days").update({ edited: day.data.edited }).eq("game_date", today);
    if (restored.error) throw restored.error;
  };
}

/**
 * Compiles everything the suite uses against the dev server (T78): every page, API route and
 * server action. Something compiled in the middle of a parallel run makes the dev server rebuild,
 * which stalls other workers' in-flight sign-ups past their waits. CI runs a production build,
 * where everything is compiled up front, so it skips this.
 */
async function warmUp(config: FullConfig): Promise<void> {
  const baseURL = config.projects[0].use.baseURL;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ baseURL, extraHTTPHeaders: { "x-forwarded-for": uniqueClientIp() } });
    // A cold first compile can take a while; the tests' own waits stay as they are.
    page.setDefaultTimeout(120_000);
    await warm(page, VISITOR_PATHS);
    // The API routes. The start makes an anonymous player (T293), deleted again with its attempt.
    for (const path of ["/api/attempts/start", "/api/attempts/submit"]) await page.request.post(path, { data: {} });
    await deletePlayerOf(page.context());
    for (const path of ["/api/meter", "/api/vault", "/api/health"]) await page.request.get(path);

    // The admin pages and their actions (T216): compiled mid-run, they made admin.spec's sign-ins time out.
    await signInAsAdmin(page);
    await warm(page, ADMIN_PATHS);
    await submitAndWait(page, page.getByRole("banner").getByRole("button", { name: "Sign out" }));
  } finally {
    await browser.close();
  }
}
