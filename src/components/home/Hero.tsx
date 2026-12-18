import { Keyhole } from "@/components/brand/Keyhole";
import { HERO } from "@/config/cynic";
import styles from "./Hero.module.css";

/**
 * The home page's red banner (T311): Cynic's dare as the page's h1, with a faded keyhole behind
 * it. The words are in the DOM as written; the stylesheet sets them in capitals.
 */
export function Hero() {
  return (
    <section className={styles.hero}>
      <Keyhole size={150} fill="var(--fs-color-cream)" className={styles.keyhole} />
      <h1 className={styles.title}>
        <span className={styles.fail}>{HERO.fail}</span> <span className={styles.dare}>{HERO.dare}</span>
      </h1>
      <p className={styles.subtitle}>{HERO.subtitle}</p>
    </section>
  );
}
