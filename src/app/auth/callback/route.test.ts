import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  exchangeCodeForSession: vi.fn(),
  landingPath: vi.fn(),
  signOut: vi.fn(),
  updateUserById: vi.fn(),
  isAdmin: vi.fn(),
}));
const client = { auth: { exchangeCodeForSession: m.exchangeCodeForSession, signOut: m.signOut } };
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => client }));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => ({ auth: { admin: { updateUserById: m.updateUserById } } }) }));
vi.mock("@/lib/profiles", () => ({ landingPath: m.landingPath }));
vi.mock("@/lib/admin", () => ({ isAdmin: m.isAdmin }));

import { GET } from "./route";

beforeEach(() => {
  vi.clearAllMocks();
  m.exchangeCodeForSession.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
  m.signOut.mockResolvedValue({ error: null });
  m.updateUserById.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
});

/** The pre-account takeover's shape: Google signs into an account someone made with this email and a password. */
const linkedUser = { id: "u1", identities: [{ provider: "email" }, { provider: "google" }], app_metadata: {} };

async function callback(query: string) {
  const response = await GET(new NextRequest(`http://localhost:3000/auth/callback${query}`));
  return { status: response.status, location: response.headers.get("location") };
}

describe("GET /auth/callback", () => {
  it("exchanges the code and sends a player without a profile to complete it", async () => {
    m.landingPath.mockResolvedValueOnce("/complete-profile");
    expect(await callback("?code=abc")).toEqual({ status: 307, location: "http://localhost:3000/complete-profile" });
    expect(m.exchangeCodeForSession).toHaveBeenCalledWith("abc");
    expect(m.landingPath).toHaveBeenCalledWith(client, "u1");
  });

  it("sends a player who already has a profile home", async () => {
    m.landingPath.mockResolvedValueOnce("/");
    expect(await callback("?code=abc")).toEqual({ status: 307, location: "http://localhost:3000/" });
  });

  it("sends the player back to sign-in when there is no code (for example Google sign-in was cancelled)", async () => {
    expect(await callback("?error=access_denied")).toEqual({
      status: 307,
      location: "http://localhost:3000/signin?error=oauth",
    });
    expect(m.exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it("sends the player back to sign-in when the code is invalid or expired", async () => {
    m.exchangeCodeForSession.mockResolvedValueOnce({ data: { user: null }, error: { code: "bad_code_verifier" } });
    expect(await callback("?code=stale")).toEqual({ status: 307, location: "http://localhost:3000/signin?error=oauth" });
    expect(m.landingPath).not.toHaveBeenCalled();
  });

  it("leaves a Google-only account alone", async () => {
    m.exchangeCodeForSession.mockResolvedValueOnce({ data: { user: { id: "u1", identities: [{ provider: "google" }], app_metadata: {} } }, error: null });
    m.landingPath.mockResolvedValueOnce("/");
    expect(await callback("?code=abc")).toEqual({ status: 307, location: "http://localhost:3000/" });
    expect(m.updateUserById).not.toHaveBeenCalled();
    expect(m.signOut).not.toHaveBeenCalled();
  });

  it("locks out the password of an account Google just joined, and ends its other sessions (T265)", async () => {
    m.exchangeCodeForSession.mockResolvedValueOnce({ data: { user: linkedUser }, error: null });
    m.landingPath.mockResolvedValueOnce("/");
    expect(await callback("?code=abc")).toEqual({ status: 307, location: "http://localhost:3000/" });
    expect(m.updateUserById).toHaveBeenNthCalledWith(1, "u1", { password: expect.stringMatching(/^[\w-]{43}$/) });
    expect(m.signOut).toHaveBeenCalledWith({ scope: "others" });
    expect(m.updateUserById).toHaveBeenNthCalledWith(2, "u1", { app_metadata: { google_link_secured: true } });
  });

  it("refuses the sign-in, and signs out, when the password cannot be locked out", async () => {
    m.exchangeCodeForSession.mockResolvedValueOnce({ data: { user: linkedUser }, error: null });
    m.updateUserById.mockResolvedValueOnce({ data: { user: null }, error: { message: "down" } });
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    expect(await callback("?code=abc")).toEqual({ status: 307, location: "http://localhost:3000/signin?error=oauth" });
    expect(m.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(m.landingPath).not.toHaveBeenCalled();
  });

  it("refuses the sign-in when the other sessions cannot be ended", async () => {
    m.exchangeCodeForSession.mockResolvedValueOnce({ data: { user: linkedUser }, error: null });
    m.signOut.mockResolvedValueOnce({ error: { message: "down" } });
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    expect(await callback("?code=abc")).toEqual({ status: 307, location: "http://localhost:3000/signin?error=oauth" });
    expect(m.updateUserById).toHaveBeenCalledTimes(1);
    expect(m.signOut).toHaveBeenLastCalledWith({ scope: "local" });
    expect(m.landingPath).not.toHaveBeenCalled();
  });

  it("refuses the sign-in when the account cannot be marked secured", async () => {
    m.exchangeCodeForSession.mockResolvedValueOnce({ data: { user: linkedUser }, error: null });
    m.updateUserById.mockResolvedValueOnce({ data: { user: { id: "u1" } }, error: null });
    m.updateUserById.mockResolvedValueOnce({ data: { user: null }, error: { message: "down" } });
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    expect(await callback("?code=abc")).toEqual({ status: 307, location: "http://localhost:3000/signin?error=oauth" });
    expect(m.signOut).toHaveBeenLastCalledWith({ scope: "local" });
    expect(m.landingPath).not.toHaveBeenCalled();
  });

  describe("an admin sign-in (next=admin, T299)", () => {
    it("sends an admin to the admin page", async () => {
      m.isAdmin.mockResolvedValueOnce(true);
      expect(await callback("?code=abc&next=admin")).toEqual({ status: 307, location: "http://localhost:3000/admin" });
      expect(m.isAdmin).toHaveBeenCalledWith(client);
      expect(m.landingPath).not.toHaveBeenCalled();
      expect(m.signOut).not.toHaveBeenCalled();
    });

    it("signs a non-admin straight out and refuses them", async () => {
      m.isAdmin.mockResolvedValueOnce(false);
      expect(await callback("?code=abc&next=admin")).toEqual({
        status: 307,
        location: "http://localhost:3000/admin/signin?error=refused",
      });
      expect(m.signOut).toHaveBeenCalledWith({ scope: "local" });
    });

    it("refuses, signed out, when the admin check fails", async () => {
      m.isAdmin.mockRejectedValueOnce(new Error("down"));
      expect(await callback("?code=abc&next=admin")).toEqual({
        status: 307,
        location: "http://localhost:3000/admin/signin?error=refused",
      });
      expect(m.signOut).toHaveBeenCalledWith({ scope: "local" });
    });

    it("returns a cancelled or failed Google sign-in to the admin sign-in page", async () => {
      expect(await callback("?next=admin&error=access_denied")).toEqual({
        status: 307,
        location: "http://localhost:3000/admin/signin?error=oauth",
      });
      m.exchangeCodeForSession.mockResolvedValueOnce({ data: { user: null }, error: { code: "bad_code_verifier" } });
      expect(await callback("?code=stale&next=admin")).toEqual({
        status: 307,
        location: "http://localhost:3000/admin/signin?error=oauth",
      });
      expect(m.isAdmin).not.toHaveBeenCalled();
    });

    it("treats any other next value as a player sign-in", async () => {
      m.landingPath.mockResolvedValueOnce("/");
      expect(await callback("?code=abc&next=https://evil.example")).toEqual({ status: 307, location: "http://localhost:3000/" });
      expect(m.isAdmin).not.toHaveBeenCalled();
    });
  });

  it("leaves an account alone once it was secured", async () => {
    const securedUser = { ...linkedUser, app_metadata: { google_link_secured: true } };
    m.exchangeCodeForSession.mockResolvedValueOnce({ data: { user: securedUser }, error: null });
    m.landingPath.mockResolvedValueOnce("/");
    expect(await callback("?code=abc")).toEqual({ status: 307, location: "http://localhost:3000/" });
    expect(m.updateUserById).not.toHaveBeenCalled();
    expect(m.signOut).not.toHaveBeenCalled();
  });
});
