import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  landingPath: vi.fn(),
  isAdmin: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
  ip: "203.0.113.7",
  counts: new Map<string, number>(),
}));

// The database limiter, in memory: counts every call per key, refused ones included.
vi.mock("@/lib/rateLimit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rateLimit")>()),
  withinLimit: vi.fn(async (key: string, limit: { max: number }) => {
    const count = (m.counts.get(key) ?? 0) + 1;
    m.counts.set(key, count);
    return count <= limit.max;
  }),
}));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": m.ip }) }));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { signInWithPassword: m.signInWithPassword, signOut: m.signOut },
  }),
}));
vi.mock("next/navigation", () => ({ redirect: m.redirect }));
vi.mock("@/lib/profiles", () => ({ landingPath: m.landingPath }));
vi.mock("@/lib/admin", () => ({ isAdmin: m.isAdmin }));

import { SIGN_IN_PER_EMAIL, SIGN_IN_PER_IP } from "@/config/rateLimits";
import { TOO_MANY_ATTEMPTS } from "@/lib/forms";
import { hashedKey } from "@/lib/rateLimit";
import { ADMINS_ONLY, WRONG_CREDENTIALS } from "@/lib/signin";
import { adminSignInAction, signInAction, signOutAction } from "./actions";

function form(email: string, password: string): FormData {
  const data = new FormData();
  data.set("email", email);
  data.set("password", password);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  m.counts.clear();
  m.ip = "203.0.113.7";
  m.signInWithPassword.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
  m.landingPath.mockResolvedValue("/");
  m.signOut.mockResolvedValue({ error: null });
});

describe("signInAction", () => {
  it("signs in with Supabase and sends a player with a profile home", async () => {
    await expect(signInAction(null, form("player@example.com", "secret-pass"))).rejects.toThrow(/^NEXT_REDIRECT \/$/);
    expect(m.signInWithPassword).toHaveBeenCalledWith({ email: "player@example.com", password: "secret-pass" });
    expect(m.landingPath).toHaveBeenCalledWith(expect.objectContaining({ auth: expect.anything() }), "u1");
  });

  it("sends a signed-in player without a profile to complete it", async () => {
    m.landingPath.mockResolvedValueOnce("/complete-profile");
    await expect(signInAction(null, form("player@example.com", "secret-pass"))).rejects.toThrow(
      /^NEXT_REDIRECT \/complete-profile$/,
    );
  });

  it("sends the player home if Supabase signs in without returning the user", async () => {
    m.signInWithPassword.mockResolvedValueOnce({ data: { user: null }, error: null });
    await expect(signInAction(null, form("player@example.com", "secret-pass"))).rejects.toThrow(/^NEXT_REDIRECT \/$/);
    expect(m.landingPath).not.toHaveBeenCalled();
  });

  it("says so when Supabase refuses an unconfirmed email", async () => {
    m.signInWithPassword.mockResolvedValueOnce({ error: { code: "email_not_confirmed" } });
    const result = await signInAction(null, form("player@example.com", "right-pass"));
    expect(result).toMatchObject({ ok: false, message: expect.stringMatching(/^Confirm your email first/) });
    expect(m.redirect).not.toHaveBeenCalled();
  });

  it("returns the generic credentials message when Supabase rejects the credentials", async () => {
    m.signInWithPassword.mockResolvedValueOnce({ error: { code: "invalid_credentials" } });
    const result = await signInAction(null, form("player@example.com", "wrong-pass"));
    expect(result).toMatchObject({ ok: false, message: "Email or password is incorrect" });
    expect(m.redirect).not.toHaveBeenCalled();
  });

  it.each(["over_request_rate_limit", "unexpected_failure", undefined])(
    "does not blame the credentials for the Supabase error %s",
    async (code) => {
      m.signInWithPassword.mockResolvedValueOnce({ error: { code } });
      const result = await signInAction(null, form("player@example.com", "secret-pass"));
      expect(result).toMatchObject({ ok: false, message: "Something went wrong. Please try again." });
    },
  );
});

