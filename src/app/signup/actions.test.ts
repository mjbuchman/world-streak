import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  createUser: vi.fn(),
  deleteUser: vi.fn(),
  insert: vi.fn(),
  from: vi.fn(),
  signInWithPassword: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
  // The database limiter, in memory: counts every call per key.
  counts: new Map<string, number>(),
  rpc: vi.fn(),
  requestHeaders: {} as Record<string, string>,
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers(m.requestHeaders) }));

const createAdmin = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: createAdmin }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { signInWithPassword: m.signInWithPassword } }),
}));
vi.mock("next/navigation", () => ({ redirect: m.redirect }));

import { SIGN_UP_PER_IP } from "@/config/rateLimits";
import { TOO_MANY_ATTEMPTS } from "@/lib/forms";
import { CAPTCHA_FAILED } from "@/lib/signup";
import { signUpAction } from "./actions";

function form(overrides: Record<string, string> = {}): FormData {
  const data = new FormData();
  const fields = {
    email: "player@example.com",
    password: "correct horse",
    confirmPassword: "correct horse",
    birthDate: "1990-05-05",
    country: "US",
    agree: "on",
    ...overrides,
  };
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

afterEach(() => vi.useRealTimers());

beforeEach(() => {
  vi.clearAllMocks();
  // A fixed clock far from any birthday used below, so no test depends on the real date.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-06-15T18:00:00Z"));
  createAdmin.mockReturnValue({
    auth: { admin: { createUser: m.createUser, deleteUser: m.deleteUser } },
    from: m.from,
    rpc: m.rpc,
  });
  m.counts.clear();
  m.requestHeaders = { "x-forwarded-for": "203.0.113.7" };
  m.rpc.mockImplementation(async (_name: string, args: { p_key: string; p_max: number }) => {
    const count = (m.counts.get(args.p_key) ?? 0) + 1;
    m.counts.set(args.p_key, count);
    return { data: count <= args.p_max, error: null };
  });
  m.createUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
  m.from.mockReturnValue({ insert: m.insert });
  m.insert.mockResolvedValue({ error: null });
  m.signInWithPassword.mockResolvedValue({ error: null });
  m.deleteUser.mockResolvedValue({ error: null });
});

describe("signUpAction abuse protection (T52)", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("refuses the 6th sign-up from one address within the hour, before creating anything", async () => {
    for (let i = 0; i < 5; i++) {
      await expect(signUpAction(null, form({ email: `p${i}@example.com` }))).rejects.toThrow("NEXT_REDIRECT /");
    }
    expect(await signUpAction(null, form({ email: "p6@example.com" }))).toMatchObject({ ok: false, message: TOO_MANY_ATTEMPTS });
    expect(m.createUser).toHaveBeenCalledTimes(5);
    expect(m.rpc).toHaveBeenLastCalledWith("rate_limit_hit", { p_key: "sign-up:ip:203.0.113.7", p_max: 5, p_window_seconds: 3600 });
  });

  it("refuses a bad CAPTCHA token when Turnstile is on, and accepts a good one", async () => {
    vi.stubEnv("TURNSTILE_SITE_KEY", "site");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    const verify = vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      const token = (init?.body as URLSearchParams).get("response");
      return { ok: true, json: async () => ({ success: token === "good" }) } as Response;
    });
    expect(await signUpAction(null, form({ "cf-turnstile-response": "bad" }))).toMatchObject({ message: CAPTCHA_FAILED });
    expect(m.createUser).not.toHaveBeenCalled();
    await expect(signUpAction(null, form({ "cf-turnstile-response": "good" }))).rejects.toThrow("NEXT_REDIRECT /");
    expect(verify).toHaveBeenCalledTimes(2);
    verify.mockRestore();
  });

  it("refuses a form with no CAPTCHA token when Turnstile is on, without asking Cloudflare (T277)", async () => {
    vi.stubEnv("TURNSTILE_SITE_KEY", "site");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    // Stubbed so a regression fails offline instead of calling Cloudflare.
    const verify = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("must not be called"));
    expect(await signUpAction(null, form())).toMatchObject({ ok: false, message: CAPTCHA_FAILED });
    expect(verify).not.toHaveBeenCalled();
    expect(m.createUser).not.toHaveBeenCalled();
    verify.mockRestore();
  });

  it("fails closed when Cloudflare cannot be reached (T277)", async () => {
    vi.stubEnv("TURNSTILE_SITE_KEY", "site");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const verify = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
    expect(await signUpAction(null, form({ "cf-turnstile-response": "good" }))).toMatchObject({ message: CAPTCHA_FAILED });
    expect(m.createUser).not.toHaveBeenCalled();
    verify.mockRestore();
    log.mockRestore();
  });

  it("still limits sign-ups that carry no client IP header, under one shared key (T277)", async () => {
    m.requestHeaders = {};
    for (let i = 0; i < SIGN_UP_PER_IP.max; i++) {
      await expect(signUpAction(null, form({ email: `p${i}@example.com` }))).rejects.toThrow("NEXT_REDIRECT /");
    }
    expect(await signUpAction(null, form({ email: "late@example.com" }))).toMatchObject({ message: TOO_MANY_ATTEMPTS });
    expect(m.rpc).toHaveBeenLastCalledWith("rate_limit_hit", {
      p_key: "sign-up:ip:unknown",
      p_max: SIGN_UP_PER_IP.max,
      p_window_seconds: SIGN_UP_PER_IP.windowSeconds,
    });
  });
});

