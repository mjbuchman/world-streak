import Link from "next/link";
import { VAULT_FUNDING_STATEMENT } from "@/config/vault";
import styles from "./SiteFooter.module.css";

// The official rules link (T38) is hidden since the sweepstakes was dropped (T281).
const LINKS = [
  { href: "/me", label: "Your stats" },
  { href: "/vault", label: "The Vault" },
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
] as const;

/** On every page: your stats (T332), how the Vault works, terms and privacy (T279, T289), and where the Vault's money comes from. */
export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <nav className={styles.links} aria-label="Site">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} className={styles.link}>
            {link.label}
          </Link>
        ))}
      </nav>
      <p className={styles.funding}>{VAULT_FUNDING_STATEMENT}</p>
    </footer>
  );
}
