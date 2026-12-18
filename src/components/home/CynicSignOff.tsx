import { CynicFace } from "@/components/brand/CynicFace";
import { CYNIC_LINES } from "@/config/cynic";
import styles from "./CynicSignOff.module.css";

/** Cynic's signature for the plain "C." sign-off: no em dash (T314, please confirm in DECISIONS). */
export const SIGNATURE = "C.";

/** The foot of the home page (T314): Cynic's face, the opening bet and the signature. */
export function CynicSignOff() {
  return (
    <section className={styles.signOff} aria-label="A word from Cynic">
      <CynicFace className={styles.face} />
      <div>
        <p className={styles.line}>{CYNIC_LINES.firstVisit}</p>
        <p className={styles.signature}>{SIGNATURE}</p>
      </div>
    </section>
  );
}
