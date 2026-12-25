# Celestial theme: rotating sky as an editable admin theme (THEME-01)

Planning record, Dec 25, 2026. Standalone lane: it joins no slice, waits for no slice and blocks nothing. Planning only; nothing here is built, and no ruling below is an implementation go.

- Tool: Claude Code. Running model `claude-sonnet-5-6` (the starter names Claude Sonnet 5.5). Mode: Plan Mode, documents only.
- AugmentrART read at `main` `dab2baf761848660b136a4acdcdf9611b4268104`.
- Augment Humankind (`cfornesa/augment-humankind`) read at `d1d07b336fdd900557cc439796f502fd93205a15`, read-only. "AH" below means this repo.

Grades: **CONFIRMED** (read in the named file, or computed from values read there), **LIKELY** (believed, not verified), **ASSUMPTION** (a choice made here that the owner can overrule).

Profiles served, in order: the **Curious Visitor** (the sky is the first impression), then the **site owner** as theme editor in `/admin`. For existing users, every current page, control and setting keeps working with the theme off and with the theme on.

## 0. Settled rulings

| # | Ruling | Source |
|---|---|---|
| R1 | The reference is AH's celestial sky: fixed background layer, star field, nebula washes, astrolabe grid, rotating star disc, pulsating spectral stars, shooting stars. The sky rotates; a static picture does not meet it. No galaxy photo ships. | Owner ruling 1, this planning prompt |
| R2 | The theme is editable in the AugmentrART admin design interface: colours, fonts, star rotation speed, galaxy rotation, nebula drift, shooting stars on or off, sky density. The list is a start, not a limit. | Owner ruling 2 (model: Muse space "AugmentrART Visual Design Proposal", sections 06 and 07, not in the repo) |
| R3 | Hard gate, owner words: "I do not want this redesign to negatively impact any functionalities if that's possible." Nothing is removed, hidden, weakened, slowed or made harder to reach. Contrast, focus order, keyboard reach, accessible names and reduced motion hold or improve. | Owner ruling 3 |
| R4 | Reduced motion stills the sky. A low-power path cuts motion on weak devices, as the AH code does. | Owner ruling 4 |
| R5 | Standalone lane, not a slice. Its `docs/ISSUES.md` home is its own section. | Owner ruling 5 |

## 1. Source inventory (AH)

**Where the code is.** `public/assets/styles.css` holds no celestial selector: its only two mentions are the comment at `:2622`-`:2626` saying the CSS, JS and HTML live in the database. The celestial CSS and markup are in `scripts/seed-celestial-theme-code.php`, which also seeds `cosmos.js` as the theme's JS (`:303`-`:314`). CONFIRMED. `site-theme-generation.php` is the prompt and patch helper for AI-written theme code; it names the selectors (`:17`-`:19`) and requires the guards (`:21`-`:28`). CONFIRMED.

**Live check.** `https://augmenthumankind.com/` answered 200 on Dec 25, 2026 and its page holds `data-layout-theme="celestial"`, the background element, the three washes, the 300 s, 60 s, 55/65/75 s timings and the 600-frame shooting star. CONFIRMED by text match; the live page was not watched in a browser.

`seed` = `scripts/seed-celestial-theme-code.php`, `js` = `public/assets/js/cosmos.js`.

