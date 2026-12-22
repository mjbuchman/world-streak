"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { gameDateAt } from "@/lib/gameDay";
import { isMeterBody, type MeterBody } from "@/lib/meter";
import { buildShareText, type ShareGame } from "@/lib/share";
import styles from "./ShareCard.module.css";

type ShareCardProps = {
  passed: boolean;
  games: ShareGame[];
  /** The link in the text; by default NEXT_PUBLIC_SITE_URL, else this page's origin. */
  siteUrl?: string;
  /** For tests: the time the card falls back to for today's date when the meter cannot be read. */
  now?: Date;
};

async function readOnce<T>(url: string, isBody: (value: unknown) => value is T): Promise<T | null> {
  try {
    const response = await fetch(url);
    const body: unknown = response.ok ? await response.json() : null;
    return isBody(body) ? body : null;
  } catch {
    return null;
  }
}

type Reading = { meter: MeterBody | null; loaded: boolean };

/** Today's meter, once; null if it cannot be read (the card still works without it). */
function useMeterOnce(): Reading {
  const [state, setState] = useState<Reading>({ meter: null, loaded: false });
  useEffect(() => {
    let active = true;
    void readOnce("/api/meter", isMeterBody).then((meter) => {
      if (active) setState({ meter, loaded: true });
    });
    return () => {
      active = false;
    };
  }, []);
  return state;
}

/**
 * The spoiler-free card under today's result (T32): the outcome, the world streak and how the
 * world is doing, never the score. Share uses the device's share sheet, else copies the text; the
 * page shows only the button (M3 play-test), and the text only when copying failed. The button is
 * the page's loudest (T342): the red slab, busy until the meter read settles so nothing jumps.
 */
export function ShareCard({ passed, games, siteUrl, now }: ShareCardProps) {
  const { meter, loaded } = useMeterOnce();
  const [status, setStatus] = useState<string | null>(null);
  // The text stays off the page (the share sheet shows it) unless it has to be copied by hand.
  const [showText, setShowText] = useState(false);

  // Built on demand: `window` is only read in the browser, after the meter read settled.
  const shareText = () =>
    buildShareText({
      passed,
      games,
      gameDate: meter?.gameDate ?? gameDateAt(now ?? new Date()),
      streak: meter?.streak.current ?? null,
      meter,
      siteUrl: siteUrl ?? (process.env.NEXT_PUBLIC_SITE_URL || window.location.origin),
    });

  async function share() {
    const text = shareText();
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ text });
        return;
      } catch (error) {
        // Closing the share sheet is not an error worth showing; any other failure falls back to copying.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied");
    } catch {
      setStatus("Could not copy. Select the text below and copy it.");
      setShowText(true);
    }
  }

  return (
    <section aria-label="Share your day" className={styles.card}>
      <h2 className={styles.heading}>Tell the others.</h2>
      <Button variant="duty" loading={!loaded} onClick={share}>
        Share
      </Button>
      {status && (
        <p role="status" className={styles.status}>
          {status}
        </p>
      )}
      {showText && <pre className={styles.text}>{shareText()}</pre>}
    </section>
  );
}
