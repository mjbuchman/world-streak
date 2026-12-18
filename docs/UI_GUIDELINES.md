# UI guidelines

## Version 4: Blackout-red poster (T308, Dec 2026)

Version 4 replaces the v3 noir look (gold and terracotta) with the owner-approved propaganda-poster look (mockup: `docs/mockups-m12-home.dc.html`). Where it conflicts with versions 3 or 2 below, version 4 wins.

- **Tone.** Not designed for kids; bright, bold colour is fine. Cynic stays dry: no exclamation marks, no cheerleading.
- **Palette.** Near-black grainy ground `#0C0C0C` (a 3 px cream dot grain at 4% plus a dark vignette). Cream `#EDE6D6` for headlines and money, `#D9D2C3` for body, `#9A9387` for secondary text, `#8A8378` for labels (the planned `#7A746A` fails 4.5:1 on the ground), `#B5AE9F` for Cynic's line. Borders `#222` (header), `#2A2A2A` (panels), `#1E1E1E` (list dividers). **One loud accent: blackout red `#E5322B`**, with a red glow and a red haze. Text on red is near-black `#050505` (`#0C0C0C` falls just short of 4.5:1). Red text on the ground is for large or bold display text only (about 4.49:1); small red text such as a link hover uses light red `#FF6B63`. **Gold `#FFC800` appears only on Cynic's monocle.**
- **Type.** Alfa Slab One for poster headlines, money, list numerals and buttons (`--fs-font-poster`). Big Shoulders 800 and 900 for the wordmark, big stats and the timer (`--fs-font-display`). Work Sans 400, 500 and 700 for everything else (`--fs-font-body`).
- **Header.** A slim bar with a 1 px `#222` bottom border, the small red keyhole and the wordmark in grey Big Shoulders caps; the deadline countdown on the right in red, on home only.
- **Banner.** A full-width red block with a torn bottom edge and a large faint cream keyhole, poster headline in Alfa Slab One caps.
- **Panels.** `1px #2A2A2A` border on `rgba(0,0,0,0.35)`, labels in small spaced caps.
- **Buttons.** The primary button is red with near-black Alfa Slab caps and a red haze; the secondary button is a cream outline.
- **Lists.** Numbered rows with red Alfa Slab numerals and `#1E1E1E` dividers.
- **The keyhole** is the brand mark and Cynic's mouth. One shared component (`src/components/brand/Keyhole.tsx`) draws it everywhere. Cynic's face mark (`CynicFace`) never puts an eye behind the keyhole.
- **Token names.** The v4 colours have their own tokens (`--fs-color-cream*`, `--fs-color-red*`, ...). The v2 names `--fs-color-mint*` and `--fs-color-tangerine*` remain as aliases of cream and red until each page is restyled; new code uses the v4 names.
- **Game pieces** keep their own colours (Confusing Colors' inks, board and outline have their own tokens and do not follow the accent).
- **Still in force from versions 2 and 3:** plain CSS Modules and the one token stylesheet (no hard-coded colours, enforced by a test); contrast at least 4.5:1, or 3:1 for large text only (tested, and the test names the large-text pairs); 48 px touch targets; back buttons on every screen below home; spinners on every button that waits; short motion that respects reduced motion; no emojis outside the share text; no em dashes in UI text; sentence case in body copy; no Tailwind, shadcn or MUI.

The v3 gold ("brass") and terracotta ("oxblood") look and the v3 "understated, no character" rule are replaced by the above.

## Version 3: Cynic noir (T282, Dec 2026, replaced by version 4)

Version 3 replaces the Fresh Sport look for the Cynic pivot (docs/DESIGN.md, "Cynic and the brand"). Where it conflicts with version 2 below, version 3 wins.

- **Restrained and dark.** Near-black charcoal ground (`#1C1C21` to `#0B0B0D`), warm off-white text, quiet translucent surfaces. Two muted accents: **brass** (`#D4B46C`, the brand and "good" colour: the streak, the Vault, passing, links) and **oxblood** (`#C85A4A`, the action and warning colour: the main button, below the line, a broken day). No bright, toy-like or candy colours, no rainbow or neon. Glows and shadows stay soft and low.
- **Noir or corporate-villain type.** Oswald (condensed, set like a film title or a ledger heading) for display: the streak, the Vault, verdicts, scores. Manrope for everything else. Generous spacing, few words per screen.
- **Cynic is a voice, a wordmark or a silhouette.** No mascot, no character illustration, nothing aimed at children. When in doubt, choose the more understated option.
- **Game pieces** may use their own colours where the game needs them (Confusing Colors' four inks), and nowhere else.
- **Token names stay.** The CSS variables keep their v2 names so no component changes: `--fs-color-mint*` is brass and `--fs-color-tangerine*` is oxblood.
- **Still in force from version 2:** plain CSS Modules and the one token stylesheet (no hard-coded colours, enforced by a test); contrast at least 4.5:1 (tested over every token pair); 48 px touch targets; back buttons on every screen below home; spinners on every button that waits; short motion that respects reduced motion; no emojis outside the share text; no em dashes in UI text; sentence case; no marketing words; no invented social proof; no Tailwind, shadcn or MUI.

The v2 rules on mint, tangerine, Unbounded and "a little energetic" copy are replaced by the above; Cynic's copy is dry and understated.

## Version 2 (history)

Version 2, approved by the human owner on 2026-11-09 (replaces the Material 3 version of 2026-11-07). Every task that touches the user interface follows these rules, and the spec reviewer checks them.

The goal: **clean, modern and visually exciting.** First impressions and the urge to come back tomorrow matter, so the look is a feature, not an afterthought. The chosen direction is **Fresh Sport** (mockup: https://claude.ai/artifact/3Lpden7TLXog2zTMaeUQZ8, artboard C): deep teal, mint and tangerine, a wide geometric display face, scoreboard energy.

## The look: Fresh Sport

1. **Dark teal is the brand.** The ground is a deep teal with a soft vertical gradient; content sits on translucent white surfaces. There is one theme (dark) for the MVP.
2. **Two accents with clear jobs.** Mint is the brand and "good" colour: the streak number, passing, placed blocks, links. Tangerine is the action colour: the main button on each screen, the moving block. Never use them interchangeably.
3. **Gradients and glow are welcome where they serve the game:** the background, the main action button, game pieces, the meter, the result reveal. Keep them soft and in the palette. Never purple-to-blue or purple-to-pink, and no rainbow washes.
4. **Game-themed decoration is allowed:** falling-block confetti on a result, a radial glow behind a big number. No generic blobs, mesh gradients, dot grids or stock illustrations.
5. **Typography carries the personality.** Unbounded (600 and 800) for display: the streak number, challenge names, verdicts, scores. Manrope for everything else. Big numbers are big.
6. **Shapes:** pill buttons; large rounded surfaces (22 to 26 px); game cells 8 px. Depth comes from translucency, gradients and soft coloured shadows, not grey drop shadows.
7. **Motion is part of the feel.** Use it for screen transitions, button press feedback, loading (spinners on every button that waits), the meter filling, blocks landing and falling, and the pass or fail reveal. Short and snappy (about 150 to 400 ms, ease-out); respect `prefers-reduced-motion` with instant or fade-only versions.
8. **Every screen has a way back:** a round back button top-left on any screen below home, except during a running game.
9. **Accessible as designed:** text contrast at least 4.5:1 (3:1 for text 24 px and up) against its actual background; touch targets at least 48 px; colours that must be told apart also differ in lightness; real buttons and links with visible keyboard focus.

## Still avoided

10. **No emojis anywhere** except the share text (`src/lib/share/`). An automated test enforces this.
11. **No landing-page template.** No centered hero with two buttons, no row of three features with icons in tinted circles. Today's challenge and the world's streak are the home page.
12. **No default library look.** No Tailwind, shadcn or MUI, and no Inter-on-slate-grey palette.
13. **No icon next to every label,** no "New" or "Beta" pill badges, no sparkle or rocket icons. Icons are simple stroked SVGs at one weight, used where they help someone scan or act.
14. **No rows of identical stat tiles** (big number over tiny grey label, four across). The streak and the meter are designed elements.

## Words

15. **No em dashes in UI text.** Use commas, full stops or colons. An automated test enforces this in source files.
16. **No marketing words:** seamless, effortless, unleash, elevate, supercharge, journey, dive in, game-changer, "Ready to...?", "Join thousands...".
17. **Sentence case** for headings and buttons.
18. **Short, specific and a little energetic.** "61% passed. 60% needed." and "You helped keep the streak alive." Celebrate a pass and be kind about a fail, but no "Awesome!!", "Woohoo" or stacked exclamation marks, and no catchy slogans in threes.
19. **No invented social proof.** Show only real numbers from the database.
20. **No filler footer** and no links to pages that do not exist.
21. **No pop-up confirmations** for things the screen already shows.

## Implementation

- Plain CSS Modules plus one global token stylesheet (`src/app/tokens.css`) defining the colours, gradients, shadows, radii, type scale, spacing (8 px grid) and motion durations as CSS variables. Components use the tokens and never hard-code colours.
- **Palette** (from the mockup): ground `#02191B` to `#063C3F`; surface `rgba(255,255,255,.06)`; mint `#34F5B5` (gradient `#5BFFC8` to `#1FCB91`); tangerine `#FF7A1A` (gradient `#FFB050` to `#FF7A1A`, text on it `#1A0E02`); text `#F2FBF8`; muted text `#A3C4BD`.
- **Typefaces:** Unbounded (display) and Manrope (body), both free on Google Fonts, loaded with `next/font`.
- Shared components for the repeated pieces: button (primary, secondary, with a loading state), back button, spinner, surface card, page shell.