| Element | What it does | Timing and values | Guards | Grade |
|---|---|---|---|---|
| `#celestial-background` | Fixed full-screen layer, `z-index 0`, no pointer events, `aria-hidden`. Holds the washes and grid. | None (static) | No admin or motion guard of its own | CONFIRMED seed `:141`-`:148`, `:288`-`:300` |
| Painted star field | Fixed radial-gradient dots on the background: 3 faint nebula ellipses, anchor stars (3 px), blue-white (2 px, 1 px) and amber (2 px, 1 px) stars. **It does not move.** | Static | None | CONFIRMED seed `:41`-`:101` |
| Measurement rings | Two repeating radial gradients, rings every 180 px (amber 0.08) and 270 px (blue 0.04) | Static | None | CONFIRMED seed `:102`-`:112` |
| `.nebula-wash--1/2/3` | Cyan, magenta and amber soft clouds, `blur(80px)`, `screen` blend; drift, scale and fade | 55 s, 65 s, 75 s, ease-in-out, alternate. Opacity 0.35-0.75, 0.45-0.85, 0.25-0.65 | Low power: stilled at 0.55, 0.65, 0.45. Reduced motion: stilled | CONFIRMED seed `:150`-`:182`, `:235`-`:241`, `:249`-`:255` |
| `.astrolabe-grid` | Inline SVG of rings, cross and diagonals, 85vmax (max 950 px), amber, opacity 0.16; turns about the centre | 300 s per turn, linear | Low power: stilled at 15 deg, opacity 0.12. Reduced motion: stilled | CONFIRMED seed `:185`-`:203`, `:235`-`:242`, `:292`-`:299` |
| `#cosmos-stars` (star disc) | 150vmax square, centred, turns; carries the DOM stars | 60 s per turn, linear | Low power and reduced motion: stilled | CONFIRMED js `:22`-`:26`, seed `:206`-`:223`, `:243`-`:258` |
| `.cosmos-star` | 28 stars (14 in low power); 7% are bright (2-3.2 px), others 0.7-1.6 px; glow `0 0 4px 1px`. Colour share: blue-white 8%, white 14%, gold 20%, orange 30%, red-orange 28% | Twinkle opacity 0.12-0.88, 10-24 s (14-30 s low power), negative delay up to 15 s | Reduced motion: stilled. **Low power does not stop twinkle** (no `.low-power .cosmos-star` rule) | CONFIRMED js `:28`-`:74`, seed `:224`-`:232` |
| Shooting stars | Full-screen canvas, `z-index 9999` (over content). A head and 45-frame trail circle the viewport centre, hue cycling; fades in 10%, out 15% | First at 6 s, then every 17-23 s. One circle is 600 frames: 10 s at 60 Hz, shorter on faster screens | Not created in low power or reduced motion. Frame loop stops when none are active | CONFIRMED js `:98`-`:252` |
| Admin skip | The script returns on `body.admin-body` | n/a | Script only; the CSS has no admin guard | CONFIRMED js `:9` |
| Low-power test | `reducedMotion` or `saveData` or `deviceMemory <= 4` or `hardwareConcurrency <= 4`; adds `html.low-power` | Read once at load | A later change of the motion setting reaches CSS only | CONFIRMED js `:10`-`:18` |
| High contrast | Stars and canvas dim to 0.18 | n/a | `prefers-contrast: more` | CONFIRMED seed `:260`-`:265` |
| Fonts | Lora body, Pinyon Script headings and brand, Courier Prime code; self-hosted `woff2` | n/a | n/a | CONFIRMED seed `:122`-`:138`, AH `styles.css:1`-`:28` |
| Celestial palette (dark) | Background `#000000`, text `#e8ddbf`, muted surface `#1c1a17`, muted text `#bba681`, primary and accent `#c49440`, secondary `#4d60cb` | Hex computed from the HSL values | n/a | CONFIRMED `public/app/views/admin/site-identity/index.php:1055`-`:1060` |

Not part of the sky and not carried over: the artwork-card glow stagger (js `:77`-`:96`) and the AI theme-code generator. AugmentrART takes no free CSS or JS from the admin (slice 18 scope item 8, "Tokens first"; audit C13).

## 2. AugmentrART current state

### 2.1 Where the sky mounts

| Fact | Evidence | Grade |
|---|---|---|
| The app is one React tree; `App.tsx` renders the site header in its own route block, skipped for `/embed/:slug` and for framed windows | `src/web/App.tsx:82`-`:102` | CONFIRMED |
| Dark only: `color-scheme: dark`, system font, base `#0d0b14` on `:root`; `body` paints two faint radial gradients over `#0d0b14` | `src/web/styles.css:1`-`:25` | CONFIRMED |
| No theme tokens beyond `--muted`, `--panel`, `--line`; accent `#cdbfff` and most colours are literals | `src/web/styles.css:10`-`:12` and throughout | CONFIRMED |
| A global reduced-motion rule already stops every CSS animation | `src/web/styles.css:600`-`:602` | CONFIRMED |
| The home universe has its own faint star dots | `src/web/styles.css` `.universe-sky` | CONFIRMED |
| Room, immersive, standalone and fullscreen views paint opaque grounds | `.room-page`, `.standalone-view`, `.piece-viewer--fullscreen` | CONFIRMED |
| Pieces run in a sandboxed iframe with their own ground; the sky cannot reach inside | `.piece-frame`, `docs/ARCHITECTURE.md` | CONFIRMED |

**Mount point.** One `CelestialSky` element beside `SiteChrome` in `App.tsx`, `position: fixed; inset: 0; z-index: -1; pointer-events: none; aria-hidden="true"`. While it is on, a class on `<html>` makes `body` transparent and the sky layer paints the base colour. Because `:root` already has its own background, `body`'s background would otherwise paint over a `-1` layer. This keeps every existing `z-index` (menu, dialogs, overlays) untouched, unlike AH, which raises `main`, header and footer above a `z-index 0` layer. LIKELY until proven in a browser.

