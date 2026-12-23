# Backlog

Status: Approved (2026-12-18)

Planning notes for the builder:

- Requirements come from `docs/DESIGN.md` (Decided items) plus the human owner's answers given at planning time (Nov 7, 2026):
  1. Four milestones.
  2. **Prize is a flat $200 per cycle.** If a cycle ends without a 30-day streak, the prize rolls over ($400 after one rollover, $600 after two, and so on). The "formula, floor and cap" wording and the "revenue share" and "cap" fields in the data model are leftovers. Leave them out of the schema and the rules page.
  3. **Eligibility:** US residents aged 18 and over, enforced at sign-up. The minimum age and the allowed region are config settings.
  4. **Open items use the design doc's suggested defaults.** Record each one in `docs/DECISIONS.md` and add a "please confirm" entry to `docs/NEEDS_HUMAN.md` when you implement the task that depends on it. The defaults: deadline at midnight UTC; live meter hidden for the final 3 hours (configurable); survival threshold 60%; pass target set so that 80% of recent players reach it, editable by an admin; new accounts count fully from day one through a configurable weight (default 1.0); the working name "World Streak" lives in one config constant; a pass target that rises with the streak is a configurable setting with a flat placeholder (step 0).
- Tasks marked "Judgment call" in their notes resolve ambiguities in the design doc. Record those in `docs/DECISIONS.md` too.
- Database logic that runs inside Postgres (row-level security, the close job, counters) is tested with pgTAP through `npm run test:db`. TypeScript logic is tested with Vitest.
- **Every task that touches the user interface must follow `docs/UI_GUIDELINES.md`** (version 2, approved Nov 9, 2026): the Fresh Sport look (deep teal, mint and tangerine, Unbounded and Manrope, purposeful motion, back buttons, spinners), built with plain CSS Modules and CSS-variable design tokens. No Tailwind, shadcn or MUI, no emojis outside the share text, and no em dashes in UI text. Spec reviewers check UI changes against it. (Version 1 was strict Material 3; tasks written before Nov 9 that say "Material 3" now mean the version 2 look.)
- **Challenge names** (human, Nov 9, 2026): stacking is **Teetering Tower**, Inner Clock is **Second Sense**, Flash Count is **Swift Sum**. Internal type ids stay `stacking`, `inner-clock` and `flash-count`.
- Scripts that write data (`seed:dev`, `close-day`, `simulate:days`) must refuse to run unless the Supabase URL points at localhost.

Older entries (everything up to Nov 19, 2026) are in `docs/archive/BACKLOG-to-2026-11-19.md`. Search it only when you need history. All tasks not listed here are done or dropped.

## Batches

One branch, review round and PR per batch, in this order (dependencies still apply).

M16 (owner, Dec 23, 2026, direct instructions). No migrations:

- M16-a. Meter empty text on one line, admin daily stats page: T356, T357 (light: layout + admin read-only page behind the existing gate)

M15 (owner, Dec 22, 2026, direct instructions after the M14 play-test). No migrations:

- M15-a. Vault card, Swift Sum rules, home order, fairer cheat flags: T347, T348, T349, T350 (full: cheat flags)
- M15-b. Card layout: even Vault spacing, streak and meter numbers top right: T351, T352, T353 (light: layout only)
- M15-c. Shorter streak and meter cards: T354 (light: layout only)
- M15-d. Best run under the streak title: T355 (light: layout only)

