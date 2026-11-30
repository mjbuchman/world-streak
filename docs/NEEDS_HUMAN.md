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

### Please confirm: tomorrow's games are hidden, and add LOCAL_TOOLS to .env.example (M10, T273, T274; blocks nothing)
- What is needed: (1) confirm visitors and players should not see future lineups; (2) add these lines to `.env.example` (agents cannot edit it):
  `# Set to 1 only to use the admin page's local tools in a production build (e2e does this). Leave unset in production.`
  `LOCAL_TOOLS=`
- Where to put it: reply in chat; `.env.example`.
- Why: a future lineup let a player practise tomorrow's games a day early (DECISIONS, Nov 30). Admins still see the next 7 days on /admin.
- Agent's recommendation: confirm both.

### Please confirm: content security policy allows inline scripts (M10, T271; blocks nothing)
- What is needed: accept the policy as it is, or ask for the stricter nonce-based version.
- Where to put it: reply in chat (the policy is in `src/config/securityHeaders.ts`).
- Why: the CSP is enforced but allows inline scripts. Next.js needs them unless every page gets a per-request nonce, which makes all pages dynamic (DECISIONS, Nov 30).
- Agent's recommendation: accept for launch; consider the nonce version later.

### Please confirm: rate limits and sign-up wording (M10, T266, T52, T267, T268; blocks nothing)
- What is needed: confirm these limits, or give new numbers:
  - 5 sign-ups per IP an hour.
  - 30 sign-ins per IP and 10 per email every 15 minutes.
  - Sign-up still says when an email already has an account.
- Where to put it: reply in chat (the numbers are in `src/config/rateLimits.ts`).
- Why: they slow down bots and password guessing (DECISIONS, Nov 30).
- Agent's recommendation: confirm.

### Turnstile CAPTCHA keys for production (M10, T52; production only)
- What is needed:
  - A free Cloudflare account with a Turnstile widget (mode "Managed") for the production domain.
  - Add these two lines to `.env.example` (agents cannot edit it):
    ```
    # Cloudflare Turnstile for sign-up (T52). Leave empty to run without a CAPTCHA (local, e2e).
    TURNSTILE_SITE_KEY=
    TURNSTILE_SECRET_KEY=
    ```
- Where to put it: set both keys in Vercel's environment variables (Production). Until then sign-up runs without a CAPTCHA, still rate-limited.
- Why: blocks scripted sign-ups.
- Agent's recommendation: do it before launch.

### Please confirm: Google sign-in locks out a password on the same email (M10, T265; blocks nothing)
- What is needed: confirm. No production setting changes; keep "Confirm email" off and manual linking off in the Supabase dashboard as now.
- Where to put it: reply in chat.
- Why: stops someone signing up with your email before you do and keeping access after you sign in with Google (DECISIONS, Nov 30).
- Agent's recommendation: confirm; a player who used both on one email simply signs in with Google afterwards.

### Please confirm: no per-round answer hiding (M10, T262 and T263 dropped; blocks nothing)
- What is needed: confirm, or ask for the per-round endpoint anyway.
- Where to put it: reply in chat.
- Why: the audit (DECISIONS, Nov 30) found hiding Swift Sum's dot count would move the answer from one response to another, not remove it, and the timing check T263 asked for already exists as a hard refusal.
- Agent's recommendation: confirm; flagged attempts also keep counting toward the meter and streak (only prize entries are guarded), as today.

### Please update DESIGN.md for Confusing Colors (M9; blocks nothing)
- What is needed: add Confusing Colors to the games table and the pool (it lists five games), and note that a full honest run takes about 45 s (3-2-1, then 30 words at about 1.4 s each: answer, feedback and gap; worked out from the engine timings, not timed by a person), at the bottom of the doc's 45 to 90 s run length.
- Where to put it: `docs/DESIGN.md` (agents never edit it).
- Why: the game is now in the daily pool.
- Agent's recommendation: copy the first entry above into the games table.

### Please update DESIGN.md for the M6, M7 and M8 games (blocks nothing)
- What is needed: update the games table and its scoring text in `docs/DESIGN.md` (agents never edit it). Second Sense: four rounds against a 2 s bank, 10 to 20 s targets, a 2 s clock and a 3-2-1 every round (was a 3.0 s budget, run until it is gone, the clock fading sooner). Swift Sum: five rounds against a 10-dot bank, a random 10 to 30 dots each round, no lives or tolerance (was 3 lives, a life per wrong count, more dots each level). Trail Trace (was Echo Path): one path per player on a 5 x 8 board, at most 12 tiles, never sharing an edge with itself except tile to next tile, a tile longer each round, a mistake replays the same length (was a new sequence after a mistake). Clean Cut (was Fair Split): five lopsided shapes against an 8-point bank, a movable line with a Cut button, 25 s a shape (was within 1 point or lose one of 3 lives). M8 then changed the Second Sense bank to 4 s, capped Swift Sum at 25 dots, gave Trail Trace 2 lives, and made Clean Cut's shapes blobs and polygons; the three bank games show no score.
- Where to put it: `docs/DESIGN.md`, or tell the agent which wording to use.
- Why: the doc still describes the pre-M6 rules (DECISIONS.md, "Where M6 departs from DESIGN.md" and "Where M7 departs from DESIGN.md").
- Agent's recommendation: copy the M6 rules above into the games table.

