// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Meter } from "./Meter";

// The setting is 0 (shown until the deadline, T103); the hidden-window tests switch hours on.
const config = vi.hoisted(() => ({ hideHours: 0 }));
vi.mock("@/config/meter", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/config/meter")>()),
  get METER_HIDE_HOURS() {
    return config.hideHours;
  },
}));

const closesAt = "2026-11-09T00:00:00.000Z";
const open = (over: Record<string, unknown> = {}) => ({
  gameDate: "2026-11-08",
  status: "open",
  passRate: 0.72,
  completed: 1234,
  threshold: 0.6,
  closesAt,
  streak: { current: 4, best: 9 },
  ...over,
});
const hidden = { gameDate: "2026-11-08", status: "hidden", threshold: 0.6, closesAt, streak: { current: 4, best: 9 } };

let fetchSpy: ReturnType<typeof vi.fn<typeof fetch>>;
let visibility: DocumentVisibilityState = "visible";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
/** The meter's reading as screen readers get it. */
const reading = () => screen.getByRole("meter").getAttribute("aria-valuetext");

/** Advances fake time and lets the resulting fetches and renders settle. */
const advance = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const flush = () => advance(0);

function setVisibility(state: DocumentVisibilityState) {
  visibility = state;
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
}

beforeEach(() => {
  config.hideHours = 0;
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-08T18:00:00Z"));
  visibility = "visible";
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visibility });
  fetchSpy = vi.fn<typeof fetch>(async () => json(open()));
  vi.stubGlobal("fetch", fetchSpy);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** The paragraph whose whole text is `text`, even when part of it is in its own element. */
const paragraph = (text: string) => screen.getByText((_, element) => element?.tagName === "P" && element.textContent === text);
/** Where a mark sits on the bar: its left edge and how far it is pulled back over itself. */
const placed = (container: HTMLElement, mark: string) => {
  const style = container.querySelector<HTMLElement>(`[data-meter-${mark}]`)?.style;
  return style && { left: style.left, transform: style.transform };
};

