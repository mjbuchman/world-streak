import Link from "next/link";
import type { ChallengeType } from "@/challenges/shared/types";
import { LinkButton } from "@/components/ui/LinkButton";
import { CHALLENGE_NAMES } from "@/config/challenges";
import { GAME_PITCH } from "@/config/game";
import styles from "./TodaysGames.module.css";

/** How the signed-in player stands with a game; "to-play" for everyone else. */
export type HomeGameStatus = "won" | "lost" | "to-play";
export type HomeGame = { challengeType: ChallengeType; status: HomeGameStatus };

const LABELS: Record<HomeGameStatus, string> = { won: "Won", lost: "Lost", "to-play": "To play" };

/**
 * The home page's orders (T160, T314): today's games in order with the player's progress, the red
 * "Report for duty" button to /play, then practice and the player's stats (T338, T340). The row
 * numbers are drawn by the stylesheet, so each row's text is just the game and its status.
 */
export function TodaysGames({ games }: { games: HomeGame[] }) {
  return (
    <section className={styles.orders} aria-labelledby="todays-games">
      <h2 id="todays-games" className={styles.label}>
        Tonight&apos;s orders
      </h2>
      <p className={styles.pitch}>{GAME_PITCH}</p>
      <ol className={styles.games}>
        {games.map((game) => (
          <li key={game.challengeType} className={styles.game} data-status={game.status}>
            <span className={styles.name}>{CHALLENGE_NAMES[game.challengeType]}</span>
            <span className={styles.status}>{LABELS[game.status]}</span>
          </li>
        ))}
      </ol>
      <LinkButton href="/play" variant="duty">
        Report for duty
      </LinkButton>
      <nav className={styles.links} aria-label="More">
        <Link href="/practice" className={styles.link}>
          Practice
        </Link>
        <Link href="/me" className={styles.link}>
          Your stats
        </Link>
      </nav>
    </section>
  );
}
