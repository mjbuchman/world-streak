import Link from "next/link";
import { Keyhole } from "@/components/brand/Keyhole";
import { ACCOUNTS_ENABLED } from "@/config/accounts";
import { GAME_NAME } from "@/config/game";
import styles from "./AccountHeader.module.css";
import { AccountStatus } from "./AccountStatus";
import { HomeCountdown } from "./HomeCountdown";

/**
 * The top bar (T310): the red keyhole and the wordmark home, then the home page's countdown and the
 * account state on the right. It reads no cookies, so pages that do not depend on the player stay
 * static; the account loads in the browser.
 */
export function AccountHeader() {
  return (
    <header className={styles.header} aria-label={GAME_NAME}>
      <div className={styles.bar}>
        <Link href="/" className={styles.name}>
          <Keyhole size={12} />
          {GAME_NAME}
        </Link>
        <div className={styles.end}>
          <HomeCountdown />
          <AccountStatus signInLink={ACCOUNTS_ENABLED} />
        </div>
      </div>
    </header>
  );
}
