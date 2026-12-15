import { describe, expect, it } from "vitest";
import { privacySections, termsSections } from "./legal";

const EMAIL = "hello@example.com";

const text = (sections: { paragraphs: string[] }[]) => sections.flatMap((s) => s.paragraphs).join(" ");

describe("privacySections", () => {
  it("names what the game stores and who to contact", () => {
    const sections = privacySections(EMAIL);
    expect(sections.map((s) => s.heading)).toEqual([
      "What we collect",
      "Why we use it",
      "Who else handles it",
      "Cookies",
      "Keeping and deleting your data",
      "Children",
      "Contact",
    ]);
    const all = text(sections);
    for (const item of ["email address", "date of birth", "country", "IP address", "Google"]) expect(all).toContain(item);
    expect(all).toContain(EMAIL);
    expect(all).not.toMatch(/sponsor/i);
  });
});

describe("termsSections", () => {
  it("points to the official rules and gives the contact email", () => {
    const sections = termsSections(EMAIL);
    expect(sections[0].heading).toBe("Agreeing to these terms");
    const all = text(sections);
    expect(all).toContain("official rules");
    expect(all).toContain(EMAIL);
    expect(all).not.toMatch(/sponsor/i);
  });
});
