// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type ScriptProps = { src: string; onReady?: () => void; onError?: () => void };
const scripts = vi.hoisted(() => [] as ScriptProps[]);
vi.mock("next/script", () => ({
  default: (props: ScriptProps) => {
    scripts.push(props);
    return null;
  },
}));

import { type HumanCheck, TurnstileWidget } from "./TurnstileWidget";

type Options = {
  sitekey: string;
  callback: (token: string) => void;
  "error-callback": () => void;
  "expired-callback": () => void;
};
let rendered: { container: HTMLElement; options: Options }[];
const api = { render: vi.fn(), reset: vi.fn(), remove: vi.fn() };

beforeEach(() => {
  rendered = [];
  api.render.mockImplementation((container: HTMLElement, options: Options) => {
    rendered.push({ container, options });
    return `widget-${rendered.length}`;
  });
});

afterEach(() => {
  cleanup();
  scripts.length = 0;
  vi.resetAllMocks();
  delete window.turnstile;
});

/** Cloudflare's script finishing its load. */
const loadScript = () =>
  act(() => {
    window.turnstile = api;
    scripts.at(-1)!.onReady?.();
  });

describe("TurnstileWidget (T344)", () => {
  it("loads the script for explicit rendering and renders into its own container once it is ready", async () => {
    const onChange = vi.fn<(check: HumanCheck) => void>();
    render(<TurnstileWidget siteKey="site-key" resetKey={undefined} onChange={onChange} />);
    expect(scripts.at(-1)!.src).toBe("https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit");
    expect(api.render).not.toHaveBeenCalled();
    await loadScript();
    expect(rendered).toHaveLength(1);
    expect(rendered[0].container).toBe(screen.getByTestId("turnstile"));
    expect(rendered[0].options.sitekey).toBe("site-key");
    act(() => rendered[0].options.callback("token-1"));
    expect(onChange).toHaveBeenLastCalledWith({ state: "passed", token: "token-1" });
  });

  it("renders again on every mount, removing the old widget, as after a client navigation", async () => {
    const first = render(<TurnstileWidget siteKey="site-key" resetKey={undefined} />);
    await loadScript();
    first.unmount();
    expect(api.remove).toHaveBeenCalledWith("widget-1");
    // The script is already on the page, so the new mount renders straight away.
    render(<TurnstileWidget siteKey="site-key" resetKey={undefined} />);
    expect(rendered).toHaveLength(2);
    expect(rendered[1].container).toBe(screen.getByTestId("turnstile"));
  });

  it("reports a check that fails to load, an error and an expired token", async () => {
    const onChange = vi.fn<(check: HumanCheck) => void>();
    render(<TurnstileWidget siteKey="site-key" resetKey={undefined} onChange={onChange} />);
    act(() => scripts.at(-1)!.onError?.());
    expect(onChange).toHaveBeenLastCalledWith({ state: "failed" });
    await loadScript();
    act(() => rendered[0].options.callback("token-1"));
    act(() => rendered[0].options["expired-callback"]());
    expect(onChange).toHaveBeenLastCalledWith({ state: "pending" });
    act(() => rendered[0].options["error-callback"]());
    expect(onChange).toHaveBeenLastCalledWith({ state: "failed" });
  });

  it("resets its own widget when resetKey changes, since a token works only once", async () => {
    const onChange = vi.fn<(check: HumanCheck) => void>();
    const view = render(<TurnstileWidget siteKey="site-key" resetKey={undefined} onChange={onChange} />);
    await loadScript();
    expect(api.reset).not.toHaveBeenCalled();
    view.rerender(<TurnstileWidget siteKey="site-key" resetKey="refused" onChange={onChange} />);
    expect(api.reset).toHaveBeenCalledWith("widget-1");
    expect(onChange).toHaveBeenLastCalledWith({ state: "pending" });
  });
});
