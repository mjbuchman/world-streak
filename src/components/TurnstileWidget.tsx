"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type RenderOptions = {
  sitekey: string;
  callback: (token: string) => void;
  "error-callback": () => void;
  "expired-callback": () => void;
  "refresh-expired": "auto";
};

declare global {
  interface Window {
    turnstile?: {
      render(container: HTMLElement, options: RenderOptions): string | undefined;
      reset(widgetId: string): void;
      remove(widgetId: string): void;
    };
  }
}

/** Where the check stands: a token once it has passed. */
export type HumanCheck = { state: "pending" } | { state: "passed"; token: string } | { state: "failed" };

type Props = {
  siteKey: string;
  /** Changes after each refused submit: a token works only once, so the widget needs a new one. */
  resetKey: unknown;
  onChange?: (check: HumanCheck) => void;
};

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/**
 * Cloudflare Turnstile (T52), rendered explicitly into its own container on every mount (T344):
 * the implicit render ran once per page load, so a widget mounted after a client navigation
 * stayed empty. Inside a form it still adds the token as the `cf-turnstile-response` field.
 */
export function TurnstileWidget({ siteKey, resetKey, onChange }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const report = useRef(onChange);
  // Already loaded by an earlier page, the script's onReady still fires, but not before this.
  const [ready, setReady] = useState(() => typeof window !== "undefined" && window.turnstile !== undefined);

  useEffect(() => {
    report.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const api = window.turnstile;
    if (!ready || !api || !container.current) return;
    const id = api.render(container.current, {
      sitekey: siteKey,
      callback: (token) => report.current?.({ state: "passed", token }),
      "error-callback": () => report.current?.({ state: "failed" }),
      "expired-callback": () => report.current?.({ state: "pending" }),
      "refresh-expired": "auto",
    });
    widgetId.current = id;
    return () => {
      widgetId.current = undefined;
      if (id) api.remove(id);
    };
  }, [ready, siteKey]);

  useEffect(() => {
    if (!resetKey || !widgetId.current) return;
    window.turnstile?.reset(widgetId.current);
    report.current?.({ state: "pending" });
  }, [resetKey]);

  return (
    <>
      <Script src={SCRIPT_SRC} strategy="afterInteractive" onReady={() => setReady(true)} onError={() => report.current?.({ state: "failed" })} />
      <div ref={container} data-sitekey={siteKey} data-testid="turnstile" />
    </>
  );
}
