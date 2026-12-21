# Cynic's World Streak: Game Design Doc

Nov 5, 2026 · @Michael · Revised Dec 15, 2026: the Cynic pivot (no sweepstakes; The Vault; no accounts)

Cynic's World Streak is a free daily browser game where the whole world shares one streak. Each day every player gets one attempt at a short skill challenge; if enough of the world passes, humanity's streak survives another day, and if not, it resets to zero for everyone. Cynic, a supervillain, is sure humanity can't pull together, and he backs that with his own money: for every day the world survives, he adds to **The Vault**, and the longer the streak, the more he adds. At the end of each 60-day cycle the Vault is donated to a charity chosen by the community.

**How to use this doc:** decisions marked *Decided* are settled; items marked *Open* still need a call. An AI agent helping with development should treat Decided items as requirements and ask before resolving Open ones.

## Design principles

The game must be explainable in one sentence: *play today's three games; win two to pass; if enough of the world passes, the streak survives and Cynic pays into the Vault.*

1. **Simplicity over depth.** Each game is won or lost, and the day is passed or failed. No extra choices, currencies or roles. Depth comes from fun, well-tuned games.
2. **One shared fate.** Every player's result feeds a single world streak.
3. **Chaos is allowed, never rewarded.** Players can deliberately fail. The game never labels players or rewards sabotage, and a deliberate failure looks identical to an honest one.
4. **Honest players have the upper hand.** The survival threshold sits well below the normal pass rate, so breaking the streak takes a large share of players failing.
5. **Skill, not knowledge.** Challenges test performance, not answers, and each player's instance is randomized so nothing can be shared.
6. **No friction to play.** Anyone can play the scored day without an account.

## Cynic and the brand (Decided)

- **Name:** Cynic's World Streak.
- **Cynic** is the antagonist and the game's voice: a supervillain who bets against humanity. His lines are dry, condescending and grudging ("Fine. Two more dollars. Don't get used to it."). Cynic is a persona of the owner.
- **Not designed for kids, for legal reasons.** The look is a villain's propaganda poster: bold blackout red on near-black, cream text, gold only for Cynic's monocle, a keyhole as the brand mark and Cynic's mouth. Bright colours are fine; no mascot-style cartoon characters, no emojis outside the share text, and no content that appeals to children. Cynic appears as a voice, a wordmark or a silhouette, not a character illustration. The site is not directed at children. The approved look is the mockup `docs/mockups-m12-home.dc.html`.
- Keep this in mind for every user-facing change: when in doubt, choose the option less likely to appeal to children.

## Core daily loop

Each game day, every player gets one scored run of three games; the streak survives if the day's pass rate meets the survival threshold.

1. **Play.** The player plays today's three games once each, in the order the day sets. Practice is available for every game but never counts.
2. **Win two of three.** Each game is won if its score meets that game's pass target for the day. Winning two of the three passes the day. Once the day is decided (two wins or two losses), the result is locked; the remaining game is still offered.
3. **Watch.** A live meter shows the world's pass rate against the survival threshold, so players can check in through the day, along with what Cynic owes the Vault if the world survives tonight.
4. **Deadline.** At a single global deadline the day closes: *survived* (streak +1, Cynic pays into the Vault) or *broken* (streak resets to 0 for everyone, nothing is paid that day).
5. **Share.** The result card shows the player's own outcome and the world's status without spoilers, and becomes a call for help when the world is close to the line.

**Definitions (Decided unless marked)**

| Term | Definition |
| --- | --- |
| Player | Whoever plays the scored day, identified by an anonymous player ID (no account) |
| Pass rate | Passed days ÷ completed days for the game day, among counted players |
| Survival threshold | Minimum pass rate for the streak to survive; set well below the normal pass rate (example: 60% when about 80% normally pass) |
| Completed day | A player's day once its result is decided (two wins or two losses). Leaving a game early is a loss for that game |
| Lineup | The three games for the game day; the same for everyone |
| World streak | Consecutive game days survived in the current run |
| Game day | Closes at one global deadline for everyone (*Open:* exact time, suggested midnight UTC) |

**Last-minute sniping (Open, recommendation below)**

If deliberate failures cluster right before the deadline, honest players cannot respond. Recommended fix: hide the live meter for the final few hours, then reveal the result at the deadline. Alternatives: show the meter on a delay, or use rolling per-time-zone days.

