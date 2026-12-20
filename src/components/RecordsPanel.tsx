import { Surface } from "@/components/ui/Surface";
import { dayLabel } from "@/lib/dates";
import { dollars } from "@/lib/prize";
import type { Records } from "@/lib/streak/records";
import { streakUnit } from "@/lib/streak/streak";
import styles from "./RecordsPanel.module.css";

export type RecordRow = { label: string; figure: string; caption: string };

const percent = (fraction: number) => `${Math.round(fraction * 100)}%`;

/** The panel's rows, one per record that has data, in a fixed order (T330). */
export function recordRows({ longestStreak, biggestVault, totalDepositedCents, busiestNight, hardestSurvived }: Records): RecordRow[] {
  const rows: RecordRow[] = [];
  if (longestStreak) {
    const since = dayLabel(longestStreak.startDate);
    rows.push({
      label: "Longest world streak",
      figure: `${longestStreak.nights} ${streakUnit(longestStreak.nights, "night")}`,
      caption: longestStreak.running ? `Still running, since ${since}.` : `From ${since}, until Cynic won.`,
    });
  }
  if (biggestVault) {
    const total = totalDepositedCents === null ? "" : ` ${dollars(totalDepositedCents)} deposited in all.`;
    rows.push({ label: "Biggest Vault", figure: dollars(biggestVault.amountCents), caption: `Cycle ${biggestVault.cycleNumber}.${total}` });
  }
  if (busiestNight) {
    rows.push({ label: "Busiest night", figure: `${busiestNight.players} ${busiestNight.players === 1 ? "player" : "players"}`, caption: `${dayLabel(busiestNight.gameDate)}.` });
  }
  if (hardestSurvived) {
    rows.push({
      label: "Hardest night survived",
      figure: percent(hardestSurvived.passRate),
      caption: `Against a line of ${percent(hardestSurvived.threshold)}, ${dayLabel(hardestSurvived.gameDate)}.`,
    });
  }
  return rows;
}

/** A titled poster panel of big figures, each with its label and caption: the records and /me's stats. */
export function FigurePanel({ id, heading, rows }: { id: string; heading: string; rows: readonly RecordRow[] }) {
  return (
    <Surface as="section" aria-labelledby={id}>
      <h2 id={id} className={styles.heading}>
        {heading}
      </h2>
      <dl className={styles.list}>
        {rows.map(({ label, figure, caption }) => (
          <div key={label} className={styles.row}>
            <dt className={styles.label}>{label}</dt>
            <dd className={styles.figure}>{figure}</dd>
            {caption && <dd className={styles.caption}>{caption}</dd>}
          </div>
        ))}
      </dl>
    </Surface>
  );
}

/** The whole crowd's records, above the history table. No names; with no record there is no panel. */
export function RecordsPanel({ records }: { records: Records }) {
  const rows = recordRows(records);
  return rows.length === 0 ? null : <FigurePanel id="records-heading" heading="Records" rows={rows} />;
}