**Where it shows.** Every ordinary page. Not on `/admin` (AH's skip, and the owner can always read the editor whatever the theme holds), not on `/embed/:slug` or framed pages (they belong to someone else's site), and not rendered behind the opaque views (`/room`, the artist wall, immersive, `/view/:slug`, fullscreen), so it costs nothing there. Room and immersive surfaces take no theme token (audit C7).

### 2.2 The admin design interface today

| Fact | Evidence | Grade |
|---|---|---|
| The only site design setting is **Platform room look**: `wall`, `floor`, `ceiling` (hex) and `frame` (`classic`, `slim`, `dark`) | `src/core/roomLook.ts:1`-`:23`; `src/web/features/admin/AdminPage.tsx:127`-`:149` | CONFIRMED |
| Storage: table `platform_room_look`, one row (`id = 1`), `look JSONB` | `src/server/db/migrations/0014_platform_room_look.sql`; `src/server/db/adminStore.ts:47`-`:55` | CONFIRMED |
| Routes: `GET /api/platform-room-look` (public), `PUT /api/admin/room-look` (admin: 503, 401, 403) | `src/server/features/admin/routes.ts:12`-`:33` | CONFIRMED |
| The room-look validator rejects any extra key | `src/core/roomLook.ts` `validRoomLook` | CONFIRMED |
| The admin router ends in a catch-all 404 and is mounted on `/api` | `src/server/features/admin/routes.ts` (last `router.use`), `src/server/app.ts:130`-`:135` | CONFIRMED. **A sky router must be mounted before it.** |
| No site theme, font, logo or colour table exists | `docs/ah-redesign-gap-audit.md` 2.1 (b); migrations `0001`-`0018` | CONFIRMED |
| Per-artist `accent` and `atmosphere` (room audio) are artist settings, not site design | migrations `0008`, `0016` | CONFIRMED |

**Recorded design context.** `docs/DESIGN.md`: dark space, light text, one accent (line 19, ASSUMPTION); gentle motion that stops under reduced motion; slice 18 design layers, "Tokens first". The audit proposes P18-1 (tokens) and P18-4 (owner site layer); its section 3 binds this lane at C6 (contrast checked, focus colour derived), C7 (rooms untouched), C12 (no editable labels) and C13 (no free theme code). The starter names "section 3.1"; the audit has no 3.1 heading, so sections 2.1, 3 and 5 were read. CONFIRMED.

**Overlap to carry forward.** This lane builds the first piece of the owner site layer. Slice 18 planning should take its table and `core` checks as given rather than make a second theme store. ASSUMPTION.

## 3. Theme field list

No field has a current home: every row is a **NEW FIELD** in the new sky theme settings (section 4), edited in a new "Celestial sky" section of `/admin`.

| Admin field | Type | Default (AH value) | Key | Step |
|---|---|---|---|---|
| Sky on | switch | on (ASSUMPTION, see Q1) | `enabled` | 2 |
| Sky background | colour | `#000000` | `sky.background` | 2 |
| Nebula colour 1, 2, 3 | colour ×3 | `#00b4d2`, `#d22d8c`, `#d7912d` (alphas fixed at 0.25, 0.28, 0.22) | `sky.nebula[0..2]` | 2 |
| Grid and ring colour | colour | `#c89b3c` | `sky.grid` | 2 |
| Star colours | colour ×5 | `#a5c3ff`, `#ffffff`, `#ffdc82`, `#ffaa5a`, `#ff6e50` (shares fixed) | `sky.stars[0..4]` | 2 |
| Sky density (twinkling stars) | number, slider 0-120 | 28; low power uses half | `starCount` | 2 |
| Star rotation speed | number, slider, seconds per turn 30-600, with "still" | 60 | `starTurnSeconds` (0 = still) | 2 |
| Galaxy rotation | number, slider, seconds per turn 60-900, with "still" | 300 (the astrolabe grid; see Q2) | `galaxyTurnSeconds` | 2 |
| Nebula drift | number, slider, seconds 20-180, with "still" | 55; washes use n, n+10, n+20 | `nebulaSeconds` | 2 |
| Shooting stars | switch | on | `shootingStars` | 2 |
| Text colour | colour | `#e8ddbf` | `page.text` | 3 |
| Muted text colour | colour | `#bba681` | `page.muted` | 3 |
| Panel colour | colour | `#1c1a17` | `page.panel` | 3 |
| Accent colour (links, focus, primary buttons) | colour | `#c49440` | `page.accent` | 3 |
| Heading font | font choice | Pinyon Script (also Lora, System) | `fonts.heading` | 3 |
| Body font | font choice | Lora (also System) | `fonts.body` | 3 |
| Code font | font choice | Courier Prime (also System) | `fonts.code` | 3 |
| Reset to AH defaults | button | n/a | deletes the row | 2 |

