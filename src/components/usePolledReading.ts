"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { METER_POLL_SECONDS } from "@/config/meter";

/**
 * Fetches `url` now and every METER_POLL_SECONDS, but only while the tab is visible (the meter,
 * T48; the Vault panel, T288). A reply that fails `isBody` counts as a failure. `reload` asks again
 * at once. After a failure the last good reading stays; `failed` says the newest request failed.
 */
export function usePolledReading<T>(url: string, isBody: (value: unknown) => value is T): { body: T | null; failed: boolean; reload: () => Promise<void> } {
  const [body, setBody] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  // Only the newest request may update the reading, so a slow older reply cannot overwrite it.
  const latest = useRef(0);
  const active = useRef(true);

  const load = useCallback(async () => {
    const request = ++latest.current;
    const settle = (apply: () => void) => {
      if (active.current && request === latest.current) apply();
    };
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${url} answered ${response.status}`);
      const reading: unknown = await response.json();
      if (!isBody(reading)) throw new Error(`Malformed reply from ${url}`);
      settle(() => {
        setBody(reading);
        setFailed(false);
      });
    } catch {
      settle(() => setFailed(true));
    }
  }, [url, isBody]);

  useEffect(() => {
    active.current = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    const stop = () => {
      clearInterval(timer);
      timer = undefined;
    };
    const start = () => {
      stop();
      void load();
      timer = setInterval(() => void load(), METER_POLL_SECONDS * 1000);
    };
    const onVisibilityChange = () => (document.visibilityState === "visible" ? start() : stop());

    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      active.current = false;
      stop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [load]);

  // `load` is stable for a given url and guard, so effects that depend on `reload` do not re-run every render.
  return { body, failed, reload: load };
}
