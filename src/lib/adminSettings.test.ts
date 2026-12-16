import { describe, expect, it } from "vitest";
import { fakeSupabase, type FakeResult as Result } from "@/lib/testing/fakeSupabase";
import { readSettingsForm, saveGameSettings, SETTINGS_FIELDS } from "./adminSettings";

/** A client whose calls answer `results` in order, recording each call and its builder steps. */
function fakeDb(results: Result[]) {
  const { db, queries } = fakeSupabase(results);
  return { db, calls: queries };
}

const ADMIN: Result = { data: true, error: null };

const VALID: Record<string, string> = {
  default_survival_threshold: "0.6",
  pass_target_percentile: "0.8",
  pass_target_streak_step: "0",
  threshold_streak_step: "0.01",
  percentile_lookback_days: "14",
  percentile_min_sample: "50",
  new_account_weight: "1",
  full_weight_after_days: "0",
  ip_daily_start_limit: "20",
  "target-stacking": "10",
  "target-inner-clock": "0.5",
  "target-flash-count": "15",
  "target-echo-path": "6",
  "target-fair-split": "5",
  "target-ink": "30",
  pool: "stacking, inner-clock, flash-count",
};

const form = (over: Record<string, string> = {}) => {
  const data = new FormData();
  for (const [name, value] of Object.entries({ ...VALID, ...over })) data.set(name, value);
  return data;
};

describe("saveGameSettings", () => {
  it("saves every field, with the pass targets as one object and the pool as a list", async () => {
    const { db, calls } = fakeDb([ADMIN, { data: [{ id: true }], error: null }]);
    expect(await saveGameSettings(db, form())).toEqual({ ok: true, message: "Settings saved." });
    expect(calls[1]).toEqual([
      ["from", "game_settings"],
      [
        "update",
        {
          default_survival_threshold: 0.6,
          pass_target_percentile: 0.8,
          pass_target_streak_step: 0,
          threshold_streak_step: 0.01,
          percentile_lookback_days: 14,
          percentile_min_sample: 50,
          new_account_weight: 1,
          full_weight_after_days: 0,
          ip_daily_start_limit: 20,
          default_pass_targets: { stacking: 10, "inner-clock": 0.5, "flash-count": 15, "echo-path": 6, "fair-split": 5, ink: 30 },
          pool: ["stacking", "inner-clock", "flash-count"],
        },
      ],
      ["eq", "id", true],
      ["select", "id"],
    ]);
  });

  it("refuses anyone who is not an admin, before validating or writing", async () => {
    const { db, calls } = fakeDb([{ data: false, error: null }]);
    expect(await saveGameSettings(db, form({ default_survival_threshold: "lots" }))).toEqual({
      ok: false,
      message: "Only admins can change the settings.",
    });
    expect(calls).toHaveLength(1);
  });

  it.each([
    ["a threshold above 1", { default_survival_threshold: "1.2" }, "Survival threshold must be from 0 to 1."],
    ["a threshold that is not a number", { default_survival_threshold: "high" }, "Survival threshold must be a number."],
    ["a percentile below 0.5", { pass_target_percentile: "0.4" }, "Pass target percentile must be from 0.5 to 0.99."],
    ["a percentile above 0.99", { pass_target_percentile: "1" }, "Pass target percentile must be from 0.5 to 0.99."],
    ["a negative target step", { pass_target_streak_step: "-1" }, "Pass target step must be 0 or more."],
    ["a threshold step above 1", { threshold_streak_step: "2" }, "Threshold step must be from 0 to 1."],
    ["a lookback of 0 days", { percentile_lookback_days: "0" }, "Lookback days must be a whole number from 1 to 365."],
    ["a lookback of 366 days", { percentile_lookback_days: "366" }, "Lookback days must be a whole number from 1 to 365."],
    ["a sample too big for the column", { percentile_min_sample: "2147483648" }, "Minimum sample must be a whole number, at least 1."],
    ["a fractional sample", { percentile_min_sample: "2.5" }, "Minimum sample must be a whole number, at least 1."],
    ["a weight above 1", { new_account_weight: "1.5" }, "New account weight must be from 0 to 1."],
    ["negative full-weight days", { full_weight_after_days: "-3" }, "Full weight after must be a whole number, 0 or more."],
    ["a missing field", { percentile_min_sample: "" }, "Minimum sample is required."],
    ["an IP limit of 0 (T294)", { ip_daily_start_limit: "0" }, "Players per IP per day must be a whole number, at least 1."],
    ["a fractional IP limit", { ip_daily_start_limit: "2.5" }, "Players per IP per day must be a whole number, at least 1."],
    ["a negative pass target", { "target-flash-count": "-1" }, "Swift Sum's default pass target must be 0 or more."],
    ["a Tower target off the board", { "target-stacking": "16" }, "Teetering Tower's default pass target must be a row from 1 to 15."],
    ["an unknown game in the pool", { pool: "stacking, inner-clock, chess" }, 'The pool can only name stacking, inner-clock, flash-count, echo-path, fair-split, ink; "chess" is not one.'],
    ["a negative Confusing Colors target", { "target-ink": "-1" }, "Confusing Colors's default pass target must be 0 or more."],
    ["a pool of two", { pool: "stacking, inner-clock" }, "The pool needs at least three different games."],
    ["an empty pool", { pool: " , " }, "The pool needs at least three different games."],
    ["a pool naming a game twice", { pool: "stacking, inner-clock, stacking" }, 'The pool names "stacking" more than once.'],
  ])("refuses %s, writing nothing", async (_name, over, message) => {
    const { db, calls } = fakeDb([ADMIN]);
    expect(await saveGameSettings(db, form(over))).toEqual({ ok: false, message });
    expect(calls).toHaveLength(1);
  });

  it("accepts the edges of each range", async () => {
    const low = fakeDb([ADMIN, { data: [{ id: true }], error: null }]);
    expect(await saveGameSettings(low.db, form({ pass_target_percentile: "0.5", percentile_min_sample: "2147483647" }))).toMatchObject({ ok: true });
    const { db } = fakeDb([ADMIN, { data: [{ id: true }], error: null }]);
    const edges = {
      default_survival_threshold: "0",
      pass_target_percentile: "0.99",
      threshold_streak_step: "1",
      percentile_lookback_days: "365",
      percentile_min_sample: "1",
      new_account_weight: "0",
      ip_daily_start_limit: "1",
      "target-stacking": "1",
      // Past Trail Trace's longest path of 12, as T209 allows.
      "target-echo-path": "13",
      pool: "flash-count, echo-path, fair-split, stacking, inner-clock, ink",
    };
    expect(await saveGameSettings(db, form(edges))).toEqual({ ok: true, message: "Settings saved." });
    const ink = fakeDb([ADMIN, { data: [{ id: true }], error: null }]);
    expect(await saveGameSettings(ink.db, form({ pool: "ink, stacking, fair-split" }))).toMatchObject({ ok: true });
    expect(JSON.stringify(ink.calls)).toContain('"pool":["ink","stacking","fair-split"]');
  });

  it("says so when the update changed no row (the policy refused it), and throws on a database error", async () => {
    expect(await saveGameSettings(fakeDb([ADMIN, { data: [], error: null }]).db, form())).toEqual({
      ok: false,
      message: "The settings were not saved. Reload the page and try again.",
    });
    await expect(saveGameSettings(fakeDb([ADMIN, { data: null, error: { message: "down" } }]).db, form())).rejects.toThrow(
      "Saving the settings failed: down",
    );
  });
});

