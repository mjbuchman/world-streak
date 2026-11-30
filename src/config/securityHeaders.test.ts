import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, securityHeaders } from "./securityHeaders";

const SUPABASE = "https://abc.supabase.co";

function directives(csp: string): Map<string, string[]> {
  return new Map(
    csp
      .split(";")
      .map((part) => part.trim().split(/\s+/))
      .filter((words) => words[0])
      .map(([name, ...sources]) => [name, sources]),
  );
}

describe("securityHeaders (T271)", () => {
  const headers = new Map(securityHeaders({ supabaseUrl: SUPABASE, dev: false }).map((h) => [h.key, h.value]));

  it("sets every header the task lists", () => {
    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("Permissions-Policy")).toBe("camera=(), microphone=(), geolocation=()");
    expect(headers.get("Content-Security-Policy")).toBe(contentSecurityPolicy({ supabaseUrl: SUPABASE, dev: false }));
  });

  it("enforces the policy rather than only reporting it", () => {
    expect(headers.has("Content-Security-Policy-Report-Only")).toBe(false);
  });
});

describe("contentSecurityPolicy (T271)", () => {
  const csp = directives(contentSecurityPolicy({ supabaseUrl: SUPABASE, dev: false }));

  it("blocks framing, plugins and base-tag hijacks", () => {
    expect(csp.get("frame-ancestors")).toEqual(["'none'"]);
    expect(csp.get("object-src")).toEqual(["'none'"]);
    expect(csp.get("base-uri")).toEqual(["'self'"]);
    expect(csp.get("default-src")).toEqual(["'self'"]);
  });

  it("lets the browser reach Supabase over https and its realtime websocket", () => {
    expect(csp.get("connect-src")).toEqual(expect.arrayContaining(["'self'", SUPABASE, "wss://abc.supabase.co"]));
  });

  it("lets forms post here and sign-in redirect through Supabase to Google", () => {
    expect(csp.get("form-action")).toEqual(["'self'", SUPABASE, "https://accounts.google.com"]);
  });

  it("allows the AdSense and Turnstile hosts", () => {
    expect(csp.get("script-src")).toEqual(
      expect.arrayContaining(["https://pagead2.googlesyndication.com", "https://challenges.cloudflare.com"]),
    );
    expect(csp.get("frame-src")).toEqual(
      expect.arrayContaining(["https://googleads.g.doubleclick.net", "https://tpc.googlesyndication.com", "https://challenges.cloudflare.com"]),
    );
    expect(csp.get("connect-src")).toEqual(expect.arrayContaining(["https://pagead2.googlesyndication.com"]));
    expect(csp.get("img-src")).toEqual(expect.arrayContaining(["'self'", "data:", "https://pagead2.googlesyndication.com"]));
  });

  it("allows eval only for the dev server's hot reload", () => {
    expect(csp.get("script-src")).not.toContain("'unsafe-eval'");
    const dev = directives(contentSecurityPolicy({ supabaseUrl: SUPABASE, dev: true }));
    expect(dev.get("script-src")).toContain("'unsafe-eval'");
  });

  it("serves a local http Supabase over ws", () => {
    const local = directives(contentSecurityPolicy({ supabaseUrl: "http://127.0.0.1:54321", dev: true }));
    expect(local.get("connect-src")).toEqual(expect.arrayContaining(["http://127.0.0.1:54321", "ws://127.0.0.1:54321"]));
  });

  it("leaves Supabase out rather than writing a broken source when the URL is unset", () => {
    const none = contentSecurityPolicy({ supabaseUrl: undefined, dev: false });
    expect(none).not.toContain("undefined");
    expect(directives(none).get("form-action")).toEqual(["'self'", "https://accounts.google.com"]);
  });
});