describe("Meter", () => {
  it("shows the poster panel: the pass rate, the gap to the line, the bar and the counts (T312)", async () => {
    const { container } = render(<Meter />);
    await flush();

    const meter = screen.getByRole("meter", { name: "Today's pass rate" });
    expect(meter.getAttribute("aria-valuenow")).toBe("72");
    expect(meter.getAttribute("aria-valuemin")).toBe("0");
    expect(meter.getAttribute("aria-valuemax")).toBe("100");
    expect(meter.getAttribute("aria-valuetext")).toBe("72% passing · 60% needed · 1,234 players finished");
    expect(screen.getByText("72%")).toBeTruthy();
    expect(paragraph("12 points above the line. For now.")).toBeTruthy();
    expect(screen.getByText("12 points").tagName).toBe("STRONG");
    expect(screen.getByText("60% needed")).toBeTruthy();
    expect(screen.getByText("1,234 players finished")).toBeTruthy();
    expect(screen.getByText("The world is passing")).toBeTruthy();
    expect(screen.getByRole("img", { name: "Pass rate 72%, line at 60%" })).toBeTruthy();
    expect(container.querySelector<HTMLElement>("[data-meter-fill]")?.style.width).toBe("72%");
    expect(screen.getByText("60% · THE LINE")).toBeTruthy();
    for (const mark of container.querySelectorAll("[data-meter-fill], [data-meter-marker], [data-meter-line]")) {
      expect(mark.getAttribute("aria-hidden")).toBe("true");
    }
    expect(screen.getByRole("region", { name: "Today's meter" }).dataset.state).toBe("above");
    // The countdown lives in the page header (HomeCountdown), and the old gauge is gone.
    expect(screen.queryByRole("timer")).toBeNull();
    expect(container.querySelector("svg")).toBeNull();
    expect(fetchSpy).toHaveBeenCalledWith("/api/meter");
  });

  it.each([
    [0.78, 0.6],
    [0.55, 0.6],
    [0.6, 0.6],
    [0.6, 0.7],
    [1, 0.6],
    [0, 0.6],
  ])("at %d passing with %d needed, puts the marker and the line at their percentages, kept inside the bar", async (passRate, threshold) => {
    fetchSpy.mockResolvedValue(json(open({ passRate, threshold })));
    const { container } = render(<Meter />);
    await flush();
    const [rate, line] = [Math.round(passRate * 100), Math.round(threshold * 100)];
    // The style reads back "-0%" as "0%".
    const at = (n: number) => ({ left: `${n}%`, transform: `translateX(${n === 0 ? "" : "-"}${n}%)` });
    expect(placed(container, "marker")).toEqual(at(rate));
    expect(placed(container, "line")).toEqual(at(line));
    expect(placed(container, "scale-line")).toEqual(at(line));
    expect(screen.getByText(`${line}% · THE LINE`)).toBeTruthy();
    expect(screen.getByRole("img", { name: `Pass rate ${rate}%, line at ${line}%` })).toBeTruthy();
  });

  it.each([
    [0.5, 0.6, "10 points below the line.", "below"],
    [0.61, 0.6, "1 point above the line. For now.", "above"],
    [0.59, 0.6, "1 point below the line.", "below"],
    [0.6, 0.6, "Right on the line. For now.", "above"],
    // Compared as shown: 60.4% rounds to the 60% on screen, so it is on the line.
    [0.604, 0.6, "Right on the line. For now.", "above"],
    // Also 60% on screen, but the day would break: never "on the line" while below it.
    [0.596, 0.6, "Just below the line.", "below"],
  ])("at %d passing with %d needed, says \"%s\" in the %s colours", async (passRate, threshold, verdict, state) => {
    fetchSpy.mockResolvedValue(json(open({ passRate, threshold })));
    render(<Meter />);
    await flush();
    expect(paragraph(verdict)).toBeTruthy();
    expect(screen.getByRole("region", { name: "Today's meter" }).dataset.state).toBe(state);
  });

  it("keeps showing the live meter right up to the deadline with the setting at 0", async () => {
    vi.setSystemTime(new Date("2026-11-08T23:59:57Z"));
    render(<Meter />);
    await flush();
    await advance(2_000);
    expect(screen.getByRole("meter")).toBeTruthy();
    expect(screen.queryByText(/hidden/)).toBeNull();
  });

  it("with the setting at 0, shows no hidden message at the deadline while the next day loads", async () => {
    vi.setSystemTime(new Date("2026-11-08T23:59:59Z"));
    fetchSpy.mockResolvedValueOnce(json(open()));
    fetchSpy.mockImplementationOnce(() => new Promise(() => undefined));
    render(<Meter />);
    await flush();
    await advance(1_000);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("meter")).toBeTruthy();
    expect(screen.queryByText(/hidden/)).toBeNull();
  });

  it("shows the hidden message, with the hours from config, when the endpoint says hidden", async () => {
    config.hideHours = 3;
    fetchSpy.mockResolvedValue(json(hidden));
    render(<Meter />);
    await flush();
    expect(screen.getByText("The meter is hidden for the final 3 hours. The result is revealed at the deadline.")).toBeTruthy();
    expect(screen.queryByRole("meter")).toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
    // Nothing gives the reading away: no numbers but the hours.
    expect(screen.getByRole("region", { name: "Today's meter" }).textContent).not.toMatch(/%|\bline\b|\d+ points?/i);
  });

  it("hides by its own clock at the window, even before a reply says so", async () => {
    // A cached open reading may still arrive just after 21:00; the meter must not show it.
    config.hideHours = 3;
    vi.setSystemTime(new Date("2026-11-08T20:59:59Z"));
    render(<Meter />);
    await flush();
    expect(screen.getByRole("meter")).toBeTruthy();
    await advance(1_000);
    expect(screen.queryByRole("meter")).toBeNull();
    expect(screen.getByText(/The meter is hidden for the final 3 hours/)).toBeTruthy();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("says no one has finished yet, with the threshold, before anyone's day is decided", async () => {
    fetchSpy.mockResolvedValue(json(open({ passRate: null, completed: 0 })));
    const { container } = render(<Meter />);
    await flush();
    expect(screen.getByText("No one has finished yet")).toBeTruthy();
    expect(screen.getByText("60% needed")).toBeTruthy();
    expect(screen.queryByText(/the line/)).toBeNull();
    expect(screen.queryByText(/finished$/)).toBeNull();
    // Screen readers get the same words, threshold included.
    expect(screen.getByRole("meter").getAttribute("aria-valuetext")).toBe("No one has finished yet · 60% needed");
    expect(screen.getByRole("img", { name: "No one has finished yet, line at 60%" })).toBeTruthy();
    expect(container.querySelector("[data-meter-fill]")).toBeNull();
    expect(container.querySelector("[data-meter-marker]")).toBeNull();
    expect(placed(container, "line")?.left).toBe("60%");
    expect(screen.getByRole("region", { name: "Today's meter" }).dataset.state).toBe("none");
  });

  it("shows no line, needed count or verdict before today's game day exists", async () => {
    fetchSpy.mockResolvedValue(json(open({ passRate: 0.7, completed: 3, threshold: null })));
    const { container } = render(<Meter />);
    await flush();
    expect(screen.getByText("70%")).toBeTruthy();
    expect(container.querySelector("[data-meter-line]")).toBeNull();
    expect(container.querySelector("[data-meter-scale-line]")).toBeNull();
    expect(placed(container, "marker")?.left).toBe("70%");
    expect(screen.getByRole("img", { name: "Pass rate 70%" })).toBeTruthy();
    expect(screen.queryByText(/needed|the line/i)).toBeNull();
    expect(screen.getByRole("meter").getAttribute("aria-valuetext")).toBe("70% passing · 3 players finished");
    expect(screen.getByRole("region", { name: "Today's meter" }).dataset.state).toBe("none");
  });

  it("says 1 player finished, not 1 players", async () => {
    fetchSpy.mockResolvedValue(json(open({ passRate: 1, completed: 1 })));
    render(<Meter />);
    await flush();
    expect(screen.getByText("1 player finished")).toBeTruthy();
    expect(screen.getByRole("meter").getAttribute("aria-valuetext")).toBe("100% passing · 60% needed · 1 player finished");
  });

  it("slides the fill and marks with the slow motion token, which reduced motion sets to 0 (tokens.css)", () => {
    const css = readFileSync(path.join(import.meta.dirname, "Meter.module.css"), "utf8");
    expect(css).toMatch(/transition: width var\(--fs-duration-slow\) var\(--fs-ease-out\)/);
    expect(css).toMatch(/transition: left var\(--fs-duration-slow\) var\(--fs-ease-out\)/);
  });

  it("draws the poster bar: hatched red zone, cream fill, white marker, red line, light red for small red text", () => {
    const css = readFileSync(path.join(import.meta.dirname, "Meter.module.css"), "utf8");
    expect(css).toMatch(/\.zone \{\s*background: var\(--fs-meter-hatch\);/);
    expect(css).toMatch(/\.fill \{[^}]*background: var\(--fs-meter-fill\);/);
    expect(css).toMatch(/\.marker \{[^}]*background: var\(--fs-meter-marker\);/);
    expect(css).toMatch(/\.line \{[^}]*background: var\(--fs-color-red\);/);
    expect(css).toMatch(/\.scaleLine \{\s*color: var\(--fs-color-red-light\);/);
    expect(css).toMatch(/\.points \{\s*color: var\(--fs-color-red-light\);/);
  });

  it("moves the fill and the marker to each new reading", async () => {
    const { container } = render(<Meter />);
    await flush();
    fetchSpy.mockResolvedValue(json(open({ passRate: 0.41 })));
    await advance(60_000);
    expect(container.querySelector<HTMLElement>("[data-meter-fill]")?.style.width).toBe("41%");
    expect(placed(container, "marker")?.left).toBe("41%");
  });

  it("polls every 60 s only while the tab is visible, and fetches at once when it comes back", async () => {
    render(<Meter />);
    await flush();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    await advance(60_000);
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    setVisibility("hidden");
    await advance(180_000);
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    setVisibility("visible");
    await flush();
    expect(fetchSpy).toHaveBeenCalledTimes(3);
    await advance(60_000);
    expect(fetchSpy).toHaveBeenCalledTimes(4);
  });

  it("waits for the tab to become visible before its first fetch", async () => {
    visibility = "hidden";
    render(<Meter />);
    await advance(120_000);
    expect(fetchSpy).not.toHaveBeenCalled();
    setVisibility("visible");
    await flush();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("shows the latest reading after each poll", async () => {
    render(<Meter />);
    await flush();
    fetchSpy.mockResolvedValue(json(open({ passRate: 0.5, completed: 2000 })));
    await advance(60_000);
    expect(reading()).toBe("50% passing · 60% needed · 2,000 players finished");
  });

  it("says the meter is unavailable when the first fetch fails, and keeps the last reading after that", async () => {
    fetchSpy.mockRejectedValueOnce(new Error("offline"));
    render(<Meter />);
    await flush();
    expect(screen.getByText("The meter is unavailable right now.")).toBeTruthy();

    await advance(60_000);
    expect(reading()).toBe("72% passing · 60% needed · 1,234 players finished");
    fetchSpy.mockResolvedValueOnce(json({ error: "server-error" }, 500));
    await advance(60_000);
    expect(reading()).toBe("72% passing · 60% needed · 1,234 players finished");
  });

  it("stops polling when it unmounts, and ignores the tab coming back afterwards", async () => {
    const { unmount } = render(<Meter />);
    await flush();
    unmount();
    await advance(180_000);
    setVisibility("hidden");
    setVisibility("visible");
    await flush();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("says the meter is unavailable when the first reply is an error or malformed", async () => {
    fetchSpy.mockResolvedValueOnce(json({ error: "server-error" }, 500));
    render(<Meter />);
    await flush();
    expect(screen.getByText("The meter is unavailable right now.")).toBeTruthy();
    cleanup();

    const malformedReplies = [
      { status: "open" },
      { status: "closed", closesAt, threshold: 0.6 },
      open({ closesAt: "soon" }),
      open({ completed: "many" }),
      open({ completed: -1 }),
      open({ completed: 1.5 }),
      open({ threshold: "x" }),
      open({ passRate: "x" }),
      null,
    ];
    for (const malformed of malformedReplies) {
      fetchSpy.mockResolvedValueOnce(json(malformed));
      render(<Meter />);
      await flush();
      expect(screen.getByText("The meter is unavailable right now.")).toBeTruthy();
      expect(screen.queryByText(/NaN/)).toBeNull();
      cleanup();
    }
  });

  it("never lets a slow older reply overwrite a newer one", async () => {
    let answerFirst: (response: Response) => void = () => undefined;
    fetchSpy.mockImplementationOnce(() => new Promise((resolve) => (answerFirst = resolve)));
    fetchSpy.mockResolvedValueOnce(json(open({ passRate: 0.5, completed: 2000 })));
    render(<Meter />);
    await flush();
    // The tab is hidden and shown again before the first reply arrives: a second request goes out.
    setVisibility("hidden");
    setVisibility("visible");
    await flush();
    expect(reading()).toBe("50% passing · 60% needed · 2,000 players finished");

    await act(async () => answerFirst(json(open())));
    expect(reading()).toBe("50% passing · 60% needed · 2,000 players finished");
  });

  it("asks for the next day's reading at the deadline", async () => {
    vi.setSystemTime(new Date("2026-11-08T23:59:59Z"));
    fetchSpy.mockResolvedValueOnce(json(open()));
    fetchSpy.mockResolvedValueOnce(json(open({ gameDate: "2026-11-09", closesAt: "2026-11-10T00:00:00.000Z", passRate: null, completed: 0 })));
    render(<Meter />);
    await flush();
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    await advance(1_000);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(reading()).toBe("No one has finished yet · 60% needed");
  });

  it("reloads once at the deadline while a cached reply still says the past deadline, then polls as usual", async () => {
    // Just after midnight, a CDN may keep answering yesterday's hidden reading for up to a minute.
    vi.setSystemTime(new Date("2026-11-09T00:00:05Z"));
    fetchSpy.mockResolvedValue(json(hidden));
    render(<Meter />);
    await flush();
    // The first load plus exactly one deadline reload, however many seconds tick by.
    await advance(5_000);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    await advance(50_000);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    await advance(5_000);
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });

  it("leaves the deadline reload to the tab coming back when the tab is hidden", async () => {
    vi.setSystemTime(new Date("2026-11-08T23:59:59Z"));
    fetchSpy.mockResolvedValue(json(hidden));
    render(<Meter />);
    await flush();
    setVisibility("hidden");
    await advance(10_000);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    setVisibility("visible");
    await flush();
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});

describe("Meter hidden window from config", () => {
  it("names the hours from METER_HIDE_HOURS and hides at that point", async () => {
    config.hideHours = 2;
    // 21:30 is inside a 3-hour window but outside a 2-hour one.
    vi.setSystemTime(new Date("2026-11-08T21:30:00Z"));
    render(<Meter />);
    await flush();
    expect(screen.getByRole("meter")).toBeTruthy();

    fetchSpy.mockResolvedValue(json(hidden));
    await advance(60_000);
    expect(screen.getByText("The meter is hidden for the final 2 hours. The result is revealed at the deadline.")).toBeTruthy();
  });

  it("with the setting at 0, a stale hidden reply names no hours", async () => {
    fetchSpy.mockResolvedValue(json(hidden));
    render(<Meter />);
    await flush();
    expect(screen.getByText("The meter is hidden until the deadline, when the result is revealed.")).toBeTruthy();
  });

  it("says the final hour, not the final 1 hours", async () => {
    config.hideHours = 1;
    fetchSpy.mockResolvedValue(json(hidden));
    render(<Meter />);
    await flush();
    expect(screen.getByText("The meter is hidden for the final hour. The result is revealed at the deadline.")).toBeTruthy();
  });
});
