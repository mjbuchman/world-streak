import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { playerCookieName, signPlayerId } from "@/lib/player";
import { serverSecret } from "@/lib/serverSecret";

const submitAttempt = vi.hoisted(() => vi.fn());
const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
const adminClient = vi.hoisted(() => ({ admin: true }));
const store = vi.hoisted(() => ({ store: true }));
const supabaseAttemptStore = vi.hoisted(() => vi.fn(() => store));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (name === playerCookieName() && cookie.value !== undefined ? { value: cookie.value } : undefined),
  }),
}));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => adminClient }));
vi.mock("@/lib/attempts/submit", () => ({ submitAttempt }));
vi.mock("@/lib/attempts/store", () => ({ supabaseAttemptStore }));

import { POST } from "./route";

const ALICE = "11111111-1111-4111-8111-111111111111";
const BOB = "22222222-2222-4222-8222-222222222222";

const post = (body: string) => POST(new Request("http://localhost/api/attempts/submit", { method: "POST", body }));
const as = (playerId: string) => {
  cookie.value = signPlayerId(playerId, serverSecret("PLAYER_COOKIE_SECRET"));
};

beforeEach(() => {
  submitAttempt.mockReset();
  as(ALICE);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("POST /api/attempts/submit", () => {
  it.each([
    ["no player cookie", undefined],
    ["an unsigned cookie", ALICE],
  ])("answers 404 for %s, as for anyone else's attempt, without reading the body", async (_, value) => {
    cookie.value = value;
    const response = await post(JSON.stringify({ attemptId: "a1", inputs: {} }));
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "not-found" });
    expect(submitAttempt).not.toHaveBeenCalled();
  });

  it("submits as whichever player the signed cookie names, so another player's attempt is theirs to refuse", async () => {
    // submitAttempt answers 404 when the attempt's owner is not this player (submit.test.ts).
    submitAttempt.mockResolvedValue({ status: 404, body: { error: "not-found" } });
    as(BOB);
    const response = await post(JSON.stringify({ attemptId: "alices-attempt", inputs: {} }));
    expect(response.status).toBe(404);
    expect(submitAttempt.mock.calls[0][0].userId).toBe(BOB);
  });

  it("returns 400 for a body that is not JSON", async () => {
    const response = await post("not json");
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid-body" });
    expect(submitAttempt).not.toHaveBeenCalled();
  });

  it("returns 413 for a body over 64 KB, without parsing or submitting it", async () => {
    const huge = JSON.stringify({ attemptId: "a1", inputs: { tapsMs: [], padding: "x".repeat(70_000) } });
    const response = await post(huge);
    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: "too-large" });
    expect(submitAttempt).not.toHaveBeenCalled();
  });

  it("returns 413 when the declared length is over the limit", async () => {
    const request = new Request("http://localhost/api/attempts/submit", {
      method: "POST",
      body: "{}",
      headers: { "content-length": String(1_000_000) },
    });
    expect((await POST(request)).status).toBe(413);
    expect(submitAttempt).not.toHaveBeenCalled();
  });

  it("submits for the cookie player with the admin store, and passes the result through", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-08T12:34:56Z"));
    submitAttempt.mockResolvedValue({ status: 422, body: { error: "implausible-timing" } });

    const response = await post(JSON.stringify({ attemptId: "a1", inputs: { tapsMs: [900] } }));
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: "implausible-timing" });

    expect(supabaseAttemptStore).toHaveBeenCalledWith(adminClient);
    const [{ userId, body, now, store: usedStore }] = submitAttempt.mock.calls[0];
    expect(userId).toBe(ALICE);
    expect(body).toEqual({ attemptId: "a1", inputs: { tapsMs: [900] } });
    expect(now.toISOString()).toBe("2026-11-08T12:34:56.000Z");
    expect(usedStore).toBe(store);
  });

  it("returns 500 without details when submitting fails", async () => {
    submitAttempt.mockRejectedValue(new Error("connection refused"));
    const response = await post("{}");
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "server-error" });
  });

  it("tells caches not to store any response", async () => {
    submitAttempt.mockResolvedValue({ status: 200, body: { score: 1, passed: false, passTarget: 10 } });
    expect((await post("{}")).headers.get("cache-control")).toBe("no-store");
    expect((await post("not json")).headers.get("cache-control")).toBe("no-store");
    cookie.value = undefined;
    expect((await post("{}")).headers.get("cache-control")).toBe("no-store");
  });
});