describe("signUpAction", () => {
  it("creates a confirmed user and profile, signs in and redirects home", async () => {
    await expect(signUpAction(null, form())).rejects.toThrow("NEXT_REDIRECT /");
    expect(m.createUser).toHaveBeenCalledWith({
      email: "player@example.com",
      password: "correct horse",
      email_confirm: true,
    });
    expect(m.from).toHaveBeenCalledWith("profiles");
    expect(m.insert).toHaveBeenCalledWith({ id: "user-1", birth_date: "1990-05-05", country: "US" });
    expect(m.signInWithPassword).toHaveBeenCalledWith({ email: "player@example.com", password: "correct horse" });
  });

  it("maps Supabase's email_exists error to the email-taken message", async () => {
    m.createUser.mockResolvedValueOnce({ data: { user: null }, error: { code: "email_exists" } });
    const result = await signUpAction(null, form());
    expect(result).toMatchObject({ ok: false, fieldErrors: { email: expect.stringContaining("already exists") } });
    expect(m.redirect).not.toHaveBeenCalled();
  });

  it("treats other user-creation errors as unexpected", async () => {
    m.createUser.mockResolvedValueOnce({ data: { user: null }, error: { code: "unexpected_failure" } });
    expect(await signUpAction(null, form())).toMatchObject({ ok: false, message: expect.stringContaining("went wrong") });
  });

  it("deletes the auth user when the profile insert fails", async () => {
    m.insert.mockResolvedValueOnce({ error: { message: "insert failed" } });
    const result = await signUpAction(null, form());
    expect(result).toMatchObject({ ok: false });
    expect(m.deleteUser).toHaveBeenCalledWith("user-1");
    expect(m.signInWithPassword).not.toHaveBeenCalled();
  });

  it("treats a profile that already exists as a failure for a brand-new account, and deletes the user", async () => {
    m.insert.mockResolvedValueOnce({ error: { code: "23505" } });
    const result = await signUpAction(null, form());
    expect(result).toMatchObject({ ok: false, message: expect.stringContaining("went wrong") });
    expect(m.deleteUser).toHaveBeenCalledWith("user-1");
    expect(m.signInWithPassword).not.toHaveBeenCalled();
  });

  it("reports a failed sign-in without deleting the new account", async () => {
    m.signInWithPassword.mockResolvedValueOnce({ error: { message: "invalid" } });
    const result = await signUpAction(null, form());
    expect(result).toMatchObject({ ok: false, message: expect.stringContaining("Please sign in") });
    expect(m.deleteUser).not.toHaveBeenCalled();
  });

  describe("uses the Hawaii date for the age check, not UTC", () => {
    it("refuses an 18th birthday that has started in UTC but not yet in Hawaii", async () => {
      vi.setSystemTime(new Date("2026-11-08T06:00:00Z")); // still Nov 7 in Honolulu
      const result = await signUpAction(null, form({ birthDate: "2008-11-08" }));
      expect(result).toMatchObject({ ok: false, message: expect.stringContaining("aged 18 or over") });
      expect(m.createUser).not.toHaveBeenCalled();
    });

    it("accepts the same birthday once it is Nov 8 in Hawaii", async () => {
      vi.setSystemTime(new Date("2026-11-08T10:00:00Z")); // midnight in Honolulu
      await expect(signUpAction(null, form({ birthDate: "2008-11-08" }))).rejects.toThrow("NEXT_REDIRECT /");
      expect(m.createUser).toHaveBeenCalled();
    });
  });

  it("does not create the admin client for a submission that fails validation", async () => {
    const result = await signUpAction(null, form({ email: "nope" }));
    expect(result).toMatchObject({ ok: false, fieldErrors: { email: expect.any(String) } });
    expect(createAdmin).not.toHaveBeenCalled();
  });

  it("rejects a mismatched confirmation without touching Supabase", async () => {
    const result = await signUpAction(null, form({ confirmPassword: "correct horses" }));
    expect(result).toMatchObject({ ok: false, fieldErrors: { confirmPassword: "The passwords don't match." } });
    expect(createAdmin).not.toHaveBeenCalled();
  });

  it("rejects a short password without touching Supabase", async () => {
    const result = await signUpAction(null, form({ password: "short", confirmPassword: "short" }));
    expect(result).toMatchObject({ ok: false, fieldErrors: { password: expect.any(String) } });
    expect(createAdmin).not.toHaveBeenCalled();
  });

  it("refuses a non-US resident without touching Supabase", async () => {
    const result = await signUpAction(null, form({ country: "CA" }));
    expect(result).toMatchObject({ ok: false, message: expect.stringContaining("US residents") });
    expect(createAdmin).not.toHaveBeenCalled();
  });

  it("logs, without throwing, when the clean-up delete throws", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    m.insert.mockResolvedValueOnce({ error: { message: "insert failed" } });
    m.deleteUser.mockRejectedValueOnce(new Error("network down"));
    expect(await signUpAction(null, form())).toMatchObject({ ok: false });
    expect(log).toHaveBeenCalledWith(expect.stringContaining("user-1"), "network down");
    log.mockRestore();
  });

  it("logs, without throwing, when the clean-up delete also fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    m.insert.mockResolvedValueOnce({ error: { message: "insert failed" } });
    m.deleteUser.mockResolvedValueOnce({ error: { message: "delete failed" } });
    expect(await signUpAction(null, form())).toMatchObject({ ok: false });
    expect(log).toHaveBeenCalledWith(expect.stringContaining("user-1"), "delete failed");
    log.mockRestore();
  });

  it("refuses an underage applicant without calling Supabase", async () => {
    const result = await signUpAction(null, form({ birthDate: "2020-01-01" }));
    expect(result).toMatchObject({ ok: false, message: expect.stringContaining("aged 18 or over") });
    expect(m.createUser).not.toHaveBeenCalled();
  });
});
