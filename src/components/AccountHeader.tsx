import Link from "next/link";
import { ACCOUNTS_ENABLED } from "@/config/accounts";
import { GAME_NAME } from "@/config/game";
import styles from "./AccountHeader.module.css";
import { AccountStatus } from "./AccountStatus";

/** The name as the wordmark: lower case, "cynic's" set apart, the rest run together, the last word in the accent. */
function Wordmark() {
  const words = GAME_NAME.toLowerCase().split(" ");
  const last = words.pop();
  return (
    <span aria-hidden="true">
      {words.map((word) => (word.endsWith("'s") ? `${word} ` : word)).join("")}
      <span className={styles.accent}>{last}</span>
    </span>
  );
}

/**
 * The top bar: the wordmark home, and the account state on the right. It reads no cookies, so
 * pages that do not depend on the player stay static; the account loads in the browser.
 */
export function AccountHeader() {
  return (
    <header className={styles.bar}>
      <Link href="/" className={styles.name} aria-label={GAME_NAME}>
        <Wordmark />
      </Link>
      <AccountStatus signInLink={ACCOUNTS_ENABLED} />
    </header>
  );
}