Rules: plain labels, sliders and colour pickers; no typed machine syntax and no free CSS. Fonts are a closed list, self-hosted as files (no third-party font request); their licence is LIKELY open (OFL) and step 3 confirms it before copying a file. AH's secondary `#4d60cb` has no use in AugmentrART's styles today and gets no field. Fonts apply to the site's own chrome and pages, never inside a piece.

## 4. Storage decision

**Decision: a new single-row store, not an extension of the room look.** No ruling needed; the two shapes are not equal:

- There is no general "site design settings" record to extend. The only one is the room look, whose validator rejects extra keys, and the audit rules that theme tokens never touch room surfaces (C7). CONFIRMED.
- A separate row means a sky change or reset cannot damage the room look, and the room code and tests stay untouched (R3).

**Shape.** Migration `NNNN_platform_sky_theme.sql`, taking the next free number at build time (next today is `0019`; slice 17 may take it first):

```sql
CREATE TABLE IF NOT EXISTS platform_sky_theme (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  theme JSONB NOT NULL
);
```

- `src/core/skyTheme.ts`: type, defaults, ranges, `validSkyTheme` (for writes, rejects unknown keys), `skyTheme` (for reads, each bad or missing value falls back to its default, as `roomLook` does), and the contrast check.
- `src/server/db/skyThemeStore.ts`; routes in `src/server/features/sky/`: `GET /api/sky-theme` (public), `PUT /api/admin/sky-theme` and `DELETE /api/admin/sky-theme` (same 503, 401, 403 guard), mounted before the admin router.
- `src/web/features/sky/`: the layer and the editor. `AdminPage` receives the editor from `App.tsx`, because features do not import each other (`tests/boundaries.test.ts`).
- **Reset to default** deletes the row. The defaults in `core` (the AH values, sky on) then apply. It touches no artist, piece, accent or room setting. It asks for confirmation, since there is no version history in this lane (slice 18 adds versions, P18-4).
- **If the read fails**, no sky is drawn and the site looks as it does today.

## 5. Build steps

One runner conversation each. Every step: fresh clone from current `main`, its own branch, `npm test` on a fresh disposable database and `npm run check` as separate commands, commit, push, `git ls-remote`, stop. Merge after owner sign-off, by the usual merge role. New browser specs must be added to the `testMatch` list in `playwright.config.ts`, or they do not run.

| Step | Scope | Branch | Pass test |
|---|---|---|---|
| **T1. Sky layer and guards** | `core/skyTheme.ts` (defaults and motion rules only); `web/features/sky` layer: painted field, rings, three washes, astrolabe SVG, star disc, twinkling stars, shooting-star canvas; transparent-body class; reduced-motion, low-power, high-contrast and hidden-tab guards; **"Pause sky" switch in the site menu**, kept in the browser; lift of `#726c7e` footer and muted text where the sky is behind them. No server work. | `feat/theme-01-1-sky-layer` | At 375 and 1280: the disc and grid turn; with reduced motion nothing moves and no canvas is made; with `deviceMemory` 4 the washes, grid and disc are still and no canvas is made; Pause stills all; no sky on `/admin`, `/embed/:slug` or opaque views; menu, links and dialogs click and tab in the same order as at the pin; measured contrast of every text on the sky is at least 4.5:1; frame-rate reading of a heavy piece page, sky on against sky off, recorded |
| **T2. Store, routes and sky fields** | Migration, store, public and admin routes, "Celestial sky" admin section with the step 2 fields, contained preview (the page itself stays default on `/admin`), reset | `feat/theme-01-2-sky-settings` | Admin saves each field and it shows on `/` after reload; reset returns AH values; 503, 401, 403 and bad bodies refused; room look unchanged; `adminRoutes`, `adminStore`, `roomLookRoutes`, `migrate`, `boundaries` green; keyboard reaches every field with a name |
| **T3. Page colours and fonts** | Replace the accent and text literals that sit on sky-backed pages with custom properties whose fallbacks are today's values; step 3 fields; self-hosted fonts; contrast refusal on save, naming the failing pair; focus colour derived from the accent and checked | `feat/theme-01-3-tokens-fonts` | With the sky off, computed colours and fonts are identical to the pin; a failing pair is refused; artist accent (`accent` spec) and room colours unchanged; layout holds at 375 with each font |
| **T4. Per-page extras** (optional) | Only extras the owner names after seeing T1-T3, for example panel translucency over the sky | `feat/theme-01-4-extras` | Written with the extra |
| **T5. Deploy and walk** | Deploy, owner walk on augmentrart.com including a **signed-in admin save and reset** (sign-in proof per `CLAUDE.md`), close-out of documents (`docs/DESIGN.md`, `docs/ARCHITECTURE.md`, `docs/ISSUES.md`) | `docs/theme-01-walk` | Walk items in section 6 all pass on a real phone and a desktop |