describe("signInAction rate limits (T267)", () => {
  const attempt = (email: string) => signInAction(null, form(email, "wrong-pass"));
  beforeEach(() => {
    m.signInWithPassword.mockResolvedValue({ error: { code: "invalid_credentials" } });
  });

  it("refuses one email after its limit, even from a new address each time", async () => {
    for (let i = 0; i < SIGN_IN_PER_EMAIL.max; i++) {
      m.ip = `198.51.100.${i}`;
      expect(await attempt("player@example.com")).toMatchObject({ message: WRONG_CREDENTIALS });
    }
    m.ip = "198.51.100.250";
    expect(await attempt("Player@example.com")).toMatchObject({ message: TOO_MANY_ATTEMPTS });
    expect(m.signInWithPassword).toHaveBeenCalledTimes(SIGN_IN_PER_EMAIL.max);
  });

  it("gives the same refusal for an email with no account", async () => {
    m.counts.set(hashedKey("sign-in:email", "nobody@example.com"), SIGN_IN_PER_EMAIL.max);
    expect(await attempt("nobody@example.com")).toMatchObject({ message: TOO_MANY_ATTEMPTS });
  });

  it("lets other emails from the same address through until the address's own limit", async () => {
    for (let i = 0; i < SIGN_IN_PER_IP.max; i++) {
      expect(await attempt(`player${i}@example.com`)).toMatchObject({ message: WRONG_CREDENTIALS });
    }
    expect(await attempt("fresh@example.com")).toMatchObject({ message: TOO_MANY_ATTEMPTS });
  });

  it("allows exactly the email limit, then refuses (T277)", async () => {
    m.counts.set(hashedKey("sign-in:email", "player@example.com"), SIGN_IN_PER_EMAIL.max - 1);
    expect(await attempt("player@example.com")).toMatchObject({ message: WRONG_CREDENTIALS });
    expect(await attempt("player@example.com")).toMatchObject({ message: TOO_MANY_ATTEMPTS });
  });

  it("still limits sign-ins that carry no client IP header, under one shared key (T277)", async () => {
    m.ip = "";
    m.counts.set("sign-in:ip:unknown", SIGN_IN_PER_IP.max);
    expect(await attempt("player@example.com")).toMatchObject({ message: TOO_MANY_ATTEMPTS });
    expect(m.signInWithPassword).not.toHaveBeenCalled();
  });

  it("keeps counting the address after a successful sign-in", async () => {
    m.signInWithPassword.mockResolvedValueOnce({ data: { user: { id: "u1" } }, error: null });
    await expect(signInAction(null, form("player@example.com", "secret-pass"))).rejects.toThrow("NEXT_REDIRECT");
    expect(m.counts.get("sign-in:ip:203.0.113.7")).toBe(1);
    await attempt("player@example.com");
    expect(m.counts.get("sign-in:ip:203.0.113.7")).toBe(2);
  });
});

describe("adminSignInAction (T299)", () => {
  it("sends an admin to the admin page", async () => {
    m.isAdmin.mockResolvedValueOnce(true);
    await expect(adminSignInAction(null, form("admin@example.com", "secret-pass"))).rejects.toThrow(/^NEXT_REDIRECT \/admin$/);
    expect(m.signInWithPassword).toHaveBeenCalledWith({ email: "admin@example.com", password: "secret-pass" });
    expect(m.signOut).not.toHaveBeenCalled();
  });

  it("signs a non-admin straight out and refuses them", async () => {
    m.isAdmin.mockResolvedValueOnce(false);
    const result = await adminSignInAction(null, form("player@example.com", "secret-pass"));
    expect(result).toEqual({ ok: false, message: ADMINS_ONLY, values: { email: "player@example.com" } });
    expect(m.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(m.redirect).not.toHaveBeenCalled();
  });

  it("refuses, signed out, when the admin check fails", async () => {
    m.isAdmin.mockRejectedValueOnce(new Error("down"));
    expect(await adminSignInAction(null, form("admin@example.com", "secret-pass"))).toMatchObject({ message: ADMINS_ONLY });
    expect(m.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("gives the player sign-in's answer for wrong credentials, without an admin check", async () => {
    m.signInWithPassword.mockResolvedValueOnce({ error: { code: "invalid_credentials" } });
    expect(await adminSignInAction(null, form("admin@example.com", "wrong-pass"))).toMatchObject({ message: WRONG_CREDENTIALS });
    expect(m.isAdmin).not.toHaveBeenCalled();
  });

  it("counts against the same rate limits as player sign-in", async () => {
    m.counts.set(hashedKey("sign-in:email", "admin@example.com"), SIGN_IN_PER_EMAIL.max);
    expect(await adminSignInAction(null, form("admin@example.com", "secret-pass"))).toMatchObject({ message: TOO_MANY_ATTEMPTS });
    expect(m.signInWithPassword).not.toHaveBeenCalled();
  });
});

describe("signOutAction", () => {
  it("clears this browser's session and returns home", async () => {
    await expect(signOutAction()).rejects.toThrow("NEXT_REDIRECT /");
    expect(m.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("still returns home if Supabase reports an error while signing out", async () => {
    m.signOut.mockResolvedValueOnce({ error: { message: "session not found" } });
    await expect(signOutAction()).rejects.toThrow("NEXT_REDIRECT /");
  });
});
