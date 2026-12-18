"use client";

import { deadlineFor, gameDateAt } from "@/lib/gameDay";
import styles from "./Countdown.module.css";
import { useNow } from "./useNow";

const twoDigits = (n: number) => String(n).padStart(2, "0");

/** hh:mm:ss until the deadline, never below zero. */
export function formatCountdown(msLeft: number): string {
  const total = Math.max(0, Math.floor(msLeft / 1000));
  return [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60].map(twoDigits).join(":");
}

/**
 * "Closes in hh:mm:ss" until today's deadline, worked out from the game-day clock, so it rolls
 * over to the next day by itself at midnight UTC. Only the time shows; "Closes in" is for screen
 * readers. Blank until mounted (see useNow).
 */
export function Countdown() {
  const now = useNow();
  return (
    <p className={styles.countdown} role="timer">
      {now !== null && (
        <>
          <span className="visually-hidden">Closes in</span> {formatCountdown(deadlineFor(gameDateAt(new Date(now))).getTime() - now)}
        </>
      )}
    </p>
  );
}
