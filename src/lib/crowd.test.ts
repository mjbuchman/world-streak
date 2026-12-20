import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { MIN_PERCENTILE_SAMPLE } from "@/config/crowd";
import type { Database } from "@/lib/supabase/database.types";
import { crowdLine, percentileOf, readCrowdPercentiles } from "./crowd";

// Spelled by code point: the guidelines test bans the character itself from the source.
const EM_DASH = String.fromCodePoint(0x2014);

describe("MIN_PERCENTILE_SAMPLE", () => {
  it("is the placeholder 20", () => {
    expect(MIN_PERCENTILE_SAMPLE).toBe(20);
  });
});

describe("percentileOf", () => {
  it.each([
    [21, 15, 75],
    [21, 0, 0],
    [21, 20, 100],
    [20, 13, 68],
  ])("with %i players and %i lower scores is %i", (sample, below, percentile) => {
    expect(percentileOf({ sample, below })).toBe(percentile);
  });

  it("is null below the minimum sample", () => {
    expect(percentileOf({ sample: 19, below: 18 })).toBeNull();
  });

  it("ignores ties: only strictly lower scores count", () => {
    expect(percentileOf({ sample: 21, below: 15, equal: 5 } as { sample: number; below: number })).toBe(75);
  });
});

describe("crowdLine", () => {
  it("names the percentile and the game", () => {
    expect(crowdLine(72, "flash-count", false)).toBe("You beat 72% of tonight's players at Swift Sum.");
  });

  it("says so far while the day is open", () => {
    expect(crowdLine(72, "flash-count", true)).toBe("You beat 72% of tonight's players so far at Swift Sum.");
  });

  it("reads 100 as all of them", () => {
    expect(crowdLine(100, "stacking", false)).toBe("You beat all of tonight's players at Teetering Tower.");
  });

  it("reads 0 dryly, without shaming", () => {
    expect(crowdLine(0, "ink", true)).toBe("Nobody scored lower at Confusing Colors. Cynic notes it.");
  });

  it("uses no em dashes or exclamation marks", () => {
    for (const p of [0, 1, 50, 99, 100]) {
      for (const open of [true, false]) {
        const line = crowdLine(p, "inner-clock", open);
        expect(line.includes(EM_DASH) || line.includes("!")).toBe(false);
      }
    }
  });
});

type Reply = { data: unknown; error: { message: string } | null };

function stubDb(replies: Record<string, Reply>) {
  const calls: unknown[] = [];
  const db = {
    rpc: async (name: string, args: { p_challenge: string }) => {
      calls.push([name, args]);
      return replies[args.p_challenge];
    },
  };
  return { db: db as unknown as Pick<SupabaseClient<Database>, "rpc">, calls };
}

describe("readCrowdPercentiles", () => {
  it("asks once per game with the player's ID and the date, keeps the order and skips games without a percentile", async () => {
    const { db, calls } = stubDb({
      stacking: { data: [{ sample: 21, below: 15, equal: 2 }], error: null },
      "flash-count": { data: [], error: null },
      ink: { data: [{ sample: 5, below: 4, equal: 0 }], error: null },
      "inner-clock": { data: [{ sample: 41, below: 0, equal: 3 }], error: null },
    });
    expect(await readCrowdPercentiles(db, "p1", "2026-12-19", ["inner-clock", "stacking", "flash-count", "ink"])).toEqual([
      { challenge: "inner-clock", percentile: 0 },
      { challenge: "stacking", percentile: 75 },
    ]);
    expect(calls).toEqual([
      ["crowd_percentile", { p_user: "p1", p_date: "2026-12-19", p_challenge: "inner-clock" }],
      ["crowd_percentile", { p_user: "p1", p_date: "2026-12-19", p_challenge: "stacking" }],
      ["crowd_percentile", { p_user: "p1", p_date: "2026-12-19", p_challenge: "flash-count" }],
      ["crowd_percentile", { p_user: "p1", p_date: "2026-12-19", p_challenge: "ink" }],
    ]);
  });

  it("throws on a database error rather than returning part of the answer", async () => {
    const { db } = stubDb({
      stacking: { data: [{ sample: 21, below: 15, equal: 0 }], error: null },
      ink: { data: null, error: { message: "down" } },
    });
    await expect(readCrowdPercentiles(db, "p1", "2026-12-19", ["stacking", "ink"])).rejects.toThrow("Crowd percentile failed: down");
  });
});