## Daily challenges

Each day is a lineup of three games drawn from a pool; the pool has six.

**Rules for every game (Decided)**

- One scored run per player per game, about 45–90 seconds, built as an escalating run that ends when the player fails (or the climb ends).
- Same lineup, game rules and difficulty for everyone that day, but each player's instance is randomized from a per-player seed, so no answer or pattern can be shared.
- Scored on a continuous scale (rounds cleared, with what is left of the error budget or lives as the fraction) so pass targets can be set precisely.
- Each game has its own pass target, set from real score data as a percentile (for example, the score 80% of recent players reached), and rising as the streak grows.
- Works well on mobile and is fun to watch in short video clips.

**Lineup rule (Decided)**

- The daily seed picks three different games from the pool and their order.
- Never repeat the previous day's exact lineup. The admin can override a future day's lineup.
- While the pool has only six games, every lineup is allowed; skill-category balancing comes when the pool grows.

**The pool (Decided)**

| Game | How it plays | Win condition / score | Difficulty levers |
| --- | --- | --- | --- |
| Teetering Tower | A column-grid stacker (7 columns, 15 rows); a sliding row locks on a tap, and cells that miss the row below fall off. No time limit per row | Reach the target row; score = rows locked (shown) | Row speed, speed ramp, forced narrowing at set heights |
| Second Sense | Four rounds: tap when a hidden interval (10 to 20 s, longer each round) has passed; the clock shows for the first 2 s, then fades. Each round's error comes out of one 4 s bank; the run ends at the first round whose error does not fit what is left | Survive the rounds; score = rounds survived + bank left as a fraction (hidden) | Interval length, how long the clock shows, bank size |
| Swift Sum | Five rounds: count a flash of 10 to 25 dots (a random count each round), each flash shorter (1.8 s down to 1.4 s). Every dot an answer is off comes out of one 10-dot bank | Survive the rounds; score = rounds survived + bank left as a fraction (hidden) | Dot range, flash length, bank size |
| Trail Trace | One seeded path of 8 to 12 tiles climbs a 5 x 8 board, never touching itself except tile to next tile. Each round plays the path's first tiles back; tap them in order. A cleared round adds the next tile (starting at 4); a wrong tile costs one of 2 lives and replays the same length | Clear the whole path; score = longest length cleared + lives left as a fraction (shown) | Path length, playback speed, lives |
| Clean Cut | Five odd shapes (blobs and polygons): move a straight line across each and press Cut, as close to 50/50 as possible. A cut's distance from 50%, in points, comes out of one 8-point bank; 25 s per shape, and a late or missing cut empties the bank | Survive the shapes; score = shapes survived + bank left as a fraction (hidden) | Shape oddness, time limit, bank size |
| Confusing Colors | 30 colour words at one steady pace, each drawn in an ink that may differ from the word (50%, then 70%, then 90% mismatched); answer the ink. Slow, wrong and missed answers drain one 3.2 s time bank. A full run takes about 45 s | Survive all 30 words; score = words survived + bank left as a fraction (hidden) | Mismatch share, pace, bank size |

Four games share the bank rule: one bank for the whole run, and the run ends at the first round whose cost does not fit what is left. Scores marked hidden are never shown to players (they see rounds won and lost). Placeholder values (banks, lives, time limits, ranges) live in the engines and are tuned at play-tests.

**Later candidates (Open)**

Light Trail, Odd One Out, Sort Rush, Orbit Shot, Fill Line, True Angle, Color Recall and Steady Hand tracing. Add skill-category balancing to the lineup rule once the pool is big enough.

**Watch-outs**

- Stacking scores compound early mistakes; check the pass target does not fail good players at random.
- Device and screen lag affect timing games; the lineup mixes them with memory and estimation.
- Some lineups will be harder than others; per-game adaptive targets keep the day's pass rate steady.

## The Vault and the cycle

For every day the world survives, Cynic adds money to the Vault; at the end of each 60-day cycle the whole Vault is donated to charity. This is a guaranteed donation, not a contest: no player wins anything, there are no entries, and nothing is bought.

**Cycle rules (Decided)**

- A cycle lasts 60 days. The first cycle starts January 1, 2027.
- *Open (recommended: keep the current behaviour):* each cycle starts a fresh streak, as the code does today. The alternative is to let the streak carry over between cycles.
- Tune difficulty so the world can realistically climb the ladder below.

