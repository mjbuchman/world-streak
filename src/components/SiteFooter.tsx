import Link from "next/link";
import styles from "./SiteFooter.module.css";

// The official rules link (T38) is hidden since the sweepstakes was dropped (T281).
const LINKS = [
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
] as const;

/** On every page: terms and privacy (T279). */
export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      {LINKS.map((link) => (
        <Link key={link.href} href={link.href} className={styles.link}>
          {link.label}
        </Link>
      ))}
    </footer>
  );
}
