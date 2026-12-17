import { test as base } from "@playwright/test";
import { deletePlayerOf } from "./player";
import { deleteUsersByEmail } from "./supabase";

type Accounts = {
  /** A fresh email address; any account created with it is deleted after the test. */
  uniqueEmail(): string;
};

/**
 * A made-up caller address. The app rate-limits sign-ups and sign-ins per x-forwarded-for
 * address (T266), so each test acts as its own caller, as real players do.
 */
export function uniqueClientIp(): string {
  const part = () => Math.floor(Math.random() * 256);
  return `10.${part()}.${part()}.${part()}`;
}

/**
 * Playwright `test` with an `accounts` fixture. Its teardown runs after every test, including
 * failed ones, so test accounts never pile up in the local database.
 */
export const test = base.extend<{ accounts: Accounts }>({
  context: async ({ context }, provide) => {
    await context.setExtraHTTPHeaders({ "x-forwarded-for": uniqueClientIp() });
    await provide(context);
    // Every browser plays as its own anonymous player (T293); it goes with the test.
    await deletePlayerOf(context);
  },
  // The second parameter is Playwright's "use"; named "provide" so the React hooks lint rule
  // does not mistake it for a React hook.
  accounts: async ({}, provide) => {
    const emails: string[] = [];
    await provide({
      uniqueEmail() {
        const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
        emails.push(email);
        return email;
      },
    });
    await deleteUsersByEmail(emails);
  },
});

export { expect } from "@playwright/test";
