import { describe, expect, it, vi } from "vitest";
import { LINK_SECURED_FLAG, needsLinkSecuring, secureGoogleLink } from "./googleLink";

const identity = (provider: string) => ({ provider }) as never;

describe("needsLinkSecuring (T264, T265)", () => {
  it("is true when a Google sign-in joined an account made with an email and password (the pre-account takeover)", () => {
    expect(needsLinkSecuring({ identities: [identity("email"), identity("google")], app_metadata: {} })).toBe(true);
  });

  it("is false once the account was secured", () => {
    expect(needsLinkSecuring({ identities: [identity("email"), identity("google")], app_metadata: { [LINK_SECURED_FLAG]: true } })).toBe(false);
  });

  it("counts only a boolean true as secured", () => {
    for (const flag of ["true", false]) {
      expect(needsLinkSecuring({ identities: [identity("email"), identity("google")], app_metadata: { [LINK_SECURED_FLAG]: flag } })).toBe(true);
    }
  });

  it("is false for a Google-only account and for a password-only account", () => {
    expect(needsLinkSecuring({ identities: [identity("google")], app_metadata: {} })).toBe(false);
    expect(needsLinkSecuring({ identities: [identity("email")], app_metadata: {} })).toBe(false);
    expect(needsLinkSecuring({ identities: undefined, app_metadata: {} })).toBe(false);
  });
});

describe("secureGoogleLink", () => {
  it("replaces the password with an unguessable one, ends every other session, then marks the account", async () => {
    const calls: string[] = [];
    const replacePassword = vi.fn(async () => {
      calls.push("password");
    });
    const signOutOthers = async () => {
      calls.push("sign-out");
    };
    const markSecured = async (userId: string) => {
      calls.push(`mark ${userId}`);
    };
    await secureGoogleLink("u1", { replacePassword, signOutOthers, markSecured });

    const [userId, password] = replacePassword.mock.calls[0] as unknown as [string, string];
    expect(userId).toBe("u1");
    expect(password).toMatch(/^[\w-]{43}$/);
    expect(calls).toEqual(["password", "sign-out", "mark u1"]);
  });

  it("leaves the account unmarked when the other sessions cannot be ended, so the next sign-in tries again", async () => {
    const markSecured = vi.fn(async () => {});
    const deps = { replacePassword: async () => {}, signOutOthers: async () => Promise.reject(new Error("down")), markSecured };
    await expect(secureGoogleLink("u1", deps)).rejects.toThrow("down");
    expect(markSecured).not.toHaveBeenCalled();
  });

  it("never reuses a password", async () => {
    const replacePassword = vi.fn(async () => {});
    const deps = { replacePassword, signOutOthers: async () => {}, markSecured: async () => {} };
    await secureGoogleLink("u1", deps);
    await secureGoogleLink("u1", deps);
    const [first, second] = replacePassword.mock.calls.map((call) => (call as unknown as [string, string])[1]);
    expect(first).not.toBe(second);
  });

  it("does not sign out others when the password could not be replaced", async () => {
    const signOutOthers = vi.fn(async () => {});
    const deps = { replacePassword: async () => Promise.reject(new Error("down")), signOutOthers, markSecured: async () => {} };
    await expect(secureGoogleLink("u1", deps)).rejects.toThrow("down");
    expect(signOutOthers).not.toHaveBeenCalled();
  });
});