M14 Play-test tweaks (owner's list of Dec 21, 2026, given as direct instructions, so it counts as approved; the owner asked to run it without stopping). No migrations:

- M14-a. Short rules and practice navigation: T337, T338, T339, T340 (light)
- M14-b. Results page and share text: T341, T342 (light)
- M14-c. Vault preview and the human check: T343, T344 (full: attempts start)
- M14-d. Maintenance after M14: T345, T346 (full: streak summary)
- STOP: owner play-test of M14.

M13 Crowd stats (planned Dec 19, 2026 after the owner's decision: no ranked leaderboards; plan awaits approval). Only M13-a adds a migration, so only it needs the owner to run `npx supabase db push --remote` before its code merges:

- M13-a. Percentile against tonight's crowd: T326, T327, T328 (full: migration, scoring data, RLS)
- M13-b. Shared records on `/history`: T329, T330 (light; the quality reviewer also checks the streak and Vault reads against `streak_runs` and `vault_deposits` semantics)
- M13-c. Personal stats at `/me`: T331, T332 (light)
- M13-d. End-to-end, phone checks and docs: T333, T334 (light)
- STOP: owner play-test (finish a scored day and read the percentile lines; open `/history` records and `/me`; try a private window).

M12 Visual redesign: blackout-red propaganda poster (planned Dec 18, 2026; owner approved the direction after a mockup round; the plan itself awaits approval). UI only, no migrations, so no `db push` is needed. Every batch is light review unless it says otherwise:

- M12-a. Guidelines v4, tokens, fonts, grain, Keyhole and Cynic face components: T308, T309 (light)
- M12-b. Home page pieces: T310, T311, T312, T313 (light; T312 and T313 touch the meter and streak displays, so run `spec-reviewer` too: full review)
- M12-c. Home assembly and sign-off: T314 (light)
- M12-d. Play flow, results, practice and games: T315, T316, T317 (light)
- M12-e. History, Vault page, legal, error pages, admin tokens, share card: T318, T319, T320 (light)
- M12-f. End-to-end, 360 px checks and docs: T321, T322 (light)
- STOP: owner play-test of the new look (home, play, results, practice, vault, history, legal pages) at desktop and phone width.

M11 Cynic pivot (owner approved the pivot 2026-12-15; planned Dec 15; plan approved Dec 16, PR #234). Every batch that adds a migration needs the owner to run `npx supabase db push --remote` before its code merges:

- M11-a. Brand foundation: T282, T283 (light)
- M11-b. Vault data and close job: T284, T285, T286 (full: migration, streak)
- M11-c. Vault display: T287, T288, T289 (light)
- M11-d. Vault admin: T290, T291 (full: migration)
- M11-e. Anonymous players and IP limits: T292, T293, T294 (full: migration, auth, RLS)
- M11-f. Anonymous play end to end: T295, T296, T297 (full: attempts, auth)
- M11-g. Pass rate integrity: T298 (full: migration, meter, streak)
- M11-h. Hide the old features: T299, T300, T301 (full: auth, migration)
- M11-i. Share card and legal text: T302, T303 (light)
- M11-j. Placeholder, end-to-end and docs: T304, T305, T306 (light; T304 needs the owner)
- M11-k. Maintenance from the M11 maintainer run: T307 (light)

M10 Security hardening (approved by the owner 2026-11-30; ordered by risk; runs before any other open work):

- M10-a. Answer leaks and timing signal: T261, T262, T263 (done Nov 30: audit only; T262 and T263 dropped, see DECISIONS)
- M10-b. Pre-account takeover: T264, T265 (done Nov 30, #216)
- M10-c. Rate limits and sign-up protection: T266, T52, T267, T268 (done Nov 30, #217)
- M10-d. Prize draw in the database: T269, T270 (done Nov 30, #218)
- M10-e. Security headers: T271 (done Nov 30, #219)
- M10-f. Cleanup: T272, T273, T274 (done Nov 30, #220)
- M10-g. End-to-end, phone checks and docs: T275 (done Nov 30, #221). M10 complete; maintainer proposals T276, T277.

M9 New games: Bank Shot and Ink (planned Nov 22, 2026; approved Nov 24, all proposals as written; re-planned Nov 24 after the owner's MVP play-test: Bank Shot retuned, Arrow Flip dropped and replaced by the Stroop game Ink; the daily lineup stays 3 games, drawn from a pool of 7). The owner wants an MVP first: each game playable on its practice page only, then a stop for the owner's play-test before any registration, migration, cheat check or pool work.

Phase 1, practice-only MVP (then stop for the owner's play-test):

- M9-a. Bank Shot geometry and engine: T230, T231 (done)
- M9-b. Bank Shot renderer, game and practice page: T232, T233, T245 (done)
- M9-c. Arrow Flip engine, input, renderer, game and practice page: T236, T237, T238, T246 (done, superseded by Ink)
- M9-f. Bank Shot retune (bank 30, free zone, gentler glimpses): T247, T248 (done)
- M9-g. Ink engine and renderer: T249, T250 (full: scoring) (done)
- M9-h. Ink game, practice page and Arrow Flip removal: T251, T252, T253 (full: attempts, scoring files removed) (done)
- STOP (done Nov 25): owner play-test of `/practice/bank-shot` and `/practice/ink`. Outcome: Bank Shot removed, Ink becomes one round (see "M9 play-test tweaks, Nov 25" below).

Phase 1b, play-test tweaks of Nov 25 (then stop for the owner's play-test of `/practice/ink`):

- M9-i. Ink as one round: single run, new score, 50% to 90% mismatches, thin outline: T254, T255, T256 (full: scoring, attempts)
- M9-j. Remove Bank Shot: T257 (light) (done)
- STOP (done Nov 27): owner play-test of `/practice/ink`: "pretty good", 30 words and the name Confusing Colors (T258).
- M9-k. Confusing Colors, 30 words: T258 (full: scoring) (done)
- STOP (done Nov 27): the owner said start phase 2; outline kept as is. Phase 2 uses the name Confusing Colors, 30 words and a default target of 30 where the tasks below say Ink, 40.

Phase 2, only after the owner says they like the games (apply their tweaks first):

- M9-d. Ink registration, migration and cheat checks: T239, T240 (full: migration, scoring); T234 and T235 (Bank Shot) are dropped
- M9-e. Pool (six games), admin, end-to-end and phone checks, docs: T241, T242, T243, T244 (full: migration; T244 is docs only) (done, #210)
- STOP (done Nov 27): M9 play-test, "confusing colors looks good"; pool of 6, 3 games a day.

M8 M7 play-test tweaks (Nov 19, 2026; approved Nov 19 (2 lives, 25 dots, score hidden everywhere for bank games); runs before batch 19):

- M8-a. Second Sense, Swift Sum and Trail Trace tuning: T217, T218, T219, T220 (full: scoring, migration)
- M8-b. Clean Cut blobs and irregular polygons: T221, T222, T223 (full: scoring, migration)
- M8-c. Round counter and results window: T224, T225 (light)
- M8-d. M8 end-to-end checks and docs: T226, T227 (light; T227 is docs only)

Maintenance after M7: T215 (full: scoring tests), T216 (light); after M8.

Maintenance after M8: T228 then T229 (light), after the M8 play-test.

## Open tasks waiting on the owner

### T128 Keep .env.example in step with the code
- Type: maintenance
- Status: done (this PR, Dec 21, 2026)
- Depends on: T50, and the human adding the pending `.env.example` lines (NEEDS_HUMAN: T32, T44)
- Acceptance criteria:
  - [x] A unit test fails when non-test `src/` reads a `process.env.X` (other than `NODE_ENV`) that `.env.example` does not list, and names the missing variables.
  - [x] The README "Running the app" section uses the same variable names and commands as `.env.example`, `package.json` and `docs/DEPLOYMENT.md`; fix any mismatch.
  - [x] `npm run verify` passes; no product behaviour changes.
- Notes: From the maintainer check after M4. Agents cannot edit `.env.example` (permission settings), so the test lands once the human has added `NEXT_PUBLIC_SITE_URL` and the three ad variables; until then it would fail.

### T45 Wire Google AdSense
- Type: infra
- Status: todo
- Depends on: T44
- Acceptance criteria:
  - [ ] With the human's publisher ID set in the deployment environment, the AdSense script and slot markup use it, and `public/ads.txt` contains the correct `google.com, pub-XXXXXXXX, DIRECT, f08c47fec0942fa0` line.
  - [ ] README documents enabling ads (env values, ads.txt) and the reminder that ads require Vercel Pro (commercial use).
- Notes (from the T44 reviews): the AdSense script loads on every page once ads are live, practice included (no slots there), so keep AdSense auto-ads off in the account or load the script only on pages with slots; the per-slot inline push script may not re-run on client-side navigation, so check slots fill after navigating back; `NEXT_PUBLIC_` values need a rebuild and redeploy to change.
- needs-human: An approved Google AdSense account for the site's domain, its publisher ID (`ca-pub-...`) for `NEXT_PUBLIC_ADSENSE_CLIENT`, ad unit slot IDs if using manual units, and the decision to switch to Vercel Pro before ads go live.

T52 (sign-up abuse protection) moved to M10 (batch M10-c).

## M14 Play-test tweaks (Dec 21, 2026)

Owner's words are the spec; copy stays in the dry voice, no em dashes, no emojis outside the share text.

### T337 Short rules, the same live and in practice
- Type: feature
- Status: done
- Acceptance criteria:
  - [ ] Each game's how-to is one or two short sentences of rules only: no controls, no "press Start". Live play and practice show the same text (both read `challengeUi(type).howTo`).
  - [ ] `/play` before a game shows the game's heading, its rule and one line "Win two of three to pass the day."; the "pressing Start uses it, leaving counts as lost" paragraph is gone. Practice drops its "Practice never counts." suffix from the rule line.
  - [ ] Practice hub taglines describe what each game is, not how to play it.

### T338 One practice link, and practice navigation back to the list
- Type: feature
- Status: done
- Acceptance criteria:
  - [ ] No "Practice first" link on home or `/play`; the one practice link goes to `/practice`.
  - [ ] Each practice game page's back arrow and its result's secondary button go to `/practice` ("All games").

### T339 Leaner world streak card and a centred monocle
- Type: feature
- Status: done
- Acceptance criteria:
  - [ ] The streak card shows the label, the count, best, the held-night pips, the 14-day bars and the history link only: no dashed red tonight pip (the owner's "red box"), no "Tonight makes" line, no yesterday line, no Cynic line.
  - [ ] Cynic's monocle ring is centred on the right eye (a test pins equal centres).

### T340 Your stats on the home page
- Type: feature
- Status: done
- Acceptance criteria:
  - [ ] Home's orders card links "Your stats" (`/me`) beside "Practice"; the footer link stays.

### T341 Share text
- Type: feature
- Status: done
- Acceptance criteria:
  - [ ] The share text has no Vault amount and no Cynic line; it shows the date, the squares with the result and wins out of three (a perfect day says so on that line), the world's bar with its rate and line, the world streak in nights, a plain call to play when the rate is near the line, and the link. Spoiler-free as before.

### T342 Results page: share first
- Type: feature
- Status: done
- Acceptance criteria:
  - [ ] No Cynic line on the results page; the share card sits right under the verdict, with a large primary red Share button, and shows no stake line.

### T343 Show the Vault before the first cycle
- Type: feature
- Status: done
- Acceptance criteria:
  - [ ] Before cycle 1 starts, `/api/vault` answers with cycle 1 (total $0, tonight's stake at streak day 1), so the home card and `/vault` show the open Vault instead of the "opens on" text. Nothing is deposited before the cycle starts (the close job is unchanged).
- Notes: owner, Dec 21: "No one will play before the 1st so it's ok". Recorded in DECISIONS.

### T344 Human check that recovers
- Type: bug
- Status: done
- Acceptance criteria:
  - [ ] The Turnstile widget renders explicitly into its own container on every mount (also after client navigation), resets after a refused start, and reports load errors and expiry.
  - [ ] Start waits for a token: while the check is unfinished it says so instead of sending a start that is bound to fail; when the check fails to load it says "The human check did not load." with a Reload button that does a full page reload.
  - [ ] `/play`'s error page's Reload does a full page reload, so it cannot loop on a stale client state.
- Notes: owner saw "something went wrong" and an endless Reload loop until leaving the site.

### T345 Remove unused Cynic lines
- Type: maintenance
- Status: done
- Acceptance criteria:
  - [ ] `CYNIC_LINES` keeps only the entries the app reads (drop `playerPassed`, `playerFailed`, `closeCall`, `survived`, `broken`, and `deposit` if it has no reader); `cynic.test.ts` lists the remaining keys. No behaviour changes.

### T346 Remove unused ChallengeUi.practicePath and StreakSummary.yesterday
- Type: maintenance
- Status: done
- Acceptance criteria:
  - [ ] The `ChallengeUi.practicePath` field is gone, with its test assertion; `practicePath()` stays (the practice list uses it).
  - [ ] `StreakSummary` has no `yesterday` field and the streak summary no longer reads yesterday's game day for it; `recent` and `current` are unchanged. No behaviour changes.

## M15 Second M14 play-test pass (owner, Dec 22, 2026; direct instructions)

### T347 Vault card: days left, no step line or quote
- Type: feature
- Status: done
- Acceptance criteria:
  - [x] The card's header reads "The Vault · Cycle N · D days left" (1 day left on the last day; the full cycle length before it starts) on one line at phone width.
  - [x] No "more days until" line and no Cynic quote on the card.

### T348 Swift Sum rules without the dot range
- Type: feature
- Status: done
- Acceptance criteria:
  - [x] Swift Sum's rules (play and practice) give no number of dots.

### T349 Tonight's games first on home
- Type: feature
- Status: done
- Acceptance criteria:
  - [x] Home order: banner, tonight's games, meter, streak, Vault, sign-off, ad.

### T350 Fairer cheat flags
- Type: feature
- Status: done
- Acceptance criteria:
  - [x] No Tower perfect-run flag (removed from detection; older stored flags keep their text).
  - [x] Swift Sum instant answer under 400 ms (was 800); Fair Split instant cut under 500 ms (was 1500); timing mismatch slack 30 s (was 2 s).

### T351 Even spacing on the Vault card
- Type: feature
- Status: done
- Acceptance criteria:
  - [x] The Vault card's lines sit an even 8 px apart, with the same padding as the other cards; the link keeps a 48 px tap target.

### T352 Streak card: title top left, nights top right
- Type: feature
- Status: done
- Acceptance criteria:
  - [x] "The world streak" is the top-left title and the nights count sits in the top-right corner, with the pips below.

### T353 Meter card: big percent top right
- Type: feature
- Status: done
- Acceptance criteria:
  - [x] "The world is passing" is the top-left title with the verdict under it, and the big percent sits in the top-right corner, above the bar.

### T354 Shorter streak and meter cards
- Type: feature
- Status: done
- Acceptance criteria:
  - [x] Less blank space in the streak and meter cards: smaller big numbers (streak 44 px, meter 56 px), tighter spacing, and the streak link's 48 px tap target no longer adds height.

### T355 Best run under the streak title
- Type: feature
- Status: done
- Acceptance criteria:
  - [x] "Best N" sits right under "The world streak", beside the nights count, so no gap is left under the title and the count sits just above the bars.

### T356 Meter: "No one has finished yet" on one line
- Type: feature
- Status: in-progress
- Acceptance criteria:
  - [ ] The meter's empty reading never wraps inside itself; at 360 px it moves under the title instead of breaking.

### T357 Admin daily stats page
- Type: feature
- Status: in-progress
- Acceptance criteria:
  - [ ] `/admin/stats` (linked from /admin, a 404 for anyone not a signed-in admin, not indexed) shows, for a chosen game date (default today), a wide breakdown of the whole crowd: players, new players, day passes and fails, wins spread, quits, comebacks, per-game pass rates, score spread, near misses, play times, busiest hour and the change from the day before.
  - [ ] Only aggregates are shown: no player ids or other per-player rows.

## M13 Crowd stats

Goal: the owner finishes a scored day and sees, per game, how they did against tonight's crowd ("You beat 72% of tonight's players at Swift Sum"); `/history` opens with shared records of the whole crowd (best world streak, biggest Vault, busiest night, hardest night survived); and `/me` shows their own days, pass rate, streaks and best score per game, clearly marked as living in this browser. No names, no ranks, no lists of other players anywhere.

Planning notes for M13 (owner decision 2026-12-19, recorded in DECISIONS; supersedes T304):

- **Why no ranked leaderboard.** A player is a signed cookie and a private window is a fresh player, so ranks are meaningless and gameable, and they pull against the shared "everyone vs Cynic" theme. All crowd numbers are aggregates over many players.
- **Percentile rules (judgment calls, record each in DECISIONS):** (1) only scored, submitted attempts of players whose day is `counted` in `day_results` (so flagged and over-limit days are out, as for the meter) go into the distribution; (2) "beat" means a strictly lower score among the other counted players that game that day; ties beat nobody; the figure is rounded down to a whole percent; (3) nothing shows until the sample (counted players, the player included) reaches `MIN_PERCENTILE_SAMPLE`, placeholder 20, a named constant in `src/config`; (4) it is live, not a snapshot: computed at page view from the day's data so far (it can move until the day closes; say "tonight so far" in the copy when the day is still open); (5) the server looks up the player's own score from their own attempt, never from a client-sent value; (6) the percentile goes through a `security definer` function that returns only counts (sample, below, equal), executable by `service_role` only, so no other player's row is ever readable.
- **Records** need no migration: `game_days`, `streak_runs`, `vault_deposits` are public, and `game_day_counters` is read with the server's admin client in a server component. They live on `/history` (it is about the whole crowd's days; `/vault` stays about money and Cynic).
- **Personal stats** need no migration: read server side with the admin client for the cookie's player ID (`readPlayerId`, never creating a player), only that player's rows. Location is a new `/me` page, linked from the footer and from the results page. It is `noindex`.
- Score numbers: games whose score is hidden from players (bank games) keep it hidden everywhere in M13; percentile lines are fine for them (they reveal a rank band, not the score), but `/me` shows days won and played for those games instead of a best score. Follow the existing results-page rule for which games show scores.
- Tone: dry Cynic voice, no em dashes, no emojis, UI guidelines v4. The Open DESIGN item "Results page after the run (percentile, score distribution, history)" is covered here for percentile and history; a score distribution chart is not built.

### T326 Crowd percentile function and index
- Type: infra
- Status: done (#270)
- Depends on: none
- Acceptance criteria:
  - [ ] A migration adds `public.crowd_percentile(p_user uuid, p_date date, p_challenge text)` returning one row `(sample integer, below integer, equal integer)` or no row: `sample` counts submitted attempts with a non-null score for that date and game whose player's `day_results.counted` is true; `below` and `equal` count the other counted players' scores strictly lower than and equal to the caller's own stored score (taken from `attempts`, never passed in). No row when the player has no submitted, counted attempt for that game and day.
  - [ ] `security definer`, `set search_path = ''`, revoked from `public`, `anon`, `authenticated`; granted to `service_role` only. An index on `attempts (game_date, challenge_type)` supports it (skip if one exists, say which).
  - [ ] pgTAP: with scores 10, 20, 20, 30, 40 for one game and day, the player with 20 gets sample 5, below 1, equal 1; the top player gets below 4; a player with an over-limit or flagged (uncounted) day gets no row and does not change the others' `sample`; an unsubmitted attempt is ignored; another game or date is ignored; `anon` and `authenticated` cannot execute it.
  - [ ] `npm run test:db` passes; the `table_grants` pin test passes (no new tables, so no grant changes expected; confirm).
  - [ ] Generated database types (`database.types.ts`) are updated if the repo generates them.
- Notes: Full review (migration, RLS, scoring data). The owner runs `npx supabase db push --remote` before merge; the function is only called by later tasks, so a push first is safe. Judgment calls 1, 2, 5, 6 in the M13 planning notes.
- needs-human: Run `npx supabase db push --remote` before this PR merges (CLAUDE.md, deployment).

### T327 Percentile library and wording
- Type: feature
- Status: done (#270)
- Depends on: T326
- Acceptance criteria:
  - [ ] `MIN_PERCENTILE_SAMPLE` (placeholder 20) lives in `src/config` as a named constant with a comment saying it is a placeholder.
  - [ ] A pure function `percentileOf({ sample, below })` returns `floor(100 * below / (sample - 1))`, or `null` when `sample < MIN_PERCENTILE_SAMPLE`. Table tests: sample 21, below 15 gives 75; below 0 gives 0; below 20 gives 100; sample 19 gives null; ties (equal) do not change the result.
  - [ ] A wording function turns `(percentile, gameName, dayOpen)` into a line such as "You beat 72% of tonight's players at Swift Sum." (day still open: "...tonight so far"); percentile 0 reads dry and non-shaming ("Everyone else did better at Confusing Colors. Cynic notes it."); no em dashes, no exclamation marks. Exact text pinned for 72, 100, 0 and the open-day variant.
  - [ ] `readCrowdPercentiles(db, playerId, gameDate, games)` calls the function once per game of the day with the service-role client, returns `{ challenge, percentile }[]`, skips games with no row, and throws with a clear message on a database error (never returns a partial silent success). Unit tests with a stub client cover rows, no row and error.
  - [ ] `npm run verify` passes; coverage thresholds unchanged or higher.
- Notes: Light review (no migration of its own), but it reads scoring data: ask the quality reviewer to check the call arguments against T326. Percentile rounds down so "100%" only appears when every other counted player scored strictly lower.

### T328 Show the crowd percentile on the results page
- Type: feature
- Status: done (#270)
- Depends on: T327
- Acceptance criteria:
  - [ ] After a decided day, `/play/results` shows a "Against tonight's crowd" block with one line per game that has a percentile, in the game's lineup order, styled per UI guidelines v4 (poster look); games with no percentile (sample below the minimum) show nothing, and if no game has one the block is absent.
  - [ ] The values come only from the server (`readCrowdPercentiles` in the page); no client code receives a score or any other player's data. Component test: given `[{ challenge: "flash-count", percentile: 72 }]` the block renders the pinned line from T327; given an empty list it renders nothing.
  - [ ] The existing results page tests pass unchanged except for added coverage; the share card text is unchanged (percentile never enters the share text).
  - [ ] Playwright: a local run seeded with 20 or more counted players (use `seed:dev` or a test helper that refuses non-local URLs) shows the line for the player's game; with fewer players the block is absent.
  - [ ] `npm run verify` and `npm run test:e2e` pass.
- Notes: Full review is already required by batch M13-a (the batch includes T326), so run all three reviewers once. Update the results page doc comment that says percentiles are left out (DECISIONS T157). The Playwright seeding needs counted players with submitted scores for the day; reuse the existing seed helpers rather than adding a script if one fits.

### T329 Shared records library
- Type: feature
- Status: done (#271)
- Depends on: none
- Acceptance criteria:
  - [ ] A pure function `computeRecords({ runs, deposits, days })` returns: best world streak ever (longest `streak_runs.length`, open run included, with its start date and whether it is still running); biggest single-cycle Vault (the largest sum of `vault_deposits.amount_cents` per `cycle_number`, with the cycle number) and total ever deposited; busiest night (the closed day with the most counted completed players, from `game_day_counters.completed_days`, with its date); hardest night survived (the survived day with the lowest `final_pass_rate`, with the rate, its survival threshold and the date). Each record is `null` when there is no data for it.
  - [ ] Table tests with fixed fixtures pin exact values, including: two runs (the longer wins), an open run longer than all closed ones, a tie for busiest night (the earlier date wins), a broken day with a lower rate than a survived day (ignored for "hardest survived"), and empty inputs (all `null`).
  - [ ] `readRecords(db)` reads the four tables with the server client, uses only closed days for the day records, and throws on a database error. Unit test with a stub client.
  - [ ] No individual player appears in any record; the code reads only aggregate columns (`completed_days`, not `day_results`).
  - [ ] `npm run verify` passes; the new file counts as streak logic for the 90% coverage rule.
- Notes: Light review; ask the quality reviewer to check the semantics of `streak_runs` (an open run has `end_date` null) and cycles (each cycle starts a fresh streak, DECISIONS 2026-12-16). Amounts are cents; format with the existing money helper. The picks (streak, Vault, busiest, hardest) are judgment calls: record them. Pass-rate-based records read `final_pass_rate`, which already leaves out flagged and over-limit days (T298).

### T330 Records section on `/history`
- Type: feature
- Status: done (#271)
- Depends on: T329
- Acceptance criteria:
  - [ ] `/history` page 1 opens with a "Records" panel above the table (pages 2 and up do not show it), with one row per non-null record in the poster look, each with its figure in the display face and a one-line caption (for example "Longest world streak: 14 nights, still running" and "Hardest night survived: 61% against a line of 60%"). Rows with no data are omitted; with no records at all the panel is absent.
  - [ ] The caption copy is pinned by component tests for each record and for the "still running" and ended variants; no em dashes, no names, no player counts below the records' own figures.
  - [ ] The panel renders at 360 px with no horizontal scroll (checked in T333).
  - [ ] Existing history page and table tests pass unchanged.
  - [ ] `npm run verify` passes.
- Notes: Light review. Recommend `/history` over `/vault` (see planning notes); `/vault` already shows the total and past donations. Keep the page cache behaviour as it is today; if it is cached, say how long records can be stale in the PR.

### T331 Personal stats library
- Type: feature
- Status: done (#272)
- Depends on: none
- Acceptance criteria:
  - [ ] A pure function `personalStats({ days, attempts, today })` takes the player's `day_results` rows (`game_date`, `wins`, `losses`, `outcome`, `counted`) and submitted attempts (`challenge_type`, `score`), and returns: days played (days with an outcome), days passed, pass rate as a whole percent (null when no days played), current personal streak, best personal streak, and best score per game.
  - [ ] Personal streak = consecutive game dates with outcome `passed`, over all the player's days regardless of `counted` (this is their own record, not the meter). The current streak counts back from `today`, and today having no outcome yet does not break it; a failed or missing earlier date does. Table tests: [d1 pass, d2 pass, d3 fail, d4 pass] gives best 2, current 1 with today = d4; pass on d1 and d2, nothing yet on d3 with today = d3 gives current 2; a gap day breaks it; empty gives zeros and null rate.
  - [ ] Best score per game is the highest score in the game's own direction (use the existing engine/score helpers to know whether higher is better) and is `null` for games whose score is hidden from players, which instead report days won and played.
  - [ ] `readPersonalStats(db, playerId, today)` reads only rows for that player ID and throws on a database error; unit test asserts the `eq("user_id", ...)` filter is applied to both tables.
  - [ ] `npm run verify` passes.
- Notes: Light review. Reads attempts and results but changes nothing. The "own record regardless of counted" rule and the choice of pass-based personal streak are judgment calls: record them. Check how scores are compared in the results page and the scoring code before writing the best-score rule.

### T332 `/me` page and links
- Type: feature
- Status: done (#272)
- Depends on: T331
- Acceptance criteria:
  - [ ] `/me` ("Your stats") shows days played, days passed with the pass rate, current and best personal streak, and best score or days won per game, in the poster look, with a visible note: "These stats live in this browser. Clear your cookies or use a private window and they start over." The page is `noindex` and never creates a player: with no valid cookie it shows a dry empty state ("Nothing yet. Play tonight's games.") with a link to `/play`.
  - [ ] Data comes only from the cookie's own player (via `readPlayerId`); no query parameter or path selects another player. Test: a request with player A's cookie never renders player B's numbers (stub client asserts the filter).
  - [ ] A "Your stats" link appears in the footer on every page (sitewide, per UI guidelines) and on the results page; the header is unchanged. No link in the sitemap.
  - [ ] The existing test that bans words and links from public pages is updated only where "stats" is concerned; no banned words ("prize", "rules", "sign in" and so on) appear.
  - [ ] Component tests pin the empty state, a normal state and the "still running" current streak; the page renders at 360 px (checked in T333).
  - [ ] `npm run verify` and `npm run test:e2e` pass.
- Notes: Light review. Recommend a new `/me` page over a section of `/history` because `/history` is public and shared and `/me` is private to the cookie; the cookie caveat is stated on the page. Do not read or print cookies in logs.

### T333 M13 end-to-end and phone checks
- Type: feature
- Status: done (#273)
- Depends on: T328, T330, T332
- Acceptance criteria:
  - [ ] One Playwright flow: a fresh visitor plays the day, sees the results page (percentile block present when the seeded crowd reaches the minimum, absent when it does not), opens `/history` and sees the Records panel, and opens `/me` showing their own day; a second browser context (fresh player) sees `/me` with the empty state and none of the first player's numbers.
  - [ ] A 360 px check on `/play/results`, `/history` page 1 and `/me`: no horizontal scroll, text readable.
  - [ ] The public-page word test (T305) and the em dash check now include `/me`; both pass.
  - [ ] No response of any new route or page contains another player's ID or score (assert on the page HTML for the seeded crowd's IDs).
  - [ ] `npm run verify` and `npm run test:e2e` pass; coverage thresholds unchanged or higher.
- Notes: Light review. Meter-under-load checks stay as they are.

### T334 Docs for M13
- Type: docs
- Status: done (#273)
- Depends on: T333
- Acceptance criteria:
  - [ ] `docs/DECISIONS.md` has an entry (dated with the day of the work) for each M13 judgment call: percentile rules (counted only, strictly-lower ties, rounded down, minimum sample placeholder 20, live not snapshot, bank-game wording), the choice of records, records on `/history`, `/me` as a new page, own-record personal streak. The 2026-12-19 owner decision entry already exists; link to it.
  - [ ] `docs/NEEDS_HUMAN.md` has a "please confirm" entry for the minimum sample size, the records list and the `/me` location, and the DESIGN.md wording entry (written during planning) is kept up to date.
  - [ ] `README.md` mentions `/me`, the records and the percentile only if it lists pages today; no new environment variables are needed (say so).
  - [ ] Docs only; `npm run verify` passes.
- Notes: Light review (docs only). Close the batch with the maintainer run, at most two proposals.

### T335 One helper for database enum guards and lookup errors
- Type: maintenance
- Status: done (#275)
- Depends on: none
- Acceptance criteria:
  - [ ] `dbOutcome` (`src/lib/streak/records.ts`) and `dbDayOutcome` (`src/lib/streak/personal.ts`) become one generic guard (beside `src/lib/db/numeric.ts`), unit-tested for accepted and rejected values.
  - [ ] The repeated `if (reply.error) throw new Error(\`X lookup failed: ...\`)` blocks in `records.ts`, `personal.ts` and `crowd.ts` use one small helper; the messages stay the same.
  - [ ] `npm run verify` passes; no behaviour changes.
- Notes: Maintainer proposal (M13). Light review.

### T336 Pin the M13 stats edge cases
- Type: maintenance
- Status: done (#275)
- Depends on: none
- Acceptance criteria:
  - [ ] `personalStats`: a streak across a month and a year boundary, and duplicate dates, give the right current and best streak.
  - [ ] A test iterates `CHALLENGE_TYPES` and checks `best` is null exactly where `SCORE_SHOWN` is false, so a new game cannot skip the flag.
  - [ ] `percentileOf` at exactly `MIN_PERCENTILE_SAMPLE`, and `computeRecords` ties on pass rate, are pinned if not already.
  - [ ] `npm run verify` passes; coverage thresholds not lowered.
- Notes: Maintainer proposal (M13), trimmed: the readers' error paths are already unit-tested. Check the coverage report first and add only what is missing. Light review.

## M12 Visual redesign: blackout-red propaganda poster

Goal: the owner opens the site and sees the approved poster look on every player-facing page (home matches `docs/mockups-m12-home.dc.html`), with real Vault, meter and streak data, and plays a full day on a phone with every game readable on the dark grainy background. Behaviour, data and rules do not change.

Planning notes for M12 (written so builders do not need the mockup to understand the look; the mockup is still the reference for exact sizes):

- **UI only.** No migrations, no route-handler or scoring changes, no new environment variables. Components keep their data props; restyle them and change markup only where the new layout needs it. Existing component tests keep passing (update selectors and text only where copy changes, and say so in the PR).
- **Tone change.** The owner loosens "adult, dry, understated" to "not designed for kids". Bright, bold colour is fine. Agents cannot edit `docs/DESIGN.md`, so nothing here depends on a DESIGN.md change: T322 adds a NEEDS_HUMAN entry proposing the new wording for DESIGN.md "Cynic and the brand" and UI guidelines v4 states the loosened rule itself.
- **Palette.** Near-black grainy ground `#0C0C0C` (3px dot grain: `radial-gradient(rgba(237,230,214,0.04) 1px, transparent 1px)` at `3px 3px`, plus a vignette `radial-gradient(ellipse at 50% 40%, transparent 40%, rgba(0,0,0,0.7) 100%)`). Cream text `#EDE6D6` (headline cream) and `#D9D2C3` (body). Muted greys `#9A9387` (secondary text) and `#7A746A` (labels); `#5E5850` for scale labels only if it passes the contrast test, otherwise use `#7A746A`. Borders `#222`, `#2A2A2A`, `#1E1E1E`. One loud accent: blackout red `#E5322B`, with a glow token (red at `AA` alpha) and a haze token (red at `40` alpha). **No gold anywhere except Cynic's monocle** (`#FFC800`). The v3 gold ("mint") and terracotta ("tangerine") tokens go away; keep token names only if renaming would exceed the size limit, and then record it in DECISIONS.
- **Fonts, via `next/font/google` in `src/app/layout.tsx`** (replacing Oswald and Manrope): Alfa Slab One (poster headlines, money like `$42`, list numerals, buttons), Big Shoulders Display 800 and 900 (wordmark, big stats like `78%` and `14`, timer), Work Sans 400, 500 and 700 (body). Expose them as CSS variables.
- **Header.** Slim dark bar, 1px `#222` bottom border; small red keyhole icon plus "Cynic's World Streak" wordmark in Big Shoulders 800, 18px, letter-spacing 3px, uppercase, grey `#9A9387`; countdown to the deadline on the right in red, Big Shoulders 800, 16px.
- **Hero banner.** Full-width red block (`#E5322B`) with a torn bottom edge: `clip-path: polygon(0 0, 100% 0, 100% 92%, 94% 96%, 86% 91%, 74% 97%, 62% 93%, 50% 98%, 38% 92%, 26% 97%, 14% 93%, 5% 97%, 0 94%)`. A large cream keyhole at the right edge, 150 px wide, opacity 0.22, partly off-canvas. Text, Alfa Slab One 46px, line-height 0.98, uppercase: "Humanity will fail." in near-black `#121212`, "Prove me wrong." in cream `#EDE6D6`; subtitle Work Sans 14px weight 500, near-black, max width 280px: "Every day the world holds its streak, Cynic pays into the Vault."
- **Vault card.** Bordered panel (`1px #2A2A2A`, background `rgba(0,0,0,0.35)`). Left, an 88 px round vault door: radial gradient `#2A2626` to `#0A0A0A`, inset 2px `#333` ring, an inner dashed 2px `#3A3A3A` ring inset 9px, and a red keyhole with a red glow in the middle. Right: label THE VAULT (11px, 700, letter-spacing 3px, `#7A746A`), the total in Alfa Slab One 42px cream (`$42`), and "+$3 tonight, if you survive." in 13px `#9A9387` (tonight's stake comes from the real ladder).
- **Meter panel.** Label THE WORLD IS PASSING. The pass rate in Big Shoulders 900, 74px, cream (`78%`), beside "**N points** above the line. For now." (N in bold red; the variant below the threshold reads "N points below the line." plus a short dry second line, no exclamation marks). Below, a 28 px bar on `#141414` with an inset `#2A2A2A` outline: a red-hatched zone from 0 to the threshold (`repeating-linear-gradient(135deg, haze 0 6px, transparent 6px 12px)`), a cream gradient fill (`#4A4540` to `#EDE6D6`) from 0 to the current rate, 10% tick marks, a white 3px marker with a white glow at the current rate (extends 6px above and below the bar) and a red 3px line with red glow at the threshold (extends 10px). Scale labels: `0`, centred at the threshold "60% · THE LINE" in red (the 60 is the real setting, never hard-coded), and `100`. Values come from the real meter response and settings. The existing rule that hides the live meter in the final `METER_HIDE_HOURS` and when the day is not open stays: the hidden state gets the same panel styling with the existing hidden message.
- **Streak panel.** Left: the streak count in Big Shoulders 900, 54px, with NIGHTS (10px, letter-spacing 3px) beneath. Right: label THE WORLD STREAK; a row of pips 18 px high with 3 px gaps: past nights `#6E6860`, the latest night `#EDE6D6` with a soft cream glow, and the next night a red dashed 1px outline; then "Tonight makes **N+1**. Or zero." (12px `#9A9387`, N+1 bold cream). **Pip cap rule (judgment call, record in DECISIONS):** show at most 15 pips: the last 14 past nights (or fewer if the streak is shorter), the latest glowing, and the dashed "tonight" pip is part of the 15. For streaks longer than 14, the left-most pip is replaced by a narrow "+" marker (aria-label "N earlier nights") so the row never wraps or scrolls. A streak of 0 shows only the dashed pip and "Tonight makes 1. Or zero." is replaced by a dry line such as "Tonight starts it. Or doesn't." (no em dashes). The row is `aria-hidden`; the number carries the meaning.
- **Orders.** Label TONIGHT'S ORDERS with a `1px #2A2A2A` underline; each row has a red Alfa Slab One numeral (20px, width 22px), the game name (Work Sans 500, 17px) and a `1px #1E1E1E` divider; played games keep their existing won, lost or to-play status, shown as a small right-aligned word. Below, a full-width red button "Report for duty": Alfa Slab One 20px, uppercase, near-black text `#0C0C0C`, red background, `box-shadow: 0 0 30px haze`. When all games are played, the button label and target keep today's existing behaviour (for example "See your results").
- **Sign-off.** Cynic's face mark (64 x 54 px, aria-hidden): an oval left eye (13 x 9 px, red, red glow), a round right eye (10 px, red, red glow) wearing a gold monocle ring (18 px, 2px `#FFC800` border) with a dotted gold chain curving outward and down towards the ear (SVG path `M45 16 C49 24 55 30 54 46`, stroke 1.2, dasharray `1.6 1.2`), and the keyhole (14 x 20 px, red glow) as the mouth, below and between the eyes. **Never draw an eye behind the keyhole; the keyhole is Cynic's mouth.** Next to it Cynic's line (Work Sans 15px, `#B5AE9F`; reuse the existing `CYNIC_LINES.firstVisit` copy unless the owner changes it) and a red Alfa Slab signature.
- **The keyhole** is the brand mark: SVG `viewBox="0 0 26 38"`, `<circle cx="13" cy="11" r="9"/>` plus `<path d="M8 17 L18 17 L21 37 L5 37 Z"/>`. One shared component draws it everywhere; nothing else re-draws it.
- **Judgment call for the owner (em dash).** The mockup sign-off is "— C." but UI guidelines ban em dashes in UI text. The plan builds the sign-off as a plain "C." with the keyhole-red typographic styling and no dash (recommended: it keeps the rule and a lint-style test simple). If the owner wants the dash, they say so and a one-line change plus an allowed-list entry in the em-dash test does it. Record in DECISIONS and add a "please confirm" entry in NEEDS_HUMAN (T322).
- **Game colours.** Canvas games and CSS Module game styles must stay readable on `#0C0C0C`. Confusing Colors keeps its four ink colours distinguishable from each other and from the ground; if the loud red accent is too close to the "red" ink, the ink tokens (`--fs-color-ink-*`) stay independent of the accent and are not retuned unless a contrast check forces it (record any change).
- **Leaderboards (T304) stay on hold.** M12 does not touch it.
- **Admin pages** get no redesign. They only need to keep working with the new tokens (readable, no broken layout).
- **Motion and accessibility.** The red glows are static; no new animation is required. `prefers-reduced-motion` handling in `globals.css` stays. Focus ring uses the red accent or cream, whichever passes AA on the ground. Decorative SVG is `aria-hidden`.

### T308 UI guidelines v4, tokens, fonts and grain background
- Type: feature
- Status: done
- Depends on: none
- Acceptance criteria:
  - [ ] `docs/UI_GUIDELINES.md` gets a version 4 section that supersedes the v3 look: the palette, fonts, grain, header, banner, panel, button and list-numeral rules from the M12 planning notes, and the loosened tone ("not designed for kids; bright, bold colour is fine"). It lists which v2 and v3 rules still apply (CSS Modules, tokens, no Tailwind, back buttons, spinners, no emojis outside the share text, no em dashes in UI text, contrast AA) and marks the v3 gold and terracotta look as replaced.
  - [ ] `src/app/tokens.css` defines the v4 tokens (ground, cream, body, grey, label grey, border greys, red, red glow, red haze, monocle gold, display, stat and body font variables) and removes the v3 gold and terracotta tokens, or maps them to v4 values if renaming would exceed the size limit (recorded in DECISIONS). No component CSS hard-codes a colour that has a token.
  - [ ] `src/app/layout.tsx` loads Alfa Slab One, Big Shoulders Display (weights 800 and 900) and Work Sans (400, 500, 700) with `next/font/google` and no longer loads Oswald or Manrope; `src/app/layout.test.ts` is updated to check the new variables.
  - [ ] `globals.css` paints the body with the grain and vignette on `#0C0C0C` (not a gradient that scrolls with a fixed attachment on mobile), link colour is cream with a red hover, and the focus ring passes AA on the ground.
  - [ ] The existing contrast unit test covers the v4 token pairs: cream and body text on ground at least 4.5:1, label grey on ground at least 4.5:1 (use `#9A9387` or lighter if `#7A746A` fails for small text and record it), near-black on red button at least 4.5:1, red on ground at least 3:1 for large or bold text only (the test names which pairs are large-text pairs).
  - [ ] `npm run verify` passes; pages still render without layout breakage at 360 px (existing Playwright screenshot check still passes).
- Notes: Light review. This task changes the look of every page by token alone; the page-specific work follows in later tasks. Do not edit `docs/DESIGN.md`. The tone wording change for DESIGN.md is proposed in T322.

### T309 Keyhole and Cynic face components
- Type: feature
- Status: done
- Depends on: T308
- Acceptance criteria:
  - [ ] `src/components/brand/Keyhole.tsx` renders the SVG (`viewBox="0 0 26 38"`, circle `cx=13 cy=11 r=9`, path `M8 17 L18 17 L21 37 L5 37 Z`) with props for size, fill colour (default red token) and an optional glow; it is `aria-hidden` and has a component test that checks those geometry values.
  - [ ] `src/components/brand/CynicFace.tsx` renders the 64 x 54 face from the notes: an oval left eye, a round right eye with a monocle ring and chain path, and the shared `Keyhole` as the mouth. A test asserts exactly two eye elements, one monocle ring, one chain path, one keyhole, that the keyhole sits below both eyes (no eye element overlaps its bounding box in the layout data or class contract), and that the root is `aria-hidden`.
  - [ ] The monocle gold token is used only by `CynicFace`; a unit test greps `src/**/*.css` and `*.tsx` and fails if the monocle token appears anywhere else.
  - [ ] Both components have CSS Module styling using tokens only.
  - [ ] `npm run verify` passes.
- Notes: Light review. No page uses them yet except what T310 and T314 add; keep the components small. Accessibility: neither carries text.

### T310 Site header bar and countdown
- Type: feature
- Status: done
- Depends on: T309
- Acceptance criteria:
  - [ ] The site header (`AccountHeader` or its replacement in `layout.tsx`) renders a slim bar with a 1px `#222` bottom border (token), the small red `Keyhole`, and the wordmark `GAME_NAME` in grey Big Shoulders caps; the wordmark links to `/`. The sign-in controls stay hidden while `ACCOUNTS_ENABLED` is off, and the admin-only sign-out still shows for admins. Existing `AccountHeader` tests pass, updated only for markup changes.
  - [ ] The home page shows the deadline countdown in the header's right side in red Big Shoulders (`Countdown` restyled; it shows the existing "closes in" hours, minutes, seconds format `HH:MM:SS`, and the existing countdown behaviour (ticking, reload at deadline, hydration marker) is unchanged). On other pages the header shows the wordmark only, unless `Countdown` is already shown there today.
  - [ ] At 360 px the wordmark and countdown fit on one line without wrapping (Playwright check) and the header has an accessible name (`banner` landmark).
  - [ ] `npm run verify` passes.
- Notes: Light review. Check `src/components/Countdown.tsx` and `src/app/page.module.css` before moving the countdown; the home page currently renders it inside its own `header`, which becomes the global header's concern. If moving it needs a client-side context, prefer keeping `Countdown` in the home page's markup and positioning it with CSS in the header row.

### T311 Hero banner and Vault card
- Type: feature
- Status: done
- Depends on: T309
- Acceptance criteria:
  - [ ] A `Hero` component (`src/components/home/Hero.tsx`) renders the red banner with the torn bottom edge `clip-path` from the notes, the faded cream keyhole at the right, "HUMANITY WILL FAIL." in near-black and "PROVE ME WRONG." in cream (Alfa Slab 46px, shrinking with `clamp` below 360 px so neither line wraps mid-word at 320 px), and the subtitle. The text is in the DOM as written (the uppercase is CSS), and the home page's single `h1` is the two headline lines, replacing the visually hidden `h1`. Component test checks the text and the single `h1`.
  - [ ] `VaultPanel` renders the vault-door card from the notes (88 px round door, dashed inner ring, glowing red keyhole via `Keyhole`), THE VAULT label, the real total in Alfa Slab 42px and "+$N tonight, if you survive." with N from the real ladder. Existing `VaultPanel` tests pass with only markup updates; the empty-Vault and failed-read states are still handled and styled in the same card.
  - [ ] Money is formatted as before (no new formatter); no em dashes appear in the new copy (existing em-dash test passes).
  - [ ] `npm run verify` passes.
- Notes: Light review. The subtitle copy comes from the owner's mockup; if `CYNIC_LINES` already holds hero copy, add the new lines to `src/config/cynic.ts` rather than inlining them in the component.

### T312 Meter panel (THE WORLD IS PASSING)
- Type: feature
- Status: done
- Depends on: T308
- Acceptance criteria:
  - [ ] `Meter` is restyled as the poster panel from the notes (label, big Big Shoulders pass rate, "N points above the line. For now." with N in red bold; "N points below the line." variant; thick bar with red hatched zone from 0 to the threshold, cream gradient fill to the current rate, 10% ticks, white glowing current-rate marker, red glowing threshold line; scale labels `0`, `<threshold>% · THE LINE`, `100`). The half-circle gauge SVG is removed. All of the existing data logic (polling, loading, error, no-data, `standing()`, singular "1 point") is unchanged.
  - [ ] Component tests with fixed meter bodies: passRate 0.78 and threshold 0.6 renders "78%", "18 points" and "above the line", marker at `left: 78%` and line at `left: 60%`; passRate 0.55 and threshold 0.6 renders "5 points" and "below the line"; passRate exactly equal to the threshold counts as above; threshold 0.7 renders "70% · THE LINE" and the line at `left: 70%` (nothing hard-coded to 60); null threshold hides the line and label without crashing; passRate 1.0 and 0 keep the marker inside the bar.
  - [ ] When the day is not open or inside the `METER_HIDE_HOURS` window (use fake timers), only the hidden message is shown, in the same panel styling, and the pass rate, bar, marker and threshold line are absent from the DOM (a test asserts this; no number leaks).
  - [ ] The bar has `role="img"` with an `aria-label` that states the pass rate and the threshold (for example "Pass rate 78%, line at 60%"); the decorative zones are `aria-hidden`. Text contrast on the panel passes AA (extends the T308 test with the panel's pairs if they are new).
  - [ ] `npm run verify` passes.
- Notes: Full review (the meter). Use the real meter fetch and settings only; do not change the endpoint, polling interval or cache headers. Check `src/components/Meter.test.tsx` and its module CSS for the current structure.

### T313 Streak panel
- Type: feature
- Status: done
- Depends on: T308
- Acceptance criteria:
  - [ ] `StreakPanel` is restyled as in the notes: big streak count with NIGHTS (singular NIGHT for 1 via the existing `streakUnit`), label THE WORLD STREAK, the pip row, "Tonight makes **N+1**. Or zero."
  - [ ] A pure helper `pipsFor(current)` returns the pip list under the cap rule in the notes. Unit tests: 0 gives only ["tonight"]; 1 gives ["latest", "tonight"]; 14 gives 13 "past", "latest", "tonight" (15 pips, no "+" marker); 15, 100 and 365 give a "+" marker first, then 12 "past", "latest", "tonight" (15 entries: the "+" replaces the left-most past pip). Property check: for any `current` from 0 to 1000 the list has `min(current, 14) + 1` entries (15 at most), the last is always "tonight", the second-to-last is "latest" when `current > 0`, and a "+" marker is present exactly when `current > 14`.
  - [ ] The pip row is `aria-hidden`; at 360 px it does not wrap or overflow (Playwright check in T321). The best run, the two-week bars and yesterday's result that the panel shows today are kept (restyled), unless they do not fit, in which case they move under the pip row in smaller text; nothing is deleted. The unavailable state keeps its message in the same card styling.
  - [ ] Existing `WorldStreak` tests pass with markup updates only.
  - [ ] `npm run verify` passes.
- Notes: Full review (the streak display). Judgment call: the 15-pip cap is recorded in DECISIONS in T322 with "please confirm". Do not change the streak calculation in `src/lib/streak`. For `current = 14` there are 13 past pips, the glowing latest and tonight; above 14 the left-most past pip becomes "+".

### T314 Home page assembly: orders, sign-off and layout
- Type: feature
- Status: done
- Depends on: T310, T311, T312, T313
- Acceptance criteria:
  - [ ] `TodaysGames` renders TONIGHT'S ORDERS: label, numbered rows (red Alfa Slab numeral, game name, small status word for won, lost or to-play), dividers, and the red glowing "Report for duty" button (a `LinkButton` variant, Alfa Slab 20px uppercase, near-black text on red, `box-shadow` glow). The button still links to `/play` and keeps the existing all-played behaviour and label. Existing `TodaysGames` tests pass with text updates only (list them in the PR).
  - [ ] A `CynicSignOff` component renders `CynicFace`, the Cynic line and the signature from the notes, using the plain "C." signature (no em dash); it has a test.
  - [ ] `src/app/page.tsx` stacks, in order: header (from T310), `Hero`, Vault card, `Meter`, streak panel, orders, sign-off, then `AdSlot name="home"` as before. The page keeps its `try/catch` fallback and single `h1`.
  - [ ] Playwright check: a fresh visitor at 360 px sees the "Report for duty" button within two scrolls (no more than twice the viewport height from the top) and there is no horizontal scroll; at 1280 px the content is a centred column no wider than 480 px, with the grain visible on both sides.
  - [ ] `npm run verify` and `npm run test:e2e` pass.
- Notes: Light review. This is the home page described by `docs/mockups-m12-home.dc.html`; compare against it by eye. Show the owner-facing difference list in the PR body. Ads remain outside the challenge as before.

### T315 Play flow and game shell
- Type: feature
- Status: done
- Depends on: T308, T309
- Acceptance criteria:
  - [ ] `/play`, `DayGames`, `PageShell`, `Surface`, `Button`, `LinkButton`, `BackButton`, `Spinner`, `DataTable` and the round/countdown components (`CountdownNumber`, `RoundCountdown`, `BankGauge`) use v4 tokens and fonts: poster headings in Alfa Slab, primary button in the red "Report for duty" style, secondary button as a cream outline, panels with the `#2A2A2A` border and dark translucent fill. Back buttons and spinners keep working.
  - [ ] Pre-game, in-game and game-over screens of `/play` show the same header bar and grain background, with no layout shift of the canvas (the canvas container size is unchanged; Playwright check that the canvas bounding box does not change when the new styles load).
  - [ ] The error boundary `src/app/play/error.tsx` uses the new styles and keeps its retry button and test.
  - [ ] At 360 px width no page in the play flow scrolls horizontally (Playwright check on `/play` before and after starting a game).
  - [ ] `npm run verify` passes.
- Notes: Light review. Do not change game logic, input handling or timing. Keep each game's own CSS Module for T317.

### T316 Results page
- Type: feature
- Status: done
- Depends on: T315
- Acceptance criteria:
  - [ ] `/play/results` is restyled: a poster heading for the verdict, the day's three results as numbered rows like the orders list, the result hero (`ResultHero`) in the red-accent look with Big Shoulders for the big number, the Vault and streak panels reused from T311 and T313 where the page shows them today, and the share section (card restyle in T320).
  - [ ] Win and loss states differ clearly without relying on colour alone (text label plus the red or cream treatment); `Confetti` stays but its colours come from tokens (no gold except none: use cream and red).
  - [ ] Existing results tests pass with markup updates only; the no-score-leak rules for bank games stay (no scores are shown where they are hidden today).
  - [ ] No horizontal scroll at 360 px (Playwright check in T321).
  - [ ] `npm run verify` passes.
- Notes: Light review. Copy and logic unchanged.

### T317 Practice hub and game colours
- Type: feature
- Status: done
- Depends on: T315
- Acceptance criteria:
  - [ ] `/practice`, `PracticeShell` and each practice page (stacking, inner-clock, flash-count, fair-split, echo-path, ink) use v4 styling: poster headings, numbered game list like the orders list, red primary buttons.
  - [ ] Every game's CSS Module and canvas renderer draw readable text and shapes on `#0C0C0C` (checked by a unit test per renderer where colours are constants: foreground colours in each renderer's palette have at least 3:1 contrast against the ground, or the test lists a documented exception). Any colour that fails is changed in the renderer constants only, with the game's existing engine tests untouched.
  - [ ] Confusing Colors: the four ink colours (`--fs-color-ink-red`, `-blue`, `-yellow`, `-black`) stay pairwise distinguishable (a unit test computes pairwise contrast or colour distance and requires every pair at least a set minimum, for example CIE76 delta E of 25) and each is visible against the ground and against its answer button background; the black ink gets the existing thin outline so it shows on `#0C0C0C`. If the red ink is too close to the accent red for the page, the ink stays as is and the answer buttons use a neutral cream outline rather than the accent.
  - [ ] Playwright smoke: each practice page loads and its canvas or main control is visible at 360 px.
  - [ ] `npm run verify` passes.
- Notes: Light review (renderers have no scoring effect). Do not change engine files, seeds or scoring. If changing a renderer constant touches more than a handful of files, split the work by game and note it in the PR.

### T318 History and Vault pages
- Type: feature
- Status: done
- Depends on: T311, T313
- Acceptance criteria:
  - [ ] `/history` and `HistoryTable` use v4 styling (dark table, cream numerals in Big Shoulders, red used only for failed days or accents, hatch pattern optional), keeping the existing columns and tests.
  - [ ] `/vault`, `VaultExplainer` and the Vault history list reuse the Vault card from T311 at the top, then the ladder and deposit history as poster-styled lists; the "ad revenue is not linked to the Vault" sentence and the charity and donation display stay.
  - [ ] Both pages show the header bar and grain and have no horizontal scroll at 360 px; tables scroll inside their own container if they must.
  - [ ] `npm run verify` passes.
- Notes: Light review. Copy unchanged.

### T319 Legal, error and not-found pages, admin tokens check
- Type: feature
- Status: done
- Depends on: T315
- Acceptance criteria:
  - [ ] `/privacy`, `/terms`, `LegalContent` and `SiteFooter` use v4 styling: Work Sans body, poster headings, readable line length (max about 65 characters), cream on dark with AA contrast.
  - [ ] A `src/app/not-found.tsx` and a root `src/app/error.tsx` (if they do not exist) render a poster-style message in Cynic's voice with a back-to-home link; a unit test renders each and checks the link and the single `h1`. (`global-error.tsx` is added only if Next requires it for the root layout.)
  - [ ] Admin pages (`/admin`, `/admin/settings`, `/admin/vault`, `/admin/flags`, `/admin/draw`, `/admin/signin`) and the hidden `/signin`, `/signup`, `/complete-profile` and `/rules` pages are not redesigned, but a Playwright check loads each as an admin (or at its public URL) and asserts that the main content is visible, no text is lower than 4.5:1 contrast by the token test, and there is no horizontal scroll at 1280 px. Anything broken by the token change is fixed with the smallest CSS edit.
  - [ ] The T305 forbidden-words test still passes.
  - [ ] `npm run verify` passes.
- Notes: Light review. Form controls (`form.module.css`, `Field`, `FormParts`) take the new tokens only.

### T320 Share card in the new look
- Type: feature
- Status: done
- Depends on: T315
- Acceptance criteria:
  - [ ] First check `src/components/ShareCard.tsx`, its module CSS and any share-image route under `src/app`. If the card is a styled on-screen block, it takes the v4 look (dark panel, red accent, Alfa Slab heading, tonight's Vault stake, spoiler-free emoji line unchanged). If any generated image exists (an `opengraph-image` or `ImageResponse` route), it is restyled to the same palette with fonts that do not need a network fetch at request time; if none exists, say so in the PR and add nothing.
  - [ ] The share text itself (what is copied or shared), including the call for help near the threshold and the permitted emojis, is byte-for-byte unchanged (existing share text tests pass without edits).
  - [ ] `npm run verify` passes.
- Notes: Light review. Emojis stay allowed in the share text only.

### T321 M12 end-to-end and 360 px checks
- Type: feature
- Status: done
- Depends on: T314, T316, T317, T318, T319, T320
- Acceptance criteria:
  - [ ] The existing M11 Playwright flow (fresh visitor, plays three games, results, Vault, share, admin close job, Vault history) passes unchanged except for selectors or text the redesign moved; list every changed selector in the PR.
  - [ ] A Playwright check at 360 px on home, play, results, practice hub, `/vault`, `/history`, `/privacy` and `/terms`: no horizontal scroll (`scrollWidth <= clientWidth`), the header fits on one line, and the "Report for duty" button is reachable within two screens on home.
  - [ ] A Playwright check at 360 px on home: the meter panel, the streak pip row and the Vault card each have a bounding box inside the viewport width, and the hero headline lines do not overflow.
  - [ ] A test fails if the monocle gold token or hex appears outside `CynicFace`, and if any em dash appears in rendered public pages (the signature is "C.").
  - [ ] `npm run verify` and `npm run test:e2e` pass; coverage thresholds unchanged or higher.
- Notes: Light review. Screenshot checks are not pixel-diffed.

### T322 Docs for the redesign
- Type: docs
- Status: done
- Depends on: T321
- Acceptance criteria:
  - [ ] `docs/DECISIONS.md` records each M12 judgment call: the 15-pip cap and "+" marker rule; the plain "C." signature instead of "— C."; any token renaming or mapping chosen in T308; the contrast exceptions or colour changes in T317; the header and countdown placement in T310.
  - [ ] `docs/NEEDS_HUMAN.md` gets "please confirm" entries for those calls and a proposal (not an edit) for new wording of DESIGN.md "Cynic and the brand": replace "adult, dry, understated" with "not designed for kids; bright, bold colour is fine", and update the palette line to blackout red on near-black with gold reserved for Cynic's monocle.
  - [ ] `README.md` is updated only if setup steps changed (they should not); the UI guidelines pointer in `CLAUDE.md`-adjacent docs is left alone (agents cannot edit `CLAUDE.md`).
  - [ ] The planning-note line in this file that says "every task follows `docs/UI_GUIDELINES.md` version 2" is not edited by the builder; instead NEEDS_HUMAN notes that the current version is 4.
  - [ ] No code changes. Then STOP and report to the owner for the M12 play-test with the instructions: run `npm run dev`, open `/`, compare with the mockup, play a day on a phone-width window, open `/practice`, `/vault`, `/history`, `/privacy`.
- Notes: Light review (docs only). Leaderboards (T304) remain on hold and are not mentioned as part of M12.

### T323 Remove the v2 token aliases
- Type: maintenance
- Status: done
- Depends on: T320
- Acceptance criteria:
  - [ ] No CSS uses `--fs-color-mint*`, `--fs-color-tangerine*`, `--fs-color-on-mint`, `--fs-color-ground-deep` or `--fs-color-meter-surface`; each use is moved to its v4 name and the alias block in `src/app/tokens.css` is deleted, with the palette test's alias check replaced by one asserting they are gone.
  - [ ] No component CSS hard-codes a colour that has a token (the page tasks leave some, for example Meter, BankGauge and RoundProgress).
  - [ ] `npm run verify` passes.
- Notes: Light review. From the T308 review.

### T324 Delete the dead PrizeCycle panel and its prize-line helpers
- Type: maintenance
- Status: done
- Depends on: none
- Acceptance criteria:
  - [ ] `src/components/PrizeCycle.tsx`, `.module.css` and `.test.tsx` are deleted; nothing references them.
  - [ ] `src/lib/prize.ts` loses the exports only PrizeCycle used (`prizeLine`, `cycleDayLine`, `GOAL_LINE`, `goalReachedLine`, `entriesLine`, `preseasonLine`, `PrizeSummary`, `readPrizeSummary`, and the cycle helpers if `/admin/draw`, `src/lib/draw.ts` and `WinnerPayout` do not need them), with their tests; `dollars` stays.
  - [ ] Coverage thresholds unchanged and passing; `npm run verify` passes; no behaviour change.
- Notes: About 350 lines, mostly deletions. Light review. From the M12 maintainer check.

### T325 Refresh the README after the Cynic pivot
- Type: maintenance
- Status: done
- Depends on: none
- Acceptance criteria:
  - [ ] The "Play-testing a prize cycle and the draw" paragraph is checked against the code and rewritten for the Vault and charity flow, or removed.
  - [ ] The rate-limits bullet names the limits active now; account sign-up and sign-in limits are marked inactive while `ACCOUNTS_ENABLED` is false, or removed.
  - [ ] Every `npm run` script named exists in `package.json`, and every env var named is in `.env.example` or `docs/DEPLOYMENT.md`.
  - [ ] Docs only; `npm run verify` passes.
- Notes: About 40 lines. Light review. From the M12 maintainer check.

## M11 Cynic pivot

Goal: the owner opens the site, sees Cynic's dark, understated voice and the Vault (total, tonight's stake, ladder, history), plays the day's three games with no sign-in, and sees a survived day add to the Vault after the close job. Admin can still sign in at an unlinked URL, edit the ladder and record a charity and donation.

Planning notes for M11:

- **Hidden, not deleted.** Accounts, sign-up, profiles, eligibility, prize, draw, entries, `/rules` and the rules checkbox stay in the code and database. No task drops a table, column, function or file of those features. Hiding means: not linked, not reachable by players (redirect to `/`), switched off by a setting, and `noindex`.
- **Tone.** Every user-facing task follows DESIGN.md "Cynic and the brand": adult, dry, understated, dark noir palette, no mascot, no emojis, no em dashes in UI text. Spec reviewers check it.
- **Recommended defaults for Open items** (record each in `docs/DECISIONS.md` and add a "please confirm" entry to `docs/NEEDS_HUMAN.md`; recommended; please confirm): each cycle starts a fresh streak (T286); flagged and over-limit attempts do not count toward the pass rate (T298); the per-IP daily limit is an admin-editable setting with a placeholder (T294).
- **Vault ladder** defaults: $2 for streak days 1-9, $3 for 10-19, $4 for 20-39, $5 for 40 and up. Deposits are never updated or deleted (a trigger rejects it); the close job inserts at most one per game day.
- **Charity vote is off-site.** The site only shows the chosen charity, the donation and the receipt once an admin records them.
- **Ad revenue** has no link to the Vault; the site says so plainly (T289).
- **Migrations:** each migration task says "owner runs `npx supabase db push --remote` before merge". Grant client privileges explicitly in the migration and list new tables in the grants pgTAP test (see T278).
- **Anonymous play:** the player ID is a server-issued random value in a secure, http-only, SameSite cookie. Reads and writes for players go through route handlers using the service role; anon and authenticated roles get no direct table access to player data.

### T282 UI guidelines v3 and Cynic design tokens
- Type: feature
- Status: done
- Depends on: none
- Acceptance criteria:
  - [ ] `docs/UI_GUIDELINES.md` gets a version 3 section: restrained dark palette, noir or corporate-villain type and spacing, no mascot or toy-like colours, Cynic as voice or wordmark only. It states which v2 rules still apply (CSS Modules, tokens, back buttons, spinners, no emojis outside share text, no em dashes).
  - [ ] The CSS-variable tokens are replaced with the dark palette (no component hard-codes colours); text contrast meets WCAG AA for body text, checked by a unit test over the token pairs.
  - [ ] The home, practice hub, play and history pages render with the new tokens; no layout regressions at 360 px width (Playwright screenshot check, not pixel-diffed).
  - [ ] `npm run verify` passes.
- Notes: Light review. Keep the change to tokens and global styles; copy comes in T283. Do not edit `docs/DESIGN.md`.

### T283 Name and Cynic voice
- Type: feature
- Status: done
- Depends on: T282
- Acceptance criteria:
  - [ ] The app name constant becomes "Cynic's World Streak" and is used for page titles, metadata, the header wordmark and the share text.
  - [ ] `src/config/cynic.ts` holds Cynic's lines (survived, broken, close call, deposit, first visit), dry and condescending, none addressed to children; a unit test checks each line is non-empty, has no em dash or emoji, and is under 140 characters.
  - [ ] Home, result and streak-broken screens use those lines; the one-sentence explanation from DESIGN.md appears on the home page.
  - [ ] `npm run verify` passes.
- Notes: Light review. Cynic is a voice, a wordmark or a silhouette; no character illustration. Existing tests that assert the old name are updated, not weakened.

### T284 Vault tables and ladder
- Type: infra
- Status: done
- Depends on: none
- Acceptance criteria:
  - [ ] A migration adds `vault_ladder` (from_streak_day, amount_cents; seeded 1/200, 10/300, 20/400, 40/500; unique from_streak_day, amount at least 0), `vault_deposits` (cycle_number, game_date unique, streak_day, amount_cents) and nullable `cycles` columns `charity_name`, `donated_on`, `donation_cents`, `receipt_url`, `charity_note`.
  - [ ] Row-level security is on for all new tables. Public read of `vault_ladder` and `vault_deposits`; writes only by the service role or admin RPC. A trigger rejects UPDATE and DELETE on `vault_deposits`.
  - [ ] A pure function `ladderAmount(ladder, streakDay)` in `src/lib/vault.ts` returns the amount of the highest `from_streak_day` not above the day. Unit tests: day 1 = 200, 9 = 200, 10 = 300, 19 = 300, 20 = 400, 39 = 400, 40 = 500, 365 = 500; a ladder missing day 1 throws.
  - [ ] pgTAP tests: policies exist, an update and a delete on a deposit fail, a second deposit for the same game date fails, grants match T278's pinned list (updated for the new tables).
  - [ ] `npm run verify` and `npm run test:db` pass.
- Notes: Full review (migration). Owner runs `npx supabase db push --remote` before merge. Amounts are stored in cents to avoid float errors.

### T285 Close job deposits into the Vault
- Type: feature
- Status: done
- Depends on: T284
- Acceptance criteria:
  - [ ] When the daily close marks a day survived, it inserts one `vault_deposits` row in the same transaction, with `streak_day` equal to the new streak length and `amount_cents` from the ladder at that moment. A broken day inserts nothing.
  - [ ] Running the close twice for the same game date leaves one deposit (insert uses the unique game date, on conflict do nothing) and does not change the streak twice.
  - [ ] pgTAP: streak days 1, 9, 10 and 40 deposit 200, 200, 300, 500; a broken day then a survived day deposits 200 (streak day 1 again); running close twice yields one row; editing the ladder afterwards does not change past deposits.
  - [ ] `simulate:days` (local only) shows deposits for the simulated days.
  - [ ] `npm run test:db` and `npm run verify` pass.
- Notes: Full review (migration, streak). Owner runs `npx supabase db push --remote` before merge. Backfill nothing: the first cycle starts Jan 1, 2027 and no real deposits exist yet.

### T286 Cycle of 60 days from Jan 1, 2027 with a fresh streak
- Type: feature
- Status: done
- Depends on: T285
- Acceptance criteria:
  - [ ] Cycle length (60 days) and first cycle start (2027-01-01) are config or settings, not literals scattered in code; a unit test over the cycle helper pins day 1 of cycle 1 = 2027-01-01 and day 1 of cycle 2 = 2027-03-02.
  - [ ] At a cycle boundary the world streak starts again at 0 (current behaviour); a pgTAP test closes the last day of a cycle survived, then the first day of the next cycle, and checks the new cycle's first deposit is streak day 1 ($2) and sits in the new cycle.
  - [ ] Vault totals are per cycle: a pgTAP test checks deposits sum per `cycle_number`.
  - [ ] `docs/DECISIONS.md` records "each cycle starts a fresh streak (recommended; please confirm)" and `docs/NEEDS_HUMAN.md` has the matching "please confirm" entry.
- Notes: Full review (streak, migration if any). Open item: streak carry-over; recommended default is a fresh streak, which is what the code does today. If the existing cycle code already satisfies this, the task is tests plus the config constants and the two doc entries. A migration is only needed if the cycle start or length is hard-coded in SQL; if so, owner runs `npx supabase db push --remote` before merge.

### T287 Vault read model and cached endpoint
- Type: feature
- Status: done
- Depends on: T285
- Acceptance criteria:
  - [ ] `src/lib/vault.ts` gains `readVault(now)` returning: current cycle number, total cents, tonight's stake (ladder amount for current streak + 1), the next ladder step (streak day and amount, or null at the top), days to that step, and deposits for the current cycle (newest first).
  - [ ] `GET /api/vault` returns that data, cached 30 to 60 seconds like the meter, no authentication required, no per-viewer data. A unit test pins the cache header and the JSON shape.
  - [ ] Unit tests: streak 0 gives stake 200 and next step day 10; streak 8 gives stake 200, 2 days to the next step; streak 9 gives stake 300; streak 39 gives stake 400 then stake 500 at 40; streak 45 gives next step null; empty cycle gives total 0.
  - [ ] `npm run verify` passes.
- Notes: Light review. Reuse the meter cache helper (`src/lib/meterCache.ts`). While the live meter is hidden in the final hours, the stake is still public (it depends only on the streak).

### T288 Vault panel on the home page
- Type: feature
- Status: done
- Depends on: T287, T283
- Acceptance criteria:
  - [ ] The home page shows the Vault total for this cycle, "Tonight, if the world survives: $N", and the distance to the next step ("2 more days until Cynic pays $3"), polled with the meter (about once a minute, only while the tab is visible).
  - [ ] A Cynic line accompanies the stake; copy is understated (no exclamation marks, no emojis).
  - [ ] With the Vault at $0 (new cycle) and at the top step, the panel renders sensibly; component tests cover both, plus a loading spinner and an error state.
  - [ ] Playwright: the home page shows the panel with the seeded local data.
  - [ ] `npm run verify` and `npm run test:e2e` pass.
- Notes: Light review. Follow UI_GUIDELINES v3 (T282).

### T289 How the Vault works page, history and funding statement
- Type: feature
- Status: done
- Depends on: T287, T291
- Acceptance criteria:
  - [ ] Public `/vault` page "How the Vault works": the ladder (read from `vault_ladder`), that a broken day adds nothing and money added is never removed, the donation process (community vote on social media, then the full Vault donated), and a list of past donations (charity, amount, date, receipt link) from `cycles`.
  - [ ] The page lists each deposit of the current cycle (date, streak day, amount).
  - [ ] The page states plainly: the Vault is funded personally by the owner as Cynic and is completely separate from the site's ad revenue; ads never add to or affect the Vault. The same one-line statement is in the footer or about text on every page.
  - [ ] The page is linked from the header or footer and from the Vault panel; it shows "No donations yet" before the first one.
  - [ ] No page says sweepstakes, prize, entry or win-money.
  - [ ] Component and Playwright tests cover the page with zero and with several deposits and with one recorded donation.
  - [ ] `npm run verify` passes.
- Notes: Light review. Depends on T291 only for the donation record shape; the list renders from `cycles` columns added in T284, so T291 can land first or the page can ship showing "No donations yet".

### T290 Admin edits the Vault ladder
- Type: feature
- Status: done
- Depends on: T284
- Acceptance criteria:
  - [ ] `/admin/settings` (or a new `/admin/vault`) lists the ladder steps and lets an admin add, change or remove a step through an admin-only RPC (security definer, checks the admin role); the first step must be streak day 1; amounts are whole cents at least 0; duplicates rejected.
  - [ ] Changes apply to future deposits only; a pgTAP test shows existing deposits are untouched and a non-admin cannot call the RPC.
  - [ ] The route handler or action checks authentication and validates input; unit tests cover the bad input cases.
  - [ ] Each change is recorded in the existing admin audit trail if there is one, otherwise `updated_at` and `updated_by` columns.
  - [ ] `npm run verify` and `npm run test:db` pass.
- Notes: Full review (migration, auth). Owner runs `npx supabase db push --remote` before merge. Removing a ladder step is a settings edit, not a deletion of deposits.

### T291 Admin records the charity and donation
- Type: feature
- Status: done
- Depends on: T284
- Acceptance criteria:
  - [ ] An admin form per cycle sets `charity_name` (can be set before the donation), then `donated_on`, `donation_cents` and `receipt_url` (must be an https URL), via an admin-only RPC. A donation cannot be recorded for a cycle that has not ended, and `donation_cents` defaults to the cycle's Vault total but can be edited.
  - [ ] pgTAP: non-admin refused; recording before the cycle ends refused; once a donation is recorded, the cycle's `donation_cents` and `donated_on` cannot be changed again (the form shows them read-only).
  - [ ] Unit tests for validation (non-https receipt, negative amount, missing charity).
  - [ ] The home Vault panel and `/vault` show the chosen charity once set, and the donation and receipt link once recorded.
  - [ ] `npm run verify` and `npm run test:db` pass.
- Notes: Full review (migration, auth). Owner runs `npx supabase db push --remote` before merge. Open item: the vetted charity list and vote timing; the vote is off-site, so the site stores free text only. Record in DECISIONS.

### T292 Players table and RLS
- Type: infra
- Status: done
- Depends on: none
- Acceptance criteria:
  - [ ] A migration adds `players` (id uuid primary key default random, created_at, weight default 1.0, flagged default false) and an `ip_hash` text column on `attempts` (nullable for old rows).
  - [ ] `attempts.user_id` and `day_results.user_id` (and the other tables that reference the player, such as `entries` and `cheat_flags`, only if they point at profiles) are repointed to `players.id` without deleting rows: every existing profile id is first copied into `players`, then the foreign key to `profiles` is replaced. The column name stays `user_id` (renaming is churn).
  - [ ] RLS on `players` with no policy for anon or authenticated (service role only). Existing attempt and result policies that use `auth.uid()` stay for admin and signed-in reads; player reads go through route handlers.
  - [ ] pgTAP: one attempt per player per game per game day still enforced; anon and authenticated cannot select from `players`; existing signed-in users' rows still resolve; grants test updated.
  - [ ] `npm run verify` and `npm run test:db` pass.
- Notes: Full review (migration, RLS). Owner runs `npx supabase db push --remote` before merge. Non-destructive: no table, column or row is dropped, only a constraint is swapped. `player weight` already exists as `profiles` account weighting; reuse the same default.

### T293 Anonymous player cookie
- Type: feature
- Status: done
- Depends on: T292
- Acceptance criteria:
  - [ ] `src/lib/player.ts` exposes `getOrCreatePlayer(request)`: reads a signed player cookie (`__Host-` prefix in production, http-only, secure, SameSite=Lax, one-year expiry, 128 bits of randomness); if absent or invalid, inserts a new `players` row via the service role and sets the cookie.
  - [ ] The cookie holds the player ID plus an HMAC using a server secret (`PLAYER_COOKIE_SECRET` in `.env.example`, placeholder value, comment); a tampered or unsigned value is treated as absent. Unit tests: valid cookie returns the same player, tampered cookie makes a new player, missing secret fails closed.
  - [ ] A cookie for a player ID that no longer exists makes a new player.
  - [ ] `npm run verify` passes.
- Notes: Full review (auth). Agents cannot edit `.env.example` (permission settings) if that rule still applies; if so, list the variable under NEEDS_HUMAN and use a development fallback only when `NODE_ENV` is not production. Clearing cookies gives a new player; T294 and T297 bound that.

### T294 IP hash and per-IP daily limit
- Type: feature
- Status: done
- Depends on: T292
- Acceptance criteria:
  - [ ] `hashIp(ip, date)` returns a salted, per-game-day hash (secret salt `IP_HASH_SALT`); the raw IP is never stored. Unit tests: same IP and day gives the same hash, different day gives a different one, missing IP gives a sentinel that is limited as one bucket with a logged warning.
  - [ ] A game setting `ip_daily_start_limit` (placeholder 20, admin-editable, whole number at least 1) caps how many distinct players can start a scored day per IP hash per game day. `startAllowed(ipHash, playerId, day)` is true for a player already counted for that IP. Unit and pgTAP tests: the 20th new player passes, the 21st is refused, a returning player is never blocked by their own earlier start.
  - [ ] Attempts record `ip_hash`; an attempt over the limit is not blocked from playing (the player sees a normal day) but is marked `over_limit` so T298 can exclude it from the pass rate. (Alternative recorded in DECISIONS: hard refusal; the owner can switch.)
  - [ ] Admin settings page shows and edits the limit.
  - [ ] DECISIONS and NEEDS_HUMAN: "IP limit placeholder 20; recommended; please confirm".
  - [ ] `npm run verify` and `npm run test:db` pass.
- Notes: Full review (migration, attempts). Owner runs `npx supabase db push --remote` before merge (adds `attempts.over_limit` boolean default false and the setting row). Shared networks (schools, mobile carriers) need headroom, hence a soft mark rather than a refusal.

### T295 Start and submit work for anonymous players
- Type: feature
- Status: done (#240)
- Depends on: T293, T294
- Acceptance criteria:
  - [ ] `POST /api/attempts/start` and `/submit` identify the player through `getOrCreatePlayer`; no sign-in is required. Input is validated as before; the seed, replay and server scoring are unchanged (existing replay and golden tests pass untouched).
  - [ ] A second start of the same game on the same game day by the same player returns the existing attempt's state or 409 (as today), enforced by the database unique constraint; tested with two concurrent starts.
  - [ ] Starts follow the day's lineup order (position rule unchanged).
  - [ ] A player cannot read or submit another player's attempt (404); unit tests with two cookies.
  - [ ] Signed-in users (admins testing) still work: if a Supabase session exists and no player cookie, the route still uses the player cookie, never the user ID, so admin tests count like anyone else.
  - [ ] `npm run verify` passes.
- Notes: Full review (attempts, auth). Keep the diff small by routing through the existing `src/lib/attempts` code and only swapping how the owner of the attempt is found.

### T296 Play, results and home without sign-in
- Type: feature
- Status: done (#240)
- Depends on: T295, T283
- Acceptance criteria:
  - [ ] `/play`, `/play/results` and the home page work with no session: no redirect to sign-in or profile completion, no eligibility step, no rules checkbox.
  - [ ] The player's own day (wins, losses, outcome) is read through a route handler keyed by the cookie player; a cleared cookie shows a fresh day with a Cynic line, not an error.
  - [ ] Playwright: a fresh browser context opens the site, plays the day's three games through to a decided result without signing in, and sees the result and the Vault panel.
  - [ ] Playwright: reloading mid-day keeps the same attempts (cookie persists); a second context counts as a different player.
  - [ ] `npm run verify` and `npm run test:e2e` pass.
- Notes: Full review (attempts, auth). The hiding of sign-in UI itself is T300; this task only removes the requirement to sign in.

### T297 Turnstile before the scored day
- Type: feature
- Status: done (#245)
- Depends on: T295
- Acceptance criteria:
  - [ ] With the existing `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` set (the owner set them in production), the first scored start of a game day requires a valid Turnstile token (verified server-side with the existing `src/lib/turnstile.ts`; fails closed); the widget shows before the first game and is not shown again for that day once passed (the pass is recorded against the player's day).
  - [ ] With the keys unset (local, preview), the check is skipped and a visible server log line says so; a unit test pins both behaviours and that production without keys refuses to start a scored day rather than silently skipping.
  - [ ] Practice never asks for the check.
  - [ ] Unit tests: missing token, bad token, Cloudflare unreachable (fail closed), token reuse within the day allowed.
  - [ ] `npm run verify` passes.
- Notes: Full review (auth, attempts). Keys are already live in production (owner, Dec 16), so the production refusal is a safety net, not a blocker. Reuse sign-up's Turnstile widget and env names. Cloudflare provides test keys that always pass or fail; use them in local e2e.

### T298 Flagged and over-limit attempts do not count toward the pass rate
- Type: feature
- Status: done (#241)
- Depends on: T294
- Acceptance criteria:
  - [ ] The running counters (attempts and passes per game day) and the close job's final pass rate exclude days from players whose attempt is flagged by the cheat checks or marked `over_limit`; the attempt itself is still stored and scored. A deliberate honest failure from an unflagged player always counts.
  - [ ] Flagging or unflagging an attempt (admin review) adjusts the counters by the existing recount path; `recount_game_day` produces the same numbers as the incremental counters (pgTAP).
  - [ ] pgTAP: 10 counted players with 8 passes plus 5 flagged passes and 3 over-limit failures gives a pass rate of 80% (8 of 10); an unflagged failure lowers it.
  - [ ] `docs/DECISIONS.md` records "flagged and over-limit attempts do not count (recommended; please confirm)", superseding the M10 decision T263 that flagged attempts still count; `docs/NEEDS_HUMAN.md` has the matching entry.
  - [ ] `npm run verify` and `npm run test:db` pass.
- Notes: Full review (migration, meter, streak, scoring). Owner runs `npx supabase db push --remote` before merge. The player never sees that they were excluded (a flagged result looks identical).

### T299 Admin sign-in at an unlinked URL
- Type: feature
- Status: done (#242)
- Depends on: none
- Acceptance criteria:
  - [ ] `/admin/signin` offers the existing Google and email-and-password sign-in, reuses the existing sign-in code (including its rate limits), is `noindex` and linked from nowhere on the site.
  - [ ] After sign-in, an admin lands on `/admin`; a signed-in non-admin gets a plain refusal and no access; the existing admin route guards are unchanged.
  - [ ] Playwright: sign in as the seeded local admin at `/admin/signin` and reach `/admin`; a non-admin account is refused.
  - [ ] `npm run verify` and `npm run test:e2e` pass.
- Notes: Full review (auth). Do this before T300 so admin access never has a gap. Google OAuth redirect URLs may need the new path added in the Google and Supabase consoles: put that in NEEDS_HUMAN only if the callback path changes.

### T300 Hide accounts from players
- Type: feature
- Status: done (#246)
- Depends on: T296, T299
- Acceptance criteria:
  - [ ] No header, footer or home link to sign-in, sign-up, profile or eligibility. `/signin`, `/signup` and `/complete-profile` redirect to `/` for visitors (admin uses `/admin/signin`) and are `noindex`; the code, tests for the underlying libraries and the database objects stay.
  - [ ] A setting `accounts_enabled` (default false, in config or game settings) gates this; tests show that turning it on restores the old routes, so hiding is reversible.
  - [ ] No page asks for date of birth, region, a rules checkbox or an email.
  - [ ] Playwright: `/signup` lands on the home page; no link on the home page leads to an account page.
  - [ ] Existing sign-up and profile unit tests keep passing unchanged.
  - [ ] `npm run verify` and `npm run test:e2e` pass.
- Notes: Full review (auth). Use a code constant or env flag rather than a migration unless a setting row is clearly simpler; if a migration is added, owner runs `npx supabase db push --remote` before merge.

### T301 Hide prize, draw, entries and `/rules`
- Type: feature
- Status: done (#248)
- Depends on: T296
- Acceptance criteria:
  - [ ] `/rules` redirects to `/vault` (or `/`) and stays `noindex`; the rules link and checkbox are gone from every page; no entries are created for any attempt (the entries trigger or code path is switched off by a `prize_enabled` setting, default false); the prize panel and cycle-end prize logic do not run.
  - [ ] `/admin/draw` and the prize admin controls are not linked from the admin menu and redirect to `/admin` while the setting is off; the code and tables stay.
  - [ ] pgTAP: with `prize_enabled` false, a decided day creates no `entries` row; with it true, the old behaviour is unchanged (existing entry tests pass untouched).
  - [ ] Existing prize, draw and rules unit tests keep passing unchanged.
  - [ ] `npm run verify`, `npm run test:db` and `npm run test:e2e` pass.
- Notes: Full review (migration, scoring path). Owner runs `npx supabase db push --remote` before merge. Do not drop `entries`, `cycles` prize columns or functions. The cycle close must still run without prize logic and must never fail because prize is off.

### T302 Share card with the Vault
- Type: feature
- Status: done (#243)
- Depends on: T288
- Acceptance criteria:
  - [ ] The spoiler-free share text names the game (Cynic's World Streak), the world streak day, the player's outcome only as pass or fail, and what the Vault stands at; no scores, no game answers.
  - [ ] Near the survival threshold (existing "close" rule) the text becomes a plain call for help in Cynic's dry voice; otherwise it carries a Cynic line. No emojis other than the existing share glyphs, if the current card uses them; no em dashes.
  - [ ] Unit tests with fixed inputs pin the exact text for: survived-comfortably, near-threshold, player failed, streak 0.
  - [ ] `npm run verify` passes.
- Notes: Light review.

### T303 Privacy and terms for anonymous play
- Type: docs
- Status: done (#247)
- Depends on: T297, T294
- Acceptance criteria:
  - [ ] `/privacy` describes what is now collected: the anonymous player cookie, a hashed IP address kept per game day for abuse limits, scores and inputs, Turnstile (Cloudflare), ads (Google AdSense and its cookies) and admin sign-in only; no accounts, emails, dates of birth or regions from players. It states the site is not directed at children and the contact email.
  - [ ] `/terms` describes the free game, that the Vault is a donation funded by the owner and not a prize or contest, that nothing can be won, and the ad-revenue separation.
  - [ ] Both keep the "Draft" note until a legal review; neither mentions sweepstakes, prizes, entries or winners.
  - [ ] The legal text tests are updated to pin these claims and the absence of the old wording.
  - [ ] `npm run verify` passes.
- Notes: Light review. Draft only; the owner arranges the legal review.

### T304 Leaderboards and personal stats (placeholder)
- Type: feature
- Status: done (replaced by M13, T326+)
- Depends on: none
- Acceptance criteria:
  - [x] Replaced by concrete tasks in M13 Crowd stats after the owner's decision of 2026-12-19 (no ranked leaderboards).
- Notes: Nothing was built under this ID.

### T305 M11 end-to-end and phone checks
- Type: feature
- Status: done (#249)
- Depends on: T286, T289, T292, T296, T300, T301
- Acceptance criteria:
  - [ ] One Playwright flow: fresh visitor, no sign-in, plays the day's three games, sees the result, the Vault panel and the share card; then an admin (via `/admin/signin`) runs the close job locally, and the next load shows the deposit in `/vault` history and the new total.
  - [ ] A Playwright check at 360 px width on home, play, results and `/vault`: no horizontal scroll, text readable, the Vault panel visible without scrolling past the lineup.
  - [ ] A test fails if any public page (home, play, results, vault, privacy, terms, history) contains "prize", "sweepstakes", "entry", "entries", "winner", "sign in", "sign up" or "rules" in visible text (case-insensitive), except the legal pages' statement that nothing can be won.
  - [ ] `npm run verify` and `npm run test:e2e` pass; coverage thresholds unchanged or higher.
- Notes: Light review. Meter-under-load checks from M6 stay as they are.

### T306 Docs for the pivot
- Type: docs
- Status: done (#250)
- Depends on: T305
- Acceptance criteria:
  - [ ] `README.md` "Running the app" lists the new environment variables (`PLAYER_COOKIE_SECRET`, `IP_HASH_SALT`, Turnstile keys) and the admin sign-in URL; `docs/DEPLOYMENT.md` adds the `db push --remote` order, the Turnstile setup and the pivot's launch checklist (set the ladder, set the IP limit, confirm the Jan 1, 2027 cycle start).
  - [ ] `docs/NEEDS_HUMAN.md` lists every "please confirm" item from M11 (fresh streak per cycle, flagged and over-limit exclusion, IP limit, hide-not-delete) and the Turnstile keys.
  - [ ] `docs/DECISIONS.md` has an entry for each judgment call made in M11.
  - [ ] No code changes.
- Notes: Light review (docs only). Agents cannot edit `.env.example` if still restricted; list required additions in NEEDS_HUMAN instead.

### T307 Patch and minor dependency refresh
- Type: maintenance
- Status: done (#251)
- Depends on: none
- Acceptance criteria:
  - [ ] `next` and `eslint-config-next` move to the latest 16.x; `@supabase/supabase-js`, `vitest` with `@vitest/coverage-v8`, `@playwright/test`, `jsdom`, `@testing-library/user-event` and `@types/react` to their latest version within the current major; `@types/node` stays on 24.x.
  - [ ] No major upgrades (eslint, typescript, autocannon, the Supabase CLI and `@types/node` majors stay as they are).
  - [ ] Coverage thresholds unchanged; `npm run verify` and `npm run test:e2e` pass; no product behaviour changes.
- Notes: From the M11 maintainer run (Dec 17). Light review. Its second proposal (remove or test the `ACCOUNTS_ENABLED` scaffolding) was not added: both flag states are already tested (`src/proxy.test.ts`, `AccountHeader.test.tsx`), and removing hidden code goes against M11's "hidden, not deleted".

## M10 Security hardening

Approved by the owner 2026-11-30 (the owner asked for every finding of the security review to be fixed in one milestone).

Goal: the owner play-tests that a started Swift Sum round no longer shows its answer in the network response, that signing up with someone else's email and then signing in with Google does not hand over the account, that repeated sign-up and sign-in attempts get a plain "try again later", that the prize draw is picked inside the database, and that the site sends security headers.

Planning notes for M10:

- **Email confirmation stays off** (DESIGN.md, Decided). No task may turn it on.
- **Full bot-proofing is impossible** for a browser game: a determined player can read the screen or run the engine. The aim is that no answer key travels in a response before the player has seen the thing on screen, plus cheap server-side signals. Record this in `docs/DECISIONS.md` (T262).
- **Judgment calls** (each recorded in `docs/DECISIONS.md` and flagged "please confirm" in `docs/NEEDS_HUMAN.md` by the task named): flagged attempts still count toward the meter and streak (T263); the sign-up message "already exists" is kept (T268); future days' lineups are hidden from clients (T273); the CSP starts report-only if an enforcing one breaks Next (T271); rate-limit numbers are config constants (T266).
- **Checked while planning:** `src/lib/supabase/admin.ts` and `server.ts` already start with `import "server-only"` and `serverOnly.test.ts` pins it, so no work is needed there. `/api/attempts/start` returns `challenge.paramsFromSeed(seed)` unfiltered (`src/lib/attempts/start.ts`).
- **Production steps are the owner's** (Supabase dashboard auth settings, Turnstile keys): list them in `docs/NEEDS_HUMAN.md`; agents never touch production.

### T261 Leak audit: no answer keys in the start response
- Type: maintenance
- Status: done (audit recorded in DECISIONS, Nov 30; no allow-list test, since every start field is needed to draw the round)
- Depends on: none
- Acceptance criteria:
  - [ ] A unit test walks every registered challenge (stacking, inner-clock, flash-count, echo-path, fair-split, ink) and, for each, lists the fields of `paramsFromSeed(seed)` that would be sent to the client, with an explicit allow-list of fields the screen needs. The test fails for Swift Sum (`levels[].dotCount`) before T262 and names the field.
  - [ ] For each other engine, the audit records in a short comment or `docs/DECISIONS.md` line whether anything makes the correct input readable beyond what the player sees (for example Second Sense target durations, Echo Path sequence, Confusing Colors ink answers, Fair Split true shares); any real leak found becomes a numbered follow-up task in this batch.
- Notes: Verify the engines, do not assume. Tests first; the failing allow-list test is the proof. Fair Split and Echo Path may only need what is drawn; if the render needs the value, it is not a leak.

### T262 Swift Sum: answer not in the start response
- Type: feature
- Status: dropped (the answer must reach the client when drawn; DECISIONS, Nov 30)
- Depends on: T261
- Acceptance criteria:
  - [ ] `ChallengeModule` gains an optional `clientParams(params)` (pure) that returns only what the client needs up front; `start.ts` sends `clientParams(params)` when it exists, otherwise `params` as today. Engines stay pure and `score` still takes the full params, so server replay is unchanged (existing replay and golden tests pass untouched).
  - [ ] For Swift Sum the start response has no `dotCount`; round data (the dot layout and flash time) comes from `POST /api/attempts/round` with `{ attemptId, round }`, authenticated, input validated, owner-only, and refused (409) when the round is not yet due by server clock (previous round's reveal plus its answer window, with a small config tolerance) or already served. Tests: unauthenticated 401, other user's attempt 404, round out of order 409, valid round 200 with dots drawn from `layoutSeed`.
  - [ ] The Swift Sum game and practice page still play a full run; practice keeps using local params. The e2e Swift Sum flow stays green.
  - [ ] `docs/DECISIONS.md` records the design (smallest change: strip answer, reveal per round; layout the player sees can still be counted by a bot, accepted) and that full bot-proofing is impossible.
- Notes: Full review (attempts, scoring). Under ~400 lines. If the audit (T261) finds other leaks, fix them with the same `clientParams` hook rather than new endpoints where the render does not need the value.

### T263 Server-side timing signal for cheat flags
- Type: feature
- Status: dropped (already enforced as a 422 in `submitAttempt`; DECISIONS, Nov 30)
- Depends on: T262
- Acceptance criteria:
  - [ ] On submit, the attempt's server elapsed time (submit time minus start time) is compared with the inputs' total span (`lastInputMs`); an attempt whose inputs claim more time than the server saw (beyond a config tolerance `TIMING_TOLERANCE_MS`, default 2 000) gets a cheat flag through the existing flag path. Unit tests: honest timing passes; inputs spanning 60 s submitted 10 s after start is flagged; a slow submit (player idle after finishing) is not flagged.
  - [ ] Flagged attempts keep today's behaviour (they still count toward the meter and streak; only prize entries are guarded). The new flag appears in the admin flag list.
  - [ ] `docs/DECISIONS.md` records "flagged attempts still count" with a "please confirm" entry in `docs/NEEDS_HUMAN.md` (the owner may want flagged attempts excluded).
- Notes: Full review (attempts, scoring). Existing flag code is under `src/lib/cheat/`.

### T264 Reproduce the pre-account takeover
- Type: maintenance
- Status: done (#216)
- Depends on: none
- Acceptance criteria:
  - [ ] A test against local Supabase (pgTAP, or a Vitest integration test that runs only when the local stack is up; use whichever the repo already has) creates a password user through the same call as `src/app/signup/actions.ts` (`auth.admin.createUser` with `email_confirm: true`), then simulates a Google sign-in with the same verified email, and asserts the Google identity is linked into the attacker's account. If GoTrue cannot be driven this way locally, record why in the test file and use a unit-level assertion on the sign-up call arguments instead.
  - [ ] The test is committed expected-to-fail (or documented as the current behaviour) so T265 flips it.
- Notes: Check `supabase/config.toml` (`enable_confirmations`, `enable_manual_linking`) while here. Tests only, no product change.

### T265 Fix the pre-account takeover without email confirmation
- Type: feature
- Status: done (#216)
- Depends on: T264
- Acceptance criteria:
  - [ ] The attack in T264 no longer yields access: after the fix, a victim who signs in with Google gets an account the attacker's password cannot open. Candidate designs for the builder to evaluate, in this order: (a) create password users with `email_confirm: false` while keeping password sign-in working with confirmation off (GoTrue does not auto-link into unverified identities); (b) in `src/app/auth/callback/route.ts`, detect a Google sign-in whose account already has an email (password) identity and remove that identity or force a password reset before continuing. Pick the smallest that passes the T264 test.
  - [ ] Normal flows still work and are tested: sign up with email and password then sign in (no email confirmation prompt anywhere), Google-only sign-in, and an existing password user signing in with a password.
  - [ ] `docs/DECISIONS.md` records the choice; `docs/NEEDS_HUMAN.md` gets a "please confirm" entry and, if production auth settings must change, the exact dashboard setting for the owner to apply. Email confirmation is not enabled.
- Notes: Full review (auth). The chosen design may change `supabase/config.toml` (local only).

### T266 Postgres-backed rate limiter
- Type: infra
- Status: done (#217)
- Depends on: none
- Acceptance criteria:
  - [ ] A migration adds `rate_limits` (key, window start, count) with row-level security enabled and no client policies, and a security-definer `rate_limit_hit(key text, max int, window_seconds int)` returning whether the call is allowed; execute is revoked from public, anon and authenticated and granted to `service_role` only. pgTAP tests: allowed up to max, the next refused, allowed again after the window, anon and authenticated cannot call it or read the table, old rows are pruned by the function.
  - [ ] `src/lib/rateLimit.ts` wraps it (service-role client) with `clientIp(headers)` reading the first `x-forwarded-for` entry then `x-real-ip`, and falling back to "unknown". Unit tests for the header cases and for fail-closed behaviour (a database error refuses the request and logs).
  - [ ] Limits live as named constants in `src/config/` (sign-up per IP, sign-in per IP, sign-in per email) and are recorded in `docs/DECISIONS.md` with a "please confirm" in `docs/NEEDS_HUMAN.md`. The trust assumption is documented: on Vercel the platform sets `x-forwarded-for`, so the header can be trusted there and not elsewhere.
- Notes: Full review (migration, RLS). In-memory limiting is not enough on serverless (many instances).

### T52 Sign-up abuse protection
- Type: maintenance
- Status: done (#217; production keys wait on the owner)
- Depends on: T05, T266
- Acceptance criteria:
  - [ ] The sign-up action is rate-limited per client IP (default at most 5 sign-ups per IP per hour, a config constant) through the T266 limiter, with a unit test that the 6th attempt is refused with a plain message.
  - [ ] A free CAPTCHA (Cloudflare Turnstile) protects `/signup` when `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are set (token verified server-side), and is skipped with a logged warning when they are not, so local development and e2e tests still work. Tests cover: keys set and bad token refused, keys set and good token accepted (mocked verify call), keys unset skipped.
  - [ ] Both keys are listed in `.env.example` with placeholders and comments (agents cannot edit `.env.example`: if the permission blocks it, add the exact lines to `docs/NEEDS_HUMAN.md`).
- Notes: Moved from the owner-waiting list. The build is not blocked on the owner; only turning it on in production needs the keys.
- needs-human: (production only, the build does not wait) a free Cloudflare account and a Turnstile widget for the production domain; put the site key and secret key in `.env.local` and Vercel as `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`.

### T267 Sign-in rate limits
- Type: feature
- Status: done (#217)
- Depends on: T266
- Acceptance criteria:
  - [ ] Password sign-in (`src/app/auth/actions.ts`) is limited per client IP and per lowercased email via the T266 limiter, before calling Supabase. Unit tests: the Nth+1 attempt for one email is refused with a plain "Too many attempts, try again in a few minutes" message even from different IPs; a different email from the same IP is unaffected until the IP limit; a successful sign-in does not reset the IP counter.
  - [ ] The refusal message is the same whether or not the email exists.
  - [ ] An e2e or component test shows the message on the sign-in form.
- Notes: Full review (auth). Supabase's own limits see only the server IP, so a per-attacker limit must live here.

### T268 Account enumeration decision
- Type: maintenance
- Status: done (#217)
- Depends on: T52
- Acceptance criteria:
  - [ ] Decision recorded in `docs/DECISIONS.md`: keep "An account with this email already exists" (with email confirmation off there is no clean enumeration-free sign-up), relying on the T52 and T267 rate limits. A "please confirm" entry is in `docs/NEEDS_HUMAN.md`.
  - [ ] A test pins that the sign-in failure message does not reveal whether the email exists.
- Notes: Docs plus one small test. Light review.

### T269 Prize draw picked inside the database
- Type: feature
- Status: done (#218)
- Depends on: none
- Acceptance criteria:
  - [ ] A migration adds a security-definer `admin_draw_winner(cycle)` that checks the caller is an admin, orders the cycle's tickets deterministically, picks an index with `gen_random_bytes` (pgcrypto) without modulo bias, and stores the winner, the ticket count and the drawn index on the draw record for audit. A second draw for the same cycle is refused.
  - [ ] `admin_record_winner` (which accepts any entrant) is dropped or revoked, and the admin action in `src/app/admin/actions.ts` calls only `admin_draw_winner`; the TypeScript random pick is removed.
  - [ ] pgTAP tests: non-admin refused; a cycle with no tickets refused; over 200 draws on one-ticket-per-user fixtures every ticket can win and the stored index and count match the winner; the old function is not callable; anon and authenticated cannot call the new one unless admin. Existing draw e2e and unit tests updated and green.
- Notes: Full review (migration, RLS). Reuse the existing grant pattern in `supabase/migrations/20261113050000_prize_draw.sql`.

### T270 Admin draw page and docs for the new draw
- Type: docs
- Status: done (#218)
- Depends on: T269
- Acceptance criteria:
  - [ ] The admin page shows the audit values (ticket count, drawn index) for a finished draw; the prize rules page and README mention that the draw is made by the database.
  - [ ] A component test covers the display.
- Notes: Light review. May be folded into T269 if it stays small.

### T271 Security headers
- Type: infra
- Status: done (#219)
- Depends on: none
- Acceptance criteria:
  - [ ] `next.config.ts` sets `headers()` for all routes: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, a restrictive `Permissions-Policy` (camera, microphone, geolocation off), and a Content-Security-Policy with `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `connect-src` including `NEXT_PUBLIC_SUPABASE_URL` and its `wss:` form, `form-action` allowing the Google OAuth redirect, and the AdSense hosts needed by T45 (script, frame, img, connect).
  - [ ] A unit test on the config asserts every header is present and the CSP contains the Supabase origin; a Playwright test fetches `/` and checks the headers on the live response and that the page still loads with no CSP violation in the console.
  - [ ] If an enforcing `script-src` breaks Next inline scripts, ship the CSP as `Content-Security-Policy-Report-Only` with the other headers enforcing, and record the choice and the follow-up (nonce-based enforcing CSP) in `docs/DECISIONS.md` with a "please confirm".
- Notes: Light review (workflow files untouched). Check practice pages, sign-in with Google redirect and canvas games in a browser run.

### T272 Revoke unneeded function execute and pin the list
- Type: infra
- Status: done (#220)
- Depends on: none
- Acceptance criteria:
  - [ ] A migration revokes execute from public, anon and authenticated on every public-schema function that clients do not call, including `check_rotation`, `check_pool`, `cycle_drawable`, `pass_targets_are_valid` and any other function created in `supabase/migrations/` without a revoke and grant pair (list them in the migration comment, found by grepping the migrations); functions the app calls through the user client keep their grants.
  - [ ] A pgTAP test queries every public-schema function that anon or authenticated can execute and compares it with a fixed list in the test, so a future migration that exposes a function fails until the list is edited on purpose.
  - [ ] `npm run test:db` and the e2e flows still pass.
- Notes: Full review (migration, RLS). Mind default privileges: new functions are executable by public unless revoked.

### T273 Hide future lineups from clients
- Type: feature
- Status: done (#220)
- Depends on: T272
- Acceptance criteria:
  - [ ] Before changing anything, list what the app and pages read: `/play` shows today's first game, practice and results pages use `lineup_for` and `game_day_games`; the notes in the task record what was found.
  - [ ] `game_day_games` select policy and the grants on `daily_seed`, `lineup_for` and `lineup_of` allow anon and authenticated only days up to and including today (UTC game day); future days are readable by admins and the service role only. pgTAP tests: anon and a normal user get no rows or an error for tomorrow, today's rows are visible, an admin sees tomorrow.
  - [ ] Pages and admin lineup editor still work (unit and e2e green).
  - [ ] Decision recorded in `docs/DECISIONS.md` with a "please confirm" in `docs/NEEDS_HUMAN.md`.
- Notes: Full review (migration, RLS). If the app genuinely needs tomorrow (for example a "tomorrow's games" teaser), keep that one read and say so in the decision.
- Found (Nov 30): `todaysChallenge`/`todaysLineup` (`src/lib/attempts/today.ts`) read today's `game_day_games`, falling back to `challenge_for(today)`, `lineup_of(yesterday)` and `lineup_for(today)`; history and results read past days; only the admin page reads the next 7 days (as an admin); the server's definer functions (`ensure_game_day`, `prepare_next_day`, `save_game_day`) run as the owner. Nothing a visitor or player sees needs tomorrow.

### T274 Second guard on local tools, and dependency review
- Type: maintenance
- Status: done (#220)
- Depends on: none
- Acceptance criteria:
  - [ ] `localToolsEnabled` also returns false when `NODE_ENV === "production"` unless `LOCAL_TOOLS=1` is set; the e2e setup (check how Playwright starts the app, production build or dev) sets the flag so e2e stays green. Unit tests for all four combinations of localhost URL and production and flag. `LOCAL_TOOLS` is listed in `.env.example` (or in `docs/NEEDS_HUMAN.md` if the permission blocks the edit).
  - [ ] `npm audit` is run; high and critical findings are fixed where a non-breaking update exists; anything left is listed with a reason in `docs/DECISIONS.md`.
  - [ ] `src/lib/supabase/admin.ts` still starts with `import "server-only"` (already pinned by `serverOnly.test.ts`; no change needed, only keep it green).
- Notes: Light review.

### T275 M10 end-to-end and phone checks
- Type: maintenance
- Status: done (#221)
- Depends on: T262, T265, T267, T52, T269, T271
- Acceptance criteria:
  - [ ] Playwright tests: a Swift Sum daily run completes with round data fetched per round and no `dotCount` in the start response; sign-up then sign-in works with Turnstile unset; repeated bad sign-ins show the limit message; response headers are present.
  - [ ] A phone-size run (existing phone project) of sign-up, sign-in and one daily game passes.
  - [ ] `README.md` "Running the app" is updated if setup changed (Turnstile keys, `LOCAL_TOOLS`); `docs/NEEDS_HUMAN.md` lists the production steps (Supabase dashboard auth settings from T265, Turnstile keys, confirmations of each recorded decision).
- Notes: Light review; docs touched here only if the earlier tasks did not already.
- Done (Nov 30): the Swift Sum per-round criterion fell away with T262; the existing daily runs and `headers.spec.ts` cover the game and headers. Added the sign-in limit test and a phone sign-up then sign-in; the phone check found the sign-in page's "Create an account" link 22 px tall, now 48 px. The sign-up checkbox's inline "official rules" link stays a text link (inside the label).

### T276 Document the M10 security setup (maintainer, end of M10)
- Type: maintenance
- Status: done (#223)
- Depends on: none
- Acceptance criteria:
  - [x] README gets a short "Security" section: the enforced CSP in `src/config/securityHeaders.ts` and how to allow a new third-party origin; the rate limits in `src/config/rateLimits.ts`; Turnstile's optional keys and Cloudflare's test keys for trying it locally.
  - [ ] A unit test (like `tests/docs/deployment.test.ts`) fails if an env var the app reads is missing from README or DEPLOYMENT; `.env.example` lines stay an owner request in NEEDS_HUMAN.
  - [ ] `npm run verify` passes; no behaviour change.
- Notes: Light review. README already mentions `LOCAL_TOOLS` and the Turnstile keys (T275).

### T277 Check sign-in and sign-up guards for drift (maintainer, end of M10)
- Type: maintenance
- Status: done (#224)
- Depends on: none
- Acceptance criteria:
  - [ ] Compare the rate-limit, Turnstile and error steps in `src/lib/signin.ts` and `src/lib/signup.ts`; if they duplicate logic, move it into one helper both use. If the overlap is small, record that in the task and close it.
  - [ ] Unit tests cover the limit reached exactly, a missing Turnstile token, a Turnstile failure (fails closed) and a missing client IP header.
  - [ ] `npm run verify` passes; no behaviour change; coverage thresholds unchanged or higher.
- Notes: Full review (auth).
- Finding (Dec 14): little overlap, so no new helper. Both actions already share `clientIp` and `withinLimit` (`src/lib/rateLimit.ts`); only sign-up uses Turnstile, and each action has its own limit keys. Added the missing action-level tests (no token, Cloudflare unreachable, no IP header, the exact email limit); the database's exact-limit boundary is pinned in `rate_limits.test.sql`.

### T278 Explicit table grants for the cloud database (found at deployment)
- Type: bug
- Status: done (#227)
- Depends on: none
- Acceptance criteria:
  - [x] A migration grants anon, authenticated and service_role exactly the table, column and sequence privileges the local database has, and sets the same default privileges for future tables, so a new cloud project (which no longer grants them by default) matches local.
  - [x] A pgTAP test pins every public table's and view's client privileges; a new table fails it until its grants are listed.
  - [x] `npm run verify` and the database tests pass; no change to the local database's privileges.
- Notes: Full review (migration, RLS). Found Dec 14: in production, `authenticated` got "permission denied for table profiles", so sign-up and profile completion failed.

### T279 Draft privacy policy and terms pages (owner request, Dec 15)
- Type: feature
- Status: done (#229)
- Depends on: none
- Acceptance criteria:
  - [x] Public `/privacy` and `/terms` pages, drafted from what the app actually collects and does, each with a "Draft" note until a legal review.
  - [x] The site footer links to both, next to the official rules.
  - [x] `npm run verify` passes.
- Notes: Light review. Google needs both URLs to publish the sign-in consent screen (NEEDS_HUMAN).

### T280 Drop the sponsor (owner request, Dec 15: there will be no sponsor)
- Type: chore
- Status: done (#230)
- Depends on: T279
- Acceptance criteria:
  - [x] `src/config/sponsor.ts` is gone; the rules, terms and privacy pages name no sponsor and give one contact email (`src/config/contact.ts`, a placeholder until the owner sets one up).
  - [x] The rules' "Draft" banner stays until a legal review instead of depending on sponsor details.
  - [x] `npm run verify` passes.
- Notes: Light review.

### T281 Hide the prize wording (owner request, Dec 15: sweepstakes dropped for Cynic's Vault)
- Type: chore
- Status: done (#232)
- Depends on: T280
- Acceptance criteria:
  - [x] No prize panel on the home page and no official rules link in the footer; `/rules` is noindex. The prize code stays.
  - [x] The privacy and terms text no longer mentions a prize, draw, entries or winners.
  - [x] `npm run verify` passes.
- Notes: Light review. The Cynic pivot (M11) retires `/rules` and the sign-up rules checkbox.

## M9 New games: Bank Shot and Ink

Re-plan approved by the owner (M9 re-plan, 2026-11-24): T247 to T253 are new, T236 to T238 and T246 are superseded, and T234, T235, T239 to T244 were rewritten for Ink. (Older text below that still says "Arrow Flip" or lists the original Bank Shot numbers is superseded by the re-plan notes and by T247, T249 to T253.)

Planned Nov 22, 2026 from the owner's request to add two games to the daily pool, after which the MVP is done. The owner chose the two games and their one-line ideas; every number and rule detail below marked "proposal" is an agent proposal, recorded as "owner to confirm" (T244).

Re-plan after the Nov 24 play-test: Bank Shot is good but too unforgiving, so it is retuned (T247). Arrow Flip was confusing and too fast, so it is dropped and replaced by Ink, a basic Stroop game (T249 to T253).

Goal: play-test two new games. Practice Bank Shot (watch a puck bounce, then tap where it will cross the finish line) and Ink (a colour word is drawn in an ink colour; tap the ink's colour, not the word) at `/practice/bank-shot` and `/practice/ink`, on a phone and on a desktop; after phase 2 both turn up in the daily lineup rotation with the five existing games, are scored by the server, and hide their score like the other bank games.

Planning notes for M9:

- **Stored keys and names:** `bank-shot` and `ink` (folders, routes, flag names and `challenge_types` values follow them, as T199 set). Shown names "Bank Shot" and "Ink" are the owner's or the working name; the "original names, not those of existing games" rule in `src/config/challenges.ts` means the owner should confirm neither clashes with a known game (T244).
- **Both are bank games** (Ink drains a time bank in ms, Bank Shot a distance bank in units; the rule in `src/challenges/shared/bank.ts`): `playBank` and `bankScore`, score = whole rounds survived plus the bank left as a fraction, `direction "higher-better"`, `challengeUi.showScore` false, default pass target 5 ("survive all five"), editable in `/admin`. No `scores_since` reset is needed: a new type has no old-scale scores.
- **Same rules as every game:** pure deterministic engine (`createRng` only; no `Math.random`, `Date.now`, DOM, network), simulation driven by elapsed ms, the server re-runs the engine on the submitted inputs and the client never decides pass or fail, the 3-2-1 before every round (`RUN_COUNTDOWN_MS`), `RoundProgress` numbered counter, `BankGauge`, `useRevealRounds` or the game's own frame loop (`runFrames`) as the model needs, `lastInputMs` and a schema bound on every input array, `finished`, practice page through `PracticeShell`, Fresh Sport look per `docs/UI_GUIDELINES.md` (no emojis, no em dashes, real buttons with visible focus, no colour as the only cue), and rule 8 (no back button during a run).
- **Models to copy:** `src/challenges/fair-split/` (bank, per-round countdown, outcome type, canvas, keyboard fallback), `src/challenges/flash-count/` (round reveal), `src/components/fair-split/FairSplitGame.tsx`, `src/app/practice/fair-split/`, `supabase/migrations/20261116030000_fair_split.sql` and `supabase/tests/fair_split.test.sql`.
- **Every place that lists the games** must learn the two new keys; a grep for `fair-split` and `FairSplit` under `src/`, `supabase/`, `scripts/` and `tests/` is part of each registration task (the `ChallengeType` union and `satisfies Record<ChallengeType, ...>` checks catch most at typecheck: `CHALLENGE_TYPES`, `CHALLENGES`, `CHALLENGE_UI`, `CHALLENGE_NAMES`, `CHALLENGE_TAGLINES`, `detect.ts`, `adminSettings`, `localTools`, the `gameSettings.fixture.json` drift guard, `seed:dev`, `simulate:days`).
- **The pool migration comes last (T241)** so the committed lineups in `supabase/tests/lineups.test.sql` are re-pinned once, not twice. Until then the two games are practice-only and no day can draw them (admins can still hand-place them after T234 and T239 through the lineup editor, which reads `challenge_types`).
- **Open items:** none in the design doc covers these games. The numbers below are proposals; each is an exported, easily changed constant and each needs an "owner to confirm" line in `docs/DECISIONS.md` and `docs/NEEDS_HUMAN.md` (T244). `docs/DESIGN.md` is not edited (NEEDS_HUMAN "please update DESIGN.md": its pool table lists five games).

### T230 Bank Shot: reflection geometry (pure)
- Type: feature
- Status: done
- Depends on: T08
- Acceptance criteria:
  - [ ] `src/challenges/bank-shot/geometry.ts` exports pure helpers with no engine state: `reflect(direction, normal)` (exact vector reflection), `unfoldedX(x0, vx, t, width)` (a puck's x after bouncing off two vertical walls, by the triangle-wave unfolding, not by stepping), `crossingTime`, and `traceStraight(start, velocity, board)` returning the list of wall hit points (`{ x, y, atMs }`) and the finish-line crossing (`{ x, atMs }`). The board is `BOARD_W` = 100 by `BOARD_H` = 150 units (proposal), the puck starts on the bottom edge, the finish line is the top edge (y = 0).
  - [ ] Exact tests (values worked out by hand, independent of the code): a puck from (50, 150) with velocity (0.02, -0.1) per ms crosses the top at x = 80 at 1 500 ms with no bounce; from (50, 150) with velocity (0.05, -0.1) it hits the right wall at (100, 50) at 1 000 ms and crosses at x = 75 at 1 500 ms; from (20, 150) with velocity (-0.1, -0.1) it hits the left wall at (0, 130) at 200 ms, the right wall at (100, 30) at 1 200 ms and crosses at x = 70 at 1 500 ms; `reflect` of (1, -1) off a vertical wall is (-1, -1) and off a horizontal one (1, 1); speed is preserved through every bounce to 1e-9.
  - [ ] Property tests over seeds 0 to 999 (random starts and angles drawn with `createRng`): the closed form `unfoldedX` and a brute-force 1 ms stepping trace agree on the crossing x within 0.2 units; the crossing x is always inside 0 to `BOARD_W`; the number of wall hits equals the count from the closed form; a shot aimed exactly at a corner is nudged or rejected deterministically (documented), never ambiguous.
  - [ ] A `rotatingBar(center, length, omegaPerMs, phase)` helper returns the bar's endpoints at a given elapsed ms, and `barHit(prev, next, bar, atMs)` returns the contact point and the exact reflected velocity by segment intersection (or none); tests for a head-on hit on a bar at a fixed angle, a miss, and a hit on the bar's end. Reflection off a rotating bar uses the bar's normal at the hit tick (the bar's own surface speed is ignored, a documented simplification; proposal).
  - [ ] At least 90% lines and branches in the file.
- Notes: About 300 lines. No physics library; the closed form is what makes the server replay cheap and exact. The stepping trace exists only inside tests and for the spinning bumper (fixed 1 ms ticks, so the result depends on elapsed ms, never on frame count). Light review is not enough here because the engine builds on it: part of batch M9-a, full review (scoring).

### T231 Bank Shot engine: five rounds against a bank of distance missed
- Type: feature
- Status: done
- Depends on: T230, T180
- Acceptance criteria:
  - [ ] `src/challenges/bank-shot/engine.ts` implements `ChallengeModule` with `direction "higher-better"`, `ROUNDS` = 5 and a `BANK_UNITS` bank (proposal: starts at 30, final value set by the simulation test below). `paramsFromSeed(seed)` returns per round `{ start, velocity, bounces, glimpseMs, bumper? }` with bounces 1, 1, 2, 3, 4 (proposal), the glimpse shortening 1 600, 1 400, 1 200, 1 000, 800 ms (proposal), and a spinning bar bumper in rounds 4 and 5 only (proposal); each round's real crossing x is derived by the geometry, never stored in the params the client receives beyond what the render needs (the client could compute it anyway, which is why the server, not the client, decides pass or fail).
  - [ ] Rounds are valid by construction: crossing x between `EDGE_MARGIN` (proposal 6) and `BOARD_W - EDGE_MARGIN`, no bounce within 4 units of a corner, the right number of bounces, a bumper hit (rounds 4 and 5) that happens before the last wall bounce is not required, but the crossing must still be reached within `MAX_FLIGHT_MS`. A seed with no valid draw in 20 tries falls back to a fixed shot (documented); a test forces the fallback.
  - [ ] Inputs `{ taps: { round, atMs, x }[], endMs }`. Timing, as in Clean Cut: round k's puck launches `ROUND_COUNTDOWN_MS` (the 3-2-1) after the previous round's reveal ended, the glimpse ends `glimpseMs` after launch, and a tap before the glimpse ended is ignored. A tap costs `|x - crossingX|` (0.01 steps, tested); a round with no tap by `TAP_LIMIT_MS` (proposal 10 000) after the glimpse costs `BOARD_W` (no bank survives it); `SHOW_MS` (1 200) shows the real path before the next 3-2-1. Costs run through `playBank`; a cost equal to what is left survives.
  - [ ] Score = `bankScore(survived, left, BANK_UNITS)`. Exact tests with explicit params: taps exactly on every crossing score 5 + 1 = 6; misses of 2, 3, 4, 5, 6 units on a 30 unit bank score 5 + 10 / 30 = 5.333; a miss of exactly what is left survives and one 0.01 above ends the run; no tap in round 1 scores 0; a tap before the glimpse ends is ignored and a later tap counts; taps of rounds past the run's end are ignored.
  - [ ] `finished`, `lastInputMs` (`endMs`) and a schema bound (`taps.max(ROUNDS)`, `x` within 0 to `BOARD_W`, rising `atMs`, `endMs` not before the last tap). Determinism (same seed and inputs, same score), range (seeds 0 to 999: score within 0 to ROUNDS + 1), a golden test for 3 seeds, and a test that the engine source has no `Math.random`, `Date.now` or DOM (as `lintRules.test.ts` already does for the others).
  - [ ] Simulation test: a careful simulated player aims at the true crossing with Gaussian error of standard deviation `0.9 + 0.8 x bounces` units, spinning-bar rounds adding 2 (proposal; the builder may re-shape the model but documents it) and taps 3 s after the glimpse. Over 2 000 seeds, 40 to 60% survive all five; `BANK_UNITS` is set from this and the band is asserted. A looser player (twice the error) survives under 15% and a perfect one 100%.
  - [ ] At least 90% lines and branches.
- Notes: About 380 lines (split the simulation test into its own file if the diff nears 400). The bank is distance missed, as Clean Cut's is points off half. Proposal: five rounds, target "survive all five" (owner to confirm the bank size, bounce and glimpse ladders, the spinning bumper in rounds 4 and 5, and that the simulated-player model is a fair proxy; real play-test numbers should replace it). Full review (scoring).

### T232 Bank Shot renderer
- Type: feature
- Status: done
- Depends on: T231, T135
- Acceptance criteria:
  - [ ] `src/challenges/bank-shot/render.ts` draws, from state and elapsed ms alone: the board with its walls, the finish line along the top, the puck and a fading trail during the glimpse, the spinning bumper (visible the whole round, rotating by elapsed ms), the player's marker on the finish line, and the reveal (the real path, the real crossing point and the miss as a labelled distance) after the tap. Colours come from the canvas token helper (T135); the marker, the real crossing and the walls differ by shape and label as well as colour; reduced motion drops the trail fade and the bumper's spin animation for a static bar plus its angle label, never the pass or fail information.
  - [ ] Pure helpers: `boardLayout(canvasW, canvasH)` fits the 100 x 150 board in the canvas with margins, `toBoard(layout, px, py)` and `toCanvas(layout, x, y)` round trip within 0.01 units at 5 canvas sizes including 390 x 560, `markerX(layout, px)` clamps a canvas x to the finish line, and a `puckAt(params, round, elapsedMs)` function used by both the renderer and tests returns the puck position (using T230 helpers).
  - [ ] Tests: puck positions at 0, 500 and the glimpse end match T230's hand-computed trace; at glimpse end plus 1 ms nothing is drawn for the puck (a recording canvas mock); the bumper's angle at 0 and 1 000 ms; each mapped marker x from 0 to 100 stays on the line; the finish line is at least 44 CSS px tall as a tap strip at 390 px wide (asserted from the layout numbers).
- Notes: About 330 lines. Fresh Sport look per `docs/UI_GUIDELINES.md`. Light review in a full-review batch (scoring files nearby).

### T233 Bank Shot game component
- Type: feature
- Status: done
- Depends on: T232, T137, T178, T179
- Acceptance criteria:
  - [ ] `src/components/bank-shot/BankShotGame.tsx` (not yet wired in; uses `runFrames`): the 3-2-1 before every round, the launch and glimpse, a tap or drag on the canvas that places the marker on the finish line (a tap anywhere on the board maps to its x; the marker can be moved again before locking), a 44 px or taller "Lock in" button and the Enter key that commit the guess (proposal: place, then lock, so a fat finger can correct itself), the reveal for `SHOW_MS`, then the next round. The Left and Right arrow keys move the marker by 1 unit (Shift: 5) and Enter locks, so it is playable without a pointer. Taps before the glimpse ends are ignored.
  - [ ] `RoundProgress` (T178), a `BankGauge` (T179) with the bank in units to one decimal ("18.5 left") and the numbered round counter (M8); no score or crossing distance is shown during play beyond the reveal's own miss; on a bust the run ends with the real path shown for `SHOW_MS`.
  - [ ] It reports `{ taps, endMs }` (each `atMs` from the game's start, so the 3-2-1s are inside it) when the run ends, including a round that timed out at `TAP_LIMIT_MS`.
  - [ ] Unit test with mocked time: one good round (marker locked on the crossing), one timeout, a bust; the marker keys; a tap during the glimpse changes nothing. The canvas has `touch-action: none`, a `role="img"` name and a status line for assistive tech ("Round 2 of 5"), and focus is visible on the button.
- Notes: About 380 lines. Full review (attempts, since it produces the submitted inputs). Part of batch M9-b.

### T234 Bank Shot: registration, practice page and migration
- Type: feature
- Status: done
- Depends on: T248, T109
- Acceptance criteria:
  - [ ] `CHALLENGE_TYPES`, the registry, `challengeUi` (`showScore: false`, `bankSummary(ROUNDS, "rounds")`, `bankTarget`), `CHALLENGE_NAMES` ("Bank Shot"), `CHALLENGE_TAGLINES`, `BANK_SHOT_HOW_TO` and the how-to / `challengeUi` wording gain `bank-shot` (for example "Watch the puck bounce. It vanishes. Tap where it will cross the finish line, then lock in. Every unit you miss by comes out of one bank; survive all five rounds to pass."). Every other place that lists the games is updated (the grep in the planning notes); all tests for them are extended without being weakened.
  - [ ] A migration adds `challenge_types` `bank-shot` / `higher-better` and `default_pass_targets` `"bank-shot": 5` (both the existing row's value and the column default), with the `game_settings` pool left unchanged (T241). pgTAP: the type row exists with direction `higher-better`, the settings default holds 5, `ensure_game_day` still creates three games from the unchanged pool, an admin can hand-place `bank-shot` into an unstarted day's lineup, and RLS on `challenge_types` is unchanged (still readable by everyone, no client writes).
  - [ ] `/practice/bank-shot` (route folder `src/app/practice/bank-shot/`) uses `PracticeShell`, works signed out with no `/api/attempts` calls, shows "rounds survived" and pass or fail (no score), and the practice hub lists it with its tagline. `npm run db:types`, `npm run verify` and `npm run test:db` pass.
  - [ ] Unit tests for `BankShotPractice` (a bust and a full pass with mocked inputs), `challengeUi` (no score shown for `bank-shot`), the hub list and `isChallengeType`.
  - [ ] `seed:dev` and `simulate:days` can record a `bank-shot` attempt with a valid score; the local-tools lineup setter accepts it.
- Notes: About 350 lines. Full review (migration, attempts). Not in the daily rotation until T241. A new type needs no `scores_since`.
- SUPERSEDED (2026-11-25): dropped, never built. The owner removed Bank Shot after the play-test ("nearly impossible", not fun); T257 deletes the code. Status set to `done` only so it is not picked up. History only.

### T235 Bank Shot: cheat checks
- Type: feature
- Status: done
- Depends on: T247, T234
- Acceptance criteria:
  - [ ] `src/config/cheat.ts` gains placeholder thresholds (proposal, judgment call to record; with the T247 free zone of about 3 units, "precise" must be re-judged: count rounds within `BANK_SHOT_PRECISE_UNITS` of the crossing, a much tighter distance than `FREE_UNITS`): `BANK_SHOT_PRECISE_ROUNDS` = 3 rounds of one run each within `BANK_SHOT_PRECISE_UNITS` = 0.25 units of the real crossing (a thumb on a phone cannot place a marker that close, and a script can), and `BANK_SHOT_MIN_TAP_AFTER_GLIMPSE_MS` = 250 (a counted tap sooner than this after the puck vanished is faster than a person can read the path and place a guess).
  - [ ] `detectFlags` gains `bank-shot-precise` and `bank-shot-instant`; the generic `timing-mismatch` already covers the new game with the countdown allowance (a test shows it does).
  - [ ] An honest-looking fixture (misses of 3.1, 1.4, 4.8, 2.2, 0.9 units, taps 1.5 to 4 s after the glimpse) has no flags; each rule has a positive and a negative test asserting the whole flag list; the rules never fire for another game's attempts and the other games' fixtures stay flag-free. Thresholds are checked against the T231 simulated careful player: it raises no flag in at least 99% of 2 000 simulated runs.
  - [ ] The submit response shape is unchanged with and without flags; at least 90% lines and branches in `detect.ts`.
- Notes: About 160 lines. Flags only hold prize entries for review; they never change a result or the meter. Light review (the cheat checks do not touch scoring) in a full-review batch.
- SUPERSEDED (2026-11-25): dropped, never built (Bank Shot removed, see T257). Status set to `done` only so it is not picked up. History only.

### T236 Arrow Flip: prompt generator and engine
- Type: feature
- Status: done
- Depends on: T08, T180
- Acceptance criteria:
  - [ ] `src/challenges/arrow-flip/engine.ts` implements `ChallengeModule` with `direction "higher-better"`, `ROUNDS` = 5, `PROMPTS_PER_ROUND` = 6 (proposal; about 8 s of prompts a round at human pace so a run is 60 to 80 s) and a time bank `BANK_MS` (proposal 6 000, final value set by the simulation test below). `paramsFromSeed(seed)` returns every prompt of the run: `{ arrow, word, cue }` with `arrow` and `word` each one of LEFT, RIGHT, UP, DOWN (arrow as a direction, word as text) and `cue` either `"word"` or `"arrow"`, plus per-round `allowanceMs` and `limitMs`.
  - [ ] Difficulty ladder (proposals, exported constants): the mismatch share (word disagrees with arrow) rises 20%, 30%, 40%, 50%, 60% by round, with the exact number per round fixed (round 1 has 1 of 6 mismatching, round 5 has 4 of 6, positions shuffled by the seeded PRNG) so no seed is luckier than another; the cue is `"word"` for half of each round's prompts and `"arrow"` for the other half, shuffled; no prompt repeats the previous prompt's answer, so a player cannot just repeat a swipe; `allowanceMs` (the time a correct answer may take before the bank drains) 1 400, 1 200, 1 000, 900, 800 and `limitMs` (no answer by then counts as a miss) 2 400, 2 100, 1 800, 1 600, 1 400.
  - [ ] Inputs `{ answers: { prompt, atMs, dir }[], endMs }`. Timing: the run opens with the 3-2-1; each round opens with its own 3-2-1 (`RUN_COUNTDOWN_MS`, as every game), prompt k+1 appears `PROMPT_GAP_MS` (proposal 450) after prompt k was answered or timed out, and a short `FEEDBACK_MS` is part of that gap. The correct answer is the cue's direction (the arrow's direction when the cue is `"arrow"`, the word's when `"word"`). Each prompt's cost: a correct answer costs `max(0, reactionMs - allowanceMs)`; a wrong answer costs `WRONG_COST_MS` (proposal 1 000) plus the same slow part; no answer by `limitMs` costs `TIMEOUT_COST_MS` (proposal 1 500). An answer before the prompt appeared is ignored.
  - [ ] Costs of every prompt of the run go through `playBank`; rounds survived = whole rounds with all their prompts survived (`Math.floor(promptsSurvived / PROMPTS_PER_ROUND)`, capped at `ROUNDS`); score = `bankScore(roundsSurvived, left, BANK_MS)` (a bust mid-round leaves the bank at 0, so the score is the whole rounds before it). Exact tests with explicit params: all 30 prompts answered correctly within the allowance scores 5 + 1 = 6; one wrong answer in round 1 answered at the allowance costs exactly 1 000 and leaves 5 000 / 6 000 (score 5.833); a correct answer 300 ms over the allowance costs 300; a cost equal to what is left survives and 1 ms more ends the run; ending in round 3 with 2 whole rounds done scores 2; a missed prompt costs 1 500; an answer before the prompt appeared is ignored; swiping the word's direction when the cue is "arrow" counts as wrong.
  - [ ] `finished`, `lastInputMs` (`endMs`) and a schema bound (`answers.max(ROUNDS * PROMPTS_PER_ROUND)`, `prompt` an integer in range, `dir` one of four values, rising `atMs`). Determinism, range (seeds 0 to 999: score within 0 to ROUNDS + 1), per-round mismatch and cue counts exact for every seed in 0 to 999, a golden test for 3 seeds, and no `Math.random`, `Date.now` or DOM in the source.
  - [ ] Simulation test: a careful simulated player reacts in 450 to 700 ms plus 100 ms per round of difficulty (documented), and gets a mismatched prompt wrong with probability 4% rising to 14% by round 5 (proposal; the builder documents the model). Over 2 000 seeds, 40 to 60% survive all five; `BANK_MS` and `WRONG_COST_MS` are set from this and the band asserted. A distracted player (three times the wrong rate) survives under 15%.
  - [ ] At least 90% lines and branches.
- Notes: About 400 lines (split the simulation test out if it grows). Proposal: bank drained by wrong and slow answers, rounds of six prompts speeding up with rising mismatches, target "survive all five" (owner to confirm all numbers). Full review (scoring).
- SUPERSEDED (2026-11-24): done and merged (#198), but the owner found Arrow Flip confusing and too fast. It is replaced by Ink (T249 to T253); the code is removed in T253. Criteria above are kept as history only.

### T237 Arrow Flip: input helpers and renderer
- Type: feature
- Status: done
- Depends on: T236, T135
- Acceptance criteria:
  - [ ] `src/challenges/arrow-flip/input.ts` (pure): `swipeDirection(dx, dy, minPx)` returns LEFT, RIGHT, UP, DOWN or null (a swipe shorter than `MIN_SWIPE_PX` = 24 is ignored, an exact diagonal resolves by a documented rule, never randomly), `keyDirection(key)` maps the four arrow keys, and the same direction type is used by the four on-screen buttons. Tests at every quadrant boundary, a 23 px and a 24 px swipe, and each key.
  - [ ] `src/challenges/arrow-flip/render.ts` draws, from the prompt and elapsed ms: a large arrow, the direction word in large type under or over it, and the cue as a labelled badge, a text "WORD" or "ARROW" in a differently shaped frame (a rounded rectangle for WORD, a diamond for ARROW, proposal) so the cue is never told apart by colour alone; a feedback mark after each answer (a tick or cross shape plus the right direction as text on a wrong answer); a draining limit bar. Colours come from the canvas token helper; reduced motion drops the slide-in of a prompt, not the content; text is at least 28 CSS px at 390 px wide.
  - [ ] Tests: swipe and key tests above; a recording canvas mock shows the arrow, word and badge each drawn once per prompt and the badge text equals the cue; the limit bar's fraction at 0, half and the limit; the layout puts the arrow, word and badge inside the canvas at 320 x 480 and 390 x 560 and keeps the contrast ratio of text over its background at least 4.5:1 for the palette tokens used (asserted with a contrast helper, as the other games' tests do if one exists, or a small pure one added here).
- Notes: About 320 lines. Colour-blind safety: cue and feedback are shapes and text, the arrow's direction is its shape. Fresh Sport look per `docs/UI_GUIDELINES.md`. Full review in batch M9-c (scoring neighbours).
- SUPERSEDED (2026-11-24): done, replaced by Ink (T250); removed in T253. History only.

### T238 Arrow Flip game component
- Type: feature
- Status: done
- Depends on: T237, T137, T178, T179
- Acceptance criteria:
  - [ ] `src/components/arrow-flip/ArrowFlipGame.tsx` (not yet wired in; uses `runFrames`): the 3-2-1 before every round, the prompts in sequence, answered by a swipe on the canvas (pointer events from pointerdown to pointerup, `touch-action: none`), by four on-screen direction buttons (each at least 56 x 56 CSS px, with visible focus, laid out so all four and the canvas fit a 390 x 664 viewport without scrolling) or by the arrow keys, all through the same answer path; a short feedback beat (`FEEDBACK_MS`) after each answer; `RoundProgress`, a `BankGauge` in seconds to one decimal ("4.2 s left") and the numbered round counter. A prompt that times out shows the right answer as text.
  - [ ] It reports `{ answers, endMs }` (each `atMs` from the game's start, so the 3-2-1s are inside it) when the run ends. Inputs before the prompt appeared, or during the 3-2-1, are ignored; a swipe that is too short is ignored and does not count as an answer.
  - [ ] Unit test with mocked time and pointer events: a correct swipe on a matching prompt, a correct swipe on a mismatched "arrow" cue, a wrong answer, a timeout; a button press and a key press give the same answer as a swipe; the run ends on a bust and after the last prompt.
  - [ ] Accessibility: the buttons have names "Left", "Right", "Up" and "Down"; the canvas has a `role="img"` label that does not reveal the answer ahead of the visual cue (for example "Prompt 3 of 6, round 2"); a live status announces "Right" or "Wrong" after an answer, never the colour alone.
- Notes: About 380 lines. Full review (attempts, since it produces the submitted inputs). Part of batch M9-d.
- SUPERSEDED (2026-11-24): done, replaced by Ink (T251); removed in T253. History only.

### T239 Ink: registration, practice page and migration
- Type: feature
- Status: done
- Depends on: T256, T257, T109
- Acceptance criteria:
  - [ ] `CHALLENGE_TYPES`, the registry, `challengeUi` (`showScore: false`, a words-survived summary such as "words survived, of 40" built on the bank helpers, `bankTarget`), `CHALLENGE_NAMES` ("Ink"), `CHALLENGE_TAGLINES` and `INK_HOW_TO` gain `ink` (for example "A colour word appears in a coloured ink. Tap the colour of the ink, not the word. Slow and wrong answers come out of one time bank. Survive all 40 words to pass."). Every other place that lists the games is updated (the grep in the planning notes), tests extended without being weakened.
  - [ ] A migration adds `challenge_types` `ink` / `higher-better` and `"ink": 40` (the T254 default target) to `default_pass_targets` (existing row and column default); the pool stays unchanged until T241. pgTAP: the type row exists, the settings default holds 40, `ensure_game_day` still creates three games from the unchanged pool, an admin can hand-place `ink` into an unstarted lineup, RLS on `challenge_types` unchanged.
  - [ ] The existing `/practice/ink` page (T252, T256) moves onto the registered type (`PracticeShell` with the registry), still works signed out with no `/api/attempts` calls, shows words survived and pass or fail with no score, and stays on the practice hub (no longer marked "New"). `npm run db:types`, `npm run verify` and `npm run test:db` pass.
  - [ ] Unit tests for `InkPractice`, `challengeUi`, the hub list; `seed:dev`, `simulate:days` and the local-tools lineup setter accept `ink`.
- Notes: About 330 lines. Full review (migration, attempts). Phase 2: waits for the owner's play-test.

### T240 Ink: cheat checks
- Type: feature
- Status: done
- Depends on: T254, T239
- Acceptance criteria:
  - [ ] `src/config/cheat.ts` gains placeholder thresholds (proposal, judgment call to record): `INK_MIN_REACTION_MS` = 180 (a correct answer sooner than this after the word appeared is faster than a person can read and tap; `INK_FAST_ANSWERS` = 3 such answers in one run to flag, since one lucky anticipation is human) and `INK_RHYTHM_MIN_ANSWERS` = 12 with `INK_RHYTHM_MAX_SD_MS` = 12 (reaction times that even over 12 or more answers look scripted; reaction times, not gaps, so the single opening 3-2-1 does not hide a script, the lesson of M6's echo-path rule).
  - [ ] `detectFlags` gains `ink-too-fast` and `ink-robotic`; `timing-mismatch` covers the game with the one opening countdown allowance (tested).
  - [ ] Honest-looking fixture (reactions 450 to 1 100 ms, two wrong answers, a miss) has no flags; each rule has a positive and a negative test asserting the whole flag list; no rule fires for another game's attempts; the simulated careful player from T254 raises no flag in at least 99% of 2 000 runs.
  - [ ] Submit response shape unchanged; at least 90% lines and branches in `detect.ts`.
- Notes: About 160 lines. Light review in a full-review batch.

### T241 Add Ink to the daily pool and the admin controls
- Type: feature
- Status: done
- Depends on: T239
- Acceptance criteria:
  - [ ] A migration sets the `game_settings.pool` default to the six games and appends `ink` to the existing settings row's pool (keeping any pool the admin already edited: it only appends `ink` when absent), each entry still checked against `challenge_types`, at least three distinct entries. Days already created keep their lineups; days not yet created draw from six games.
  - [ ] `supabase/tests/lineups.test.sql` committed fixed-date lineups are re-pinned for the six-game pool (the expected lists are recomputed with the SQL function and checked by hand for being valid lineups, not just copied from the output); over 365 consecutive days no lineup has a repeated game and no day repeats the previous day's exact lineup; every one of the six games appears at least once; a pool of exactly three games still changes order daily; a pool the admin already narrowed to five is left alone by the migration (tested).
  - [ ] `/admin/settings` edits the pool and a default pass target for all six games (the drift guard against `gameSettings.fixture.json` is updated); the lineup editor lists Ink; unit tests for the action's validation (a pool with an unknown game refused, pool of two refused, `ink` accepted, a default target of 40 shown for Ink).
  - [ ] `npm run db:types`, `npm run verify` and `npm run test:db` pass.
- Notes: About 220 lines. Full review (migration, streak). Last migration of M9, so the lineup fixtures are re-pinned only once. Bank Shot is gone (2026-11-25), so the pool grows from five to six games.

### T242 End-to-end checks for Ink
- Type: feature
- Status: done
- Depends on: T240, T241
- Acceptance criteria:
  - [ ] Practice e2e signed out, with no `/api/attempts` calls: Ink shows the colour word in its ink and four labelled buttons, one 3-2-1 for the whole run (none between words), no round counter, a correct key press (1 to 4) keeps the gauge, a wrong one drains it by about the wrong cost; a deliberately bad run busts the bank and shows "words survived" with no big score; Ink shows no score number; Teetering Tower and Trail Trace still do.
  - [ ] Daily flow e2e: with today's lineup set by the SQL fixture so Ink is in it (as `tests/e2e/after/daily-three.spec.ts` and `global-setup.ts` do), a new user starts, plays and submits the game, the server re-runs the engine on the inputs (assert the response's `passed` follows the server's score and that submitting a score field or a `passed` field is ignored), the one-attempt-per-game rule returns 409 for a second start, and the results page and share text show pass or fail with no game name, score or target. Ink appears in the `/play` lineup names and in `/history`.
  - [ ] A grep of `tests/e2e` and the `global-setup.ts` fixtures for lists of the five games finds none left that should say six; `look.spec.ts` and the no-emoji, no-em-dash tests cover the new text; the practice hub e2e lists six games.
  - [ ] `npm run test:e2e` passes from a cold start.
- Notes: About 280 lines. Light review. The daily-flow game is chosen by the fixture, never by the rotation, so the test does not depend on which games a date draws.

### T243 Phone checks for Ink
- Type: feature
- Status: done
- Depends on: T242
- Acceptance criteria:
  - [ ] On both mobile projects in `tests/e2e/mobile/mobile.spec.ts`: `/practice/ink` has no horizontal scroll (`expectBoardFits`), and the canvas and all four Ink colour buttons lie wholly on screen once the run starts, asserted with `expectControlOnScreen` (the lowest colour button with a 16 px margin below, as T228); every button is at least 44 x 44 CSS px.
  - [ ] Ink completes a word with a touch tap on a colour button; the Ink buttons have a computed `touch-action` that stops pinch and double-tap zoom (`expectNoZoom`); Ink's word is at least 36 CSS px (computed from the layout).
  - [ ] Any layout fix needed (spacing, canvas height) is included, or split into a follow-up if it passes about 150 lines; `npm run verify` and `npm run test:e2e` pass on both projects.
- Notes: About 150 lines. Light review.

### T244 Record the M9 decisions and update the docs
- Type: docs
- Status: done
- Depends on: T243
- Acceptance criteria:
  - [ ] `docs/DECISIONS.md` gets one entry for Ink (T249 to T256, T239, T240, including why Arrow Flip and Bank Shot were dropped and the single-round redesign; the entries T254 and T255 wrote are consolidated, not duplicated), plus one for the pool (T241), each in the existing format, listing every proposal below as "owner to confirm" and where to change it.
  - [ ] `docs/NEEDS_HUMAN.md` gets a "please confirm" entry for the M9 numbers and a "please update DESIGN.md" entry (the pool table lists five games, and the "45 to 90 seconds" run length is checked against the new games' measured run times). Owner-to-confirm list: the shown name "Ink" (no clash with an existing game); Ink's four words and colours (no green, for colour-blind players), one run of 40 words at one steady pace, the mismatch counts per stretch (50% rising to about 90%), the one allowance and one limit, `WRONG_COST_MS`, `TIMEOUT_COST_MS`, the final `BANK_MS` from the simulation (careful player finishes 50 to 70%), the score formula (words survived plus bank left as a fraction, maximum 41), the thin outline on all four inks and the contrast trade-off, keys 1 to 4; the default pass target of 40; the placeholder cheat thresholds; the pool of six games.
  - [ ] `docs/PROGRESS.md` is updated, the run-time of one honest Ink attempt (measured in practice, written down) is recorded, and `README.md` lists the new practice route (`/practice/ink`; Bank Shot and Arrow Flip are not listed). `docs/DESIGN.md` is not edited.
- Notes: Docs only; no reviewers needed. After the batch, run the maintainer subagent (milestone end) and then stop for the M9 play-test: `npm run dev`, open `/practice/ink` on a phone and a desktop; in the admin local tools set today's lineup to include Ink and play the Daily Three.

### T245 Bank Shot practice page (MVP, unregistered)
- Type: feature
- Status: done
- Depends on: T233
- Acceptance criteria:
  - [ ] `/practice/bank-shot` plays `BankShotGame` with a fresh seed each run and scores it locally with the T231 engine (practice never decides anything official), showing rounds survived and pass or fail, no score, and "Play again"; it works signed out and makes no `/api/attempts` calls.
  - [ ] The game is not added to `CHALLENGE_TYPES`, the registry, migrations or the daily pool (that is T234, phase 2). The practice hub links to it marked "New" (or similar plain label) so the owner can find it.
  - [ ] A unit test for the page (a bust and a full pass with mocked inputs) and one smoke e2e that the page loads and starts a run; `npm run verify` passes.
- Notes: About 120 lines. Phase 1 MVP so the owner can judge the game before the full wiring. Light review. If `PracticeShell` needs a registered type, use a minimal local wrapper rather than registering early.

### T246 Arrow Flip practice page (MVP, unregistered)
- Type: feature
- Status: done
- Depends on: T238
- Acceptance criteria:
  - [ ] As T245, for `/practice/arrow-flip` with `ArrowFlipGame` and the T236 engine.
- Notes: About 120 lines. Light review (it shares batch M9-c with the full-review engine).
- SUPERSEDED (2026-11-24): done, replaced by T252; removed in T253. History only.

### T247 Bank Shot retune: bigger bank, free zone, gentler glimpses
- Type: feature
- Status: done
- Depends on: T231
- Acceptance criteria:
  - [ ] In `src/challenges/bank-shot/engine.ts`: `BANK_UNITS` = 30 (was 14; final value set by the simulation test below), new exported `FREE_UNITS` = 3, round cost = `max(0, distance - FREE_UNITS)` (distance still to 0.01; a tap exactly `FREE_UNITS` away costs 0, one at 3.01 costs 0.01); a round with no tap by `TAP_LIMIT_MS` still costs `BOARD_W` (the free zone never forgives a timeout); glimpse ladder 1 600, 1 400, 1 300, 1 150, 1 000 ms (was down to 800).
  - [ ] Exact tests rewritten with explicit params and the new constants: taps on every crossing score 6; misses of 2, 3, 3.01, 5, 10 units cost 0, 0, 0.01, 2, 7 and score 5 + 22.99 / 30 accordingly (worked by hand); a cost equal to what is left survives and 0.01 more ends the run; no tap in round 1 scores 0; goldens re-recorded for 3 seeds with the old values noted as superseded in a test comment; the schema, determinism, range and no-`Math.random` tests still pass unweakened.
  - [ ] Simulation test re-targeted: the careful simulated player (same Gaussian error model, taps 3 s after the glimpse) survives all five in 65 to 85% of 2 000 seeds (aim about 75%; `BANK_UNITS` is tuned to land there and the band is asserted); a distracted player (twice the error) survives well under that (under 35%); a perfect one 100%.
  - [ ] Other code that reads the old numbers (renderer tests, game component tests, practice page tests, any text saying the bank or glimpse values) is updated without weakening; `npm run verify` passes.
  - [ ] `docs/DECISIONS.md` records the retune (date, owner feedback "too unforgiving", old and new values, the simulated survival rates) as "owner to confirm" (T244 lists it).
- Notes: About 250 lines mostly tests. Full review (scoring). Part of batch M9-f. The M9 text in T231 and T230 that quotes old numbers is superseded by this task.

### T248 Bank Shot retune: show the free zone in play
- Type: feature
- Status: done
- Depends on: T247, T232, T233
- Acceptance criteria:
  - [ ] The reveal marks a guess inside `FREE_UNITS` with a plain label ("On target, no cost") as well as a shape, and shows other misses as "Missed by 4.2, cost 1.2"; the finish-line reveal draws the free zone as a band of `FREE_UNITS` each side of the real crossing, labelled, distinguishable without colour (outlined band plus text); the bank gauge text is unchanged ("27.5 left").
  - [ ] Renderer tests with a recording canvas mock: a guess 2.9 units off shows the free label and no cost; one 3.5 off shows the cost 0.5; band edges map to the correct canvas x at 390 x 560 and stay inside the finish line; game component test: a free-zone round leaves the gauge unchanged and a 3.5 miss drops it by 0.5.
  - [ ] The how-to text on the practice page mentions that a guess close enough costs nothing; contrast of the new label at least 4.5:1; reduced motion still shows the band.
- Notes: About 150 lines. Light review in the full-review batch M9-f. Not wired into the registry (T234).

### T249 Ink engine: prompt generator, time bank and simulation
- Type: feature
- Status: done
- Depends on: T08, T180
- Acceptance criteria:
  - [ ] `src/challenges/ink/engine.ts` implements `ChallengeModule` with `direction "higher-better"`, `ROUNDS` = 5, `WORDS_PER_ROUND` = 8 and a time bank `BANK_MS` (placeholder 6 000, final value set by the simulation test). Four colours `red`, `blue`, `yellow`, `black` (no green). `paramsFromSeed(seed)` returns every word of the run `{ word, ink }` (each one of the four) plus per-round `allowanceMs` and `limitMs`.
  - [ ] Ladder (exported constants, proposals): mismatches (ink differs from word) per round exactly 2, 3, 4, 5, 6 of 8 for every seed, positions shuffled by the seeded `createRng` (tests over seeds 0 to 999); no word's answer (its ink) equals the previous word's ink, including across a round boundary; `limitMs` 2 500, 2 250, 2 000, 1 750, 1 500 and `allowanceMs` 1 200, 1 050, 950, 850, 800 (about 2 500 down to 1 500 and about 1 200 down to 800).
  - [ ] Inputs `{ answers: { word, atMs, colour }[], endMs }`. Timing: the run opens with the 3-2-1 and each round with its own (`RUN_COUNTDOWN_MS`); word k+1 appears `WORD_GAP_MS` (proposal 400, includes the feedback beat) after word k was answered or timed out. The correct answer is the word's `ink`. Cost: correct answer `max(0, reactionMs - allowanceMs)`; wrong answer `WRONG_COST_MS` (placeholder 1 000) plus the same slow part; no answer by `limitMs` costs `TIMEOUT_COST_MS` (placeholder 1 500); an answer before the word appeared is ignored. All costs go through `playBank`; rounds survived = whole rounds fully survived (`floor(wordsSurvived / WORDS_PER_ROUND)`, at most `ROUNDS`); score = `bankScore(roundsSurvived, left, BANK_MS)`.
  - [ ] Exact tests with explicit params: 40 correct answers inside the allowance score 5 + 1 = 6; one wrong answer at the allowance costs exactly 1 000 (score 5 + 5 000 / 6 000); a correct answer 300 ms over the allowance costs 300; a cost equal to what is left survives and 1 ms more ends the run; a bust in round 3 after 2 whole rounds scores 2; a missed word costs 1 500; answering with the word's own name (the word, not the ink) when they differ counts as wrong; an answer before the word appeared is ignored.
  - [ ] `finished`, `lastInputMs` (`endMs`) and a schema bound (`answers.max(ROUNDS * WORDS_PER_ROUND)`, `word` an integer in range, `colour` one of four values, rising `atMs`, `endMs` not before the last answer). Determinism, range (seeds 0 to 999: 0 to ROUNDS + 1), golden test for 3 seeds, no `Math.random`, `Date.now` or DOM in the source.
  - [ ] Simulation test (documented model): a careful player reacts in 550 to 900 ms plus 60 ms per round of difficulty, and gets a mismatched word wrong with probability 4% rising to 12% by round 5; over 2 000 seeds 50 to 70% survive all five (owner to confirm), `BANK_MS` and `WRONG_COST_MS` set from this and the band asserted; a distracted player (three times the wrong rate) survives under 15%.
  - [ ] At least 90% lines and branches.
- Notes: About 380 lines (put the simulation test in its own file). Reuse the structure of `src/challenges/arrow-flip/engine.ts` (copy and adapt; it is deleted in T253, so do not import from it). Full review (scoring). Part of batch M9-g.

### T250 Ink renderer, palette and answer helpers
- Type: feature
- Status: done
- Depends on: T249, T135
- Acceptance criteria:
  - [ ] `src/challenges/ink/palette.ts` (pure) maps the four colours to canvas tokens (T135) with clearly different lightness (for example a dark red, a mid blue, a light yellow, near-black) and each paired with a text label; tests assert pairwise lightness differences of at least a documented minimum (for example 0.15 relative luminance) and a contrast ratio of at least 4.5:1 of each ink on the canvas background and of each button label on its button; no green anywhere. Yellow and black are checked on both light and dark backgrounds the canvas uses.
  - [ ] `src/challenges/ink/input.ts` (pure): `keyColour(key)` maps `1` to `4` (Red, Blue, Yellow, Black, in that order, same as the buttons), anything else null; tests for each key and for other keys.
  - [ ] `src/challenges/ink/render.ts` draws, from the word, elapsed ms and feedback state: the colour word in large type (at least 36 CSS px at 390 px wide) drawn in its ink, centred and inside the canvas at 320 x 480 and 390 x 560; a draining limit bar; a feedback mark after an answer (tick or cross shape plus, on a wrong answer or a timeout, the right colour's name as text). Reduced motion drops the slide-in, never the content. A recording canvas mock shows the word drawn once per word with the ink fill and the word text; the limit bar fraction at 0, half and the limit.
  - [ ] Reuse the layout and feedback ideas of `src/challenges/arrow-flip/render.ts` without importing from it.
- Notes: About 300 lines. Colour-blind safety: the answer buttons carry text labels, ink choice never depends on hue alone (lightness differs), feedback is shape plus text. Fresh Sport look per `docs/UI_GUIDELINES.md`. Full review in batch M9-g (scoring neighbours).

### T251 Ink game component
- Type: feature
- Status: done
- Depends on: T250, T137, T178, T179
- Acceptance criteria:
  - [ ] `src/components/ink/InkGame.tsx` (not yet registered; uses `runFrames`): the 3-2-1 before every round, the words in sequence, answered by four large labelled buttons Red, Blue, Yellow, Black (each at least 56 x 56 CSS px, visible focus, a 2 x 2 grid so the canvas and all four fit a 390 x 664 viewport without scrolling) or the keys 1 to 4, all through one answer path; a short feedback beat after each answer; `RoundProgress` (T178), `BankGauge` (T179) in seconds to one decimal ("4.2 s left") and the numbered round counter. A word that times out shows the right colour name as text. Buttons are not coloured with the answer colour only: each shows its text label (and may show a swatch).
  - [ ] It reports `{ answers, endMs }` (each `atMs` from the game's start, so the 3-2-1s are inside it) when the run ends. Presses before a word appeared, or during the 3-2-1, are ignored.
  - [ ] Unit test with mocked time: a correct tap, a tap of the word's name on a mismatched word (wrong), a timeout; a key press gives the same answer as a button; the run ends on a bust and after the last word.
  - [ ] Accessibility: buttons named "Red", "Blue", "Yellow", "Black"; the canvas has a `role="img"` label that does not reveal the answer (for example "Word 3 of 8, round 2"); a live status announces "Correct" or "Wrong" after an answer.
  - [ ] Reuses the bank, rounds, feedback beat, `RoundProgress`, `BankGauge`, the round 3-2-1 and the practice shell as the other bank games do; no import from `arrow-flip` (copy and adapt).
- Notes: About 350 lines. Full review (attempts, since it produces the submitted inputs). Part of batch M9-h.

### T252 Ink practice page and hub entry (MVP, unregistered)
- Type: feature
- Status: done
- Depends on: T251
- Acceptance criteria:
  - [ ] `/practice/ink` (`src/app/practice/ink/`) plays `InkGame` with a fresh seed each run and scores it locally with the T249 engine, showing rounds survived and pass or fail, no score, and "Play again"; it works signed out and makes no `/api/attempts` calls; it shows a short how-to ("Tap the colour of the ink, not the word. Keys 1 to 4 also work.").
  - [ ] Not added to `CHALLENGE_TYPES`, the registry, migrations or the daily pool (T239). The practice hub lists Ink marked "New", in place of Arrow Flip.
  - [ ] A unit test for the page (a bust and a full pass with mocked inputs) and one smoke e2e that the page loads, shows the four buttons and starts a run; `npm run verify` and `npm run test:e2e` pass.
- Notes: About 140 lines. Use the same local wrapper as the Bank Shot practice page (T245). Light review in the full-review batch M9-h.

### T253 Remove Arrow Flip
- Type: maintenance
- Status: done
- Depends on: T252
- Acceptance criteria:
  - [ ] `src/challenges/arrow-flip/`, `src/components/arrow-flip/`, `src/app/practice/arrow-flip/`, its canvas tokens, its tests and its `NEW_GAMES` (or equivalent) entry are deleted; `/practice/arrow-flip` is gone (404) and the hub no longer lists it; no import or mention of `arrow-flip`, `ArrowFlip` or `ARROW_FLIP` remains under `src/`, `tests/`, `scripts/` and `supabase/` (grep is empty; docs history in the backlog and `docs/PROGRESS.md` may keep the name).
  - [ ] Shared pieces Arrow Flip introduced that Ink or Bank Shot still use are kept and moved to shared locations if needed; nothing else loses coverage (overall and engine thresholds still met, none lowered).
  - [ ] `npm run verify` and `npm run test:e2e` pass; the e2e that referenced Arrow Flip now covers Ink.
- Notes: About 100 lines added and many deleted. Do it after the Ink pieces exist so they can be copied from. Light review in batch M9-h.

## M9 play-test tweaks, Nov 25

Owner play-test of 2026-11-25, all decisions final: Bank Shot was "nearly impossible" and not fun, so it is removed entirely (T257), and the daily pool becomes six games (T241), with Ink the only new game. Ink becomes one round (T254 to T256). Anything above that still says "Bank Shot", "five rounds", "rounds survived" or "seven games" for Ink or the pool is superseded by this section and by the edited T239 to T244.

### T254 Ink as one run: engine, mismatch ramp and new score
- Type: feature
- Status: done
- Depends on: T249
- Acceptance criteria:
  - [ ] `src/challenges/ink/engine.ts` has no rounds: `ROUNDS`, `WORDS_PER_ROUND`, the per-round ladders and the per-round countdown are gone. One exported `WORDS` = 40 (kept unless the simulation shows otherwise), one `ALLOWANCE_MS` and one `LIMIT_MS` for every word (proposal: 1 000 and 2 000, the middle of the old 1 200 to 800 and 2 500 to 1 500 ladders; the final pair is set by the simulation and recorded). One 3-2-1 opens the run (`RUN_COUNTDOWN_MS`); word k+1 appears `WORD_GAP_MS` after word k was answered or timed out, at one steady pace. `paramsFromSeed(seed)` returns the 40 words `{ word, ink }` only.
  - [ ] Mismatches (ink differs from word) follow exact counts per stretch of 8 words, exported as `MISMATCHES_PER_STRETCH` = `[4, 5, 6, 7, 7]` (50%, 62.5%, 75%, 87.5%, 87.5%; 90% of 8 is not a whole number, so 7 of 8 is the nearest and the ramp ends at 87.5%). For every seed 0 to 999 each stretch has exactly that many, 29 of 40 in total, positions shuffled by the seeded `createRng`; no word's ink equals the previous word's ink, including across stretch boundaries (kept rule).
  - [ ] Cost rules unchanged (correct: `max(0, reactionMs - ALLOWANCE_MS)`; wrong: `WRONG_COST_MS` plus the slow part; no answer by `LIMIT_MS`: `TIMEOUT_COST_MS`; early presses ignored), all through `playBank`. New score: `bankScore(wordsSurvived, bankLeftMs, BANK_MS)` = words survived plus bank left / `BANK_MS`, so 0 to 41, higher-better, deterministic; a run that survives all 40 words with the bank full scores 41; bust after n whole words scores n (bank left 0). Default pass target 40 ("survive all 40 words") replaces 5 (T239 migration uses it).
  - [ ] Exact tests with explicit params: 40 correct answers inside the allowance score 41; one wrong answer at the allowance costs exactly `WRONG_COST_MS` (score 40 + (`BANK_MS` - `WRONG_COST_MS`) / `BANK_MS`); a correct answer 300 ms over costs 300; a cost equal to what is left survives and 1 ms more ends the run; a bust after 12 words scores 12; a timeout costs `TIMEOUT_COST_MS`; the word's own name when it differs from the ink counts as wrong; early press ignored. Schema bound `answers.max(WORDS)`, determinism, range (seeds 0 to 999: 0 to 41), goldens re-recorded for 3 seeds (old values noted superseded in a comment), no `Math.random`, `Date.now` or DOM in the source; at least 90% lines and branches.
  - [ ] Simulation test re-set with the same targets: `BANK_MS` (and, if needed, `WRONG_COST_MS`) tuned so 50 to 70% of 2 000 simulated careful players survive all 40 words and under 15% of distracted players (three times the wrong rate); the careful model keeps its documented form with the per-round difficulty term replaced by the stretch (reaction 550 to 900 ms plus a difficulty step per stretch, wrong rate on mismatched words rising 4% to 12% across the stretches); bands asserted.
  - [ ] Every other reader of the old numbers is updated without weakening (`challengeUi` summary "words survived, of 40", `bankTarget`, the practice page text, cheat-check notes in T240 are not built yet); `npm run verify` passes.
  - [ ] `docs/DECISIONS.md` records (date, owner feedback, old and new values, simulated rates, "owner to confirm"): the score replacement (words survived plus bank fraction, max 41, why: it stays higher-better and deterministic and needs no rounds), the mismatch ramp (and why 87.5% rather than 90%), and the chosen allowance, limit and `BANK_MS`.
- Notes: About 350 lines mostly tests (simulation in its own file). Full review (scoring). Part of batch M9-i. Search the repo for `ROUNDS` and `WORDS_PER_ROUND` users first.

### T255 Ink thin outline on all four inks
- Type: feature
- Status: done
- Depends on: T254
- Acceptance criteria:
  - [ ] `src/challenges/ink/palette.ts`: the per-ink `halo` flag is removed; a single exported outline colour (light, pure) and `OUTLINE_CSS_PX` (1.5, inside the 1 to 2 range) are added. `render.ts` strokes every word, in all four inks, with a thin outline of that colour, line width `OUTLINE_CSS_PX * devicePixelRatio` in canvas pixels (stroke before fill so the ink fill stays whole); the old thick halo is gone for red and black.
  - [ ] Palette tests rewritten, not weakened elsewhere: no `halo` anywhere; the pairwise lightness differences of the inks and the 4.5:1 ratio of each button label on its button stay as they were; the contrast rule is re-stated in the test comment: the outline is decorative, ink-on-background contrast is no longer asserted for the red and black words (they were guaranteed by the halo), while yellow and black stay checked on the light and dark backgrounds. Renderer test with a recording canvas mock: one stroke and one fill per word for each of the four inks, stroke width 1.5 at DPR 1 and 3 at DPR 2, stroke called before fill, same positions as before.
  - [ ] `docs/DECISIONS.md` records the trade-off (red and black lose some contrast on the canvas without the halo; consistency across the four inks gained), as "owner to confirm". `docs/NEEDS_HUMAN.md` gets a "please confirm" entry: check red and black words are still easy to read on a phone and on a desktop in `/practice/ink`, and say if the outline should be thicker or the halo restored.
- Notes: About 120 lines. Full review in batch M9-i (the batch touches scoring files). Colour-blind safety is unchanged: lightness differs and buttons carry text.

### T256 Ink game and practice page for one run
- Type: feature
- Status: done
- Depends on: T254, T255, T251, T252
- Acceptance criteria:
  - [ ] `InkGame` drops the round counter and the per-round 3-2-1: one 3-2-1 at the start, then all 40 words at the steady pace; no `RoundProgress` is shown for Ink; the gauge text is unchanged ("4.2 s left"); a word counter ("Word 12 of 40") replaces the round counter, and the canvas `role="img"` label becomes "Word 12 of 40" without the answer. Reported inputs are still `{ answers, endMs }` with `atMs` from the game start.
  - [ ] `BankGauge` `spent` segments: read how `spent` works today (it is split per round for the bank games) and give Ink one unsplit bank: the spending shown is one drain of the whole bank, with no per-round marks. Other games' gauges keep their behaviour and tests; if `spent` has to become optional, the other callers' tests still pass unchanged; a new test shows the Ink gauge with a single bar and no round divisions.
  - [ ] `/practice/ink` shows "words survived" (of 40) and pass or fail, no score, and "Play again"; the how-to text says "Survive all 40 words" in place of "five rounds". Unit tests with mocked time: a full pass (40 correct), a bust part way, a timeout, a key press equal to a button, no countdown between words; one smoke e2e that the page loads, shows the four buttons and a single 3-2-1; `npm run verify` and `npm run test:e2e` pass.
- Notes: About 250 lines. Full review (attempts, since it produces submitted inputs). Part of batch M9-i. `RoundProgress` and `BankGauge` stay in the codebase; leave unused-code cleanup of `RoundProgress` to T257 only if nothing else uses it.

### T257 Remove Bank Shot
- Type: maintenance
- Status: done
- Depends on: T256
- Acceptance criteria:
  - [ ] `src/challenges/bank-shot/`, its component directory under `src/components/`, `src/app/practice/bank-shot/`, its canvas tokens, its tests and its `NEW_GAMES` entry are deleted; `/practice/bank-shot` returns 404 and the hub no longer lists it; a grep for `bank-shot`, `BankShot` and `BANK_SHOT` under `src/`, `tests/`, `scripts/` and `supabase/` comes back empty (docs history may keep the name).
  - [ ] Shared pieces Ink or other games still use are kept: the bank helpers (`src/challenges/shared/bank.ts`, `playBank`, `bankScore`), `BankGauge`, `PracticeShell`, `bankResult`, and `RoundProgress` if any other game uses it (grep; delete it with its tests only if nothing does). Anything Bank Shot introduced that only it used (geometry, free-zone helpers) is deleted with it. Coverage thresholds still met, none lowered.
  - [ ] The e2e and mobile tests that referenced Bank Shot now cover Ink or are removed with it; `npm run verify` and `npm run test:e2e` pass.
- Notes: About 80 lines added, many deleted. Light review. Part of batch M9-j. After it, STOP for the owner's play-test of `/practice/ink` (`npm run dev`, play it on a phone and a desktop: one 3-2-1, 40 words, one bank, mostly mismatched words, thin outline on all four inks).

### T258 Confusing Colors: 30 words and the new name
- Type: feature
- Status: done
- Depends on: T257
- Owner play-test of 2026-11-27: "pretty good"; decrease the total to 30 words, keep the bank as is (3.2 s), rename the game "Confusing Colors". Code name, paths and files stay `ink`.
- Acceptance criteria:
  - [ ] `WORDS` = 30, `BANK_MS` = 3 200 unchanged; stretches of 10 with `MISMATCHES_PER_STRETCH` = `[5, 7, 9]` (50%, 70%, 90%, the original 50% to 90% target, now exact); score 0 to 31; `DEFAULT_PASS_TARGET` 30. Engine tests, goldens and the simulation (rates recorded, bounds asserted) updated.
  - [ ] The hub, page title, how-to and results say "Confusing Colors" and 30 words; unit and e2e tests updated; `npm run verify` passes.
  - [ ] `docs/DECISIONS.md` records the change.
- Notes: Full review (scoring). Batch M9-k. Then STOP for the owner's next decision (phase 2 or more tweaks).

### T259 Fix the e2e flakes under load
- Type: maintenance
- Status: done
- Depends on: none
- Acceptance criteria:
  - [x] `tests/e2e/attempts.spec.ts` "two simultaneous starts" accepts [200, 409] or [200, 200] (the second request may legitimately start position 2 after the first commits, `src/lib/attempts/start.ts`), and asserts no duplicate (user, game_date, position) rows and as many attempts as 200s.
  - [x] The admin sign-in helpers in `tests/e2e/` wait at least 15 s for the redirect (cold dev server under parallel load), not the 5 s default. No test, rule or threshold is weakened.
  - [x] `npm run test:e2e:local` passes 3 times in a row with the default workers; `npm run verify` passes.
- Notes: Maintainer, M9 end. Light review.

### T260 Remove the empty new-games list and the copied pool update
- Type: maintenance
- Status: done
- Depends on: none
- Acceptance criteria:
  - [x] `src/config/newGames.ts` (empty since T239) and its use in `src/app/practice/page.tsx` are removed; the practice hub renders the same; the DECISIONS reference to it points at the game registry instead.
  - [x] `supabase/tests/lineups.test.sql` no longer keeps its own copy of the T241 pool update: the update lives in one named SQL function the migration path and the test both call (new migration if needed), or a test fails when the two diverge. All lineup assertions still pass.
  - [x] `npm run verify` and `npm run test:db` pass.
- Notes: Maintainer, M9 end. Full review if a migration is added, otherwise light. Done with a drift test (`tests/poolMigration.test.ts`), no migration.

## M8 M7 play-test tweaks

Planned Nov 19, 2026 from the owner's M7 play-test feedback; overrides the M7 values where they conflict. Approved Nov 19.

Goal: play-test again. Second Sense has a 4 s bank; Swift Sum shows 10 to 25 dots; Trail Trace gives one extra life; Clean Cut shapes are irregular blobs and polygons; the round counter is big numbers joined by bars; bank games show no score in the results window.

Planning notes for M8:

- **Values that change:** `BUDGET_MS` (`inner-clock/engine.ts`), `DOT_COUNT_MAX` (`flash-count/engine.ts`), `LIVES` (`echo-path/engine.ts`). Each stays an exported constant, so the owner can edit it.
- **Bank games** (the games that use the shared bank rule in `challenges/shared/bank.ts`): Second Sense (`inner-clock`), Swift Sum (`flash-count`) and Clean Cut (`fair-split`). Teetering Tower and Trail Trace are not bank games and keep their scores.
- **One migration task per batch** resets `scores_since` (T183 pattern: a new file, day after it runs, recompute unedited unstarted open days) for the games whose scale changed.

### T217 Second Sense: a 4 second bank
- Type: feature
- Status: done
- Depends on: none
- Acceptance criteria:
  - [ ] `BUDGET_MS` in `src/challenges/inner-clock/engine.ts` becomes 4 000; `timeoutMs = targetMs + BUDGET_MS` follows. Target ranges, `REVEAL_MS`, `ROUNDS` and the schema are unchanged.
  - [ ] Tests re-pinned: with targets 10 000, 13 000, 16 000, 19 000 and bank 4 000, perfect taps score 4 + 4 000 ÷ 4 000 = 5; taps `[10 500, 13 000, 16 000, 19 000]` score 4.875; an error of exactly 4 000 on every round scores 4 (the bank is spent but not exceeded); an error above 4 000 busts round 1 and scores 0. Golden scores and `lastInputMs` re-pinned. The simulated-player survival band (spread 250 ms) is re-run, re-set from the simulation and documented.
  - [ ] `INNER_CLOCK_HOW_TO`, the tagline and `challengeUi` say "a 4 second bank"; the gauge test uses `total=4` (format "0.8 s"). Tests quoting "2 s" are updated without weakening.
- Notes: Owner: "time bank about 4 s". Full review (scoring).

### T218 Swift Sum: at most 25 dots
- Type: feature
- Status: done
- Depends on: none
- Acceptance criteria:
  - [ ] `DOT_COUNT_MAX` in `src/challenges/flash-count/engine.ts` becomes 25 (default, owner may edit; the recommended range was 10 to 25). `DOT_COUNT_MIN` (10), the 10 dot bank, `ROUNDS` and flash times are unchanged.
  - [ ] Tests: over seeds 0 to 999 every count is within 10 to 25 and all 16 values appear in every round position; round 1 and round 5 means differ by less than 1.5; with counts 12, 25, 18, 20, 21 exact answers score 6. Golden scores re-pinned. The simulated estimator (error about 15%) is re-run; the survival band is re-set from the simulation and documented.
  - [ ] `dots.ts` spacing test covers 10 to 25. `FLASH_COUNT_HOW_TO`, tagline and `levels` label say "10 to 25 dots"; the 30-dot cheat fixture in `detect.test.ts` becomes 25 dots and still has no flags.
- Notes: Judgment call: 25 chosen as the top of the owner's recommended 10 to 25 band, because the 10 dot bank allows about 1.2 miss per round at 20 dots. Full review (scoring).

### T219 Trail Trace: one extra life
- Type: feature
- Status: done
- Depends on: none
- Acceptance criteria:
  - [ ] `LIVES` in `src/challenges/echo-path/engine.ts` becomes 2 (the first try plus one extra life); `MAX_TAPS` follows. Scoring formula (longest length cleared + lives left ÷ LIVES, 3 decimals) is unchanged.
  - [ ] Tests: with an explicit 10-tile path, all correct scores 10 + 1 = 11; clearing 4 to 6 then missing twice scores 6; clearing everything with one miss scores 10.5; a first miss then a clean run to 10 scores 10.5. Golden scores re-pinned.
  - [ ] The lives display in `EchoPathGame.tsx` shows 2 marks with label "1 of 2 lives left"; `EchoPathPractice` detail, `ECHO_PATH_HOW_TO` and tagline say "one extra life". Tests updated without weakening.
- Notes: Judgment call: "only one extra life" read as two lives in total, not one. Full review (scoring).

### T220 Migration: scale reset for Second Sense, Swift Sum and Trail Trace
- Type: infra
- Status: done
- Depends on: T217, T218, T219
- Acceptance criteria:
  - [ ] One new migration sets `challenge_types.scores_since` to the day after it runs (UTC) for `inner-clock`, `flash-count` and `echo-path`, keeps `default_pass_targets` (4, 5, 8) and recomputes unedited, unstarted open days of those types. pgTAP: older attempts ignored, newer counted, other types untouched, exact date asserted.
  - [ ] Cheat thresholds re-checked: `detect.test.ts` keeps its honest and scripted fixtures flag-for-flag for the three games (a 4 s bank widens honest Second Sense errors; change `TIME_BANK_PRECISE_*` only if the honest fixture flags, with a comment).
  - [ ] `npm run db:types`, `npm run verify`, `npm run test:db` and `npm run test:e2e` pass.
- Notes: Full review (migration, scoring).

### T221 Clean Cut: irregular blob and polygon generators
- Type: feature
- Status: done
- Depends on: none
- Acceptance criteria:
  - [ ] `src/challenges/fair-split/shapes.ts` draws every shape from two seeded generators, replacing the named kinds: an irregular blob (a smooth star-shaped outline from 3 to 5 random harmonics with random amplitudes and phases) and an irregular polygon (7 to 12 vertices at sorted random angles with random radii). Both are star-shaped around an interior point, so they are simple by construction. Same seed gives the same shape. Mix: 70% blobs, 30% polygons (keeps the curved share test at 70%).
  - [ ] Shapes use the box margin and area floor already in `shapes.ts`, and a deterministic fallback still applies when retries fail (this absorbs T215's fallback item, which becomes done by this task and is removed from T215).
  - [ ] The identifiable-shape helpers (heart, star, plus and the like) and their tests are removed, not left as dead code. The "at least 10 kinds" test is replaced by distinctness: over 1 000 seeds, at least 99% of shapes are distinct, and five shapes in one run all differ.
- Notes: Owner: "entirely asymmetrical, irregular blobs or polygons, not any identifiable shape". Full review (scoring).

### T222 Clean Cut: asymmetry and validity tests
- Type: feature
- Status: done
- Depends on: T221
- Acceptance criteria:
  - [ ] Over seeds 0 to 999 and all five positions, every shape passes `asymmetry` (mirror and 2 to 5-fold rotation measures both at least `MIN_ASYMMETRY`, raised from 0.04 if the measured minimum allows; record the measured minimum in a comment). A square, circle, regular star and symmetric heart still fail it.
  - [ ] Validity, checked by an independent brute-force test (not the generator's own code): no two non-adjacent edges intersect (simple), every point inside the box margin, at most 160 points, area 25% to 70% of the box, and a straight halving line exists that splits the area within 1 point of 50% (cuttable).
  - [ ] "Not identifiable" proxy: radius from the centroid varies by at least 1.3 times (max over min), so no shape is near a circle or regular polygon; asserted for all 1 000 seeds.
  - [ ] Engine tests keep passing; golden scores re-pinned; the simulated cutter survival band re-run and documented. At least 90% lines and branches.
- Notes: Full review (scoring).

### T223 Migration: Clean Cut scale reset
- Type: infra
- Status: done
- Depends on: T222
- Acceptance criteria:
  - [ ] A new migration sets `scores_since` for `fair-split` to the day after it runs, keeps `default_pass_targets` at 5, recomputes unedited, unstarted open days. pgTAP with exact-date assertion as in T220.
  - [ ] `detect.test.ts` honest fixture (distances 0.9, 1.6, 0.4, 2.1, 1.2 points) still has no flags; thresholds change only if it flags, with a comment. `FAIR_SPLIT_HOW_TO`, tagline and `shapes` label say "irregular blobs and polygons".
  - [ ] `npm run db:types`, `npm run verify` and `npm run test:db` pass.
- Notes: Full review (migration, scoring).

### T224 Round counter: big numbers joined by progress bars
- Type: feature
- Status: done
- Depends on: none
- Acceptance criteria:
  - [ ] `src/components/rounds/RoundProgress.tsx` (and its CSS module) renders one large number per round with a bar between each pair, replacing the boxes. Props are unchanged (`total`, `current`, `failedRound`), so all users (Second Sense, Swift Sum, Clean Cut, `useRevealRounds` consumers) keep working.
  - [ ] A passed round lights its number and the bar after it (mint); the current number is ringed and the bar after it is unlit; a failed round's number is tangerine and its bar stays unlit; later ones are outlined. The last round has no bar. States are exposed as `data-step` and `data-bar` attributes.
  - [ ] Unit tests (`RoundProgress.test.tsx`): total 4, current 2 gives numbers 1 and 2 lit, bars 1 and 2 lit, bar 3 unlit; failed round 3 gives number 3 failed; `aria-label` stays "Round N of M". A Playwright check at 390 px wide shows a 5-round bar without horizontal scroll and numbers at least 24 px tall. Follows `docs/UI_GUIDELINES.md`; reduced motion respected for bar fill.
- Notes: Owner: shared UI for all multi-round games. Light review.

### T225 Results window: no score for bank games
- Type: feature
- Status: done
- Depends on: none
- Acceptance criteria:
  - [ ] `challengeUi` gains a `showScore` flag: false for `inner-clock`, `flash-count` and `fair-split`, true for `stacking` and `echo-path`. `PlayToday` (`between` phase) and `PracticeShell` (via the practice `result`) pass `score` to `ResultHero` only when the flag is true; the big number and the fractional "You scored" text are gone for bank games.
  - [ ] For bank games the summary shows the whole rounds survived and the pass target (for example "You got through 3 of 4 rounds. Today's target was all 4."), with no decimals. Won or lost heading and the day-so-far note are unchanged.
  - [ ] The day's results page, history and share text also show only pass or fail (no score) for bank games.
  - [ ] Unit tests for the three bank games and the two others in every place above (no score shown for bank games, present for the others). Stored server-side scores are not changed.
- Notes: Owner, Nov 19: hide the score everywhere for bank games, show only pass or fail. Light review.

### T226 End-to-end and phone checks for the M8 changes
- Type: feature
- Status: done
- Depends on: T220, T223, T224, T225
- Acceptance criteria:
  - [ ] Existing e2e specs and `global-setup.ts` fixtures follow the new values without weakening (Second Sense 4 s bank, Swift Sum 10 to 25, Trail Trace 2 lives, Clean Cut blobs); a grep of `tests/e2e` for stale values finds none.
  - [ ] Practice e2e: Second Sense shows a 4 s gauge; Swift Sum never shows more than 25 dots over ten attempts; Trail Trace shows 2 lives; Clean Cut shapes differ between attempts; the round counter shows numbers and bars and lights round 1 after it is passed; bank games show no big score and Teetering Tower does.
  - [ ] On both mobile projects: no horizontal scroll, buttons at least 44 x 44 CSS px. The Daily Three flows still pass.
- Notes: Light review.

### T227 Record the M8 decisions
- Type: docs
- Status: done
- Depends on: T226
- Acceptance criteria:
  - [ ] `docs/DECISIONS.md` gets entries for: the 4 s bank, 25 dot cap, two lives in total, the blob and polygon generators with the 70/30 mix and `MIN_ASYMMETRY`, the bank-game list and where the score is still shown, the new `scores_since` resets.
  - [ ] `docs/NEEDS_HUMAN.md` gets a "please update DESIGN.md" entry for the M8 rules and a "please confirm" entry for the 70/30 mix (25 dots and 2 lives were confirmed Nov 19) and where each lives. `docs/PROGRESS.md` is updated. `docs/DESIGN.md` is not edited.
- Notes: Docs only; no reviewers needed.

## Maintenance after M7 (maintainer, Nov 18)

### T215 Clean Cut's last-try shape and exact scale-reset checks
- Type: maintenance
- Status: done
- Depends on: none
- Acceptance criteria:
  - [x] The fallback shape and its forced-path test (done by T221).
  - [x] The pgTAP checks of each game's `scores_since` reset assert the exact date, not `>=`; the copied re-target setup in `fair_split.test.sql` is shared or trimmed.
  - [x] `npm run verify` and `npm run test:db` pass; no behaviour change for real seeds.
- Notes: From M7 review notes. About 120 lines. If T221 lands first, its fallback covers the first criterion; keep only the test and the pgTAP part. Full review (scoring tests).

### T216 Admin sign-in e2e tests steady on a cold dev server
- Type: maintenance
- Status: done
- Depends on: none
- Acceptance criteria:
  - [x] The admin e2e tests no longer time out on the first run against a cold dev server (for example a warm-up of the admin routes before they run), without raising the global timeout or skipping tests.
  - [x] `challengeUi`'s `shapes` formatter is renamed or commented so its job is clear; its tests still pass.
  - [x] `npm run verify` and `npm run test:e2e` pass from a cold start.
- Notes: Cold starts made the admin sign-in check fail once in three local runs during M7. About 60 lines. Light review.

## Maintenance after M8 (maintainer, Nov 19)

### T228 Room for Swift Sum's Submit button on phones
- Type: maintenance
- Status: done
- Depends on: none
- Acceptance criteria:
  - [x] On both mobile projects, Swift Sum's Submit button is fully inside the viewport with at least 16 px below it, asserted in `tests/e2e/mobile/mobile.spec.ts` before the tap.
  - [x] The fix tightens vertical spacing (or similar); no change to rules, scoring or the desktop layout.
  - [x] `npm run verify` and `npm run test:e2e` pass.
- Notes: In M8 the 30 px round counter only just fits Submit on pixel-7, and no test checks the margin. About 100 lines. Light review.

### T229 Every game's main button fits the phone screen
- Type: maintenance
- Status: done
- Depends on: T228
- Acceptance criteria:
  - [x] A shared mobile e2e helper asserts that a game's main action button (Submit, Cut, the tap area and the like) lies fully inside the viewport once a round starts; it is used for all five games on both mobile projects.
  - [x] Any game that fails gets a minimal layout fix.
  - [x] `npm run verify` and `npm run test:e2e` pass.
- Notes: Guards against layout changes hiding controls on small screens. About 120 lines. Light review.
