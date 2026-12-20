// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { VAULT_FUNDING_STATEMENT } from "@/config/vault";
import { RULES_CONFIG } from "@/lib/rules";
import { RulesContent } from "./RulesContent";
import { SiteFooter } from "./SiteFooter";

afterEach(cleanup);

describe("RulesContent", () => {
  it("shows a Draft banner until the legal review", () => {
    render(<RulesContent config={RULES_CONFIG} />);
    expect(screen.getByRole("note").textContent).toBe("Draft: these rules have not had a legal review yet.");
  });

  it("lists the contact email", () => {
    render(<RulesContent config={{ ...RULES_CONFIG, contactEmail: "hello@example.com" }} />);
    expect(screen.getByRole("region", { name: "Contact" }).textContent).toContain("hello@example.com");
  });

  it("gives each rule a heading, and follows the config (a different age and prize change the text)", () => {
    render(<RulesContent config={{ ...RULES_CONFIG, minAge: 21, prizeCents: 50_000 }} />);
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
      "Free to enter",
      "Who can enter",
      "How a game day works",
      "The world streak",
      "Cycles and the goal",
      "The prize",
      "Entries and the draw",
      "Winner and payment",
      "Contact",
    ]);
    expect(screen.getByRole("region", { name: "Who can enter" }).textContent).toContain("at least 21 years old");
    expect(screen.getByRole("region", { name: "The prize" }).textContent).toContain("The prize is $500 per cycle");
  });
});

describe("SiteFooter", () => {
  it("links to the terms and privacy policy, not the hidden official rules (T281)", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("contentinfo")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Official rules" })).toBeNull();
    expect(screen.getByRole("link", { name: "Terms" }).getAttribute("href")).toBe("/terms");
    expect(screen.getByRole("link", { name: "Privacy" }).getAttribute("href")).toBe("/privacy");
    expect(screen.getByRole("link", { name: "Your stats" }).getAttribute("href")).toBe("/me");
  });

  it("links to how the Vault works and says on every page that ads never fund the Vault (T289)", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("link", { name: "The Vault" }).getAttribute("href")).toBe("/vault");
    expect(screen.getByText(VAULT_FUNDING_STATEMENT)).toBeTruthy();
  });
});