describe("readSettingsForm", () => {
  it("reads the row as the form's starting values", async () => {
    const row = {
      default_survival_threshold: "0.60",
      pass_target_percentile: 0.8,
      pass_target_streak_step: 0,
      threshold_streak_step: "0.01",
      percentile_lookback_days: 14,
      percentile_min_sample: 50,
      default_pass_targets: { stacking: 10, "inner-clock": 0.5, "flash-count": 15, "echo-path": 6, "fair-split": 5, ink: 30 },
      new_account_weight: 1,
      full_weight_after_days: 0,
      pool: ["stacking", "inner-clock", "flash-count"],
      ip_daily_start_limit: 20,
    };
    const { db, calls } = fakeDb([{ data: row, error: null }]);
    expect(await readSettingsForm(db)).toEqual(VALID);
    expect(calls[0]).toEqual([["from", "game_settings"], ["select", "*"], ["single"]]);
  });

  it("leaves a challenge without a default target blank, and throws on a failed read", async () => {
    const row = {
      default_survival_threshold: 0.6,
      pass_target_percentile: 0.8,
      pass_target_streak_step: 0,
      threshold_streak_step: 0,
      percentile_lookback_days: 14,
      percentile_min_sample: 50,
      default_pass_targets: { stacking: 10 },
      new_account_weight: 1,
      full_weight_after_days: 0,
      pool: ["fair-split", "stacking", "echo-path"],
      ip_daily_start_limit: 1,
    };
    expect(await readSettingsForm(fakeDb([{ data: row, error: null }]).db)).toMatchObject({
      "target-flash-count": "",
      pool: "fair-split, stacking, echo-path",
    });
    await expect(readSettingsForm(fakeDb([{ data: null, error: { message: "down" } }]).db)).rejects.toThrow("game_settings lookup failed: down");
  });

  it("lists a label and a hint for every field", () => {
    expect(SETTINGS_FIELDS.map((field) => field.name)).toEqual([
      "default_survival_threshold",
      "pass_target_percentile",
      "pass_target_streak_step",
      "threshold_streak_step",
      "percentile_lookback_days",
      "percentile_min_sample",
      "new_account_weight",
      "full_weight_after_days",
      "ip_daily_start_limit",
    ]);
    for (const field of SETTINGS_FIELDS) expect(field.label && field.hint).toBeTruthy();
  });
});