### Asymmetric JWT keys at deployment (T58; blocks nothing)
- What is needed: locally, sign in again; if `npm run dev` then reports a bad key, replace the three lines in `.env.local` with what `npm run env:local` prints (local Supabase now signs its keys with the new ES256 key). At deployment, switch the project to an ECC (P-256) signing key (`docs/DEPLOYMENT.md` §4.4).
- Where to put it: the Supabase dashboard.
- Why: pages verify sessions locally instead of asking the Auth server each time. See DECISIONS (T58).
- Agent's recommendation: do it with the rest of `docs/DEPLOYMENT.md` §4.

### Create the Supabase cloud project (T50; blocks deployment)
- What is needed: a free-plan Supabase project with the migrations applied, pg_cron jobs checked and auth set up.
- Where to put it: follow `docs/DEPLOYMENT.md` sections 1–4; the keys go into Vercel (section 5), never the repository.
- Why: the agents never create accounts or touch production.
- Agent's recommendation: do it when you are ready to put a preview online; nothing local depends on it.

### Create the Vercel project (T50; blocks deployment)
- What is needed: a Vercel project linked to the repository with every variable in the table of `docs/DEPLOYMENT.md` section 5.
- Where to put it: Vercel → Settings → Environment Variables; then check `/api/health` on the deployment.
- Why: hosting is a human step.
- Agent's recommendation: start on Hobby; move to Pro before ads (section 8).

### Make the production owner account an admin (T50; blocks using /admin in production)
- What is needed: sign up on the deployed site, then run the SQL in `docs/DEPLOYMENT.md` section 6 with your email.
- Where to put it: Supabase SQL editor.
- Why: the local admin from `supabase/seed.sql` must never exist in production.
- Agent's recommendation: do it right after the first deploy.

### Add the ad settings to .env.example (T44; blocks nothing)
- What is needed: add these lines to `.env.example` (my permission settings deny me that file):
  `# Ads (T44). Off unless both are set; real values come with T45 and Vercel Pro.`
  `NEXT_PUBLIC_ADS_ENABLED=false`
  `NEXT_PUBLIC_ADSENSE_CLIENT=`
  `# Development only: grey boxes where the ads will go (never shown in production).`
  `NEXT_PUBLIC_ADS_PLACEHOLDER=false`
- Where to put it: `.env.example` (and `.env.local` set `NEXT_PUBLIC_ADS_PLACEHOLDER=true` if you want to see the slots locally).
- Why: the task asks for the names in `.env.example`; ads are off by default either way.
- Agent's recommendation: add them now.

### Add NEXT_PUBLIC_SITE_URL to .env.example (T32; blocks nothing)
- What is needed: add these two lines to `.env.example` (my permission settings deny me that file):
  `# The site's public address, used in shared result cards (T32). Production: the real domain.`
  `NEXT_PUBLIC_SITE_URL=http://localhost:3000`
- Where to put it: `.env.example` (and later the Vercel project settings, with the real domain).
- Why: the share card links to the site. Until it is set, the card uses the page's own address, which is right locally.
- Agent's recommendation: add it now; set the real value at deployment (T50). Next.js builds `NEXT_PUBLIC_` values into the page, so set it before the production build.

### Legal review of the draft official rules (blocks nothing; before public launch)
- What is needed: have the text at `/rules` (T38) reviewed by someone qualified for US sweepstakes and contest rules before launch. There is no sponsor yet (T39 dropped Nov 12), so the sponsor's name, address and contact email stay placeholders and the page shows a "Draft" banner.
- Where to put it: reply in chat with changes; the wording lives in `src/lib/rules.ts`, the numbers in `src/config/`.
- Why: a prize game needs official rules that hold up; the agents drafted them from the design doc.
- Agent's recommendation: review once T39's sponsor details are in, so the reviewer sees the final page. Ask them in particular about the draw happening only after a cycle that reached the goal (otherwise the prize rolls over, and nobody wins that cycle).

### Accessibility pass (blocks nothing; before launch)
- What is needed: one session testing the app with a screen reader and keyboard only (and reduced motion on), all at once, once the main screens exist.
- Where to put it: reply in chat with anything that is hard to use.
- Why: you asked to batch accessibility testing for later (Nov 10, 2026); agents keep building it in meanwhile. Known question to check then: whether the live "Row N" counter is too chatty during fast play (T77 review).
- Agent's recommendation: do it after M2 or M3, when the meter and history exist too.

### Tower speed with more players (blocks nothing; before launch)
- What is needed: a few other people to play the Tower, to fine-tune its speed so a decent player reaches about row 10.
- Where to put it: reply in chat with how far people got.
- Why: you found it challenging but winnable as an above-average player (Nov 10, 2026) and kept the speed for now.
- Agent's recommendation: do it with a deployed preview, so testers need no setup.

### Revisit: location is self-declared, no IP check (blocks nothing; before launch)
- What is needed: after you research contest rules, say whether self-declared US residence is enough or a check is needed.
- Where to put it: reply in chat.
- Why: you said to leave it for now (Nov 9, 2026). Details in `docs/DECISIONS.md` (T03).
- Agent's recommendation: keep it self-declared; verify the winner's address before payout.

### Cloudflare Turnstile keys for sign-up protection (blocks the final wiring of T52; not needed until launch)
- What is needed: a free Cloudflare account and a Turnstile widget for the production domain (add `localhost` too for testing). Then the site key and secret key.
- Where to put it: `.env.local` and the Vercel project settings, as `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`.
- Why: sign-up uses the admin API, so Supabase's built-in sign-up rate limit does not apply. A free CAPTCHA plus a per-IP limit stops bulk account creation in a prize game.
- Agent's recommendation: do it before the public launch. T52 works without the keys locally (it skips the CAPTCHA and logs a warning).

## Resolved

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
