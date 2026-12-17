import { describe, expect, it, vi } from "vitest";

// Only the metadata is read; nothing here renders the pages.
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));

import { metadata as completeProfile } from "./complete-profile/page";
import { metadata as signIn } from "./signin/page";
import { metadata as signUp } from "./signup/page";

describe("the hidden player account pages (T300)", () => {
  it.each([
    ["/signin", signIn],
    ["/signup", signUp],
    ["/complete-profile", completeProfile],
  ])("%s asks search engines not to index it", (_path, metadata) => {
    expect(metadata.robots).toEqual({ index: false });
  });
});