Do not deploy T1 alone: it has no owner off switch until T2.

**Where "sky off" means today's site:** with `enabled` false, no sky element, no `<html>` class, today's colours and fonts. T3 colour and font fields apply only while the sky is on. ASSUMPTION.

## 6. Risk and preservation

### Risks

| Risk | Detail | Plan |
|---|---|---|
| Performance | Three `blur(80px)` layers with `screen` blend, two large rotating layers and a full-screen canvas run beside live WebGL pieces, camera and hand tracking | T1 measures. If a piece page loses frames: replace the blur with softer gradients; if still, still the sky on pages with a running piece. Transform and opacity animation only; no canvas loop while no star is active; stop when the tab is hidden |
| Contrast | At the default AH wash colours, a worst case with all three washes at peak on the same spot gives about `#544557` behind text: `#aaa4b8` falls to 3.7:1 and footer `#726c7e` to 1.8:1 (on today's `#0d0b14`: 8.1 and 3.9). Single wash peaks keep `#aaa4b8` above 6:1. Computed on `#0d0b14`; the washes' centres differ, so this is an upper bound | T1 measures rendered pixels; lift muted and footer text (about `#bcb8c8` or lighter clears the bound) or lower wash alpha. Save-time check in `core` uses the worst case |
| Moving content | Reduced motion alone does not give a visitor who has not set it a way to stop endless motion (WCAG 2.2 success criterion 2.2.2) | "Pause sky" switch in T1. It is a new control (ASSUMPTION, see Q3) |
| Readability of script headings | Pinyon Script, the AH default, is harder to read than today's headings, including for low-vision readers and long piece titles | It is the ruled default; the owner can pick Lora or System. The walk checks headings at 375 |
| Shooting stars over controls | AH draws them over everything | **Deviation (ASSUMPTION):** draw them in the sky layer, behind content, and time them by clock, not by frame |
| Weak-device test | `hardwareConcurrency <= 4` and `deviceMemory <= 4` class many phones as weak | Kept as AH has it (R4). In low power, rotations, drift and shooting stars stop; 14 stars still twinkle, as in AH. Reduced motion and Pause stop everything |
| A bad saved theme | Unreadable or unreachable controls | `/admin` never themed; unknown values fall back to defaults; contrast refusal; reset |
| Route order | A sky route mounted after the admin router would 404 | Route test on the composed app |

### Proof that no current function changed

- **Suites, unchanged and green:** `npm test` (notably `adminRoutes`, `adminStore`, `roomLook`, `roomLookRoutes`, `siteChrome`, `authControls`, `boundaries`, `migrate`, `artistAccent`, `cssParse`, `viewFullscreen`, `overlaySystem`, `embedPages`, `securityHardening`) and `npm run check`. Browser specs: `public`, `admin`, `siteChrome` (own config), `accent`, `embed`, `controls`, `immersive` (own config), `thumbnail.public`, `download-dialog.public`, run with the sky on and again with it off. An existing test is not edited to make the theme pass.
- **Walk items, sky on and off, 375 and 1280:** home universe and grid; open a planet; piece plays, controls, fullscreen and back; screenshot, thumbnail and download give the piece without the sky, as before; embed unchanged; room and artist wall colours unchanged; menu by keyboard with Escape; every dialog opens above the sky; editor, publish, uploads, posts, account and sign-in usable; `/admin` lists and room look save; reduced motion; Pause; increased contrast.
- **Pass line:** same controls, same names, same tab order (plus "Pause sky" at the end of the menu), no contrast figure below today's or below 4.5:1, and no measured frame-rate loss on the heavy piece page.

## 7. Open questions

| # | Question | Plan's assumption until answered |
|---|---|---|
| Q1 | Is the sky on at first deploy, or off until the owner switches it on? | On |
| Q2 | Does "galaxy rotation" mean the astrolabe grid (AH's only other turning layer), or should the painted star field and rings, which are still in AH, also turn? | The astrolabe grid; the painted field stays still |
| Q3 | Keep the visitor "Pause sky" switch? | Keep; without it the accessibility gate is not met for visitors who have not set reduced motion |
