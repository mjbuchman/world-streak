import type { Metadata } from "next";
import { cookies } from "next/headers";
import { PageShell } from "@/components/ui/PageShell";
import { CYNIC_LINES } from "@/config/cynic";
import { todaysChallenge, todaysDay } from "@/lib/attempts/today";
import { readPlayerId } from "@/lib/player";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { turnstileSiteKey } from "@/lib/turnstile";
import { PlayToday } from "./PlayToday";
import styles from "./play.module.css";

const PLAY_TITLE = "Today's games";
export const metadata: Metadata = { title: PLAY_TITLE };

/**
 * Today's Daily Three, game by game (T156); the ad slot is on the results page (T157), never
 * here. No sign-in (T296): the player cookie names the day, and the first Start makes one.
 */
export default async function PlayPage() {
  const playerId = readPlayerId(await cookies());
  const db = createSupabaseAdminClient();
  const now = new Date();
  const [challenge, day] = await Promise.all([todaysChallenge(db, now), todaysDay(db, playerId, now)]);

  return (
    <PageShell title={PLAY_TITLE} backHref="/">
      {playerId === null && <p className={styles.cynic}>{CYNIC_LINES.freshDay}</p>}
      {/* Not keyed: PlayToday follows a refreshed day itself, and never mid-run (T69). */}
      <PlayToday firstGame={challenge} initial={day} turnstileSiteKey={turnstileSiteKey()} />
    </PageShell>
  );
}
