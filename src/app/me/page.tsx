import type { Metadata } from "next";
import { cookies } from "next/headers";
import { PersonalStatsPanel } from "@/components/PersonalStatsPanel";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageShell } from "@/components/ui/PageShell";
import { Surface } from "@/components/ui/Surface";
import { gameDateAt } from "@/lib/gameDay";
import { readPlayerId } from "@/lib/player";
import { readPersonalStats } from "@/lib/streak/personal";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import styles from "./me.module.css";

const TITLE = "Your stats";
export const metadata: Metadata = { title: TITLE, robots: { index: false } };

const COOKIE_NOTE = "These stats live in this browser. Clear your cookies or use a private window and they start over.";

/**
 * The player's own stats (T332), for the player the cookie names. A page cannot set cookies, so
 * with no valid cookie it never creates a player: it shows the empty state.
 */
export default async function MePage() {
  const playerId = readPlayerId(await cookies());
  const stats = playerId === null ? null : await readPersonalStats(createSupabaseAdminClient(), playerId, gameDateAt(new Date()));
  const empty = stats === null || (stats.daysPlayed === 0 && stats.games.length === 0);
  return (
    <PageShell title={TITLE} backHref="/">
      {empty ? (
        <Surface>
          <p className={styles.empty}>Nothing yet. Play tonight&apos;s games.</p>
          <LinkButton href="/play">Play tonight</LinkButton>
        </Surface>
      ) : (
        <PersonalStatsPanel stats={stats} />
      )}
      <p className={styles.note}>{COOKIE_NOTE}</p>
    </PageShell>
  );
}
