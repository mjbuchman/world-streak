import type { Metadata } from "next";
import Link from "next/link";
import table from "@/components/ui/DataTable.module.css";
import { PageShell } from "@/components/ui/PageShell";
import { Surface } from "@/components/ui/Surface";
import { CHALLENGE_NAMES } from "@/config/challenges";
import { requireAdminPage } from "@/lib/adminPage";
import { type DayStats, type GameStats, NEAR_SHARE, readDayStats, type Spread, talkingPoints } from "@/lib/adminStats";
import { addDays, deadlineFor, gameDateAt } from "@/lib/gameDay";
import { dayLabel } from "@/lib/streak/streak";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Daily stats", robots: { index: false } };

type StatsPageProps = { searchParams: Promise<{ date?: string | string[] }> };

/** The asked-for game date, or today's when it is missing or not a real date. */
function chosenDate(date: string | string[] | undefined, today: string): string {
  if (typeof date !== "string") return today;
  try {
    deadlineFor(date);
    return date;
  } catch {
    return today;
  }
}

const NONE = "–";
const pct = (fraction: number | null) => (fraction === null ? NONE : `${Math.round(fraction * 100)}%`);
const num = (value: number) => String(Math.round(value * 100) / 100);
const secs = (value: number | null) => (value === null ? NONE : `${value.toFixed(1)} s`);
const spreadText = (s: Spread | null, show: (v: number) => string) => (s === null ? NONE : `${show(s.min)} / ${show(s.median)} / ${show(s.max)}`);

function Figures({ rows }: { rows: [string, string][] }) {
  return (
    <div className={table.scroll}>
      <table className={table.table}>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function headline(stats: DayStats): [string, string][] {
  const change = stats.previousPlayers === 0 ? NONE : pct((stats.players - stats.previousPlayers) / stats.previousPlayers);
  return [
    ["Players", String(stats.players)],
    ["New players (first visit today)", String(stats.newPlayers)],
    ["Players the night before", `${stats.previousPlayers} (change ${change})`],
    ["Nights passed / failed / unfinished", `${stats.passedDay} / ${stats.failedDay} / ${stats.players - stats.decided}`],
    ["Crowd pass rate (every player alike)", pct(stats.dayPassRate)],
    ["Official pass rate (weighted) / line", `${pct(stats.finalPassRate)} / ${pct(stats.threshold)}`],
    ["Outcome", stats.outcome ?? "Still open"],
    ["Lost game 1, passed the night", String(stats.comebacks)],
    ["Won game 1, failed the night", String(stats.collapses)],
    ["First game in the final hour", String(stats.finalHourPlayers)],
    ["Starts over the IP limit (uncounted)", String(stats.overLimit)],
  ];
}

const GAME_ROWS: [string, (g: GameStats) => string][] = [
  ["Pass target", (g) => `${num(g.passTarget)} (${g.direction === "higher-better" ? "higher" : "lower"} is better)`],
  ["Started", (g) => String(g.started)],
  ["Finished", (g) => String(g.finished)],
  ["Left mid-game", (g) => String(g.quit)],
  ["Passed", (g) => String(g.passed)],
  ["Pass rate", (g) => pct(g.passRate)],
  ["Score min / median / max", (g) => spreadText(g.scores, num)],
  ["Score 10th / 90th percentile", (g) => (g.scores === null ? NONE : `${num(g.scores.p10)} / ${num(g.scores.p90)}`)],
  ["Score mean", (g) => (g.scores === null ? NONE : num(g.scores.mean))],
  [`Failed within ${pct(NEAR_SHARE)} of target`, (g) => String(g.nearMisses)],
  [`Passed within ${pct(NEAR_SHARE)} of target`, (g) => String(g.scrapedThrough)],
  ["Play time min / median / max", (g) => spreadText(g.seconds, (v) => secs(v))],
  ["Fastest pass", (g) => secs(g.fastestPassSeconds)],
];

function GameTable({ games }: { games: GameStats[] }) {
  return (
    <div className={table.scroll}>
      <table className={table.table}>
        <thead>
          <tr>
            <th scope="col">Game</th>
            {games.map((g) => (
              <th scope="col" key={g.position}>{`${g.position}. ${CHALLENGE_NAMES[g.challengeType]}`}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {GAME_ROWS.map(([label, value]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {games.map((g) => (
                <td key={g.position}>{value(g)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const counts = (values: number[], label: (n: number) => string): [string, string][] => values.map((count, n) => [label(n), String(count)]);

/**
 * The crowd's numbers for one game date, for the owner's daily video (T357). Aggregates only.
 * Like every admin page, a 404 for anyone who is not a signed-in admin, checked on each request.
 */
export default async function StatsPage({ searchParams }: StatsPageProps) {
  await requireAdminPage();
  const today = gameDateAt(new Date());
  const date = chosenDate((await searchParams).date, today);
  const stats = await readDayStats(createSupabaseAdminClient(), date);
  const hours = stats?.startsByHour.map((n, hour) => [`${String(hour).padStart(2, "0")}:00 UTC`, String(n)] as [string, string]).filter(([, n]) => n !== "0");

  return (
    <PageShell title="Daily stats" backHref="/admin">
      <form method="get" aria-label="Choose a day">
        <label>
          Game date <input type="date" name="date" defaultValue={date} max={today} />
        </label>{" "}
        <button type="submit">Show</button>
      </form>
      <nav aria-label="Other days">
        <Link href={`/admin/stats?date=${addDays(date, -1)}`}>Day before</Link>
        {date < today && (
          <>
            {" · "}
            <Link href={`/admin/stats?date=${addDays(date, 1)}`}>Day after</Link>
          </>
        )}
      </nav>
      {stats === null ? (
        <p>No game day on {dayLabel(date)}.</p>
      ) : (
        <>
          <Surface as="section" aria-labelledby="points-heading">
            <h2 id="points-heading">{`${dayLabel(date)}: talking points`}</h2>
            {(() => {
              const points = talkingPoints(stats, CHALLENGE_NAMES);
              return points.length === 0 ? <p>Nobody has played yet.</p> : <ul>{points.map((line) => <li key={line}>{line}</li>)}</ul>;
            })()}
          </Surface>
          <Surface as="section" aria-labelledby="night-heading">
            <h2 id="night-heading">The night</h2>
            <Figures rows={headline(stats)} />
          </Surface>
          <Surface as="section" aria-labelledby="games-heading">
            <h2 id="games-heading">Each game</h2>
            <GameTable games={stats.games} />
          </Surface>
          <Surface as="section" aria-labelledby="spread-heading">
            <h2 id="spread-heading">Spread</h2>
            <h3>Games won</h3>
            <Figures rows={counts(stats.winsSpread, (n) => `${n} won`)} />
            <h3>Games started</h3>
            <Figures rows={counts(stats.gamesSpread, (n) => `${n} started`).slice(1)} />
            <h3>Game starts by hour</h3>
            {hours && hours.length > 0 ? <Figures rows={hours} /> : <p>No starts.</p>}
          </Surface>
        </>
      )}
    </PageShell>
  );
}
