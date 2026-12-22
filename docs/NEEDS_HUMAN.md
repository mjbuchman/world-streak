# Needs the human

Everything the agents cannot do on their own. Agents add items here and keep working on anything else. When you resolve an item, move it to "Resolved" with a one-line note (or just tell the agent and it will update this file).

## Open

<!-- Format:
### <short title> (blocks T09, T12)
- What is needed: exact values, settings, or decision
- Where to put it: e.g. .env.local key GOOGLE_CLIENT_ID, or reply in chat
- Why: one line
- Agent's recommendation: ...
-->

### Your phone's play on Dec 21 did not count (blocks nothing; check when you can)
- What is needed: open `/admin/flags` on the live site and look for your phone's Dec 21 attempts. A flagged attempt (a timing mismatch, for example) is played and scored but not counted toward the meter, which matches what you saw. If there is no flag, tell the agent roughly when you played on the phone.
- Where to put it: reply in chat with what `/admin/flags` shows.
- Why: the code paths for phone and desktop are the same; a flag or the day's over-limit rule is the likely cause, and only the live data can tell.
- Agent's recommendation: if a flag fired on a normal phone run, send the flag's reason and the agent will loosen that check.

### Publish the Google consent screen (only if player accounts come back; blocks nothing now)
- What is needed: nothing while player accounts stay off (T300); only the admin uses "Continue with Google", and that works in Testing for listed test users. If accounts return, publish the consent screen: it needs the home page, `/privacy` and `/terms` URLs and an authorized domain.
- Where to put it: Google Cloud → Google Auth Platform → Branding, then Audience → Publish app.
- Why: in Testing, only listed test users can use "Continue with Google".
- Agent's recommendation: leave it in Testing (owner agreed, Dec 21, 2026).

### Legal review of the live terms, privacy policy and Vault wording (blocks nothing; owner will come back to it)
- What is needed: have `/terms` and `/privacy` (wording in `src/lib/legal.ts`) and the Vault and charity wording reviewed by someone qualified. Both legal pages show a "Draft" banner until the review; remove it then. The sweepstakes rules at `/rules` (`src/lib/rules.ts`) are hidden while the prize is off (T301) and need their own review only if the prize returns.
- Where to put it: reply in chat with changes.
- Why: the agents drafted the pages from the design doc, and they are live.
- Agent's recommendation: ask the reviewer about the Vault going to charity, if real money moves.

### Tower speed from real scores (blocks nothing; check after about two weeks of live play, early Jan 2027)
- What is needed: look at the median Tower score of counted live runs (Supabase → SQL editor, scored Tower attempts). Target: a decent player reaches about row 10.
- Where to put it: reply in chat with the median (or ask the agent for the query).
- Why: you found it challenging but winnable (Nov 10, 2026); real scores replace recruiting testers (owner, Dec 21, 2026).
- Agent's recommendation: speed it up if the median is well under 10, slow it down if well over; otherwise leave it.


## Resolved

- **Google admin sign-in** (Dec 21, 2026): owner checked "Continue with Google" at `/admin/signin` on the live site; it lands on `/admin`.
- **`.env.example` lines** (Dec 21, 2026): owner added `LOCAL_TOOLS`, the three ad settings and `NEXT_PUBLIC_SITE_URL`.
- **Production Supabase auth settings** (Dec 21, 2026): owner confirmed "Confirm email" and manual identity linking are both off (T265).
- **Asymmetric JWT keys** (Dec 21, 2026): owner confirmed the live project signs with an ECC (P-256) key (T58).
- **Contact email** (Dec 21, 2026): owner gave the address for `/rules`, `/terms` and `/privacy`; set in `src/config/contact.ts`.
- **Accessibility pass** (Dec 21, 2026): owner tested keyboard, screen reader and reduced motion; all work. The games themselves are visual by nature, so no game-level narration is planned.
- **Self-declared location** (Dec 21, 2026): closed while the prize and player accounts are off (T300, T301); revisit with the `/rules` review if either returns (DECISIONS, T03).
- **DESIGN.md crowd stats, tone and games** (Dec 21, 2026): owner allowed the agent to make these DESIGN.md edits; "Crowd stats (Decided)" replaces the leaderboards paragraph, the brand's tone bullet describes the M12 poster look, and the pool table now has six games with today's rules (written from the engines).
- **M13 play-test and please-confirms** (Dec 21, 2026): play-test passed Dec 20; crowd percentile details (minimum 20, wording, "so far"), the four shared records and `/me` personal stats confirmed as built.
- **M12 play-test and poster calls** (Dec 19, 2026): all M12 design calls approved as built (tokens, home-only countdown, 12 px labels, 15-pip cap, plain "C.", game colours, 11.5vw hero).
- **T315 blocked after 3 CI failures** (Dec 18, 2026): owner said go ahead with one more fix attempt (secondary-button outline drawn inside the button) and accepted slab page titles without forced capitals.
- **M11 play-test and please-confirms** (Dec 17, 2026): play-test passed; all open please-confirms approved as built (accounts, prize and `/rules` hidden not deleted; pages read the player cookie directly; 20 players per IP a day; Vault admin rules). The pending `.env.example` lines are added and the secrets are set in Vercel. Leaderboards (T304) stay on hold. The look is to be redesigned (M12).
- **Fresh streak each cycle** (Dec 16, 2026): confirmed by the owner (T286).
- **Flagged and over-limit days do not count** (Dec 16, 2026): confirmed by the owner; over-limit is soft, play allowed but not counted (T298).
- **Turnstile keys** (Dec 16, 2026): set up in production by the owner; Cloudflare check working. Since T297 the same keys guard the day's first scored game (setup in `docs/DEPLOYMENT.md` §5a).

