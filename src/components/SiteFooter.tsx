import Link from "next/link";
import styles from "./SiteFooter.module.css";

const LINKS = [
  { href: "/rules", label: "Official rules" },
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
] as const;

/** On every page: the official rules (a prize game must link them, T38), terms and privacy (T279). */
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
