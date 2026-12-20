# Progress

Agents update this file after every task, newest entries first. A fresh session reads it to know where things stand.

## Current status

- Deployed Dec 15, 2026: Supabase cloud project `world-streak` (free) and Vercel (Hobby, `*.vercel.app`); owner is admin; smoke test and pg_cron runs passed.
- Pivot (owner, Dec 15): the sweepstakes is dropped. The game becomes **Cynic's World Streak**: the owner, as the villain Cynic, adds money to "The Vault" for each survived day, and the Vault goes to a community-voted charity each cycle. Playing needs no account; unneeded features are hidden, not deleted. The adult tone is required.
- DESIGN.md pivot merged (#233). M11 backlog (T282–T306, batches M11-a..j) approved Dec 16. Owner confirmed: flagged and over-limit attempts don't count toward the pass rate (supersedes the M10 decision); over-limit is soft (play allowed, not counted); T292 copies attempts and day results to a new `players` table, nothing dropped. Turnstile keys are live in production.
- Active task: M13 crowd stats (plan #269, approved Dec 19; replaces T304). M13-a done; M13-b (T329, T330) in progress.
- Blocked tasks: none
- Waiting on the human: the pre-launch items in docs/NEEDS_HUMAN.md.
- Database changes need `npx supabase db push --remote` before their code merges.

## Log

Older entries (everything up to Nov 19, 2026) are in `docs/archive/PROGRESS-to-2026-11-19.md`. Search it only when you need history.

- 2026-12-20 M13-a (T326-T328, #270): `crowd_percentile` function (service_role only, direction-aware), percentile maths and wording, "Against tonight's crowd" block on the results page (hidden below 20 counted players per game). Migration pushed by the owner. Local e2e note: repeated runs trip the app's own sign-in rate limit; clear `rate_limits` sign-in rows locally.
- 2026-12-19 M12 maintenance (T324, T325): dead PrizeCycle panel and the prize-cycle lines and reader deleted (only `dollars` and the config-vs-migration checks stay); README's prize-draw paragraph rewritten for the Vault, rate limits marked by what is active, player-cookie play-testing. M12 play-test passed.
- 2026-12-18 M12-l (T322): DECISIONS and please-confirm entries for the M12 calls, DESIGN.md tone wording proposal (gold only for the monocle), UI guidelines v4 noted. Maintainer: T324 (dead PrizeCycle), T325 (stale README prize and rate-limit text).
- 2026-12-18 M12-k (T323), PR #266: the last v2 colour aliases in CSS were renamed to the v4 tokens (same colours) and the alias block was deleted. A test now checks that it stays gone. CI passed on the first try.
- 2026-12-18 M12-j (T321), PR #265: the 360 px phone flow also checks every public page (now with the practice hub) for em dashes and a one-line header, and the home meter, Vault card, pips and hero for fitting the width. That caught the hero's longest word 8 px past its box in CI, so the headline is now `11.5vw` below 400 px. Monocle-gold check already in `brand.test.tsx`. CI attempt 2.
- 2026-12-18 M12-i (T320), PR #264: share card as a poster panel (red left accent, "Tell the others." slab heading, tonight's stake when the Vault reads); share text unchanged; no share-image route exists, none added. CI first try.
- 2026-12-18 M12-h (T319), PR #263: legal pages and footer in Work Sans with slab headings (65ch), Cynic `not-found` and root `error` pages (`CynicNotice`), untouched admin and hidden pages checked at 1280 px for visibility, contrast and no scroll.
- 2026-12-18 M12-g (T317), PR #262: practice hub numbered like tonight's orders (no cards), game colours on v4 token names (same colours), contrast test per renderer, Ink inks at least ΔE 25 apart with a neutral cream focus ring, 360 px smoke per practice page.
- 2026-12-18 M12-f (T316), PR #261: results verdict as a 24 px slab heading (cream pass, red fail, words unchanged), day rows numbered like tonight's orders ("Game N:" kept for screen readers), result hero heading in slab with cream tones and a red pass glow, confetti cream and red from tokens. No Vault or streak panels added: the page never showed them.
- 2026-12-18 M12-d (T315), PR #258: shared buttons (red slab primary, cream-outline secondary, square), bordered panels, slab page titles (no forced capitals: they wrapped "Confusing Colors" and pushed its buttons off a 390 x 664 screen; owner OK), `/play` rows, round counter, bank gauge and countdown in cream and red, poster table labels. The home header's wordmark is tighter up to 400 px: wordmark + countdown overran a 360 px bar by 5 px, and CI renders about 12 px wider, so the page scrolled. CI attempt 5 (owner allowed going past 3).
- 2026-12-18 M12-e (T318), PR #259: `/vault` opens with the home Vault card (`VaultCard`, no self-link), then poster panels; `/history` in a bordered panel with cream Big Shoulders pass rates, red only for broken days; poster table headers (same change as draft #258). CI first try.
- 2026-12-18 T315 blocked, draft PR #258: e2e phone-fit checks failed 3 times (slab capitals wrapped a title; then the home page 1–2 px too wide at 360 px). Details and a recommendation in NEEDS_HUMAN. Owner allowed one more attempt the same day.
- 2026-12-18 M12-c (T314), PR #257: home page in poster order (hero, Vault, meter, streak, Tonight's orders with red numerals and the "Report for duty" slab, Cynic's "C." sign-off) in a 480 px column. Pitch and practice links kept. CI attempt 2 (smoke checked the first h2's font).
- 2026-12-18 M12-b part 2 (T312, T313), PR #256: meter as the poster bar (hatched zone to THE LINE, cream fill, marker) with "N points above the line. For now."; streak panel counts nights with a pip row (`pipsFor`, 15 pips at most, "+" beyond). Full review, all approved first round.
- 2026-12-18 M12-b part 1 (T310, T311), PR #255: header bar with keyhole wordmark and the home-only `hh:mm:ss` countdown (`HomeCountdown`), red `Hero` banner (the page's h1), vault-door Vault card. The hero sits under the Vault card until T314 reorders the page (two e2e checks keep Play and the Vault near the top). Public text must be at least 12 px (pivot.spec), so the mockup's 10–11 px labels are 12 px. CI attempt 3.
- 2026-12-18 M12-a (T308, T309), PR #254: v4 poster tokens (v2 names kept as aliases, T323 removes them), Alfa Slab, Big Shoulders and Work Sans, grain and vignette, `Keyhole` and `CynicFace`. Blackout red is 4.49:1 on the ground, so it is large-text only; small red text uses light red. CI attempt 2 (e2e still asserted v3 colours).
- 2026-12-17 M11-k (T307), PR #251: Next 16.5.3 and patch updates; audit fixed the critical vite and cross-spawn advisories (dev tools); 3 moderate uuid advisories stay via autocannon 8 (dev-only, needs its major). jsdom 31.3 needed a `setPointerCapture` stub in the Clean Cut test.
- 2026-12-17 M11-j part 2 (T306), PR #250: README, DEPLOYMENT (player secrets, Turnstile §5a, admin made in the dashboard, launch checklist), NEEDS_HUMAN and DECISIONS for the pivot. M11 maintainer run: one proposal kept (T307); the other (test or remove `ACCOUNTS_ENABLED` code) skipped, both states already tested and hidden code stays.
- 2026-12-17 M11-j part 1 (T305), PR #249: one 360 px e2e flow (anonymous play, results, share, admin closes yesterday, `/vault` shows the deposit), with no-scroll, 12 px text and contest-word checks on every public page; shared day helpers moved to `tests/e2e/support/days.ts`. Took 2 CI runs (the home panel's cached `/api/vault`).
- 2026-12-17 M11-i part 1 (T301), PR #248: prize switched off in two parts, `game_settings.prize_enabled` (no entries, no rollover) and `PRIZE_ENABLED` (`/rules` goes to `/vault`, `/admin/draw` to `/admin`, no draw link); pgTAP fixtures switch it on so older tests run unchanged. Took 3 CI runs (stale db types, then an ambiguous e2e link).
- 2026-12-17 M11-i part 2 (T303), PR #247: privacy and terms rewritten for anonymous play (cookie, hashed IP, Turnstile, AdSense; the Vault is a donation, nothing can be won); a test bans the old contest wording.
- 2026-12-17 M11-h part 1 (T300), PR #246: `ACCOUNTS_ENABLED` (off) sends `/signin`, `/signup` and `/complete-profile` home; noindex; header has no sign-in but keeps admin sign-out. E2E moved to anonymous play; the auth, signup and profile specs were removed (restore from history if accounts return).

- 2026-12-17 M11-f part 2 (T297), PR #245: the day's first scored start needs a Turnstile pass (fails closed in production without keys; skipped locally with a log line). Practice never asks.

- 2026-12-17 M11-g (T298), PR #241: flagged and over-limit days leave the pass-rate counters and the close (`day_results.counted`). Owner pushed the migration first; merged with main after #240 (NEEDS_HUMAN conflict only).
- 2026-12-17 M11-f part 1 (T295, T296), PR #240: start, submit, play, results and home work with no sign-in through the cookie player. Held until the owner set `PLAYER_COOKIE_SECRET` and `IP_HASH_SALT` in Vercel.
- 2026-12-16 T302, PR #243: share text names the game, streak day, pass or fail and the Vault total, with a Cynic line or a call for help near the line. (#244 is an empty duplicate opened by mistake.)
- 2026-12-16 T299, PR #242: admin sign-in at the unlinked, noindex `/admin/signin`; non-admins refused.
- 2026-12-16 M11-e (T292, T293, T294), PR #239: `players` table (profile ids copied in, foreign keys repointed, service role only), signed `__Host-` player cookie (`src/lib/player.ts`), salted per-day IP hash and the soft `ip_daily_start_limit` (placeholder 20; over-limit attempts marked, not refused). Full review; owner pushed the migrations before merge.
- 2026-12-16 M11-d (T290, T291), PR #238: admin edits the Vault ladder (future cycles only, audit log) and records each cycle's charity and donation (receipt link https only); `/api/vault` gains `lastDonation`. Full review; CI failed once (vault e2e expected the old key list).
- 2026-12-16 M11-c (T287, T288, T289), PR #237: `GET /api/vault` (public, cached until the deadline), the home Vault panel polled with the meter, and the public `/vault` page (ladder, this cycle's deposits, donations, funding statement in the footer). Light review approved first round; its suggestion (https-only receipt links) applied.
- 2026-12-16 M11-b (T284, T285, T286), PR #236: `vault_ladder` and final `vault_deposits` (trigger blocks update, delete and truncate), charity columns on `cycles`; the close job deposits the ladder amount on each survived day inside a cycle; cycle config in `src/config/cycle.ts`; owner confirmed a fresh streak each cycle. Full review, all three approved first round. CI failed once on the 390 px Play-above-fold check (also failing on main after #235); fixed with a smaller gauge on phones. Local e2e was stopped for low memory.
- 2026-12-16 M11-a (T282, T283), PR #235: v3 noir tokens (brass, oxblood, near-black; token names kept), Oswald display type, UI_GUIDELINES v3; name "Cynic's World Streak"; Cynic's lines in `src/config/cynic.ts` on home (under the games card, so Play stays above the fold), the streak panel and results. Light review, approved first round; CI failed once (old mint colour in look.spec; greeting in the header pushed Play below the fold).
- 2026-12-15 T281, PR #232: prize wording hidden from public pages (home panel, footer rules link, privacy/terms text); `/rules` noindex; prize code kept. Light review, approved first round; CI passed first time.
- 2026-12-15 T280, PR #230: no sponsor (owner): `src/config/sponsor.ts` removed; rules, terms and privacy share one contact email (`src/config/contact.ts`, placeholder); Draft banners stay until the legal review. Light review, approved first round; CI passed first time.
- 2026-12-15 T279, PR #229: draft `/privacy` and `/terms` pages (wording in `src/lib/legal.ts`), linked from the footer; `LegalContent` renders all three legal pages. Light review, approved first round; CI failed once (footer "Terms" link under 44 px on phones; links now at least 48 px, both pages added to the phone checks).
- 2026-12-15 Deployment: owner deployed to Supabase cloud and Vercel. Found at deployment: Supabase CLI v3 `db push` targets local unless `--remote`; new cloud projects grant clients no table privileges, so every table read failed.
- 2026-12-14 T278, PR #227: migration restates the local table, column and sequence grants and default privileges; `table_grants.test.sql` pins them (simulated cloud database fails without it, passes with it). DEPLOYMENT.md says `db push --remote`. Full review, all approved first round; CI passed first time.
- 2026-12-14 T277, PR #224: sign-in and sign-up guards share little beyond `clientIp` and `withinLimit`, so no new helper; added tests for no Turnstile token, Cloudflare unreachable, no IP header and the exact email limit. Full review, all approved first round; CI passed first time.
- 2026-12-14 T276, PR #223: README Security section (CSP, rate limits, Turnstile test keys, site URL and ads); a docs test fails if README misses a variable the app reads. M10 confirmations resolved. Light review; CI passed first time.

- 2026-11-30 M10-g, PR #221: e2e for the sign-in limit message and a phone sign-up then sign-in; the sign-in page's "Create an account" link grew to a 48 px tap target. Light review; CI passed first time. Maintainer proposals added as T276, T277.

- 2026-11-30 M10-f, PR #220: clients lose execute on four helper functions (pinned by `function_grants.test.sql`); visitors and players see lineups only up to today (`may_see_day`); local tools off in production builds unless `LOCAL_TOOLS=1`; `npm audit fix` (3 moderate dev-only advisories left). Full review, approved first round; CI passed first time.

- 2026-11-30 M10-e, PR #219: security headers on every route and an enforced CSP (inline scripts allowed, no eval outside dev). Light review. CI failed once: zod's first parse probes `new Function`, which the CSP reported; `src/instrumentation-client.ts` turns the probe off (`z.config({ jitless: true })`).

- 2026-11-30 M10-d, PR #218: `admin_draw_winner` picks the winner in Postgres (pgcrypto, no modulo bias) and stores the ticket count and index; the app can no longer name a winner. The admin page shows "ticket N of M". Full review (test reviewer in round 2). CI failed once: `cycles.test.sql` pins the table's columns.

- 2026-11-30 M10-c, PR #217: rate limits counted in Postgres (`rate_limit_hit`, fails closed): 5 sign-ups per IP an hour, 30 sign-ins per IP and 10 per email per 15 minutes; Turnstile on sign-up when its keys are set; sign-up keeps "already exists" (T268). Full review, approved first round. e2e tests send a made-up `x-forwarded-for` per test (and per player in the ten-player test, which failed CI once).

- 2026-11-30 M10-a and M10-b, PR #216:
  - T261 audit: the start response must carry what is drawn, so T262 and T263 were dropped (late inputs already get a 422).
  - T264/T265: a Google sign-in into an account that has a password replaces the password, ends other sessions, and marks the account.
  - Full review, approved (test reviewer in round 2).

- 2026-11-27 T259, T260 done, PR #212: e2e race test accepts a legitimate start of game 2, admin sign-in waits 15 s, streak history reads yesterday's lineup from the DB (it broke on a second local run); full local e2e green 3 times in a row. `newGames.ts` removed; a Vitest check guards the pool-update copy in lineups.test.sql.

- T241–T244 (PR #210): Confusing Colors joins the daily pool of six (the untouched launch pool gains it; edited pools and created days are left alone), with practice, Daily Three, history and phone e2e, and the M9 docs. Full review, all approved first round. The word canvas got `touch-action: none` for the no-zoom check. Admin sign-ins and "two simultaneous starts" flake under local load.

- 2026-11-27 T239, T240 done, PR #209: Confusing Colors registered (migration: type, target 30; not yet in the pool), cheat checks `ink-too-fast` and `ink-robotic`. CI e2e "two simultaneous starts" failed once (race in the test, unrelated), passed on rerun.
- 2026-11-27 T258 done: owner play-test "pretty good"; Ink renamed Confusing Colors, 30 words, bank 3.2 s kept, mismatches 5-7-9 per 10, score 0 to 31. Simulated careful survival 87%.
- 2026-11-25 T257 done, PR #207: Bank Shot deleted (engine, geometry, game, practice page, tokens, hub entry); `/practice/bank-shot` is a 404. Shared bank helpers, `BankGauge` and `RoundProgress` stay (other games use them).
- 2026-11-25 T254–T256 done, PR #206: Ink is one run of 40 words (one 3-2-1, one 3.2 s bank, mismatches ramp 4 to 7 of 8, score 0 to 41, target 40) with a thin outline on all four inks; single-bar `BankGauge`. Unrelated local e2e flakes (admin sign-in, stale streak data); CI green.
- 2026-11-24 T251–T253 done, PR #203: Ink game (2 x 2 labelled ink buttons, keys 1 to 4), `/practice/ink` listed as New, Arrow Flip deleted. The e2e checks the board and buttons fit a 390 x 664 screen.
- 2026-11-24 T249–T250 done, PR #202: Ink engine (five rounds of eight colour words, a 4 s time bank set by the simulation), four inks apart in lightness with a light halo on the dark ones, keys 1 to 4 and the renderer.
- 2026-11-24 T247–T248 done, PR #201: Bank Shot bank 30 (owner's choice over the sim's ~8), a 3-unit free zone shown as a labelled band, glimpses down to 1 000 ms.
- 2026-11-24 T236–T238, T246 done, PR #198: Arrow Flip engine (five rounds of six prompts, a 2.2 s time bank set by a simulated careful player, not the plan's 6 s), swipe/button/key input, renderer, game and an unregistered practice page listed as New. Owner to confirm the numbers in T244.
- 2026-11-24 T232–T233, T245 done, PR #197: Bank Shot renderer, game (glimpse, marker, Lock in, reveal) and an unregistered practice page, listed on the hub as New.
- 2026-11-24 T230–T231 done, PR #196: Bank Shot geometry (closed-form wall bounces, a 1 ms stepped trace past the spinning bumper) and the five-round engine. The bank is 14 units, not the plan's 30, set by a simulated careful player; owner to confirm in T244.
- 2026-11-20 T228–T229 done: a shared phone check that each game's main control is wholly on screen; Swift Sum's board now also shrinks with the screen's height on phones, so Submit sits at least 16 px clear of the bottom (it was 10 to 36 px off screen). Owner accepted the M8 play-test.
- 2026-11-19 T215–T216 done, PR #192: exact scale-reset checks and one re-target test in pgTAP; the local warm-up opens every admin page, so the admin e2e passes from a cold server. Also fixed T226's Swift Sum ten-run test (an answer of 1 did not always bust the bank). Maintainer check after M8 added T228 and T229.
- 2026-11-19 T226–T227 done, PR #191: practice e2e checks for the M8 changes (25-dot cap over ten runs, new shapes each run, counter bars, no big score); M8 decisions recorded.
- 2026-11-19 T224–T225 done, PR #190: numbered round counter joined by bars; the bank games show rounds got through and pass or fail, no score. CI's first run hit a registry rate limit; the re-run passed.
- 2026-11-19 T221–T223 done, PR #189: Clean Cut draws irregular blobs (70%) and polygons with MIN_ASYMMETRY 0.08, plus its scale reset; cutter survival 98.3%.
- 2026-11-19 T217–T220 done, PR #188: Second Sense 4 s bank, Swift Sum 10 to 25 dots, Trail Trace 2 lives, and their scale reset.
- 2026-11-19 docs: M8 planned (PR #186); BACKLOG, PROGRESS and DECISIONS trimmed to active content, full copies in `docs/archive/`.
- 2026-11-18 T199–T200 done, PR #184: Swift Sum and Second Sense code names follow their keys; their round loop is one hook (`useRevealRounds`) and the bank games share `bankResult`. M7 maintainer check added T215 and T216.
- 2026-11-18 T213–T214 done, PR #183: e2e checks for Swift Sum's 10–30 counts, Trail Trace's self-avoiding paths, the Clean Cut bank and a centred 3-2-1 on phones; M7 decisions and please-confirms recorded. M7 complete.
- 2026-11-18 T210–T212 done, PR #182: Clean Cut shapes all lopsided (`MIN_ASYMMETRY` 0.04), an 8-point bank (98.7% simulated survival), and its scale reset.
- 2026-11-18 T207–T209 done, PR #181: Trail Trace on a 5 x 8 board, paths of 8 to 12 tiles that never share an edge with themselves (target 8), and its scale reset.
- 2026-11-18 T205–T206 done, PR #180: Swift Sum draws a fresh 10 to 30 dots every round (bank stays 10; simulated survival 41%), and its scale reset.

- 2026-11-18 T201–T204 done, PR #179: Echo Path and Fair Split shown as Trail Trace and Clean Cut; Second Sense targets of 10 to 20 s against a 2 s bank (simulated spread 600 ms), a centred 3-2-1, and its scale reset.
