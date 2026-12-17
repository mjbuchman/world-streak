import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TURNSTILE_TOKEN_FIELD,
  TURNSTILE_TOKEN_HEADER,
  turnstileSiteKey,
  turnstileToken,
  verifyDayStart,
  verifyTurnstile,
} from "./turnstile";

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

  it("reads a token of at most 2048 characters from a header, else none", () => {
    const headers = (token?: string) => new Headers(token === undefined ? {} : { [TURNSTILE_TOKEN_HEADER]: token });
    expect(turnstileToken(headers("tok"))).toBe("tok");
    expect(turnstileToken(headers("x".repeat(2048)))).toHaveLength(2048);
    expect(turnstileToken(headers("x".repeat(2049)))).toBeNull();
    expect(turnstileToken(headers(""))).toBeNull();
    expect(turnstileToken(headers())).toBeNull();
  });

  it("offers the site key only when both keys are set", () => {
    expect(turnstileSiteKey()).toBe("site-key");
    vi.stubEnv("TURNSTILE_SITE_KEY", "");
    expect(turnstileSiteKey()).toBeUndefined();
    expect(TURNSTILE_TOKEN_FIELD).toBe("cf-turnstile-response");
  });
});

describe("verifyDayStart (T297)", () => {
  const noKeys = () => {
    vi.stubEnv("TURNSTILE_SITE_KEY", "");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
  };

  it("checks the token with Cloudflare when the keys are set: missing, bad and unreachable all refuse", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await verifyDayStart("good", "ip", answer({ success: true }))).toBe("ok");
    expect(await verifyDayStart(null, "ip", answer({ success: true }))).toBe("failed");
    expect(await verifyDayStart("bad", "ip", answer({ success: false }))).toBe("failed");
    expect(await verifyDayStart("t", "ip", vi.fn(async () => Promise.reject(new Error("offline"))))).toBe("failed");
  });

  it("is skipped with a logged line outside production when the keys are not set", async () => {
    noKeys();
    vi.stubEnv("NODE_ENV", "development");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchImpl = answer({ success: false });
    expect(await verifyDayStart(null, "ip", fetchImpl)).toBe("skipped");
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/Turnstile keys are not set/));
  });

  it("refuses every scored day in production when the keys are not set, rather than skipping", async () => {
    noKeys();
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("LOCAL_TOOLS", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchImpl = answer({ success: true });
    expect(await verifyDayStart("any", "ip", fetchImpl)).toBe("failed");
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith(expect.stringMatching(/Turnstile keys are not set in production/));
  });

  it("lets a local production build (CI e2e: LOCAL_TOOLS=1 on the local Supabase) skip it, but never a deployment", async () => {
    noKeys();
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("LOCAL_TOOLS", "1");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    expect(await verifyDayStart(null, "ip", answer({ success: false }))).toBe("skipped");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co");
    expect(await verifyDayStart(null, "ip", answer({ success: true }))).toBe("failed");
  });
});
