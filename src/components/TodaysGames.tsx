import Link from "next/link";
import type { ChallengeType } from "@/challenges/shared/types";
import { LinkButton } from "@/components/ui/LinkButton";
import { CHALLENGE_NAMES, practicePath } from "@/config/challenges";
import { GAME_PITCH } from "@/config/game";
import styles from "./TodaysGames.module.css";

/** How the signed-in player stands with a game; "to-play" for everyone else. */
export type HomeGameStatus = "won" | "lost" | "to-play";
export type HomeGame = { challengeType: ChallengeType; status: HomeGameStatus };

const LABELS: Record<HomeGameStatus, string> = { won: "Won", lost: "Lost", "to-play": "To play" };

/**
 * The home page's orders (T160, T314): today's games in order with the player's progress, the red
 * "Report for duty" button to /play, and practice for the next game to play. The row numbers are
 * drawn by the stylesheet, so each row's text is just the game and its status.
 */
export function TodaysGames({ games }: { games: HomeGame[] }) {
  const next = games.find((game) => game.status === "to-play") ?? games[0];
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
      <div className={styles.practiceLinks}>
        {next && (
          <Link href={practicePath(next.challengeType)} className={styles.practice}>
            Practice first
          </Link>
        )}
        <Link href="/practice" className={styles.practiceAll}>
          Practice any challenge
        </Link>
      </div>
    </section>
  );
}
