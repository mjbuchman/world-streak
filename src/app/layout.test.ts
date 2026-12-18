import { afterEach, describe, expect, it, vi } from "vitest";

// The header reads the Supabase session and is tested on its own.
vi.mock("@/components/AccountHeader", () => ({ AccountHeader: () => null }));

// next/font only works inside the Next.js compiler, so stand each font in with its own class
// name, recording the CSS variable it was asked for.
const fontCalls = vi.hoisted(() => [] as { family: string; variable: string }[]);
vi.mock("next/font/google", () => {
  const font = (family: string) => (options: { variable: string }) => {
    fontCalls.push({ family, variable: options.variable });
    return { variable: `${family}-class` };
  };
  return { Alfa_Slab_One: font("alfa-slab"), Big_Shoulders: font("big-shoulders"), Work_Sans: font("work-sans") };
});

afterEach(() => {
  vi.doUnmock("@/config/game");
  vi.resetModules();
});

describe("root layout fonts", () => {
  it("loads Alfa Slab One for posters, Big Shoulders for display and Work Sans for body, all on <html>", async () => {
    vi.resetModules();
    fontCalls.length = 0;
    const { default: RootLayout } = await import("./layout");
    expect(fontCalls).toEqual([
      { family: "alfa-slab", variable: "--fs-typeface-poster" },
      { family: "big-shoulders", variable: "--fs-typeface-display" },
      { family: "work-sans", variable: "--fs-typeface-body" },
    ]);
    const html = RootLayout({ children: null } as never) as { props: { className: string } };
    expect(html.props.className.split(" ").sort()).toEqual(["alfa-slab-class", "big-shoulders-class", "work-sans-class"]);
  });
});

describe("root layout metadata", () => {
  it("uses GAME_NAME as the page title, and after each page's own part", async () => {
    const { GAME_NAME } = await import("@/config/game");
    const { metadata } = await import("./layout");
    expect(GAME_NAME).toBe("Cynic's World Streak");
    expect(metadata.title).toEqual({ default: "Cynic's World Streak", template: "%s | Cynic's World Streak" });
  });

  it("follows the constants when the name or pitch changes", async () => {
    vi.resetModules();
    vi.doMock("@/config/game", () => ({ GAME_NAME: "Renamed Game", GAME_PITCH: "A new pitch." }));
    const { metadata } = await import("./layout");
    expect(metadata.title).toEqual({ default: "Renamed Game", template: "%s | Renamed Game" });
    expect(metadata.description).toBe("A new pitch.");
  });
});
