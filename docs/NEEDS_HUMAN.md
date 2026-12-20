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

### Push the crowd percentile migration before PR M13-a merges (blocks T326, T327, T328)
- What is needed: run `npx supabase db push --remote` from the M13-a branch (`task/T326-T328-crowd-percentile`) once its PR is open, then tell me. It adds one index and the `crowd_percentile` function (server only); nothing calls it until the PR merges.
- Where to put it: your terminal; reply "pushed" in chat.
- Why: production must have the function before the results page asks for it (deployment rule).
- Agent's recommendation: push, then I turn on auto-merge.

### Please confirm the personal stats (M13-c; blocks nothing)
- What is needed: a yes, or changes, to the DECISIONS entry "Personal stats on /me": every night counts toward your own streak, best scores only for the Tower and Trail Trace, and the copy ("Your nights", "Still running.", "Nothing yet. Play tonight's games.").
- Where to put it: reply in chat, or after the M13 play-test.
- Agent's recommendation: keep them.

### Please confirm the shared records (M13-b; blocks nothing)
- What is needed: a yes, or changes, to the DECISIONS entry "Shared records on /history": the four records, their tie rules and the captions (for example "From Jan 5, 2027, until Cynic won.").
- Where to put it: reply in chat, or after the M13 play-test.
- Agent's recommendation: keep them.

### Please confirm the crowd percentile details (M13-a; blocks nothing)
- What is needed: a yes, or changes, to the DECISIONS entry "Crowd percentile details": minimum 20 players per game (placeholder), the wording for 100% and 0% ("Nobody scored lower at ... Cynic notes it."), and "so far" on the results page.
- Where to put it: reply in chat.
- Why: the backlog left these to the build.
- Agent's recommendation: keep them; revisit the minimum once real traffic shows.

### Please update DESIGN.md: leaderboards and personal stats (M13; blocks nothing)
- What is needed: replace the Open paragraph "Leaderboards and personal stats (Open, lower priority)" and its item in the Open list with: "**Crowd stats (Decided)**: no ranked leaderboards; players have no accounts, so a rank would mean nothing and could reward sabotage, and it pulls against the shared fight with Cynic. Instead: (1) after a scored run the results page shows the player's percentile against tonight's counted players for each game (flagged and over-limit days excluded, ties beat nobody, hidden until a minimum number of players has played); (2) shared records for the whole crowd on the history page (best world streak, biggest Vault, busiest night, hardest night survived); (3) personal stats on the player's own cookie (days played and passed, personal streaks, best score per game), visible only to that player and stated to live in this browser. No names or other players' rows are ever shown." Also mark "Results page after the run (percentile, score distribution, history)" as partly decided (percentile and history; no score distribution yet).
- Where to put it: `docs/DESIGN.md` (agents never edit it).
- Why: your chat decision of 2026-12-19, recorded in DECISIONS; the M13 plan follows it.
- Agent's recommendation: use the wording above.

### Please update DESIGN.md: tone and look (M12; blocks nothing)
- What is needed: in "Cynic and the brand", replace "adult, dry, understated" and the dark noir palette with: "Not designed for kids: a villain's propaganda poster. Bold blackout red on near-black, cream text, gold only for Cynic's monocle, a keyhole as the brand mark and Cynic's mouth. Bright colours are fine; no mascot-style cartoon characters, no emojis outside the share text." Point it at the approved mockup `docs/mockups-m12-home.dc.html`.
- Where to put it: `docs/DESIGN.md` (agents never edit it).
- Why: you approved the D5M blackout-red poster design on Dec 18 and loosened the tone rule; the M12 plan follows it.
- Agent's recommendation: use the wording above.

### Check Google admin sign-in once deployed (M11-h, T299; blocks nothing)
- What is needed: after the T299 PR deploys, open `https://<your domain>/admin/signin` and use "Continue with Google" with your admin account; you should land on `/admin`.
- Where to put it: if Google instead lands you on the home page, add `https://<your domain>/auth/callback?next=admin` (or `https://<your domain>/**`) under Supabase dashboard → Authentication → URL Configuration → Redirect URLs.
- Why: the admin sign-in returns to the same callback with `?next=admin`. Supabase normally allows any address on your Site URL's domain, so no change is expected.
- Agent's recommendation: just try it once; email and password sign-in at `/admin/signin` works regardless.

### Add LOCAL_TOOLS to .env.example (M10, T274; blocks nothing)
- What is needed: add these lines to `.env.example` (agents cannot edit it):
  `# Set to 1 only to use the admin page's local tools in a production build (e2e does this). Leave unset in production.`
  `LOCAL_TOOLS=`
- Where to put it: `.env.example`.
- Why: every variable the app reads should be listed there.
- Agent's recommendation: add it with the other pending `.env.example` lines.

### Production Supabase auth settings (M10, T265; at deployment)
- What is needed: keep "Confirm email" off and manual identity linking off in the Supabase dashboard.
- Where to put it: Supabase → Authentication settings, with `docs/DEPLOYMENT.md` §4.
- Why: the Google sign-in takeover fix (T265) assumes both are off.
- Agent's recommendation: check both when creating the cloud project.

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

### Publish the Google consent screen (blocks Google sign-in for players not on the test-user list; before public launch)
- What is needed: Google requires a home page URL and a privacy policy URL (and an authorized domain you own) before the consent screen can leave "Testing". Draft `/privacy` and `/terms` pages now exist (T279); their wording lives in `src/lib/legal.ts`. Set a contact email (for example one on the site's domain) in `src/config/contact.ts` or tell the agent, and have the legal reviewer check both pages with the rules.
- Where to put it: Google Cloud → Google Auth Platform → Branding (privacy policy URL `https://<domain>/privacy`, terms URL `https://<domain>/terms`), then Audience → Publish app.
- Why: in Testing, only listed test users can use "Continue with Google"; email sign-up works for everyone.
- Agent's recommendation: buy the domain first, then publish.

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
- What is needed: have the text at `/rules` (T38) reviewed by someone qualified for US sweepstakes and contest rules before launch. There will be no sponsor (owner, Dec 15; T280), so the rules name none and give only the contact email from `src/config/contact.ts`. All three legal pages show a "Draft" banner until the review; remove it then.
- Where to put it: reply in chat with changes; the wording lives in `src/lib/rules.ts`, the numbers in `src/config/`.
- Why: a prize game needs official rules that hold up; the agents drafted them from the design doc.
- Agent's recommendation: ask the reviewer whether running a prize draw with no named sponsor (operator) works, and in particular about the draw happening only after a cycle that reached the goal (otherwise the prize rolls over, and nobody wins that cycle).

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

## Resolved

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
