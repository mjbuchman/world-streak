import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TURNSTILE_TOKEN_FIELD, turnstileSiteKey, verifyTurnstile } from "./turnstile";

const answer = (body: unknown, ok = true) => vi.fn(async () => ({ ok, json: async () => body }) as Response);

beforeEach(() => {
  vi.stubEnv("TURNSTILE_SITE_KEY", "site-key");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "secret-key");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("verifyTurnstile (T52)", () => {
  it("accepts a token Cloudflare confirms, sending the secret, token and caller's address", async () => {
    const fetchImpl = answer({ success: true });
    expect(await verifyTurnstile("good-token", "203.0.113.7", fetchImpl)).toBe("ok");
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    expect(Object.fromEntries(init.body as URLSearchParams)).toEqual({
      secret: "secret-key",
      response: "good-token",
      remoteip: "203.0.113.7",
    });
  });

  it("refuses a token Cloudflare rejects, a missing token and an unreachable Cloudflare", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await verifyTurnstile("bad-token", "ip", answer({ success: false }))).toBe("failed");
    expect(await verifyTurnstile(null, "ip", answer({ success: true }))).toBe("failed");
    expect(await verifyTurnstile("t", "ip", answer({}, false))).toBe("failed");
    expect(await verifyTurnstile("t", "ip", vi.fn(async () => Promise.reject(new Error("offline"))))).toBe("failed");
  });

  it("is skipped, with a warning, when the keys are not set (local development and e2e)", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchImpl = answer({ success: false });
    expect(await verifyTurnstile(null, "ip", fetchImpl)).toBe("skipped");
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalled();
    expect(turnstileSiteKey()).toBeUndefined();
  });

  it("offers the site key only when both keys are set", () => {
    expect(turnstileSiteKey()).toBe("site-key");
    vi.stubEnv("TURNSTILE_SITE_KEY", "");
    expect(turnstileSiteKey()).toBeUndefined();
    expect(TURNSTILE_TOKEN_FIELD).toBe("cf-turnstile-response");
  });
});
