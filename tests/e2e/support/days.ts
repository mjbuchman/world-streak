import { expect, type Page } from "@playwright/test";
import { FLASH_COUNT_MIN_ANSWER_MS } from "../../../src/config/cheat";
import { check } from "../../../src/lib/devData";
import { addDays, gameDateAt } from "../../../src/lib/gameDay";
import { adminClient } from "./supabase";

// Game-day setup and play helpers for the specs in tests/e2e/after/, which change days everyone shares.

const db = adminClient();

export async function must<T>(step: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await step;
  if (error) throw new Error(error.message);
  return data;
}

export type TodayLineup = {
  /** Sets today's games and pass targets, keeping its threshold. */
  save(games: string[], targets: number[]): Promise<void>;
  /** Puts today's games, targets and edited mark back as they were. */
  restore(): Promise<void>;
};

/** Notes today's lineup so a spec can change it and put it back afterwards. */
export async function holdToday(): Promise<TodayLineup> {
  const today = gameDateAt(new Date());
  check("Preparing the game day", await db.rpc("ensure_game_day", { d: today }));
  const day = check("Game day", await db.from("game_days").select("survival_threshold, edited").eq("game_date", today).single()) as {
    survival_threshold: number;
    edited: boolean;
  };
  const games = check("Lineup", await db.from("game_day_games").select("challenge_type, pass_target").eq("game_date", today).order("position"));
  const threshold = Number(day.survival_threshold);
  const save = async (lineup: string[], targets: number[]) =>
    check("Saving the lineup", await db.rpc("save_game_day", { d: gameDateAt(new Date()), games: lineup, targets, threshold }));
  return {
    save,
    async restore() {
      await save(
        games.map((game) => game.challenge_type),
        games.map((game) => Number(game.pass_target)),
      );
      check("Restoring edited", await db.from("game_days").update({ edited: day.edited }).eq("game_date", today));
    },
  };
}

/** Yesterday open and empty with a 60% threshold, every day before it closed, and no streak. */
export async function reopenYesterday(): Promise<string> {
  const day = addDays(gameDateAt(new Date()), -1);
  await must(db.from("game_days").update({ closed_at: new Date().toISOString(), outcome: "broken" }).is("closed_at", null).lt("game_date", day));
  await must(db.from("attempts").delete().eq("game_date", day));
  await must(db.from("game_day_counters").delete().eq("game_date", day));
  await must(db.rpc("ensure_game_day", { d: day }));
  await must(
    db
      .from("game_days")
      .update({ closed_at: null, outcome: null, final_pass_rate: null, survival_threshold: 0.6, edited: true })
      .eq("game_date", day),
  );
  // The usual three games: each seeded player (seed:dev's runSeed) plays the whole lineup, so
  // every one of their days is completed (T163).
  await must(db.from("streak_runs").delete().gte("id", 0));
  return day;
}

/**
 * Swift Sum: 999 misses round 1 by more than the 10-dot bank, so one answer ends the run (score 0).
 * It answers at a human pace: an instant answer is flagged, and a flagged day leaves the meter (T298).
 */
export async function missSwiftSum(page: Page) {
  await expect(page.locator("canvas")).toHaveAttribute("data-showing", "dots", { timeout: 10_000 });
  await expect(page.locator("canvas")).toHaveAttribute("data-showing", "clear");
  await page.waitForTimeout(FLASH_COUNT_MIN_ANSWER_MS + 200);
  await page.getByRole("textbox", { name: "How many dots were there?" }).fill("999");
  await page.getByRole("button", { name: "Submit" }).click();
}

/** Second Sense: a tap as round 1 starts misses its 10 s or longer target by more than the 4 s bank. */
export async function rushSecondSense(page: Page) {
  const clock = page.locator("[data-clock]");
  const tapArea = page.getByRole("button", { name: /Tap when you think [\d.]+ seconds have passed/ });
  await expect(clock).toHaveAttribute("data-clock", "shown", { timeout: 10_000 });
  await tapArea.click();
}

/** Trail Trace: two taps on the top row, where a path never starts, each a wrong first tile (score 0). */
export async function missEchoPath(page: Page) {
  const board = page.getByRole("img", { name: /Get ready|Watch the tiles|Tap the tiles/ });
  const lives = page.getByRole("img", { name: /lives left$/ });
  // The first arrow shows the ring on the bottom row; nine more take it to the top.
  for (let i = 0; i < 10; i++) await board.press("ArrowUp");
  for (const left of [1, 0]) {
    await expect(board).toHaveAttribute("data-phase", "repeat", { timeout: 15_000 });
    await board.press("Enter");
    if (left > 0) await expect(lives).toHaveAccessibleName(`${left} of 2 lives left`);
  }
}

/** A stand-in share sheet that keeps what it was given (as play.spec.ts does). */
export async function stubShare(page: Page) {
  await page.addInitScript(() => {
    navigator.share = async (data) => {
      (window as unknown as { sharedText?: string }).sharedText = data?.text;
    };
  });
}

export async function shareFromResults(page: Page): Promise<string> {
  const button = page.getByRole("region", { name: "Share your day" }).getByRole("button", { name: "Share" });
  // Busy until the meter is read (T342); a press before then is ignored.
  await expect(button).not.toHaveAttribute("aria-busy", "true");
  await button.click();
  const sharedText = () => page.evaluate(() => (window as unknown as { sharedText?: string }).sharedText ?? "");
  await expect.poll(sharedText).not.toBe("");
  return sharedText();
}
