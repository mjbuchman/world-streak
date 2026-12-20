import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isChallengeType } from "@/challenges/registry";
import { AdSlot } from "@/components/AdSlot";
import { CrowdPercentiles } from "@/components/CrowdPercentiles";
import { Meter } from "@/components/Meter";
import { ShareCard } from "@/components/ShareCard";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageShell } from "@/components/ui/PageShell";
import { Surface } from "@/components/ui/Surface";
import { CYNIC_LINES } from "@/config/cynic";
import { todaysDay } from "@/lib/attempts/today";
import { readCrowdPercentiles } from "@/lib/crowd";
import { readPlayerId } from "@/lib/player";
import { isPerfectDay } from "@/lib/share";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { DayGames } from "../DayGames";
import { daySoFar, dayVerdict, shareGame } from "../outcomes";
import styles from "../play.module.css";

const TITLE = "Today's results";
export const metadata: Metadata = { title: TITLE };

/**
 * The player's decided day (T157): the verdict, each game with its score and target, how the
 * player did against tonight's crowd (T328), the meter and the share card, then the ad slot (T44).
 * No score distribution chart (M13). Before the day is decided it is /play's.
 */
export default async function ResultsPage() {
  // No sign-in (T296): the player cookie names the day; with none there is nothing decided yet.
  const playerId = readPlayerId(await cookies());
  if (playerId === null) redirect("/play");

  const db = createSupabaseAdminClient();
  const day = await todaysDay(db, playerId, new Date());
  const verdict = dayVerdict(day.outcome);
  if (!verdict) redirect("/play");
  const games = day.games.map((game) => shareGame(game.status));
  const played = day.games
    .filter((game) => game.status === "won" || game.status === "lost")
    .map((game) => game.challengeType)
    .filter(isChallengeType);
  const percentiles = await readCrowdPercentiles(db, playerId, day.gameDate, played);

  return (
    <PageShell title={TITLE} backHref="/">
      <Surface>
        <h2 className={styles.verdict} data-outcome={day.outcome}>
          {verdict}
        </h2>
        <p className={styles.cynic}>{day.outcome === "passed" ? CYNIC_LINES.playerPassed : CYNIC_LINES.playerFailed}</p>
        {/* A reason to play the last game (DECISIONS, T159); it changes nothing that is counted. */}
        {isPerfectDay(games) && <p className={styles.perfect}>Perfect day: all three games won</p>}
        <p>{daySoFar(day)}.</p>
        <DayGames games={day.games} withScores />
        <div className={styles.actions}>
          {/* The remaining game is still offered, though it cannot change the result. */}
          {day.nextPosition !== null && (
            <LinkButton href="/play" variant="secondary">
              Play the last game
            </LinkButton>
          )}
          <LinkButton href="/me" variant="secondary">
            Your stats
          </LinkButton>
          <LinkButton href="/" variant="secondary">
            Back to home
          </LinkButton>
        </div>
      </Surface>
      {/* Today is before its deadline, so its crowd is still growing. */}
      <CrowdPercentiles percentiles={percentiles} dayOpen />
      {/* Spoiler-free, so sharing it gives nothing away (T32). */}
      <ShareCard passed={day.outcome === "passed"} games={games} />
      <Meter />
      <AdSlot name="play-result" />
    </PageShell>
  );
}