**The Vault (Decided)**

- Each survived day, Cynic adds an amount set by the world streak including that day (the streak's day number):

  | Streak day | Added to the Vault |
  | --- | --- |
  | 1–9 | $2 |
  | 10–19 | $3 |
  | 20–39 | $4 |
  | 40 and up | $5 |

- A broken day adds nothing, and the next survived day is streak day 1 again ($2). There is no other penalty.
- Money added to the Vault is never removed.
- The ladder amounts are admin-editable settings. With a fresh streak each cycle, a perfect cycle adds $233.
- The site shows live: the Vault total for this cycle, what tonight's survival adds, and how far the world is from the next step on the ladder. A history lists each day's deposit.

**Funding (Decided)**

- The Vault is funded personally by the owner, as Cynic. It is completely separate from the site's ad revenue: ads never add to or affect the Vault. The site says so plainly (on a "How the Vault works" page and in the footer or about text).

**Donation (Decided)**

- At the end of each cycle, the full Vault is donated to one charity chosen by a community vote from a pre-vetted list.
- The vote happens on social media, not on the site, for now. The site shows the cycle's chosen charity once known, and the donation and its receipt once made.
- *Open:* the vetted charity list and the vote timing.

**Pages (Decided)**

- No official rules page (there is no contest). Instead, a short "How the Vault works" page: the ladder, the funding statement, the donation process and the past donations.

**Crowd stats (Decided)**

No ranked leaderboards: players have no accounts, so a rank would mean nothing and could reward sabotage, and it pulls against the shared fight with Cynic. Instead:

1. After a scored run, the results page shows the player's percentile against tonight's counted players for each game (flagged and over-limit days excluded, ties beat nobody, hidden until a minimum number of players has played).
2. Shared records for the whole crowd on the history page: best world streak, biggest Vault, busiest night, hardest night survived.
3. Personal stats on the player's own cookie (days played and passed, personal streaks, best score per game), visible only to that player and stated to live in this browser.

No names or other players' rows are ever shown.

## Integrity

Individual saboteurs are part of the game; bots and scripts are not, so protection happens quietly in the background. Real money now rides on the result, so fake passes cost the owner money and fake fails break the streak.

- **No accounts (Decided).** Playing the scored day needs no sign-in. The server issues each player an anonymous player ID (a long random ID in a secure, http-only cookie). The existing account code (sign-in, sign-up, profiles, eligibility) stays in the code base but is hidden from players. Admin sign-in still works, at an unlinked URL.
- **Server-side results:** the server issues each attempt's seed and validates the submitted result; the client never decides pass or fail on its own.
- **Rate limits:** one scored attempt per player ID per game per game day, enforced in the database, plus IP-level limits on how many scored days one IP address can start per game day (an admin-editable setting; shared networks need headroom).
- **Bot checks:** a free human check (Cloudflare Turnstile) before starting a scored day, once the owner has set it up.
- **Cheat checks:** flag statistically implausible scores and input patterns typical of scripts. *Open (recommended):* flagged attempts and attempts over the IP limit don't count toward the pass rate. A deliberate honest failure still always counts.
- Clearing cookies gives a new player ID; the IP limits and bot checks are what bound that.

## Ads

- Google AdSense from launch.
- Ad revenue is the business side of the site and has no connection to the Vault (see Funding).

## Technical guidance

A mobile-first Next.js app in TypeScript, with Supabase for the database; the server computes every official score.

**Tech stack (Decided)**

| Layer | Choice |
| --- | --- |
| Language | TypeScript everywhere (client, server and shared game code) |
| App framework | Next.js (App Router); challenges are client components, API endpoints are route handlers |
| Rendering | Plain HTML canvas (2D); no game engine, to keep bundles small and loads fast on phones |
| Database | Supabase Postgres |
| Players | Anonymous player IDs issued by the server; no player accounts. Supabase Auth (Google and email) remains only for admin sign-in |
| Scheduled jobs | Supabase scheduled jobs (pg\_cron) |
| Hosting | Vercel |
| Testing | Vitest for unit tests, Playwright for end-to-end tests |

**Challenge engine (Decided)**

- Each challenge is a self-contained, deterministic TypeScript module: `(seed, inputs) → score`.
- The browser runs the module to render and play the challenge; the server re-runs the same module on the submitted inputs (for example tap timestamps or the entered count) to compute the official score. The client never reports its own score.
- Simulation is driven by elapsed time, never by frame count, so results are identical across 60Hz and 120Hz screens.
- Every challenge module has unit tests covering known seeds, inputs and expected scores.
- A run's inputs cover all its rounds, and the server replays the whole run.
- One scored attempt per player per game per game day, enforced by a unique constraint. The day's result is derived from the player's attempts.

**Live meter (Decided)**

- Keep running counters of attempts and passes per game day, updated with each attempt, rather than counting rows on request.
- Serve the meter from one cached endpoint refreshed every 30–60 seconds. Clients poll about once a minute, and only while the tab is visible. No per-viewer live connections, so traffic spikes stay cheap.

**Daily close job (Decided)**

- Runs at the deadline as a database scheduled job: computes the final pass rate, updates the world streak, records the day's result and the day's Vault deposit, and prepares the next day's challenge.
- Keyed by the UTC game date and idempotent, so running it twice is harmless (and never deposits twice).

**Hosting costs**

- **Development and soft launch:** Vercel's free Hobby plan, with no ads and the free `*.vercel.app` address. Hobby is non-commercial only, and exceeding a Hobby limit can disable that feature for 30 days, so keep meter polling light and upgrade immediately if traffic spikes.
- **Public launch:** Vercel Pro (about $20/month) from the day ads go live. Pro allows commercial use, includes 1TB of bandwidth and $20 of usage credits, and bills overages instead of shutting features off. Set a spending limit in Vercel's billing settings.
- **Domain:** buy a custom domain at public launch.
- **Supabase:** the free plan is enough for the MVP; upgrade to Pro (about $25/month) only if traffic requires it.

**Core data model (suggested)**

| Entity | Key fields |
| --- | --- |
| Player | anonymous id, created date, weight, flagged |
| GameDay | date, lineup (three games in order), pass target per game, survival threshold, final pass rate, outcome |
| Attempt | player, game day, game, seed, raw input or summary, score, passed, IP hash, timestamps |
| WorldStreak | cycle, current length, best length, start date, end date |
| Cycle | number, start, end, Vault total, charity, donated date, receipt link |
| VaultDeposit | cycle, game day, streak day, amount (one per survived day) |
| VaultLadder | from streak day, amount (admin-editable) |

**Attempt flow**

1. Client requests today's attempt; the server issues or reads the anonymous player ID, checks the rate limits (and the bot check once set up), and returns a per-player seed.
2. Client runs the challenge from the seed and submits inputs or a timing summary.
3. Server replays the challenge module on the seed and submitted inputs to compute the official score and records pass or fail.

**MVP scope (for the soft launch)**

- Anonymous play, the game pool, the daily three with win-two-of-three, practice for every game.
- Live pass-rate meter, daily close job, world streak display and history list.
- The Vault: live total, tonight's stake, the ladder, deposit history, past donations, and the "How the Vault works" page.
- Cynic branding and voice across the site, adult in tone.
- Spoiler-free share card that becomes a call for help when the world is near the threshold.
- Ad slots outside the challenge; privacy policy and terms.
- Admin controls to set pass targets, the survival threshold and the Vault ladder manually, and to record a cycle's charity and donation.

## Open questions

- [ ] Exact global deadline time (suggested midnight UTC)
- [ ] How to handle last-minute sniping (recommended: hide the meter for the final hours)
- [ ] Survival threshold and pass-target percentile for launch
- [ ] How pass targets and threshold rise as the streak grows
- [ ] How much new players count, and after how many days they count fully
- [ ] Whether the streak carries over between cycles (recommended: no, each cycle starts fresh, as today)
- [ ] Whether flagged and over-limit attempts count toward the pass rate (recommended: they don't)
- [ ] The IP limit per game day (placeholder in settings)
- [ ] The vetted charity list and the vote timing
- [x] Leaderboards and personal stats (decided: crowd stats, M13)
- [ ] Which games join the pool after the first six (Confusing Colors joined in M9)
- [ ] Incentive to play the remaining game once the day is decided (for example a "perfect day" on the result and share card)
- [ ] Results page after the run (percentile and history decided in M13; score distribution still open)
