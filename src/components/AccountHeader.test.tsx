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
vi.mock("./HomeCountdown", () => ({ HomeCountdown: () => <p data-testid="countdown" /> }));

import { AccountHeader } from "./AccountHeader";

describe("AccountHeader", () => {
  it("is a named banner whose wordmark, after the red keyhole, links home (T310)", () => {
    const html = renderToStaticMarkup(<AccountHeader />);
    expect(html).toMatch(/^<header [^>]*aria-label="Cynic&#x27;s World Streak"/);
    const home = /<a ([^>]*)>(.*?)<\/a>/.exec(html)!;
    expect(home[1]).toContain('href="/"');
    // The keyhole is decorative, so the link's name is the game name as written (capitals by CSS).
    const keyhole = /^<svg ([^>]*)>.*<\/svg>Cynic&#x27;s World Streak$/.exec(home[2])!;
    expect(keyhole[1]).toContain('aria-hidden="true"');
    expect(keyhole[1]).toContain('fill="var(--fs-color-red)"');
  });

  it("puts the home page's countdown before the account state on the right", () => {
    const html = renderToStaticMarkup(<AccountHeader />);
    expect(html.indexOf('data-testid="countdown"')).toBeGreaterThan(html.indexOf("</a>"));
    expect(html.indexOf('data-testid="countdown"')).toBeLessThan(html.indexOf('data-testid="account"'));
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
