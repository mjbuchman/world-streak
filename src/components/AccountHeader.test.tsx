import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// The header must not read the session on the server: that would make every page dynamic (T130).
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: () => {
    throw new Error("the header must not read cookies");
  },
}));
const flags = vi.hoisted(() => ({ accounts: false }));
vi.mock("@/config/accounts", () => ({
  get ACCOUNTS_ENABLED() {
    return flags.accounts;
  },
}));
vi.mock("./AccountStatus", () => ({
  AccountStatus: ({ signInLink }: { signInLink?: boolean }) => <span data-testid="account" data-sign-in-link={String(signInLink)} />,
}));

import { AccountHeader } from "./AccountHeader";

describe("AccountHeader", () => {
  it("links the game name home, as a wordmark with the last word picked out", () => {
    const html = renderToStaticMarkup(<AccountHeader />);
    const home = /<a ([^>]*)>/.exec(html)![1];
    expect(home).toContain('href="/"');
    expect(home).toContain('aria-label="Cynic&#x27;s World Streak"');
    // The possessive keeps its space; the rest runs together, as in the v2 wordmark.
    expect(html).toMatch(/cynic&#x27;s world<span class="[^"]*">streak<\/span>/);
  });

  it("leaves the account state to the browser island", () => {
    expect(renderToStaticMarkup(<AccountHeader />)).toContain('data-testid="account"');
  });

  it("offers no sign-in link while player accounts are hidden (T300)", () => {
    expect(renderToStaticMarkup(<AccountHeader />)).toContain('data-sign-in-link="false"');
  });

  it("offers the sign-in link again when player accounts are turned on", () => {
    flags.accounts = true;
    try {
      expect(renderToStaticMarkup(<AccountHeader />)).toContain('data-sign-in-link="true"');
    } finally {
      flags.accounts = false;
    }
  });
});
