import type { ReactNode } from "react";
import { SIGNATURE } from "@/components/home/CynicSignOff";
import { PageShell } from "@/components/ui/PageShell";
import styles from "./CynicNotice.module.css";

/** A whole-page note from Cynic for a missing or broken page (T319): a red slab headline, his line, "C." and the way out. */
export function CynicNotice({ headline, line, children }: { headline: string; line: string; children: ReactNode }) {
  return (
    <PageShell narrow>
      <section className={styles.notice} aria-labelledby="cynic-notice">
        <h1 id="cynic-notice" className={styles.headline}>
          {headline}
        </h1>
        <p className={styles.line}>{line}</p>
        <p className={styles.signature}>{SIGNATURE}</p>
        <div className={styles.actions}>{children}</div>
      </section>
    </PageShell>
  );
}
