import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/** Every variable `.env.example` declares, from its `NAME=` lines. */
function declaredNames(example: string): Set<string> {
  return new Set([...example.matchAll(/^([A-Z][A-Z0-9_]*)=/gm)].map((match) => match[1]));
}

/**
 * Every variable the code reads: `process.env.NAME`, `process.env["NAME"]`, and the literal names
 * given to `serverSecret`, which reads `process.env[name]`. A read through a destructure or a
 * variable name is not seen, so keep reads in these forms. NODE_ENV is set by Next.js.
 */
function readNames(source: string): Set<string> {
  const direct = [...source.matchAll(/process\.env(?:\.|\[")([A-Z][A-Z0-9_]*)/g)].map((match) => match[1]);
  const secrets = [...source.matchAll(/serverSecret\("([A-Z][A-Z0-9_]*)"\)/g)].map((match) => match[1]);
  return new Set([...direct, ...secrets].filter((name) => name !== "NODE_ENV"));
}

function missingNames(sources: string[], example: string): string[] {
  const declared = declaredNames(example);
  const read = new Set(sources.flatMap((source) => [...readNames(source)]));
  return [...read].filter((name) => !declared.has(name)).sort();
}

function appSources(): string[] {
  const src = path.join(process.cwd(), "src");
  return readdirSync(src, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
    .map((file) => readFileSync(path.join(src, file), "utf8"));
}

describe(".env.example (T128)", () => {
  it("lists every variable the app reads", () => {
    const example = readFileSync(path.join(process.cwd(), ".env.example"), "utf8");
    // Only the missing names are printed, never the file's values.
    expect(missingNames(appSources(), example), "variables missing from .env.example").toEqual([]);
  });

  it("names a variable the code reads but the example does not list", () => {
    const sources = ['const a = process.env.LISTED; const b = process.env.MISSING_ONE; const c = process.env["MISSING_BRACKET"];','serverSecret("MISSING_SECRET")'];
    expect(missingNames(sources, "# comment\nLISTED=\n")).toEqual(["MISSING_BRACKET", "MISSING_ONE", "MISSING_SECRET"]);
  });

  it("ignores NODE_ENV and commented-out lines count as not listed", () => {
    expect(missingNames(["process.env.NODE_ENV; process.env.OFF"], "# OFF=1\n")).toEqual(["OFF"]);
  });
});
