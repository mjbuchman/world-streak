# Decisions made by agents

Judgment calls on items `docs/DESIGN.md` marks as Open. Each one is also flagged in `docs/NEEDS_HUMAN.md` for confirmation. If the human overrules a decision, record that here too.

<!-- Format:
### YYYY-MM-DD — <item> (T05)
- Choice: ...
- Reason: ... (cite the design doc's recommendation if there was one)
- How to change it later: e.g. edit GAME_DEADLINE_UTC in src/lib/config.ts or the admin page
- Confirmed by human: pending | yes | changed to ...
-->

Older entries (everything up to Nov 19, 2026) are in `docs/archive/DECISIONS-to-2026-11-19.md`. Search it only when you need history.

### 2026-12-22 — Fairer cheat flags (T350)
- Choice: no Tower perfect-run flag (stored "stacking-perfect-run" flags keep their text); Swift Sum instant answer under 400 ms (was 800); Fair Split instant cut under 0.5 s (was 1.5 s); timing-mismatch slack 30 s on top of the load allowance (was 2 s). The other flags stay as they were.
- Reason: owner, Dec 22: their own perfect Tower run was flagged, "way too harsh". A flagged day silently stops counting toward the pass rate, so a false flag costs an honest player more than a missed cheat costs the game.
- How to change it later: the constants in `src/config/cheat.ts`.
- Confirmed by human: yes (chat, 2026-12-22)

### 2026-12-21 — The Vault shows cycle 1 before it starts (T343)
- Choice: Before Jan 1, 2027, `/api/vault` reads the earliest cycle not yet over, so the home card and `/vault` show cycle 1 open ($0, "+$2 tonight") instead of "The Vault opens on…". Nothing is deposited early: the close job still deposits only inside a cycle.
- Reason: owner, Dec 21: "Can we set the vault to open so I can see what it looks like… No one will play before the 1st so it's ok".
- How to change it later: in `readVault` (`src/lib/vaultRead.ts`), add back `.lte("start_date", today)` to the cycle query. The same rule would show a later cycle early if cycles ever had a gap between them (they do not today: each starts the day after the last ends).
- Confirmed by human: yes (chat, 2026-12-21)

### 2026-12-19 — No ranked leaderboards; crowd percentile, shared records and personal stats instead (replaces T304, M13)
- Choice: The owner decided in chat: no ranked leaderboards. Build three things: (1) "You vs tonight's crowd", a percentile per game on the results page; (2) shared records for the whole crowd (best world streak, biggest Vault, busiest night, hardest night survived); (3) personal stats for the cookie player, visible only to that player. No names, no ranks, no lists of players.
- Reason: Players have no accounts: a player is a signed cookie and a private window is a fresh player, so ranks would be meaningless and easy to game. Ranks also pull against the shared "everyone vs Cynic" theme and could reward sabotage.
- How to change it later: see the M13 section of `docs/BACKLOG.md` (T326 to T334); the details of each rule are recorded as they are built.
- Confirmed by human: yes (chat, 2026-12-19); the details are pending

### 2026-12-20 — Shared records on /history (T329, T330)
- Choice: Four records, on page 1 of `/history` above the table: longest world streak (open run included, "still running"; a tie keeps the earlier run), biggest single-cycle Vault (with the total ever deposited in its caption), busiest night (most counted completed players on a closed day; a tie keeps the earlier date; nights nobody played are skipped) and hardest night survived (lowest `final_pass_rate` among survived days, with its line). An ended streak reads "From <date>, until Cynic won." Records are read live on each visit (the page is not cached).
- Reason: The M13 plan named these four; `/history` is about the crowd's days while `/vault` stays about money.
- How to change it later: `computeRecords` in `src/lib/streak/records.ts`; the copy in `recordRows` in `src/components/RecordsPanel.tsx`.
- Confirmed by human: yes (2026-12-21)

### 2026-12-20 — Personal stats on /me (T331, T332)
- Choice: The player's own record over all their days, counted or not (it is not the meter). Their streak is consecutive passed nights; it counts back from tonight, and tonight with no result yet does not break it. Best score is shown only for the Tower and Trail Trace, whose scores players already see; the bank games show games won of played. A player with nothing played gets the empty state, as does a visitor with no cookie (no player is created). The page links from the footer and the results page; not in the header or the sitemap, and noindex. Which games show a score now lives in `SCORE_SHOWN` (`src/config/challenges.ts`), held equal to the challenge UI by a test.
- Reason: The M13 plan, following the owner's decision of 2026-12-19 above; a cookie player has nothing but their own nights, and the hidden bank scores must stay hidden (T225). A page of its own rather than a section of `/history`, because `/history` is public and shared while these numbers belong to one browser.
- How to change it later: `personalStats` in `src/lib/streak/personal.ts`; the copy in `src/components/PersonalStatsPanel.tsx` and `src/app/me/page.tsx`.
- Confirmed by human: yes (2026-12-21)

### 2026-12-19 — Crowd percentile details (T326, T327, T328)
- Choice: (1) "Below" means a worse score by the game's `challenge_types.direction`, so a lower-better game would still compare the right way (every game in the pool is higher-better today). (2) A game shows its line only with at least `MIN_PERCENTILE_SAMPLE` = 20 counted players, the player included (placeholder). (3) Wording: "You beat 72% of tonight's players so far at Swift Sum.", "You beat all of tonight's players so far at ...", and for 0 "Nobody scored lower at ... Cynic notes it." (not "Everyone else did better", which is false when others tied). The results page always says "so far", since a day's results show before its deadline. (4) Only finished games (won or lost) are asked; a game started and left has no score.
- Reason: The backlog left the exact 100 and 0 wording and the minimum to the build; ties make "everyone else did better" untrue.
- How to change it later: `MIN_PERCENTILE_SAMPLE` in `src/config/crowd.ts`; the lines in `crowdLine` in `src/lib/crowd.ts`.
- Confirmed by human: yes (2026-12-21)

### 2026-12-18 — M12 poster calls (T310, T311, T313, T314, T317, T321, T323)
- Choice: (1) Header: the keyhole wordmark sits left and the `hh:mm:ss` countdown sits right in one bar, on the home page only. Other pages show only the wordmark. Up to 400 px the wordmark is set tighter so both fit at 360 px (T310, T315). (2) The mockup's 10–11 px labels are 12 px, the public minimum (T311). (3) The streak pip row shows at most 15 pips: up to 14 past nights, the glowing latest night and tonight. From 15 nights on, the left-most pip becomes "+" (`pipsFor`, T313). (4) Cynic's sign-off is a plain "C." in keyhole-red slab type, with no "— C.", because the UI rules ban em dashes and an e2e test checks every public page for them (T314, T321). (5) Game colours moved to v4 token names with the same colours. Each renderer has a contrast test, Ink's inks stay at least ΔE 25 apart, and the focus ring is neutral cream. No game needed a contrast exception (T317). (6) The hero headline is `clamp(34px, 11.5vw, 46px)`, not `12.5vw`, so its longest word fits at 360 px in CI (T321). (7) The v2 colour aliases from T308 are gone (T323).
- Reason: (1) and (6) come from the 360 px checks. (3) The streak can grow without limit, and the row must not wrap. (4) The no-em-dash rule. (2) and (5) keep the contrast and readability tests passing.
- How to change it later: (1) `AccountHeader`, `HomeCountdown`; (3) `MAX_PIPS` in `src/lib/streak/pips.ts`; (4) `src/components/home/CynicSignOff.tsx` and `CynicNotice.tsx`, plus an allowed entry in the em-dash check in `tests/e2e/after/pivot.spec.ts`; (6) `src/components/home/Hero.module.css`.
- Confirmed by human: pending

### 2026-12-18 — v4 poster tokens: names, greys and red contrast (T308)
- Choice: The v4 colours get their own tokens (`--fs-color-cream*`, `--fs-color-red*`, `label`, `quote`, `border*`, `pip`, `track`, `monocle`). The v2 names `--fs-color-mint*` and `--fs-color-tangerine*` (plus `ground-deep`, `meter-surface`, `on-mint`) stay as aliases of cream and red until T311 to T320 restyle each page. Label grey is `#8A8378`, not the planned `#7A746A` (about 4.2:1 on `#0C0C0C`, below AA); scale labels use it too, not `#5E5850`. Text on red is `#050505` (`#0C0C0C` on red is about 4.496:1). Blackout red on the ground is about 4.49:1, so it is for large or bold text only; small red text (link hover) uses light red `#FF6B63`. Confusing Colors keeps its v3 board, outline and dark label through its own `--fs-color-ink-*` tokens. The display face is next/font's `Big_Shoulders` (Google merged "Big Shoulders Display" into "Big Shoulders").
- Reason: Renaming 226 token uses across 38 CSS files in one task would exceed the PR size limit and collide with the page tasks (the planning notes allow keeping names in that case). The colour changes are what the contrast test requires.
- How to change it later: `src/app/tokens.css` and `src/lib/theme/palette.ts` (a test keeps them in step); the alias block was removed in T323.
- Confirmed by human: pending

### 2026-12-17 — Smaller M11 calls (T287–T289, T297, T299, T300, T302, T303)
- Choice: `/api/vault` is cached publicly for 30 s and not at all in the final second before the deadline; the home Vault panel refreshes with the meter (T287, T288). The funding statement sits in the footer of `/vault` (T289). Turnstile asks once, before the day's first scored game, never in practice; a deployment without keys refuses scored games, local runs skip it with a log line (T297). Admin sign-in lives at the unlinked, `noindex` `/admin/signin` and refuses non-admins (T299). `ACCOUNTS_ENABLED` is a config constant, off, and sends `/signin`, `/signup` and `/complete-profile` home; their e2e specs were removed, not skipped (T300). The share text names the game, streak day, pass or fail and the Vault total (T302). Privacy and terms describe the cookie, hashed IP, Turnstile and AdSense and say nothing can be won (T303).
- Reason: BACKLOG M11 tasks; DESIGN.md "Cynic and the brand" and its Open items leave these details to the build.
- How to change it later: `src/lib/vault.ts` (`vaultCacheSeconds`), `src/lib/turnstile.ts`, `src/config/accounts.ts`, `src/lib/legal.ts`.
- Confirmed by human: pending

### 2026-12-17 — How the pivot's end-to-end flow closes a day and reads "visible below the lineup" (T305)
- Choice: the visitor plays today, but a day closes only after its deadline, so the admin's close is yesterday's, reopened and seeded with surviving fake players. Before Jan 1, 2027 no cycle holds yesterday, so the spec moves cycle 1's start to yesterday for the test and puts it back after; the deposit (final by design) stays in cycle 1 on a local database. "Vault panel visible without scrolling past the lineup" is checked as: with today's games scrolled to the top of a 360 x 740 screen, the panel's top edge is on screen. "Readable" is no visible text under 12 px. The privacy page now says "log in" for the admin, so no public page says "sign in".
- Reason: BACKLOG T305; the close job refuses a day before its deadline.
- How to change it later: `tests/e2e/after/pivot.spec.ts`.
- Confirmed by human: pending

### 2026-12-17 — The prize switch's two halves and the pre-pivot tests (T301)
- Choice: `game_settings.prize_enabled` (default false) gates the entries and the cycle-end rollover in the database; `PRIZE_ENABLED` in `src/config/prize.ts` (false) redirects `/rules` to `/vault` and `/admin/draw` to `/admin` and drops the draw from the admin menu. The shared pgTAP fixtures switch the prize on, so the pre-pivot entry, draw and cycle tests run unchanged; `prize_switch.test.sql` covers the default and the off path.
- Reason: the proxy runs on every request and cannot read the database cheaply; the backlog asks for the old tests to pass untouched while the default is off.
- How to change it later: set both flags to true together and restore the rules and draw e2e checks from git history.
- Confirmed by human: pending

### 2026-12-16 — Play without sign-in: how pages find the player (T295, T296)
- Choice: only `POST /api/attempts/start` creates a player and sets the cookie (pages cannot set cookies). `/play`, `/play/results` and the home page read the player on the server with `readPlayerId` (signature checked, no database call) and look up the day with the service role, instead of a separate route handler as T296's wording suggests: the result is the same day data, one fewer request, and the client never chooses the player ID. With no cookie, `/play` shows a fresh day with a new Cynic line ("A fresh face. Three games, and I doubt you'll win two."), `/play/results` redirects to `/play`, and `/api/attempts/submit` answers 404 `not-found` (the same as another player's attempt, so it reveals nothing). The local "Clear my day" tool now clears this browser's player, not the admin account. Sign-in and profile checks are gone from play; the sign-in pages themselves are hidden later (T300).
- Reason: BACKLOG T295, T296; DESIGN's anonymous play. A route handler would only add a round trip with the same check.
- How to change it later: `src/lib/player.ts` (`readPlayerId`), the pages under `src/app/play/`, and `CYNIC_LINES.freshDay` in `src/config/cynic.ts`.
- Confirmed by human: pending

### 2026-12-16 — Anonymous players and the per-IP start limit (T292, T293, T294)
- Choice: a `players` table owns attempts, day results, entries and cheat flags; every account is also a player with the same ID, kept in step by a trigger on `profiles` (weight and flag mirrored, deleted with the account). `cycles.winner_user_id` still points at profiles, since the draw is retired in T301. The player cookie is `<uuid>.<HMAC-SHA256>` (`__Host-player` in production, http-only, SameSite=Lax, one year); the ID is a v4 UUID (122 random bits) and the HMAC makes it unforgeable. `PLAYER_COOKIE_SECRET` and `IP_HASH_SALT` are required in production (fail closed) and fall back to fixed development values elsewhere, because agents cannot edit `.env.example`. IP hashes are HMACs of `date|ip`, so they cannot be linked across days; starts without an IP share one bucket. The limit is 20 distinct players per IP hash per game day (placeholder), soft: the attempts trigger marks a start over the limit `over_limit` (play continues; T298 drops it from the pass rate), and a player already counted for that IP keeps counting.
- Reason: BACKLOG T292-T294 and the owner's Dec 16 note (soft limit, nothing dropped). Shared networks (schools, carriers) need headroom.
- How to change it later: the limit is "Players per IP per day" in `/admin/settings`; a hard refusal would be a check of `startAllowed` in the start route (T295).
- Confirmed by human: soft limit yes (Dec 16); the value 20 pending.

### 2026-12-16 — Flagged and over-limit days do not count (T298)
- Choice: flagged and over-limit attempts do not count (recommended; please confirm). This supersedes the M10 decision (T263) that flagged attempts still count. A player's day is left out of the completed and passed day counters (raw and weighted, which the meter and the close read) when any of that day's attempts is `over_limit` or has a cheat flag that is open or confirmed. A dismissed flag puts the day back. A flag recorded or reviewed after the day closed changes nothing, because a closed day's numbers are final. The day's attempts, scores, result and Vault-cycle entry are kept, and the player sees nothing different. The per-attempt `attempts` and `passes` counters still count every attempt: they are activity totals that nothing judges by.
- Reason: BACKLOG T298. Players who cheat or flood one IP should not move the shared meter.
- How to change it later: `refresh_day_result` and `recount_game_day` in `supabase/migrations/20261219000000_uncounted_days.sql` (the `day_results.counted` column).
- Confirmed by human: pending

### 2026-12-16 — Vault admin: free-text charity, ladder change log (T290, T291)
- Choice: the charity list and the vote happen off-site, so a cycle's charity is free text (up to 200 characters, an optional note up to 1000), editable until its donation is recorded. A donation is recorded once, only after the cycle ends, with a date after the cycle's end and not in the future, an https receipt link, and an amount that starts at the cycle's Vault total. Ladder edits are logged whole (who, when, all steps) in a new `vault_ladder_changes` table instead of `updated_at`/`updated_by` columns, because there is no admin audit trail to reuse and columns could not record a removed step.
- Reason: BACKLOG T291 notes the vote is off-site and the site stores free text; T290 asks for an audit record.
- How to change it later: the rules are in `supabase/migrations/20261217000000_vault_admin.sql` (functions `admin_save_vault_ladder`, `admin_set_cycle_charity`, `admin_record_donation`) and `src/lib/adminVault.ts`.
- Confirmed by human: pending

### 2026-12-16 — Each cycle starts a fresh streak; the Vault ladder (T284, T285, T286)
- Choice: as DESIGN.md recommends, the first day of each 60-day cycle ends the streak from before it, so Vault deposits count streak days inside the cycle (a perfect cycle deposits $233). The ladder is seeded at $2 from day 1, $3 from 10, $4 from 20, $5 from 40. Survived days before cycle 1 (preseason) deposit nothing. A ladder edit applies to later deposits only; deposits are never changed or deleted.
- Reason: DESIGN.md "The Vault" recommends keeping the fresh streak; the ladder amounts are the doc's.
- How to change it later: the ladder rows in `public.vault_ladder` (admin editing comes in T290); the cycle length in `src/config/cycle.ts` and `prepare_next_cycle` in SQL together.
- Confirmed by human: yes, Dec 16, 2026 (fresh streak)

### 2026-12-16 — Cynic noir look and lines (T282, T283)
- Choice: brass (#D4B46C) for brand and good news, oxblood (#C85A4A) for actions and warnings, on near-black grounds; Oswald for display type, Manrope kept for body. The v2 token names (mint, tangerine) are kept so no component changes. Cynic speaks in muted italic: a greeting on the home page, a remark on yesterday in the streak panel, and a remark under the player's verdict (two extra lines, playerPassed and playerFailed).
- Reason: DESIGN.md asks for a restrained, adult, noir or corporate-villain look with Cynic as a voice only; it names no exact colours, fonts or wording.
- How to change it later: colours in `src/app/tokens.css` and `src/lib/theme/palette.ts`; fonts in `src/app/layout.tsx`; lines in `src/config/cynic.ts`.
- Confirmed by human: pending (at the M11 play-test)

### 2026-11-30 — Future lineups are hidden from visitors and players (T272, T273, T274)
- Choice:
  - `game_day_games` rows, `lineup_for`, `daily_seed` and `challenge_for` answer anon and authenticated callers only for days up to today's game day; a later day gives no rows or error 42501. Admins, the service role and the server's own functions still see every day (`public.may_see_day`).
  - Clients lose execute on `check_pool`, `cycle_drawable` and `cycle_for`; `pass_targets_are_valid` stays for authenticated only (admins save settings through it). `supabase/tests/function_grants.test.sql` pins the list.
  - Local tools stay off in a production build unless `LOCAL_TOOLS=1` (Playwright sets it for the e2e server).
  - `npm audit fix` cleared the typescript-eslint/minimatch advisories. Left: 3 moderate `uuid` advisories under `autocannon` (dev-only load tool; the fix is a breaking major), no high or critical.
- Reason: knowing tomorrow's games lets a player practise them a day early. Nothing a player sees needs a future day (BACKLOG T273 notes).
- How to change it later: replace `public.may_see_day` in a migration (for example to allow tomorrow for a teaser).
- Confirmed by human: pending (NEEDS_HUMAN)

### 2026-11-30 — Security headers and an enforced CSP with inline scripts (T271)
- Choice:
  - Every route sends X-Frame-Options, nosniff, Referrer-Policy, a Permissions-Policy and an enforced Content-Security-Policy (`src/config/securityHeaders.ts`).
  - `script-src` keeps `'unsafe-inline'` (and `'unsafe-eval'` on the dev server only), so the CSP is enforced rather than report-only. Framing, plugins, base tags, form targets and the hosts for scripts, frames and requests are all locked down.
  - AdSense and Turnstile hosts are allowed ahead of use.
- Reason: Next.js streams pages as inline scripts. Removing `'unsafe-inline'` needs a per-request nonce, which makes every page dynamic. Report-only would drop `frame-ancestors` and the other protections.
- Follow-up: a nonce-based `script-src`, if the owner wants it.
- Confirmed by human: pending (NEEDS_HUMAN)

### 2026-11-30 — The database draws the winner (T269, T270)
- Choice:
  - `admin_draw_winner(cycle)` counts the cycle's drawable entries, picks one with `pgcrypto` random bytes and rejection sampling (no modulo bias), and stores the winner with the ticket count and 0-based index.
  - Tickets are ordered by player, game date and entry id. `admin_record_winner` and `admin_draw_tickets` are dropped.
  - The admin page shows "ticket N of M", with N the index plus one.
  - Cycles drawn before this have no audit values and show none.
- Reason: before, the app chose the winner and the database stored whichever entrant it was sent, so a stolen admin session could pick anyone.
- Confirmed by human: not needed (security fix inside an approved task)

### 2026-11-30 — Rate limits, Turnstile and sign-up wording (T266, T52, T267, T268)
- Choice:
  - Limits live in `src/config/rateLimits.ts` and are counted in Postgres (`rate_limit_hit`, fixed windows) because serverless instances share no memory:
    - 5 sign-ups per IP per hour.
    - 30 password sign-ins per IP per 15 minutes.
    - 10 per email per 15 minutes; email keys are stored as SHA-256 hashes.
  - Refused calls count too. A database error refuses the request (fails closed).
  - Turnstile protects sign-up only when `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are both set; otherwise it is skipped with a warning.
  - Sign-up keeps saying "An account with this email already exists" (T268). With email confirmation off there is no enumeration-free sign-up, so the rate limits are the defence.
  - Sign-in keeps one message for an unknown email and a wrong password, and the rate-limit message is the same for both.
- Reason: Supabase's own limits see only the server's address. The IP comes from the first `x-forwarded-for` entry, which Vercel sets to the real caller. Behind anything else a caller can forge it, so this is trusted only on Vercel. e2e tests send a made-up address per test.
- How to change it later: edit the constants. To turn on the CAPTCHA, set both Turnstile keys.
- Confirmed by human: pending

### 2026-11-30 — Pre-account takeover: Google sign-in locks out the password (T264, T265)
- Choice: when a Google sign-in lands in an account that also has an email and password identity (`src/lib/googleLink.ts`), the auth callback replaces the password with a random one nobody sees, ends every other session, then marks the account (`app_metadata.google_link_secured`). If any step fails, the sign-in is refused and retried at the next one. A player who signed up with a password and later uses Google with the same email signs in with Google from then on.
- Reason: Supabase links a verified Google identity into the existing account with that email (`DetermineAccountLinking`, supabase/auth). With email confirmation off (DESIGN.md, Decided), anyone can make that account first with a stranger's email. Creating password users unconfirmed (design a) would make GoTrue drop the password on linking, but it also refuses password sign-in for unconfirmed users ("Email not confirmed", `token.go`), so it would break sign-up. A Google sign-in cannot be driven against local Supabase without Google's keys, so T264's proof is a unit test of the account shape (`googleLink.test.ts`) and the callback test. Sign-up still creates password users confirmed (`signup/actions.test.ts`, "email_confirm: true"). Residual risk: the attacker's access token lives until it expires (its session is revoked, and server routes check it with `getUser`). If the player abandons Google sign-in after Supabase links the account but before our callback runs, the password works until their next Google sign-in.
- How to change it later: once email confirmation is on (custom email provider at launch), creating password users unconfirmed lets GoTrue handle this, and the callback step can go.
- Confirmed by human: pending

### 2026-11-30 — Answer-leak audit: no per-round reveal (T261, T262 and T263 dropped)
- Choice: no code change. T262 (strip answers, reveal each round through a new endpoint) and T263 (server timing flag) are dropped.
- Reason: the audit of all six engines found data beyond the current screen in only two. Swift Sum's `dotCount` is there because the dots must be drawn, and Trail Trace's later path tiles are there too. In both, the client must receive the data the moment the round is shown, so a per-round endpoint only moves the same answer (the length of the dots array) from the start response to the round response. A player with devtools could still read it during the round, and a bot could count the screen. The other four show their target on screen (Second Sense prompt, Tower rows, Clean Cut shape, Confusing Colors ink). T263 already exists: `submitAttempt` refuses (422) inputs timed later than the server saw (`INPUT_TIMING_SLACK_MS`), which is stricter than a flag. Integrity rests on server replay, the timing check, the cheat flags, the prize-entry guard and the admin flag review. Full bot-proofing a browser game is impossible.
- How to change it later: a per-round reveal can still be added for a future game whose answer is never drawn.
- Confirmed by human: pending

### 2026-11-27 — Confusing Colors joins the daily pool (T239–T244)
- Choice: (1) Of the three M9 candidates only Confusing Colors ships: Arrow Flip was dropped before the play-test and Bank Shot after it (Nov 25, owner). (2) The five-round design became one run of 30 words against one 3 200 ms bank (DECISIONS Nov 25 and Nov 27). (3) Scored like the bank games: score 0 to 31 is `bankScore`, default pass target 30 (survive every word), recomputed by the server; the player sees words survived, never a score. (4) Cheat checks flag 3 or more answers under 180 ms, or 12 or more answers whose times have a standard deviation under 12 ms. (5) The default pool is all six games; the settings row gains `ink` only while it is still the untouched five-game launch pool, so an admin's own pool is left alone. Days already created keep their lineups.
- Reason: owner play-tests Nov 24 to 27 and "start phase 2" (Nov 27). The thresholds are placeholders in line with the other games' checks (T164).
- How to change it later: the pool and targets on `/admin/settings`; the `INK_*` thresholds in `src/config/cheat.ts` and the engine constants in `src/challenges/ink/engine.ts`.
- Confirmed by human: yes (M9 play-test, Nov 27: "confusing colors looks good", a pool of 6 games, 3 games each day)

### 2026-11-27 — Confusing Colors: 30 words, same bank (T258)
- Choice (owner, play-test Nov 27): the game Ink is renamed "Confusing Colors" (code name, path and files stay `ink`) and the run is 30 words with the 3 200 ms bank kept. With 30 words the stretches become 10 long, ramping 5, 7, 9 mismatches (50%, 70%, 90%, the original target, now exact). Score 0 to 31, pass target 30. Simulated survival: careful 87.3%, distracted 15.1% (it was 59.6% and 1.7% at 40).
- How to change it later: `WORDS`, `STRETCH`, `MISMATCHES_PER_STRETCH` and `BANK_MS` in `src/challenges/ink/engine.ts`; the name in `CHALLENGE_NAMES`, `src/config/challenges.ts`.
- Confirmed by human: yes (30 words, bank, name); the 5-7-9 ramp follows from them.

### 2026-11-25 — Ink as one run, with a thin outline (T254–T256)
- Choice: one 3-2-1, then 40 words against one 3 200 ms bank; mismatched words per stretch of 8 ramp 4, 5, 6, 7, 7 (about 72% overall, 87.5% in the last two stretches, short of the 90% asked so a matching word still turns up and the rule stays tested). Allowance 1 000 ms, limit 2 000 ms, 400 ms gap. Score `bankScore(wordsSurvived, left, bank)`, 0 to 41, replacing the five-round score. All four inks get the same 1.5 CSS px outline in the text colour (no halo).
- Reason: the owner's Nov 25 play-test asked for one run, a steady pace, more mismatches and a thin outline on every ink. Simulated pass rates: careful 59.6%, distracted 1.7% (3 000 ms gave 54.9%, 3 500 ms 75.4%). Trade-off of the outline: red and black lose some contrast on the dark board without the halo (no longer asserted), in return for one look across all four inks.
- How to change it later: `BANK_MS`, `MISMATCHES_PER_STRETCH`, `ALLOWANCE_MS`, `LIMIT_MS` in `src/challenges/ink/engine.ts` (re-run `engine.sim.test.ts`); `OUTLINE_CSS_PX` in `src/challenges/ink/palette.ts`.
- Confirmed by human: one run and outline yes (Nov 27); the numbers changed by T258 below; the rest is in "Confusing Colors joins the daily pool".

### 2026-11-24 — Ink numbers and inks (T249, T250)
- Choice: time bank 4 000 ms (plan placeholder 6 000) with a 1 000 ms wrong cost, so 60.5% of simulated careful players and 3.6% of distracted ones survive all five. Inks red #D42A2A, blue #5AA9FF, yellow #FFD21F, black #141414 (luminance at least 0.15 apart). On the dark board, red and black are drawn inside a light halo; blue and yellow sit on the board directly.
- Reason: the plan asked every ink, yellow and black included, to reach 4.5:1 on the canvas background. No single background allows that for both yellow and near-black, so each ink meets 4.5:1 against what is right around it (halo or board).
- How to change it later: `BANK_MS`, `WRONG_COST_MS` in `src/challenges/ink/engine.ts` (re-run `engine.sim.test.ts`); the inks in `src/lib/theme/palette.ts` and `tokens.css`, the halo choice in `src/challenges/ink/palette.ts`.
- Confirmed by human: superseded (the bank by T254 and T258, the halo by the outline, T255); the inks stand, to confirm under "Confusing Colors joins the daily pool".

### 2026-11-24 — Bank Shot retune (T247, T248)
- Choice: owner feedback after the MVP play-test was "too unforgiving". The bank goes from 14 to 30 units; a new 3-unit free zone (a tap costs only its distance past 3, to 0.01; a timeout still costs the board's 100); glimpses 1 600, 1 400, 1 300, 1 150, 1 000 ms (were 1 200, 1 000, 800 in rounds 3 to 5). The plan also asked the careful simulated player to survive 65 to 85%, which at 30 needs a bank of about 8; the owner chose 30 (Nov 24, in chat). Simulated survival at 30: perfect 100%, careful 100%, twice the error 93.8%, three times 64.5%. The reveal draws the free zone as an outlined, labelled band and says "On target, no cost" (with a tick) or "Missed by 4.2, cost 1.2".
- Reason: the simulated player set the old 14, which real play found too hard, so it underrates real error.
- How to change it later: `BANK_UNITS`, `FREE_UNITS` and `GLIMPSE_MS` in `src/challenges/bank-shot/engine.ts`; re-run `engine.sim.test.ts` and adjust its bands.
- Confirmed by human: void, Bank Shot removed (owner, Nov 25; T257)

### 2026-11-24 — Arrow Flip numbers (T236–T238)
- Choice: (1) The bank is 2 200 ms, not the plan's 6 000: the plan's careful simulated player (450 to 700 ms plus 100 ms a round; 4% to 14% wrong on mismatches) makes about 1.3 wrong answers and 1.2 s of slow time a run, so with 6 000 it would almost never bust; 2 200 puts it inside 40 to 60% and the distracted player under 15%. (2) Mismatches per round 1, 2, 2, 3, 4 (20% to 60% of six, rounded); WRONG_COST 1 000, TIMEOUT_COST 1 500, PROMPT_GAP 450, FEEDBACK 300 as proposed. (3) An exact diagonal swipe counts as horizontal. (4) The ARROW badge has pointed ends rather than a full diamond, so the word fits at 28 px. (5) The four buttons sit in one row (Left, Up, Down, Right) so they fit under the canvas on a 390 x 664 screen.
- Reason: Open items (all numbers are proposals); set by `src/challenges/arrow-flip/engine.sim.test.ts`.
- How to change it later: the constants at the top of `src/challenges/arrow-flip/engine.ts`; re-run the simulation test.
- Confirmed by human: void, Arrow Flip dropped in the M9 re-plan (owner, Nov 24)

### 2026-11-18 — Second Sense rounds (T180-T183)
- Choice: (1) The default pass target stays 4, which now means "survive all four rounds"; admins can set fractions such as 4.5. (2) The balance test models a player's error as 15% of the target (sd), not a flat 1000 ms, and expects 30 to 70% of runs to survive. (3) The cheat check flags 3 or more rounds of one run under 25 ms off target. (4) Old-scale scores are left out of the percentile through a new `challenge_types.scores_since` date, set to the day after the migration runs (UTC). (5) The bank shows seconds to one decimal ("8.8 s").
- Reason: Open items (targets, thresholds); the backlog proposes these, and a flat 1 s error would make 15 to 25 s targets too easy compared with real counting.
- How to change it later: `game_settings.default_pass_targets` or /admin; `src/challenges/inner-clock/timeBank.test.ts`; `src/config/cheat.ts`; `challenge_types.scores_since`.
- Confirmed by human: yes (Nov 20, M8 play-test: M6 to M8 calls accepted as built)

### 2026-11-18 — Swift Sum rounds (T184-T186)
- Choice: (1) Five rounds against a 10-dot bank; round i draws 6+3i to 11+3i dots; the flash goes from 1800 to 1400 ms. (2) Default pass target 5, "survive all five". (3) The reveal ("Right on", "Off by N") shows 1.2 s, then each round has its own 3-2-1. (4) `lastInputMs` stays the last answer's time: answers are timed from the run's start, so it already covers every 3-2-1, flash and reveal. (5) Old-scale scores are left out through `scores_since` (as T183).
- Reason: Open items (targets, numbers); the backlog proposes (1), (2) and (5).
- How to change it later: `src/challenges/flash-count/flashLadder.ts` constants; `game_settings.default_pass_targets` or /admin.
- Confirmed by human: yes (Nov 20, M8 play-test: M6 to M8 calls accepted as built)

### 2026-11-18 — Echo Path as one growing path (T187-T191)
- Choice: (1) A 5 x 10 board; one path per attempt, 12 to 18 tiles from the bottom row to the top, never revisiting a tile, at most 8 sideways steps; a seed with no such walk in 20 tries falls back to a fixed zigzag. (2) Start at 4 tiles, one more per clear; 3 lives; a miss replays the same length; playback 300 to 400 ms a tile. (3) Score = longest path repeated + lives left / 3. (4) Default pass target 10, "a path of 10 tiles" (the board's height). (5) Keyboard: arrows move a ring (the first key only shows it), Space or Enter taps. (6) The `echo-path-robotic` rhythm check now reads only the gaps inside each echo: across a long run, the pause and playback before each echo hid a script's even taps. Thresholds unchanged. (7) Old-scale scores are left out through `scores_since` (as T183).
- Reason: Open items (board width, minimum length, timing, target); the backlog proposes (1), (2) and (4). (6) came from T191's scripted-run test failing.
- How to change it later: `src/challenges/echo-path/path.ts` and `engine.ts` constants; `game_settings.default_pass_targets` or /admin; `src/config/cheat.ts`.
- Confirmed by human: yes (Nov 20, M8 play-test: M6 to M8 calls accepted as built)

### 2026-11-18 — Fair Split as five rounds against a bank (T192-T196)
- Choice: (1) Five shapes a run from 13 kinds (9 curved, 4 angular), drawn 75% curved, no kind twice, each seeded so the same kind differs run to run. (2) A 6-point bank; a cut costs its distance from 50% in points (0.01 steps); 25 s a shape, and at the limit the screen cuts the line where it is (a cut past the limit, which only a made-up run sends, costs 50). (3) The pieces show 1.2 s, then a 3-2-1 before every shape, the first included; the clock runs from the game's start, so `lastInputMs` is the run's end. (4) The line starts straight down the middle; no live percentage while placing it; Cut or Enter commits, letting go never does; arrows slide it 0.25 units, [ and ] turn it 1 degree. (5) The 3-2-1s are drawn by the game's own frame loop, not the shared RoundCountdown, so screen and engine share one clock. (6) Default pass target stays 5, now "survive all five"; old-scale scores are left out through `scores_since` (as T183). (7) Cheat checks: 3 cuts within 0.05 points of half, or a surviving cut under 1.5 s after its shape appeared. (8) The balance test reads the backlog's "0.6 aim error" as a 0.6-unit standard deviation of the line's offset: about 90% of such players survive all five.
- Reason: Open items (shape mix, bank, timing, target, thresholds); the backlog proposes (1), (2), (4) and (6).
- How to change it later: `src/challenges/fair-split/shapes.ts`, `engine.ts` and `render.ts` constants; `game_settings.default_pass_targets` or /admin; `src/config/cheat.ts`.
- Confirmed by human: yes (Nov 20, M8 play-test: M6 to M8 calls accepted as built)

### 2026-11-18 — M6 calls shared by the four games (T197, T198)
- Choice: (1) "Targets 15 to 25 seconds" is read as each round's interval: round i (from 0) draws 15 + 2.5i to 17.4 + 2.5i s in 0.1 s steps. The clock shows for the first 2 s of every round, and a round with no tap ends at its target plus the 10 s bank. (2) A round whose cost equals what is left of the bank survives; only a cost above it ends the run (all four games). (3) `challenge_types.scores_since`: each reworked game's scores before the rework are on another scale, so they are left out of its pass-target percentile until new scores build up; the Tower has none. (4) The per-player variation the backlog asks for is the per-attempt seed: every attempt gets its own seed, so two players never share a Second Sense target list, a dot layout, a path or a shape set. The e2e test checks this for the day's three lineup games; each engine's own tests cover the rest. (5) Echo Path's path never revisits a tile, so each tile is tapped at most once per echo. (6) The Teetering Tower is unchanged in M6.
- Reason: Open items; the backlog proposes (1) to (4). (2) keeps "0 left" a survival, as players read a bank reaching zero.
- How to change it later: `src/challenges/inner-clock/timeBank.ts` (`TARGET_RANGES_MS`, `REVEAL_MS`, `BUDGET_MS`); each engine's bank check; `challenge_types.scores_since` in a migration; `src/challenges/echo-path/path.ts`.
- Confirmed by human: yes (Nov 20, M8 play-test: M6 to M8 calls accepted as built)

### 2026-11-18 — Where M6 departs from DESIGN.md (T198)
- Choice: the games table and its scoring text no longer describe four games; the backlog's M6 rules win. (1) Second Sense: "budget placeholder 3.0 s; the run ends when the budget runs out; survive N rounds; target length rises, clock fades sooner" became four fixed rounds against a 10 s bank, 15 to 25 s targets, a 2 s clock every round and a 3-2-1 every round. (2) Swift Sum: "a wrong count costs one of 3 lives; more dots, shorter flash" became five rounds against a 10-dot bank, with no lives and no tolerance. (3) Echo Path: "grid size; a mistake gives a new sequence of the same length" became one 5 x 10 path per player, growing a tile a round; a mistake replays the same length. (4) Fair Split: "within plus or minus 1 point counts; a cut outside costs one of 3 lives; a time limit per cut; concave shapes" became five rounds against a 6-point bank, curved and abstract shapes, a movable line with a Cut button and a 25 s limit.
- Reason: the owner's M6 rework (backlog M6) replaces these rules; agents never edit DESIGN.md.
- How to change it later: the owner updates DESIGN.md (NEEDS_HUMAN, "Please update DESIGN.md").
- Confirmed by human: pending (NEEDS_HUMAN, update DESIGN.md)

### 2026-11-18 — M7 play-test tweaks (T201-T213)
- Choice: (1) Second Sense: a 2 s bank (owner); four rounds whose targets rise 10.0-12.4, 12.5-14.9, 15.0-17.4, 17.5-19.9 s. The simulated player uses a 600 ms spread, not the backlog's 250 ms: at 250 ms nearly everyone survived, and the backlog said to tune the spread, not the 30-70% band. (2) Stopwatch use: no game change (owner); the existing `time-bank-implausible` check stays as it was. (3) Swift Sum: each round draws 10 to 30 dots uniformly from the seed, with no growth by round (owner). The bank stays 10 dots: the simulation gives about 41% survival, above the 15% floor that would have raised it. Swift Sum has no `levels` label to reword, so only the how-to and tagline changed. (4) Trail Trace: a 5 x 8 board (owner); paths of 8 to 12 tiles from the bottom row to the top. "Touch" means sharing an edge (owner), so the rule reads: a path tile shares an edge only with the tiles just before and after it. The backlog's T214 text says "eight neighbours"; that was replaced by the owner's edge-only reading. Over 1 000 seeds, 988 paths are distinct (bound 90%). The fallback is a fixed zigzag, not the backlog's straight climb, which breaks the two-in-a-row rule. (5) Clean Cut: every drawn shape gets a seeded smooth warp, kept only if `asymmetry()` measures at least `MIN_ASYMMETRY` = 0.04 (the least lopsided shape over seeds 0 to 999 measures 0.040) and it still fills 27% of the box; no kind was removed (13 kinds). An 8-point bank (owner): the simulated cutter survives all five shapes 98.7% of the time. (6) Pass targets: Second Sense 4, Swift Sum 5, Trail Trace 8 (was 10; the board's new height), Clean Cut 5. (7) Cheat thresholds: none changed; each game's honest fixture raised no flags. (8) Echo Path and Fair Split are shown as Trail Trace and Clean Cut; the stored keys, routes, folders and flag names stay. (9) Each game's `scores_since` was reset again to the day after its M7 migration ran.
- Reason: the owner's M7 list (backlog M7, approved Nov 18); the rest are the backlog's proposals, tuned as noted.
- How to change it later: `src/challenges/inner-clock/timeBank.ts`; `src/challenges/flash-count/flashLadder.ts`; `src/challenges/echo-path/path.ts`; `src/challenges/fair-split/shapes.ts` and `engine.ts`; `game_settings.default_pass_targets` or /admin; `src/config/cheat.ts`; `src/config/challenges.ts` for names.
- Confirmed by human: (1) bank, (2), (3) count rule, (4) board and touch rule, (5) bank and (8) by the owner; the rest pending (NEEDS_HUMAN, M7 calls)

### 2026-11-18 — Code names follow the stored keys; shared round loop (T199, T200)
- Choice: (1) Swift Sum and Second Sense code follows the keys `flash-count` and `inner-clock`, as Trail Trace and Clean Cut follow theirs: each engine is `engine.ts` (`flashCount`, `innerClock`), the run components are `FlashCountGame` and `InnerClockGame`, and the single-round ones are `FlashCountShowing` and `InnerClockTap`. Player-facing words ("time bank", "dot bank") are unchanged. (2) Only Swift Sum and Second Sense repeat the countdown, round and reveal loop, so it moved into `useRevealRounds`; Trail Trace and Clean Cut drive their phases from their own frame loops and keep them. (3) The three bank games' practice results share `bankResult`; Trail Trace counts lives and the longest path, so it keeps its own.
- Reason: names keyed to stored values do not go stale when a game is renamed again; the backlog asks to check first whether all four repeat the loop.
- How to change it later: `src/components/rounds/useRevealRounds.ts`, `src/components/practice/bankResult.ts`.
- Confirmed by human: not needed (no behaviour change)

### 2026-11-18 — Where M7 departs from DESIGN.md (T214)
- Choice: as T198, the backlog's M7 rules win over DESIGN.md's games table: Second Sense targets 10 to 20 s against a 2 s bank; Swift Sum a random 10 to 30 dots each round; Trail Trace paths of at most 12 tiles on a 5 x 8 board that never touch themselves; Clean Cut lopsided shapes only and an 8-point bank; the names Trail Trace and Clean Cut.
- Reason: agents never edit DESIGN.md.
- How to change it later: the owner updates DESIGN.md (NEEDS_HUMAN, "Please update DESIGN.md").
- Confirmed by human: pending (NEEDS_HUMAN, update DESIGN.md)

### 2026-11-19 — M8 play-test tweaks (T217-T227)
- Choice: (1) Second Sense: a 4 s bank (owner). (2) Swift Sum: at most 25 dots a round (owner). (3) Trail Trace: 2 lives (owner). (4) Clean Cut: irregular blobs and polygons (owner), mixed 70% blobs, 30% polygons, each at least `MIN_ASYMMETRY` = 0.08 lopsided. (5) The three bank games show no score: players see the whole rounds got through and pass or fail; a target between two counts reads "3 of 4 rounds and part of the bank". Stored scores are unchanged. (6) A numbered round counter joined by bars. (7) Each changed game's `scores_since` was reset to the day after its M8 migration ran. As in T198 and T214, these rules win over DESIGN.md's games table.
- Reason: the owner's M7 play-test list (backlog M8, approved Nov 19); the 70/30 mix and 0.08 floor are agent proposals.
- How to change it later: `BUDGET_MS` in `src/challenges/inner-clock/engine.ts`; `DOT_COUNT_MAX` in `src/challenges/flash-count/engine.ts`; `LIVES` in `src/challenges/echo-path/engine.ts`; `BLOB_SHARE` and `MIN_ASYMMETRY` in `src/challenges/fair-split/shapes.ts`; `showScore` in `src/components/challenges/challengeUi.tsx`.
- Confirmed by human: (1)-(3), (5), (6) by the owner; (4)'s mix and floor pending (NEEDS_HUMAN, M8 calls)
