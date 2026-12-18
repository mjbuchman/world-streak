import Link from "next/link";
import type { ReactNode } from "react";
import { CYNIC_LINES } from "@/config/cynic";
import { pipsFor } from "@/lib/streak/pips";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  RECENT_DAYS,
  readStreakSummary,
  recentDayLine,
  streakUnit,
  yesterdayLine,
  type RecentDay,
  type StreakSummary,
} from "@/lib/streak/streak";
import styles from "./WorldStreak.module.css";

const asPercent = (fraction: number) => `${Math.round(fraction * 100)}%`;

/**
 * One bar: its height is the day's pass rate, a tangerine line marks that day's threshold. A day
 * with no result, or nobody playing, is an empty slot (its details are in the list below).
 */
function Bar({ day }: { day: RecentDay }) {
  return (
    <div className={styles.slot} data-kind={day.kind}>
      {day.passRate !== null && <div className={styles.bar} data-bar="" style={{ height: asPercent(day.passRate) }} />}
      {day.passRate !== null && day.threshold !== null && (
        <div className={styles.line} data-line="" style={{ bottom: asPercent(day.threshold) }} />
      )}
    </div>
  );
}

/**
 * The last RECENT_DAYS days as bars, oldest on the left. The bars are a picture; screen readers get
 * the same days as a list.
 */
function RecentBars({ days }: { days: RecentDay[] }) {
  return (
    <div className={styles.chart}>
      <div className={styles.bars} aria-hidden="true">
        {days.map((day) => (
          <Bar key={day.gameDate} day={day} />
        ))}
      </div>
      <div className={styles.axis} aria-hidden="true">
        <span>{RECENT_DAYS} days ago</span>
        <span>Yesterday</span>
      </div>
      <ul className="visually-hidden" aria-label={`The last ${RECENT_DAYS} days`}>
        {days.map((day) => (
          <li key={day.gameDate}>{recentDayLine(day)}</li>
        ))}
      </ul>
    </div>
  );
}

/** The row of nights: held ones, the latest glowing, tonight's dashed. A picture; the count says it in words. */
function Pips({ current }: { current: number }) {
  return (
    <div className={styles.pips} aria-hidden="true">
      {pipsFor(current).map((pip, index) => (
        <span key={index} className={styles.pip} data-pip={pip}>
          {pip === "+" ? "+" : null}
        </span>
      ))}
    </div>
  );
}

/** The poster card's frame, kept for the unavailable state too. */
function Card({ children }: { children: ReactNode }) {
  return (
    <section aria-label="World streak" className={styles.card}>
      {children}
    </section>
  );
}

/**
 * The poster streak panel (T313): the count in nights and the pip row, then the best run, the last
 * two weeks as bars, and yesterday's result once it has closed, in smaller type.
 */
export function StreakPanel({ summary }: { summary: StreakSummary | null }) {
  if (!summary) {
    return (
      <Card>
        <p className={styles.muted}>The world streak is unavailable right now.</p>
      </Card>
    );
  }
  const { current } = summary;
  return (
    <Card>
      <div className={styles.top}>
        <p className={styles.count}>
          <span className={styles.number}>{current}</span> <span className={styles.unit}>{streakUnit(current, "night")}</span>
        </p>
        <div className={styles.run}>
          <p className={styles.eyebrow}>The world streak</p>
          <Pips current={current} />
          <p className={styles.tonight}>
            {current === 0 ? (
              "Tonight starts it. Or doesn't."
            ) : (
              <>
                Tonight makes <strong className={styles.next}>{current + 1}</strong>. Or zero.
              </>
            )}
          </p>
        </div>
      </div>
      <p className={styles.best}>
        Best <span className={styles.bestNumber}>{summary.best}</span>
      </p>
      <RecentBars days={summary.recent} />
      {summary.yesterday && <p className={styles.small}>{yesterdayLine(summary.yesterday)}</p>}
      {summary.yesterday && (
        <p className={styles.cynic}>{summary.yesterday.outcome === "survived" ? CYNIC_LINES.survived : CYNIC_LINES.broken}</p>
      )}
      <Link href="/history" className={styles.link}>
        Every day so far
      </Link>
    </Card>
  );
}

/** Reads the public streak data on the server. A failed read shows as unavailable, not as an error page. */
export async function WorldStreak() {
  // Outside the try: reading the request cookies is how Next.js learns the page is dynamic, and
  // that signal must not be caught.
  const db = await createSupabaseServerClient();
  let summary: StreakSummary | null = null;
  try {
    summary = await readStreakSummary(db, new Date());
  } catch (error) {
    console.error(error);
  }
  return <StreakPanel summary={summary} />;
}
