// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BackButton } from "./BackButton";
import { Button } from "./Button";
import { Confetti } from "./Confetti";
import { LinkButton } from "./LinkButton";
import { PageShell } from "./PageShell";
import { ResultHero } from "./ResultHero";
import { Spinner } from "./Spinner";
import { Surface } from "./Surface";
import { usePrefersReducedMotion } from "./useReducedMotion";

/** Makes `matchMedia("(prefers-reduced-motion: reduce)")` answer `reduced`. */
function stubReducedMotion(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)" ? reduced : false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const css = readFileSync(path.join(import.meta.dirname, "ui.module.css"), "utf8");
/** The declarations of the first rule whose selector list is exactly `selector`. */
const rule = (selector: string) => css.match(new RegExp(`(?:^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "";

describe("the v4 poster look (T315)", () => {
  it("draws the primary button as the red Report for duty slab, and the secondary as a cream outline", () => {
    const primary = rule(".primary,\n.duty");
    for (const declaration of ["var(--fs-color-red)", "var(--fs-color-on-red)", "var(--fs-font-poster)", "uppercase", "var(--fs-shadow-action)"]) {
      expect(primary).toContain(declaration);
    }
    expect(rule(".secondary")).toContain("border: 1px solid var(--fs-color-cream)");
    expect(rule(".secondary")).toContain("background: transparent");
    expect(rule(".button")).toContain("border-radius: 0");
  });

  it("gives panels the dark border and translucent fill, and page titles poster type", () => {
    expect(rule(".surface")).toContain("inset 0 0 0 1px var(--fs-color-border)");
    expect(rule(".surface")).toContain("background: var(--fs-color-panel)");
    expect(rule(".shellTitle")).toContain("var(--fs-font-poster)");
  });
});

describe("Button", () => {
  it("is a real button, primary by default, and passes clicks and attributes through", async () => {
    const onClick = vi.fn();
    render(
      <Button type="submit" onClick={onClick}>
        Start
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Start" });
    expect(button.getAttribute("type")).toBe("submit");
    expect(button.className).toMatch(/primary/);
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("offers a secondary look", () => {
    render(<Button variant="secondary">Back to home</Button>);
    expect(screen.getByRole("button", { name: "Back to home" }).className).toMatch(/secondary/);
  });

  it("while loading: keeps its label (and width), shows a spinner, is busy and cannot be pressed", async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Create account
      </Button>,
    );
    const button = screen.getByRole("button", { name: /Create account/ });
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.querySelector("[data-spinner]")).not.toBeNull();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("keeps keyboard focus while it turns busy, and does not submit its form", async () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const { rerender } = render(
      <form onSubmit={onSubmit}>
        <Button type="submit">Save</Button>
      </form>,
    );
    const button = screen.getByRole("button", { name: "Save" });
    button.focus();
    rerender(
      <form onSubmit={onSubmit}>
        <Button type="submit" loading>
          Save
        </Button>
      </form>,
    );
    expect(document.activeElement).toBe(button);
    await userEvent.click(button);
    await userEvent.keyboard("{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("defaults to type button, so it never submits a form by accident", () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole("button", { name: "Save" }).getAttribute("type")).toBe("button");
  });

  it("can still be plainly disabled", () => {
    render(<Button disabled>Start</Button>);
    expect(screen.getByRole("button", { name: "Start" })).toHaveProperty("disabled", true);
  });

  it("spins its loading ring, or holds it still when the player prefers reduced motion", () => {
    stubReducedMotion(false);
    const { unmount } = render(<Button loading>Save</Button>);
    expect(screen.getByRole("button").querySelector("[data-spinner]")!.getAttribute("data-motion")).toBe("spin");
    unmount();

    stubReducedMotion(true);
    render(<Button loading>Save</Button>);
    expect(screen.getByRole("button").querySelector("[data-spinner]")!.getAttribute("data-motion")).toBe("still");
  });

  it("is not busy and has no spinner when not loading", () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button.getAttribute("aria-busy")).toBeNull();
    expect(button.querySelector("[data-spinner]")).toBeNull();
  });
});

describe("LinkButton", () => {
  it("is a link that looks like a button", () => {
    render(
      <LinkButton href="/play" variant="secondary">
        Play today&apos;s challenge
      </LinkButton>,
    );
    const link = screen.getByRole("link", { name: "Play today's challenge" });
    expect(link.getAttribute("href")).toBe("/play");
    expect(link.className).toMatch(/secondary/);
  });

  it("is primary by default", () => {
    render(<LinkButton href="/play">Play</LinkButton>);
    expect(screen.getByRole("link", { name: "Play" }).className).toMatch(/primary/);
  });
});

describe("BackButton", () => {
  it("is a labelled link, home by default", () => {
    render(<BackButton />);
    expect(screen.getByRole("link", { name: "Back" }).getAttribute("href")).toBe("/");
  });

  it("goes where it is told", () => {
    render(<BackButton href="/practice/stacking" />);
    expect(screen.getByRole("link", { name: "Back" }).getAttribute("href")).toBe("/practice/stacking");
  });
});

describe("Spinner", () => {
  it("announces what is loading to screen readers", () => {
    stubReducedMotion(false);
    render(<Spinner label="Checking your result" />);
    expect(screen.getByRole("status").textContent).toBe("Checking your result");
  });

  it("spins normally, and holds still when the player prefers reduced motion", () => {
    stubReducedMotion(false);
    const { unmount } = render(<Spinner />);
    expect(screen.getByRole("status").querySelector("[data-spinner]")!.getAttribute("data-motion")).toBe("spin");
    unmount();

    stubReducedMotion(true);
    render(<Spinner />);
    expect(screen.getByRole("status").querySelector("[data-spinner]")!.getAttribute("data-motion")).toBe("still");
    expect(screen.getByRole("status").textContent).toBe("Loading");
  });
});

describe("Spinner with a visible label", () => {
  it("shows the label next to the ring, announced once", () => {
    stubReducedMotion(false);
    render(<Spinner label="Checking your result" visibleLabel />);
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("Checking your result");
    expect(status.querySelector(".visually-hidden")).toBeNull();
  });
});

describe("the result in the poster look (T316)", () => {
  it("drops cream and red confetti, from tokens and with no v2 colours", () => {
    expect(rule(".piece")).toContain("background: var(--fs-color-cream);");
    expect(rule(".pieceRed")).toContain("background: var(--fs-color-red);");
    expect(css).not.toMatch(/gradient-mint|pieceTangerine|--fs-color-mint/);
  });

  it("sets the result heading in slab type, and a pass or practice run in cream with a red glow for a pass", () => {
    expect(rule(".resultHeading")).toContain("font-family: var(--fs-font-poster);");
    expect(rule(".resultScore")).toContain("font-family: var(--fs-font-display);");
    expect(rule('.result:is([data-tone="pass"], [data-tone="practice"]) :is(.resultScore, .resultHeading)')).toContain("color: var(--fs-color-cream);");
    expect(rule('.result[data-tone="pass"] :is(.resultScore, .resultHeading)')).toContain("var(--fs-color-red)");
  });

  it("mixes a few red pieces into the burst", () => {
    stubReducedMotion(false);
    const { container } = render(<Confetti />);
    const classes = [...container.firstElementChild!.children].map((piece) => piece.className);
    const red = classes.filter((name) => name.includes("pieceRed"));
    expect(red.length).toBeGreaterThan(0);
    expect(red.length).toBeLessThan(classes.length / 2);
  });
});

describe("Confetti", () => {
  it("drops a burst of falling blocks, hidden from screen readers", () => {
    stubReducedMotion(false);
    const { container } = render(<Confetti />);
    const burst = container.firstElementChild!;
    expect(burst.getAttribute("aria-hidden")).toBe("true");
    expect(burst.children.length).toBeGreaterThanOrEqual(10);
  });

  it("draws nothing when the player prefers reduced motion", () => {
    stubReducedMotion(true);
    const { container } = render(<Confetti />);
    expect(container.firstElementChild).toBeNull();
  });
});

describe("ResultHero", () => {
  it("focuses its heading when it mounts, so the outcome is announced and a held key lands there", () => {
    render(<ResultHero heading="Passed" actions={<button type="button">Back</button>} />);
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Passed" }));
  });

  it("shows the muted note last in the text, before the actions", () => {
    const { container } = render(<ResultHero heading="Result" note="Come back tomorrow." actions={<button type="button">Back</button>} />);
    const note = screen.getByText("Come back tomorrow.");
    expect(note.className).toBeTruthy();
    expect(note.compareDocumentPosition(screen.getByRole("button", { name: "Back" })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(container.querySelectorAll("p").length).toBe(1);
  });

  it("shows the big score first (for the eye only), then the heading, the text and the actions", () => {
    stubReducedMotion(false);
    const { container } = render(
      <ResultHero score={7} heading="You reached row 7" actions={<LinkButton href="/">Back to home</LinkButton>}>
        <p>Practice never counts.</p>
      </ResultHero>,
    );
    const score = container.querySelector("[data-big-score]")!;
    expect(score.textContent).toBe("7");
    expect(score.getAttribute("aria-hidden")).toBe("true");
    const heading = screen.getByRole("heading", { level: 2, name: "You reached row 7" });
    // The human's choice (second play-test): the score above the heading.
    expect(score.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(heading.getAttribute("tabindex")).toBe("-1");
    expect(screen.getByText("Practice never counts.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to home" })).toBeTruthy();
    expect(container.querySelector("[data-confetti]")).toBeNull();
  });

  it("can leave the score out (a refused submission has none)", () => {
    const { container } = render(<ResultHero heading="Counted as not passed" actions={null} />);
    expect(container.querySelector("[data-big-score]")).toBeNull();
  });

  it("can celebrate with confetti", () => {
    stubReducedMotion(false);
    const { container } = render(<ResultHero score={12} heading="Passed" confetti actions={null} />);
    expect(container.querySelector("[data-confetti]")).not.toBeNull();
  });

  it.each([
    // tone, the data-tone the stylesheet colours by
    [undefined, "plain"], // the default is plain: celebration is opt-in
    ["plain", "plain"],
    ["practice", "practice"],
    ["pass", "pass"],
  ] as const)("marks the result with tone %s", (tone, expected) => {
    const { container } = render(<ResultHero score={7} heading="Result" tone={tone} actions={null} />);
    expect(container.querySelector("section")?.dataset.tone).toBe(expected);
    // The score and heading carry no tone classes of their own (so no stray spaces either).
    for (const element of [container.querySelector("[data-big-score]")!, screen.getByRole("heading", { name: "Result" })]) {
      expect(element.className).toBe(element.className.trim());
      expect(element.className.split(" ")).toHaveLength(1);
    }
  });
});

describe("usePrefersReducedMotion", () => {
  function Probe() {
    return <span>{usePrefersReducedMotion() ? "reduced" : "full"}</span>;
  }

  it("follows the media query, and assumes full motion where it cannot ask", () => {
    stubReducedMotion(true);
    const { unmount } = render(<Probe />);
    expect(screen.getByText("reduced")).toBeTruthy();
    unmount();

    vi.stubGlobal("matchMedia", undefined);
    render(<Probe />);
    expect(screen.getByText("full")).toBeTruthy();
  });

  it("updates when the setting changes, and stops listening on unmount", () => {
    let matches = false;
    let listener: (() => void) | undefined;
    const removeEventListener = vi.fn();
    vi.stubGlobal("matchMedia", () => ({
      get matches() {
        return matches;
      },
      addEventListener: (_: string, fn: () => void) => (listener = fn),
      removeEventListener,
    }));
    const { unmount } = render(<Probe />);
    expect(screen.getByText("full")).toBeTruthy();
    matches = true;
    act(() => listener!());
    expect(screen.getByText("reduced")).toBeTruthy();
    unmount();
    expect(removeEventListener).toHaveBeenCalledWith("change", listener);
  });

  it("renders full motion on the server, so hydration never mismatches", async () => {
    stubReducedMotion(true);
    const { renderToString } = await import("react-dom/server");
    expect(renderToString(<Probe />)).toContain("full");
  });
});

describe("Surface", () => {
  it("wraps its content, as a div or a section", () => {
    const { container, unmount } = render(<Surface>Inside</Surface>);
    expect(container.firstElementChild!.tagName).toBe("DIV");
    expect(screen.getByText("Inside")).toBeTruthy();
    unmount();
    render(
      <Surface as="section" aria-label="Today's challenge">
        Card
      </Surface>,
    );
    expect(screen.getByRole("region", { name: "Today's challenge" })).toBeTruthy();
  });

  it("has a highlighted tone for the featured item", () => {
    const { container } = render(<Surface tone="highlight">Featured</Surface>);
    expect(container.firstElementChild!.className).toMatch(/highlight/);
    cleanup();
    const plain = render(<Surface>Plain</Surface>);
    expect(plain.container.firstElementChild!.className).not.toMatch(/highlight/);
  });
});

describe("PageShell", () => {
  it("is the page's main landmark, with an optional title and back button", () => {
    const { unmount } = render(
      <PageShell title="Practice" backHref="/">
        <p>Body</p>
      </PageShell>,
    );
    const main = screen.getByRole("main");
    expect(main.querySelector("h1")!.textContent).toBe("Practice");
    expect(screen.getByRole("link", { name: "Back" }).getAttribute("href")).toBe("/");
    expect(screen.getByText("Body")).toBeTruthy();
    unmount();

    render(<PageShell>Home</PageShell>);
    expect(screen.getByRole("main").querySelector("h1")).toBeNull();
    expect(screen.queryByRole("link", { name: "Back" })).toBeNull();
  });
});
