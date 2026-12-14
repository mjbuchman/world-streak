import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** A doc's text, searched for whole names only, so FOO does not pass because FOO_BAR is there. */
function doc(path: string) {
  const text = readFileSync(path, "utf8");
  return { text, includes: (name: string) => new RegExp(`(?<![A-Z0-9_])${name}(?![A-Z0-9_])`).test(text) };
}

const guide = doc("docs/DEPLOYMENT.md");
const guideText = guide.text;
const readme = doc("README.md");

/** Variable names set or commented out in .env.example, e.g. `FOO=` or `# FOO=bar`. */
function exampleNames(): string[] {
  const lines = readFileSync(".env.example", "utf8").split(/\r?\n/);
  return lines.flatMap((line) => /^#?\s*([A-Z][A-Z0-9_]*)=/.exec(line)?.[1] ?? []);
}

/** Every `process.env.X` the app reads (tests aside), so a variable missing from .env.example is still caught. */
function appNames(dir = "src"): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return appNames(path);
    if (!/\.tsx?$/.test(entry.name) || /\.test\.tsx?$/.test(entry.name)) return [];
    return [...readFileSync(path, "utf8").matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g)].map((m) => m[1]);
  });
}

describe("docs/DEPLOYMENT.md", () => {
  it("names every variable in .env.example", () => {
    const names = exampleNames();
    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((name) => !guide.includes(name))).toEqual([]);
  });

  it("names every variable the app reads, except Node's own", () => {
    const names = [...new Set(appNames())].filter((name) => name !== "NODE_ENV");
    expect(names).toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(names.filter((name) => !guide.includes(name))).toEqual([]);
  });

  it("README names every variable the app reads, except Node's own (T276)", () => {
    const names = [...new Set(appNames())].filter((name) => name !== "NODE_ENV");
    expect(names.filter((name) => !readme.includes(name))).toEqual([]);
  });

  it("README has a Security section naming the CSP, rate-limit and Turnstile settings (T276)", () => {
    // From the bold "Security:" lead-in up to the next bold lead-in of the "Running the app" section.
    const section = (readme.text.split(/^\*\*Security:\*\*/m)[1] ?? "").split(/^\*\*/m)[0];
    for (const name of ["src/config/securityHeaders.ts", "src/config/rateLimits.ts", "TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY"]) {
      expect(section).toContain(name);
    }
  });

  it("gives the exact SQL that makes the owner an admin", () => {
    expect(guideText).toContain("update profiles set is_admin = true where id = (select id from auth.users where email = '<owner email>')");
  });
});
