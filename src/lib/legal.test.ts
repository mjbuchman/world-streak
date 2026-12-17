import { describe, expect, it } from "vitest";
import { privacySections, termsSections } from "./legal";

const EMAIL = "hello@example.com";

const text = (sections: { paragraphs: string[] }[]) => sections.flatMap((s) => s.paragraphs).join(" ");

// No contest wording survives the pivot (T303).
const OLD_CONTEST_WORDING = /\b(sweepstakes?|prizes?|entry|entries|winners?|official rules|sponsors?|draws?)\b/i;

describe("privacySections", () => {
  it("describes what anonymous play collects and who to contact (T303)", () => {
    const sections = privacySections(EMAIL);
    expect(sections.map((s) => s.heading)).toEqual([
      "What we collect",
      "What we do not collect",
      "Why we use it",
      "Who else handles it",
      "Cookies",
      "Keeping and deleting your data",
      "Children",
      "Contact",
    ]);
    const all = text(sections);
    for (const item of [
      "anonymous player cookie",
      "hashed",
      "IP address",
      "each game day",
      "scores",
      "Cloudflare Turnstile",
      "Google AdSense",
      "admin",
      "not directed at children",
    ]) {
      expect(all).toContain(item);
    }
    expect(all).toContain(EMAIL);
    expect(all).not.toMatch(OLD_CONTEST_WORDING);
    // Players never sign in or up; the admin's login is named without those words (T305).
    expect(all).not.toMatch(/\bsign[ -]?(in|up)\b/i);
  });

  it("collects no account details from players (T303)", () => {
    const sections = privacySections(EMAIL);
    const notCollected = text(sections.filter((s) => s.heading === "What we do not collect"));
    expect(notCollected).toContain("no accounts");
    for (const item of ["email address", "date of birth", "where you live"]) expect(notCollected).toContain(item);
    // Those details appear nowhere else, so nothing claims to collect them.
    const rest = text(sections.filter((s) => s.heading !== "What we do not collect"));
    expect(rest).not.toMatch(/date of birth|country|your email|password/i);
  });
});

describe("termsSections", () => {
  it("describes a free game and a donated Vault that no one can win (T303)", () => {
    const sections = termsSections(EMAIL);
    expect(sections[0].heading).toBe("Agreeing to these terms");
    const all = text(sections);
    for (const item of ["free", "donation", "funded by the owner", "not a contest", "nothing can be won", "ad revenue"]) {
      expect(all).toContain(item);
    }
    expect(all).toContain(EMAIL);
    expect(all).not.toMatch(OLD_CONTEST_WORDING);
    expect(all).not.toMatch(/account/i);
  });
});
