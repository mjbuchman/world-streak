import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { Meter } from "@/components/Meter";
import { ShareCard } from "@/components/ShareCard";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageShell } from "@/components/ui/PageShell";
import { Surface } from "@/components/ui/Surface";
import { CYNIC_LINES } from "@/config/cynic";
import { todaysDay } from "@/lib/attempts/today";
import { readPlayerId } from "@/lib/player";
import { isPerfectDay } from "@/lib/share";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { DayGames } from "../DayGames";
import { daySoFar, dayVerdict, shareGame } from "../outcomes";
import styles from "../play.module.css";

const TITLE = "Today's results";
export const metadata: Metadata = { title: TITLE };

/**
 * The player's decided day (T157): the verdict, each game with its score and target, the meter
 * and the share card, then the ad slot (T44). Percentiles and score distributions are left out
 * until the design plans them (DECISIONS, T157). Before the day is decided it is /play's.
 */
export default async function ResultsPage() {
  // No sign-in (T296): the player cookie names the day; with none there is nothing decided yet.
  const playerId = readPlayerId(await cookies());
  if (playerId === null) redirect("/play");

  const day = await todaysDay(createSupabaseAdminClient(), playerId, new Date());
  const verdict = dayVerdict(day.outcome);
  if (!verdict) redirect("/play");
  const games = day.games.map((game) => shareGame(game.status));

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
          <LinkButton href="/" variant="secondary">
            Back to home
          </LinkButton>
        </div>
      </Surface>
      {/* Spoiler-free, so sharing it gives nothing away (T32). */}
      <ShareCard passed={day.outcome === "passed"} games={games} />
      <Meter />
      <AdSlot name="play-result" />
    </PageShell>
  );
}
