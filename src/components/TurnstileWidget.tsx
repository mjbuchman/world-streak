"use client";

import Script from "next/script";
import { useEffect } from "react";

declare global {
  interface Window {
    turnstile?: { reset(): void };
  }
}

type Props = {
  siteKey: string;
  /** Changes after each refused submit: a token works only once, so the widget needs a new one. */
  resetKey: unknown;
};

/** Cloudflare Turnstile (T52). Inside a form it adds the token as the `cf-turnstile-response` field. */
export function TurnstileWidget({ siteKey, resetKey }: Props) {
  useEffect(() => {
    if (resetKey) window.turnstile?.reset();
  }, [resetKey]);

  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" />
      <div className="cf-turnstile" data-sitekey={siteKey} data-testid="turnstile" />
    </>
  );
}