- **Deployment** (Dec 15, 2026): Supabase cloud project created, migrations pushed, pg_cron runs succeed; Vercel project live on `*.vercel.app`; owner made admin; smoke test passed. Needed T278 (#227) first: the cloud project had no client table grants.

- **M10 play-test** (Dec 14, 2026): "looks good, no changes".

- **M10 please-confirms** (Dec 14, 2026): all five confirmed as built: future lineups hidden (T273); CSP with inline scripts (T271); rate limits 5 sign-ups per IP an hour, 30 sign-ins per IP and 10 per email per 15 minutes, "already exists" kept (T266, T267, T268); Google sign-in replaces a password on the same email (T265); no per-round answer hiding, flagged attempts still count toward the meter and streak (T262, T263).

- **Daily Three planning calls (M5)** (Nov 28, 2026): all 15 accepted as built ("The M5 choices are all good").

- **Confusing Colors in the Daily Three** (Nov 27, 2026, M9 play-test): "looks good"; a pool of 6 games, 3 games each day, as built.
- **Confusing Colors next step** (Nov 27, 2026): start phase 2 (M9-d, M9-e); the thin outline stays as is.

- **M8 play-test** (Nov 20, 2026): the gameplay of all five games is solid; small tweaks maybe later. The M6, M7 and M8 gameplay please-confirms are accepted as built.

- **T180–T183 blocked** (Nov 18, 2026): PR #171 failed CI 3 times on a phone ghost click; the owner unblocked it with 3 more attempts.
- **M4 play-test** (Nov 12, 2026): Second Sense fade and targets good; Swift Sum countdown perfect, so every game gets it (T138). No sponsor yet: T39 dropped. `record_attempt_result_unchecked` stays (checked: only the service role can run it, pgTAP-tested). Turnstile's free plan has no usage charge.

- **Decisions after M4** (Nov 12, 2026): all eight please-confirms accepted as built (T44 ads off, T43 draw, T40 cheat thresholds, T34 streak and cycle, T110 hidden tab, T32 share margin, T31 rotation, T104 gauge); T37 goes ahead with option A; the meter's local p95 is accepted, to be rechecked on the preview; Second Sense keeps the 0.5 s pass target.

- **M3 follow-ups tried** (Nov 12, 2026): admin local tools, Swift Sum balance and the share emojis are good. New: Second Sense clock fades, targets 7–13 s (T118); Swift Sum 3-2-1 countdown (T119); both built during M4 and checked at its play-test. Go straight into M4.

- **M3 play-test** (Nov 12, 2026): Second Sense gets a visible timer that hides quickly, with higher targets (T113); Swift Sum gets fewer dots and more time (T114); share is just a button with an emoji text (T115); the admin page gets controls for the command-line tools (T116, T117).

- **CI could not install the Playwright browser** (Nov 11, 2026): the e2e job's apt step failed 4 times (runner could not resolve `azure.archive.ubuntu.com`), and a fifth re-run failed with no jobs. The human approved dropping `--with-deps` from `.github/workflows/ci.yml` (T102 branch).

- **M2 play-test** (Nov 11, 2026): no issues beyond the look of the meter and streak card (T104). Empty days break the streak (as built). Coming days follow the settings until edited or started, and the pass target locks once a day has started (T102). Do not hide the meter for now (T103). The refused/not-sent wording is approved. Redesign: A's gauge meter and play card, with a streak card made of A's header and C's bar chart (T104, T105).

- **Launch values in game_settings** (Nov 10, 2026): approved as built in T16 (60% threshold, 80th percentile, step 0, full weight from day one, 14 days / 50 scores, Tower target row 10).
- **Wording for an unfinished attempt on /play** (Nov 10, 2026): approved as proposed; T91 may proceed.
- **Docker Desktop and `.env.example`** (Nov 10, 2026): the human restarted Docker (local Supabase is back) and restored `.env.example` after the shutdown.

- **Google OAuth client** (Nov 10, 2026): set up locally; a real Google login reached profile completion and home (T15 done). The setup is in the README. Production needs a second redirect URI for the hosted Supabase project at deployment time (T50).

- **Second play-test after M1b** (Nov 10, 2026): done. Speed kept for now (more testers later); remove the idle drop (T87); sign-up and sign-in as built; the header hides during runs; result wording in rows (T85); results laid out like practice (T79); accessibility tested later in one batch. M2 may start after these follow-ups.

- **M1 play-test** (Nov 9, 2026): done. Feedback became milestone M1b in the backlog (Fresh Sport redesign, grid Teetering Tower, sign-up fixes).
- **Brand colour and typefaces** (Nov 9): replaced by the Fresh Sport direction (deep teal, mint, tangerine; Unbounded and Manrope). UI guidelines v2 approved.
- **`.env.local` for play-testing** (Nov 9): created by the human.
- **Stacking tuning, score and name** (Nov 9): the game was too easy; it becomes an arcade-style column-grid stacker (T76). The whole block count stays the score. Names: Teetering Tower, Second Sense, Swift Sum.
- **Placeholder pass target of 10** (Nov 9): keep for now; re-tuned with the new Tower (a decent player should reach row 10).
- **Leaving an attempt early** (Nov 9): it is a loss. No retry, and it counts as a failed attempt in the pass rate (T17).
- **Grace period after the deadline** (Nov 9): none; a late finish does not count.
