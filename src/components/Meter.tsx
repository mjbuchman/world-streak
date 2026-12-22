"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { METER_HIDE_HOURS } from "@/config/meter";
import { isMeterBody, meterHiddenFrom, meterHiddenMessage, type MeterBody } from "@/lib/meter";
import styles from "./Meter.module.css";
import { useNow } from "./useNow";
import { usePolledReading } from "./usePolledReading";

const UNAVAILABLE = "The meter is unavailable right now.";
const EYEBROW = "The world is passing";

const percent = (fraction: number) => Math.round(fraction * 100);

type OpenBody = Extract<MeterBody, { status: "open" }>;

const NO_ONE_FINISHED = "No one has finished yet";
const finishedCount = (players: number) => `${players.toLocaleString("en-US")} ${players === 1 ? "player" : "players"} finished`;

/** "72% passing · 60% needed · 1,234 players finished", leaving out whatever is not known yet. */
function label(body: OpenBody): string {
  const parts = [body.passRate === null ? NO_ONE_FINISHED : `${percent(body.passRate)}% passing`];
  if (body.threshold !== null) parts.push(`${percent(body.threshold)}% needed`);
  if (body.completed > 0) parts.push(finishedCount(body.completed));
  return parts.join(" · ");
}

/**
 * Where today stands against the line: the colours follow the real comparison (the one the close
 * makes), the words the rounded numbers on screen, so it never says "on the line" while below it.
 */
function standing(passRate: number, threshold: number): { state: "above" | "below"; verdict: ReactNode } {
  const state = passRate >= threshold ? "above" : "below";
  const gap = Math.abs(percent(passRate) - percent(threshold));
  if (gap === 0) return { state, verdict: state === "above" ? "Right on the line. For now." : "Just below the line." };
  const points = <strong className={styles.points}>{`${gap} ${gap === 1 ? "point" : "points"}`}</strong>;
  return { state, verdict: <>{points} {state === "above" ? "above the line. For now." : "below the line."}</> };
}

/** "Pass rate 78%, line at 60%" for the bar, which is otherwise a picture. */
function barLabel(body: OpenBody): string {
  const parts = [body.passRate === null ? NO_ONE_FINISHED : `Pass rate ${percent(body.passRate)}%`];
  if (body.threshold !== null) parts.push(`line at ${percent(body.threshold)}%`);
  return parts.join(", ");
}

/**
 * Places a mark at `at` percent along the bar. The mark is also moved back by the same share of its
 * own width, so at 0% and 100% it stays inside the bar's ends.
 */
const along = (at: number) => ({ left: `${at}%`, transform: `translateX(-${at}%)` });

/** The poster bar: the red hatched zone up to the line, the cream fill, 10% ticks, the marker and the line. */
function Bar({ body }: { body: OpenBody }) {
  const rate = body.passRate === null ? null : percent(body.passRate);
  const line = body.threshold === null ? null : percent(body.threshold);
  return (
    <>
      <div className={styles.bar} role="img" aria-label={barLabel(body)}>
        {line !== null && <div className={styles.zone} style={{ width: `${line}%` }} aria-hidden="true" />}
        {rate !== null && <div className={styles.fill} style={{ width: `${rate}%` }} aria-hidden="true" data-meter-fill="" />}
        <div className={styles.ticks} aria-hidden="true" />
        {rate !== null && <div className={styles.marker} style={along(rate)} aria-hidden="true" data-meter-marker="" />}
        {line !== null && <div className={styles.line} style={along(line)} aria-hidden="true" data-meter-line="" />}
      </div>
      <div className={styles.scale} aria-hidden="true">
        <span className={styles.scaleStart}>0</span>
        {line !== null && (
          <span className={styles.scaleLine} style={along(line)} data-meter-scale-line="">
            {`${line}% · THE LINE`}
          </span>
        )}
        <span className={styles.scaleEnd}>100</span>
      </div>
    </>
  );
}

/**
 * The panel's frame, its colours following the state: the eyebrow top left with an optional note
 * under it, and the big reading, when there is one, in the top-right corner (T353).
 */
function Frame({ state, note, reading, children }: { state: "above" | "below" | "none"; note?: ReactNode; reading?: ReactNode; children?: ReactNode }) {
  return (
    <section aria-label="Today's meter" className={styles.meter} data-state={state}>
      <div className={styles.head}>
        <div className={styles.title}>
          <p className={styles.eyebrow}>{EYEBROW}</p>
          {note}
        </div>
        {reading}
      </div>
      {children}
    </section>
  );
}

/**
 * The live meter: today's pass rate on the poster bar against the survival threshold (T312). With a
 * hidden window (METER_HIDE_HOURS > 0) it shows only the hidden message in the final hours,
 * switching by its own clock so a cached reading from just before the window is never shown inside
 * it. The countdown to the deadline is the page header's (Countdown).
 */
export function Meter() {
  // Only an empty meter says it is unavailable; after a failed poll the last good reading stays.
  const { body, failed, reload } = usePolledReading("/api/meter", isMeterBody);
  const now = useNow();

  // When the day closes, ask for the next day's reading at once rather than at the next poll:
  // once per deadline (a cached reply from just before midnight may still carry it), and only
  // while the tab is visible (coming back to the tab fetches anyway).
  const closesAtMs = body ? Date.parse(body.closesAt) : null;
  const closed = closesAtMs !== null && now !== null && now >= closesAtMs;
  const reloadedFor = useRef<number | null>(null);
  useEffect(() => {
    if (closed && reloadedFor.current !== closesAtMs && document.visibilityState === "visible") {
      reloadedFor.current = closesAtMs;
      void reload();
    }
  }, [closed, closesAtMs, reload]);

  if (!body || closesAtMs === null) {
    return (
      <Frame state="none">
        <p className={styles.status}>{failed ? UNAVAILABLE : "Loading today’s meter…"}</p>
      </Frame>
    );
  }

  // With no window, the moment of the deadline is not "hidden": the reload above takes over.
  const hiddenByClock = METER_HIDE_HOURS > 0 && now !== null && now >= meterHiddenFrom(body.closesAt).getTime();
  if (body.status !== "open" || hiddenByClock) {
    return (
      <Frame state="none">
        <p className={styles.hidden}>{meterHiddenMessage(METER_HIDE_HOURS)}</p>
      </Frame>
    );
  }

  const where = body.passRate !== null && body.threshold !== null ? standing(body.passRate, body.threshold) : null;
  return (
    <Frame
      state={where?.state ?? "none"}
      note={where && <p className={styles.verdict}>{where.verdict}</p>}
      reading={
        <div
          className={styles.rate}
          role="meter"
          aria-label="Today's pass rate"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={body.passRate === null ? 0 : percent(body.passRate)}
          aria-valuetext={label(body)}
        >
          {body.passRate === null ? <p className={styles.empty}>{NO_ONE_FINISHED}</p> : <p>{percent(body.passRate)}%</p>}
        </div>
      }
    >
      <Bar body={body} />
      {(body.threshold !== null || body.completed > 0) && (
        <div className={styles.counts}>
          {body.threshold !== null && <p>{percent(body.threshold)}% needed</p>}
          {body.completed > 0 && <p>{finishedCount(body.completed)}</p>}
        </div>
      )}
    </Frame>
  );
}
