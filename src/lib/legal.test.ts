import { describe, expect, it } from "vitest";
import { privacySections, termsSections } from "./legal";

const SPONSOR = { name: "Acme LLC", address: "1 Main St, Springfield", email: "hello@example.com" };

const text = (sections: { paragraphs: string[] }[]) => sections.flatMap((s) => s.paragraphs).join(" ");

describe("privacySections", () => {
  it("names what the game stores and who to contact", () => {
    const sections = privacySections(SPONSOR);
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
    expect(all).toContain("hello@example.com");
  });
});

describe("termsSections", () => {
  it("points to the official rules and names the operator", () => {
    const sections = termsSections(SPONSOR);
    expect(sections[0].heading).toBe("Agreeing to these terms");
    const all = text(sections);
    expect(all).toContain("official rules");
    expect(all).toContain("Acme LLC");
    expect(all).toContain("hello@example.com");
  });
});
