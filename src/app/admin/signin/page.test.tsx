import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  isAdmin: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
}));
vi.mock("@/lib/admin", () => ({ isAdmin: m.isAdmin }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => ({}) }));
vi.mock("next/navigation", () => ({ redirect: m.redirect }));
vi.mock("@/app/auth/actions", () => ({ adminSignInAction: "adminSignInAction" }));
// The client components pull in Supabase and server actions and are tested on their own.
vi.mock("@/app/signin/SignInForm", () => ({
  SignInForm: ({ action }: { action: string }) => <form data-action={action} />,
}));
vi.mock("@/components/GoogleSignInButton", () => ({
  GoogleSignInButton: ({ forAdmin }: { forAdmin?: boolean }) => <button data-for-admin={String(forAdmin)}>Continue with Google</button>,
}));

import AdminSignInPage, { metadata } from "./page";

async function render(searchParams: Record<string, string> = {}) {
  return renderToStaticMarkup(await AdminSignInPage({ searchParams: Promise.resolve(searchParams) }));
}

beforeEach(() => {
  vi.clearAllMocks();
  m.isAdmin.mockResolvedValue(false);
});

describe("AdminSignInPage (T299)", () => {
  it("offers Google and email sign-in, both finishing as an admin sign-in", async () => {
    const html = await render();
    expect(html).toContain('data-for-admin="true"');
    expect(html).toContain('data-action="adminSignInAction"');
  });

  it("is kept out of search engines and links to no player pages", async () => {
    expect(metadata.robots).toEqual({ index: false });
    const html = await render();
    expect(html).not.toContain('href="/signup"');
    expect(html).not.toContain('href="/signin"');
  });

  it("sends a signed-in admin straight to the admin page", async () => {
    m.isAdmin.mockResolvedValueOnce(true);
    await expect(render()).rejects.toThrow(/^NEXT_REDIRECT \/admin$/);
  });

  it("still shows the form when the admin check fails", async () => {
    m.isAdmin.mockRejectedValueOnce(new Error("down"));
    expect(await render()).toContain('data-action="adminSignInAction"');
  });

  it("explains a refused or failed Google sign-in", async () => {
    expect(await render({ error: "refused" })).toContain("This sign-in is for admins only.");
    expect(await render({ error: "oauth" })).toContain("Google sign-in didn&#x27;t complete. Please try again.");
    expect(await render({ error: "other" })).not.toContain('role="alert"');
  });
});
