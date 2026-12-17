import { NextRequest, NextResponse } from "next/server";
import { describe, expect, it, vi } from "vitest";

const updateSession = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/session", () => ({ updateSession }));

import { config, hidesAccountPage, prizePageRedirect, proxy } from "./proxy";

describe("proxy", () => {
  it("refreshes the session for the request and returns that exact response", async () => {
    const request = new NextRequest("http://localhost:3000/");
    const refreshed = NextResponse.next();
    updateSession.mockResolvedValueOnce(refreshed);
    expect(await proxy(request)).toBe(refreshed);
    expect(updateSession).toHaveBeenCalledWith(request);
  });

  it.each(["/signin", "/signup", "/complete-profile"])("sends %s home while player accounts are hidden (T300)", async (path) => {
    updateSession.mockClear();
    const response = await proxy(new NextRequest(`http://localhost:3000${path}?next=x`));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/");
    expect(updateSession).not.toHaveBeenCalled();
  });

  it.each([
    ["/rules", "/vault"],
    ["/admin/draw", "/admin"],
  ])("sends %s to %s while the prize is off (T301)", async (path, to) => {
    updateSession.mockClear();
    const response = await proxy(new NextRequest(`http://localhost:3000${path}`));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(`http://localhost:3000${to}`);
    expect(updateSession).not.toHaveBeenCalled();
  });
});

describe("prizePageRedirect", () => {
  it("redirects only the rules and draw pages, and only while the prize is off", () => {
    expect(prizePageRedirect("/rules")).toBe("/vault");
    expect(prizePageRedirect("/admin/draw")).toBe("/admin");
    // Turning the prize on restores the pages.
    expect(prizePageRedirect("/rules", true)).toBeNull();
    expect(prizePageRedirect("/admin/draw", true)).toBeNull();
    for (const path of ["/", "/vault", "/admin", "/admin/vault", "/admin/draw/x", "/rules/x"]) {
      expect(prizePageRedirect(path)).toBeNull();
    }
  });
});

describe("hidesAccountPage", () => {
  it("hides only the player account pages, and only while accounts are off", () => {
    for (const path of ["/signin", "/signup", "/complete-profile"]) {
      expect(hidesAccountPage(path)).toBe(true);
      // Turning accounts on restores the pages.
      expect(hidesAccountPage(path, true)).toBe(false);
    }
    for (const path of ["/", "/play", "/admin/signin", "/auth/callback", "/signin/extra", "/rules"]) {
      expect(hidesAccountPage(path)).toBe(false);
    }
  });
});

describe("proxy matcher", () => {
  // Next.js anchors matcher patterns to the whole path.
  const matcher = new RegExp(`^${config.matcher[0]}$`);

  it.each(["/", "/signin", "/signup", "/rules", "/api/health", "/api/attempts/start", "/api/meters", "/api/vaults", "/vault", "/play/today"])("runs on %s", (path) => {
    expect(matcher.test(path)).toBe(true);
  });

  it.each(["/_next/static/chunks/app.js", "/_next/image", "/favicon.ico", "/logo.png", "/art/tower.svg"])(
    "skips the static file %s",
    (path) => {
      expect(matcher.test(path)).toBe(false);
    },
  );

  // The meter is cached publicly; a session refresh there could put a player's cookie on a shared
  // response (and would cost an Auth round trip on every poll).
  it("skips the public meter", () => {
    expect(matcher.test("/api/meter")).toBe(false);
  });

  // The same holds for the Vault, cached publicly the same way (T287).
  it("skips the public Vault", () => {
    expect(matcher.test("/api/vault")).toBe(false);
  });
});
