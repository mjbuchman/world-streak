// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LegalContent } from "./LegalContent";

afterEach(cleanup);

// The rules are checked on the module source (as in the practice hub's test): jsdom applies no CSS.
const css = readFileSync(path.join(__dirname, "LegalContent.module.css"), "utf8");
const footerCss = readFileSync(path.join(__dirname, "SiteFooter.module.css"), "utf8");

const SECTIONS = [
  { heading: "What we keep", paragraphs: ["A cookie.", "Nothing else."] },
  { heading: "Contact", paragraphs: ["Write to us."] },
];

describe("LegalContent in the poster look (T319)", () => {
  it("renders each section as a region with a heading, as plain text rather than cards", () => {
    const { container } = render(<LegalContent sections={SECTIONS} draftNote="Draft." />);
    expect(screen.getByRole("note").textContent).toBe("Draft.");
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual(["What we keep", "Contact"]);
    expect(screen.getByRole("region", { name: "Contact" }).textContent).toContain("Write to us.");
    expect(container.querySelector("[class*='surface']")).toBeNull();
  });

  it("keeps lines readable: about 65 characters wide, body text in the text colour, poster headings", () => {
    expect(css).toMatch(/\.legal\s*\{[^}]*max-width:\s*65ch;/);
    expect(css).toMatch(/\.legal p\s*\{[^}]*color:\s*var\(--fs-color-text\);/);
    expect(css).toMatch(/\.heading\s*\{[^}]*font-family:\s*var\(--fs-font-poster\);/);
  });

  it("uses only v4 colour tokens, here and in the footer", () => {
    for (const source of [css, footerCss]) expect(source).not.toMatch(/mint|tangerine|meter-surface/);
  });
});
