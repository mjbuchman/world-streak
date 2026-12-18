import { cookies } from "next/headers";
import { isChallengeType } from "@/challenges/registry";
import { AdSlot } from "@/components/AdSlot";
import { CynicSignOff } from "@/components/home/CynicSignOff";
import { Hero } from "@/components/home/Hero";
import { Meter } from "@/components/Meter";
import { TodaysGames, type HomeGame } from "@/components/TodaysGames";
import { VaultPanel } from "@/components/VaultPanel";
import { WorldStreak } from "@/components/WorldStreak";
import { PageShell } from "@/components/ui/PageShell";
import { DEFAULT_CHALLENGE, todaysDay, todaysLineup, type GameStatus } from "@/lib/attempts/today";
import { readPlayerId } from "@/lib/player";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Db = Awaited<ReturnType<typeof createSupabaseServerClient>>;

// A game started and left counts as lost (T153), as on /play.
const HOME_STATUS: Record<GameStatus["status"], HomeGame["status"]> = {
  won: "won",
  lost: "lost",
  "in-progress": "lost",
  "not-started": "to-play",
};

/**
 * Today's games with the cookie player's progress (T296), read with the service-role client as
 * /play does; all to play before their day exists. The public lineup needs only the server client.
 */
async function homeGames(db: Db, playerId: string | null, now: Date): Promise<HomeGame[]> {
  if (playerId) {
    const day = await todaysDay(createSupabaseAdminClient(), playerId, now);
    // A game this build cannot name (a stale lineup) is left out rather than breaking the page.
    const games = day.games.flatMap(({ challengeType, status }): HomeGame[] =>
      isChallengeType(challengeType) ? [{ challengeType, status: HOME_STATUS[status] }] : [],
    );
    if (games.length > 0) return games;
  }
  return (await todaysLineup(db, now)).map((challengeType) => ({ challengeType, status: "to-play" }));
}

/**
 * Home, the poster (T314): Cynic's red banner with the page's h1, the Vault, the live meter, the
 * world streak, tonight's orders and Cynic's sign-off. The countdown is in the header bar (T310).
 * The prize panel (PrizeCycle) is hidden since the sweepstakes was dropped (T281).
 */
export default async function Home() {
  // Outside the try: reading the request cookies is how Next.js learns the page is dynamic.
  const db = await createSupabaseServerClient();
  const jar = await cookies();
  // A failed read shows the default game rather than an error page; /play reads it again.
  let games: HomeGame[] = [{ challengeType: DEFAULT_CHALLENGE, status: "to-play" }];
  try {
    games = await homeGames(db, readPlayerId(jar), new Date());
  } catch (error) {
    console.error(error);
  }
  return (
    <PageShell narrow>
      <Hero />
      <VaultPanel />
      <Meter />
      <WorldStreak />
      <TodaysGames games={games} />
      <CynicSignOff />
      <AdSlot name="home" />
    </PageShell>
  );
}
