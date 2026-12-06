# AugmentrART issues, slice 1 (gallery)

Build in the order shown. Read `AGENTS.md`, `docs/ARCHITECTURE.md` and `docs/DESIGN.md` first. This list is a plan. It is not a go to start any issue; each issue starts when the owner sends a prompt for it.

Grades: **CONFIRMED** (read in a named source), **LIKELY**, **ASSUMPTION**.

## Rules for every issue

- One issue, one service. The prompt states the tool, exact model and mode at the top, as written on the issue. CONFIRMED (`CLAUDE.md`).
- Touch only the files the issue lists.
- Work on the branch the issue names. A build issue ends with: commit, push the branch, verify the remote tip with `git ls-remote`, report all three. CONFIRMED (`CLAUDE.md`).
- Merges happen in Codex after owner sign-off. Antigravity and OpenCode Go never merge. CONFIRMED (`CLAUDE.md`).
- Each issue starts from a main branch that holds the issues it depends on.
- Each issue has one pass test and one stop line. When the pass test passes, stop. When the stop line is reached, stop and report; do not widen the work.
- Delete nothing until all checks for the issue have passed.

## Order

| # | Issue | Depends on | Needs the owner during the work |
|---|---|---|---|
| 1 | Optional static universe proof | nothing | no |
| 2 | Project scaffold | nothing | no |
| 3 | Core piece model and document builder | 2 | no |
| 4 | Schema, store and seeds | 3 | no, if a disposable Postgres is available (ASSUMPTION) |
| 5 | Read routes | 4 | no |
| 6 | Web shell and grid view | 5 | no |
| 7 | Universe view as home | 6 | no |
| 8 | Piece page and sandboxed frame | 7 | no |
| 9 | Artist page | 8 | no |
| 10 | Slice 1 review | 9 | no |
| 11 | Replit run and deploy | 10 | yes |

Issues that run without the owner come first. Issue 11 is last because only the owner can create the Replit app and database.

---

## Issue 1: Optional static universe proof

- **Tool:** Antigravity
- **Model:** Gemini 4 Neon
- **Mode:** Orchestrator
- **Branch:** `proof/universe-static`
- **Depends on:** nothing. Nothing depends on this issue; it may be skipped.
- **Creates:** `prototypes/universe-proof.html`

**Steps**
1. Build one self-contained HTML file with no external files or libraries.
2. Show the universe home from `docs/DESIGN.md` with six made-up planets and titles, plus the Universe and Grid switch.
3. Use ordinary page elements and CSS. No canvas or WebGL.

**Acceptance criteria (Curious Visitor)**
- Opening the file, a Curious Visitor sees named planets and can switch to a grid and back.
- At 375 and 1280 pixels wide there is no sideways scrolling and no overlapping labels.
- Each planet is a link that can be reached by keyboard.

**Pass test:** open the file from disk at 375 and 1280 pixels wide and confirm all three criteria, with one screenshot of each width.

**Stop line:** stop after the one file. No app code, no framework, no merge.

---

## Issue 2: Project scaffold

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/scaffold`
- **Depends on:** nothing
- **Creates:** `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.env.example`, `src/web/main.tsx`, `src/web/App.tsx`, `src/server/index.ts`, `src/server/app.ts`

**Steps**
1. One `package.json` with React, `react-router`, Express, `pg`, `tsx`, Vite and TypeScript, and the scripts `dev:server`, `dev:web`, `build`, `start`, `db:setup` (runs `src/server/db/setup.ts`, written in Issue 4), `test` (runs `tests/*.test.ts`) and `check`.
2. Vite builds the interface to `dist/web` and proxies `/api` to the server in development.
3. `src/server/app.ts` exports a function that creates the app, serves `dist/web`, and returns `index.html` for other non-`/api` addresses. `src/server/index.ts` starts it on `PORT` or 3000.
4. The interface shows only the name "AugmentrART" and its line.
5. `.env.example` lists `DATABASE_URL` and `PORT` with no real values.
6. Leave `.gitignore`, `README.md` and `LICENSE` unchanged.

**Acceptance criteria (Curious Visitor)**
- A Curious Visitor opening the running app sees the name and the line, at phone and desktop width.
- The server starts without a database at this stage.

**Pass test:** `npm run check && npm run build && npm start`, then `curl -i http://localhost:3000/` answers 200 with the app page.

**Stop line:** stop once the pass test passes. No routes, database code or styling work.

---

## Issue 3: Core piece model and document builder

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/core-piece`
- **Depends on:** 2
- **Creates:** `src/core/piece.ts`, `src/core/pieceDocument.ts`, `tests/pieceDocument.test.ts`

**Steps**
1. In `src/core/piece.ts`, define Artist, Piece, PieceVersion and the status values as in `docs/ARCHITECTURE.md`, and the rule: public means `active` with a current version.
2. In `src/core/pieceDocument.ts`, write `buildPieceDocument` as described under "One source for code and preview", including the error reporter that posts `{ type: 'augmentrart:piece-error' }` to the parent.
3. Core imports nothing from the server, the interface, or web-only or Node-only modules.
4. Test: the three code fields appear in the page; the reporter comes before the piece script; a closing script or style tag inside piece code does not cut the page; drafts, archived pieces and pieces with no current version are not public.

**Acceptance criteria (Curious Visitor)**
- A Curious Visitor can only ever be shown `active` pieces, by this one rule.
- A piece whose code contains closing tags still builds a whole page.

**Pass test:** `npm test && npm run check` both pass, including the cases in step 4.

**Stop line:** stop once the pass test passes. No AI target code, no editing or version-switching logic.

---

## Issue 4: Schema, store and seeds

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/data-seeds`
- **Depends on:** 3
- **Creates:** `src/server/db/schema.sql`, `src/server/db/store.ts`, `src/server/db/setup.ts`, `src/server/db/seedData.ts`, `tests/store.test.ts`

**Steps**
1. Write the three tables from `docs/ARCHITECTURE.md`; running the schema twice must be safe.
2. Write the seed data: two or three artists, six `active` pieces, one `draft` piece. Pieces use only their own HTML, CSS and JavaScript, no network files, and fill any frame size.
3. `setup.ts` applies the schema and inserts missing seeds, matched by slug, in one transaction under a database lock. It never updates or deletes.
4. `store.ts` defines the store the routes will use (list public pieces with total, get public piece by slug, get artist with public pieces) and its Postgres form. All SQL that reads or writes app data lives under `src/server/db/`.
5. Tests run against the database in `DATABASE_URL`, which must be a disposable development database. They run setup twice and check counts, order, paging, and that the draft is never returned. When `DATABASE_URL` is unset they are skipped, and the run says so.

**Acceptance criteria (Curious Visitor)**
- A Curious Visitor will find six pieces by named artists after one setup.
- Running setup again adds nothing and changes nothing.
- The draft piece never comes back from any read.

**Pass test:** `npm run db:setup && npm test && npm run check` with `DATABASE_URL` set, with no skipped tests.

**Stop line:** stop once the pass test passes. If no disposable Postgres is available, stop and report; do not count skipped tests as a pass.

---

## Issue 5: Read routes

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/read-routes`
- **Depends on:** 4
- **Creates:** `src/server/routes.ts`, `tests/routes.test.ts`
- **Changes:** `src/server/app.ts`, `src/server/index.ts`

**Steps**
1. Add the four routes from `docs/ARCHITECTURE.md`, with the stated shapes, limits and error answers.
2. The render route uses `buildPieceDocument` and sends `Content-Security-Policy: sandbox allow-scripts`.
3. `createApp` takes a store; `index.ts` passes the Postgres store.
4. Route tests use a small in-memory store defined in the test file, so they need no database.

**Acceptance criteria (Curious Visitor)**
- A Curious Visitor can fetch the list, one piece, its rendered page and its artist.
- Drafts, archived and unknown slugs answer 404.
- The rendered page arrives with the sandbox header.

**Pass test:** `npm test && npm run check`, with route tests covering all four routes, the 404 cases, the limit cap and the header. (The database tests from Issue 4 may show as skipped here if `DATABASE_URL` is unset.)

**Stop line:** stop once the pass test passes. No write routes, no sign-in, no extra routes.

---

## Issue 6: Web shell and grid view

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/web-grid`
- **Depends on:** 5
- **Creates:** `src/web/api.ts`, `src/web/styles.css`, `src/web/screens/GalleryHome.tsx`, `src/web/components/GridView.tsx`, `src/web/universeLayout.ts`
- **Changes:** `src/web/main.tsx`, `src/web/App.tsx`

**Steps**
1. Set up page addresses, with `/` showing the gallery home and unknown addresses showing "We could not find that."
2. `api.ts` fetches the gallery list.
3. `universeLayout.ts` gets one plain function that turns a slug into a steady colour.
4. Build the grid view as in `docs/DESIGN.md`: cards, "More worlds", loading, error and empty states. Until Issue 7, the home screen shows the grid.
5. Card and artist links point to `/piece/:slug` and `/artist/:slug`; those screens arrive in Issues 8 and 9.

**Acceptance criteria (Curious Visitor)**
- A Curious Visitor sees all public pieces as cards with title and artist.
- At 375 pixels: one card per row, no sideways scrolling. At 1280 pixels: two to four per row.
- With the server stopped, the visitor sees the plain error and a "Try again" button.

**Pass test:** with a set-up database, run the app and confirm the three criteria in a browser at 375 and 1280 pixels, after `npm run check && npm run build` succeed.

**Stop line:** stop once the pass test passes. No universe view, piece page or artist page.

---

## Issue 7: Universe view as home

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/universe-home`
- **Depends on:** 6
- **Creates:** `src/web/components/UniverseView.tsx`, `tests/universeLayout.test.ts`
- **Changes:** `src/web/universeLayout.ts`, `src/web/screens/GalleryHome.tsx`, `src/web/styles.css`

**Steps**
1. Add plain layout functions: from the list of slugs and the available width, give each planet a column, a small steady offset and a size.
2. Test: same input gives same output; adding pieces to the end does not move earlier ones; planet boxes, labels included, do not overlap for 48 pieces at widths 343 and 1200.
3. Build the universe view as in `docs/DESIGN.md`, with each planet a real link. No canvas, WebGL or new libraries.
4. `/` shows the universe, `/?view=grid` shows the grid, and the switch moves between them. "More worlds" works in both.
5. If `prototypes/universe-proof.html` exists in the main branch, it may be read for look only.

**Acceptance criteria (Curious Visitor)**
- A Curious Visitor arrives at the universe and sees every public piece as a named planet.
- One click or tap on a planet goes to `/piece/:slug`.
- The grid is one click away and shows the same pieces.
- Planets can be reached by keyboard, and motion stops under reduced motion.
- No sideways scrolling at 375 pixels.

**Pass test:** `npm test && npm run check && npm run build`, then confirm the five criteria in a browser at 375 and 1280 pixels.

**Stop line:** stop once the pass test passes. No zooming, dragging, 3D or sound.

---

## Issue 8: Piece page and sandboxed frame

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/piece-page`
- **Depends on:** 7
- **Creates:** `src/web/screens/PiecePage.tsx`, `src/web/components/PieceFrame.tsx`
- **Changes:** `src/web/App.tsx`, `src/web/api.ts`, `src/web/styles.css`

**Steps**
1. Add the `/piece/:slug` page and its data fetch.
2. `PieceFrame` builds the page with `buildPieceDocument` and shows it in an iframe as `srcDoc` with `sandbox="allow-scripts"` only.
3. Listen for the error message before the frame can send it, accept it only from that frame's own window, and show "This piece could not run." with "Try again" and "Back to the universe". "Try again" reloads the frame.
4. Show title, artist link, description, "Open on its own" (the render route) and "Back to the universe", laid out as in `docs/DESIGN.md`.
5. Slice 1 shows the plain error only. Do not build a last-good-version fallback (owner ruling).

**Acceptance criteria (Curious Visitor)**
- A Curious Visitor opens a planet and sees the piece running large, with title, artist and description.
- A piece with a broken script shows the plain error while the rest of the page works.
- Layout matches the design at 375 and 1280 pixels, and the page can be scrolled on a phone.
- A draft or unknown address shows "We could not find that."

**Pass test:** after `npm run check && npm run build`, confirm the four criteria in a browser against a disposable development database. For the broken case, set one piece's current version `generated_code` to `(` in that database, check the error, then set the original text back.

**Stop line:** stop once the pass test passes. No editing, versions list, AI or sharing features.

---

## Issue 9: Artist page

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/artist-page`
- **Depends on:** 8
- **Creates:** `src/web/screens/ArtistPage.tsx`
- **Changes:** `src/web/App.tsx`, `src/web/api.ts`, `src/web/styles.css`

**Steps**
1. Add the `/artist/:slug` page and its data fetch.
2. Show name, bio and the artist's pieces using `GridView` as it is.
3. Add "Back to the universe", loading, error, empty and not-found states.

**Acceptance criteria (Curious Visitor)**
- From a piece page or a card, a Curious Visitor reaches the artist and sees only that artist's public pieces.
- Each card there opens its piece.
- Layout matches the design at 375 and 1280 pixels.

**Pass test:** after `npm run check && npm run build`, walk universe, piece, artist, piece, universe in a browser at 375 and 1280 pixels and confirm the three criteria.

**Stop line:** stop once the pass test passes. No profile editing or other artist features. If `GridView` cannot be reused unchanged, stop and report.

---

## Issue 10: Slice 1 review

- **Tool:** OpenCode Go
- **Model:** Claude Haiku 5.5
- **Mode:** read and report (CONFIRMED from the routing sheet, as stated by the owner). No edits in a review run.
- **Depends on:** 9
- **Creates or changes:** no files

**Steps**
1. Read the main branch against `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md` and the acceptance criteria of Issues 2 to 9.
2. Check in particular: layer boundaries, the frame sandbox and the render header, drafts staying hidden, and no secrets in the repo.
3. Report each finding with its file, line, what goes wrong and for whom. Say what was not checked.

**Acceptance criteria (Curious Visitor)**
- The report states whether a Curious Visitor can arrive, open a planet, view a piece and reach its artist.
- Each finding is marked blocking or not blocking for that visitor or their safety.

**Pass test:** a written report, returned to the owner, that answers every check in steps 1 and 2, and `git status` shows no changes.

**Stop line:** stop after one report. No edits, commits, pushes or merges. Fixes become new issues if the owner asks.

---

## Issue 11: Replit run and deploy

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/replit-deploy`
- **Depends on:** 10, with blocking findings settled
- **Creates:** `.replit`
- **Changes:** `docs/ARCHITECTURE.md` (the "Run and deploy on Replit" section only)

**Owner steps first:** create the one Replit app from this repo and add its Postgres database. Any publish or deploy action is done or approved by the owner.

**Steps**
1. Verify each LIKELY item under "Run and deploy on Replit" in the real Replit app: file syntax, build and run commands, port mapping, `DATABASE_URL`, and how development and deployed databases and secrets are separated. Claim nothing from them before this check.
2. Write `.replit` from what was verified.
3. Run in the workspace, then deploy once.
4. Update that one section of `docs/ARCHITECTURE.md` with what was seen, changing grades only where verified.

**Acceptance criteria (Curious Visitor)**
- A Curious Visitor opening the deployed address on a phone and on a desktop sees the universe, opens a planet, views the piece and reaches the artist.
- A restart adds no duplicate pieces.

**Pass test:** that visitor walk succeeds on the deployed address, and again after one redeploy with the same six public pieces.

**Stop line:** stop once the pass test passes. No custom domain, second host or second database. If Replit behaves unlike the plan in a way `.replit` cannot settle, stop and report.

---

# AugmentrART issues, slice 2 (identity and accounts)

Build in the order shown, after slice 1 is complete on `main`. Read `AGENTS.md`, `docs/ARCHITECTURE.md` (especially "Slice 2 amendments") and `docs/DESIGN.md` (especially the slice 2 section) first. This list is a plan. It is not a go to start any issue; each issue starts when the owner sends a prompt for it. The "Rules for every issue" of the slice 1 list above apply unchanged.

Numbering: slice 2 issues are numbered 13 to 20. GitHub issue 12 is the closed slice 1 review-fixes issue and is not part of this list.

Grades: **CONFIRMED** (read in a named source), **LIKELY**, **ASSUMPTION**.

Keys: this slice names two keys, `VITE_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`, plus the test-user name `E2E_CLERK_USER_EMAIL`. Values live only in `.env` locally and in Replit secrets when deployed. No issue below writes a value anywhere else, and no report, comment or commit may quote one. CONFIRMED (owner ruling, Dec 6, 2026).

## Order

| # | Issue | Depends on | Needs the owner during the work |
|---|---|---|---|
| 13 | Numbered migrations | 11, and GitHub issue 12 (closed) | no, if a disposable Postgres is available (ASSUMPTION) |
| 14 | Boundary test | 13 | no |
| 15 | Playwright setup and signed-out smoke | 14 | no |
| 16 | Clerk server and artist link | 15 | partly: the Clerk application and keys for the real-Clerk check |
| 17 | Clerk web, sign-in screens and account panel | 16 | partly: the same keys |
| 18 | e2e auth coverage | 17 | yes: a test user in the Clerk development instance |
| 19 | Slice 2 review | 18 | no |
| 20 | Replit deploy | 19 | yes |

The feature folder rule (see `docs/ARCHITECTURE.md`) takes effect when Issue 14 can enforce it; the first feature module is created in Issue 16. No issue creates an empty folder for it.

Owner step, outside every issue: create the Clerk application in the owner's own Clerk workspace and hold its keys. Issue 16 and Issue 17 each have a keys-absent pass test, so they can be proven before that step; the real-Clerk checks wait for it.

---

## Issue 13: Numbered migrations

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/migrations`
- **Depends on:** 11 and GitHub issue 12 (closed)
- **Creates:** `src/server/db/migrate.ts`, `src/server/db/migrations/0001_slice1_schema.sql`, `tests/migrate.test.ts`
- **Changes:** `src/server/db/setup.ts`
- **Removes:** `src/server/db/schema.sql`, only by moving it to `0001_slice1_schema.sql` (git move), after the pass test passes

**Steps**
1. Move `schema.sql` to `src/server/db/migrations/0001_slice1_schema.sql` with its content unchanged.
2. Write `migrate.ts` as described under "Numbered migrations" in `docs/ARCHITECTURE.md`: a `schema_migrations` table, the advisory lock, files applied in number order, each in one transaction and recorded in it, a failing file rolls back and stops the run.
3. In `setup.ts`, replace the read-and-run of `schema.sql` with a call to the runner. Seeding stays exactly as it is.
4. Tests (against `DATABASE_URL`, a disposable development database): a fresh database ends with all tables and one recorded migration; running twice records nothing new; a database created by the old `schema.sql` (the test applies the moved file directly to simulate it, with seed rows present) ends with the same tables, columns and row counts as before, plus the recorded migration; a deliberately failing temporary migration file rolls back and records nothing.

**Acceptance criteria (Curious Visitor, Independent Interactive Artist)**
- A Curious Visitor sees the same six public pieces after the change; no piece, version or artist row changes.
- An Independent Interactive Artist's later account data has an ordered, recorded place to grow (every later schema change is a numbered file that is recorded once).
- Running `npm run db:setup` twice adds and changes nothing.

**Pass test:** with `DATABASE_URL` set to a disposable database, `npm run db:setup && npm test && npm run check` pass with no skipped tests, and the table and column lists before and after the runner match for a database made by the old schema.

**Stop line:** stop once the pass test passes. No new tables or columns, no change to seeds, no change to `.replit`. If no disposable Postgres is available, stop and report; skipped tests are not a pass.

---

## Issue 14: Boundary test

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `test/boundaries`
- **Depends on:** 13
- **Creates:** `tests/boundaries.test.ts`
- **Changes:** none

**Steps**
1. Write the one test file with the six rules in `docs/ARCHITECTURE.md`, "Boundary test": core stays plain, interface stays screens, server stays server, `pg` only under `src/server/db/`, features do not import each other, features are imported only by the four composition roots.
2. Read import, re-export and dynamic-import strings from every `.ts` and `.tsx` file under `src/` with a plain pattern; report each failure with its file and the import.
3. Include self-checks: small bad samples held in the test file that each rule must flag, and one good sample that must pass.
4. Run it on `main` as it stands. If slice 1 already breaks a rule, stop and report; do not move or edit slice 1 files.

**Acceptance criteria (Curious Visitor)**
- The structure a Curious Visitor's gallery rests on (core free of web and server code, SQL in one place) is checked on every `npm test`.
- A temporary import that breaks any one rule makes `npm test` fail with the file named.

**Pass test:** `npm test && npm run check` pass; then, on a scratch change not committed, add one bad import for each rule in turn, confirm `npm test` fails naming the file, and revert each. Report the six results.

**Stop line:** stop once the pass test passes. No lint tools, no parser dependency, no edits outside the one new file.

---

## Issue 15: Playwright setup and signed-out smoke

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/playwright`
- **Depends on:** 14
- **Creates:** `playwright.config.ts`, `tests/e2e/public.spec.ts`
- **Changes:** `package.json`, `package-lock.json`, `.env.example`

**Steps**
1. Add `@playwright/test` as a dev dependency and the script `test:e2e` (`playwright test`). `npm test` must not run these specs.
2. `playwright.config.ts`: two Chromium projects, phone (375 wide) and desktop (1280 wide); a `webServer` that runs `npm run build && npm run db:setup && npm start` and reuses a running server; when `E2E_BASE_URL` is set, use it as `baseURL` and start no server.
3. `public.spec.ts`, signed-out only: the universe home shows the named planets and the Universe and Grid switch; Grid shows cards; a planet opens its piece page and the piece frame is present; the artist link opens the artist page; an unknown address shows "We could not find that."; no sideways scrolling at either width.
4. `.env.example` gains the name `E2E_BASE_URL` with no value, with a one-line comment that it is optional.
5. Document the one-time browser install, `npx playwright install chromium`, in a comment at the top of `playwright.config.ts`. Do not add it to any install script.

**Acceptance criteria (Curious Visitor)**
- A Curious Visitor's walk (universe, piece, artist, back) is proven in a real browser at 375 and 1280 pixels.
- The same specs can be pointed at the deployed address with one setting.

**Pass test:** with a disposable set-up database, `npm run check && npm test && npm run test:e2e` pass, and `npm test` output lists no spec files. Then `E2E_BASE_URL=http://localhost:3000 npm run test:e2e` against an already running app also passes.

**Stop line:** stop once the pass test passes. No Clerk, no signed-in specs, no extra browsers, no CI setup.

---

## Issue 16: Clerk server and artist link

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/clerk-server`
- **Depends on:** 15
- **Creates:** `src/server/db/migrations/0002_identity_clerk_link.sql`, `src/core/artistProfile.ts`, `src/server/features/identity/routes.ts`, `src/server/db/identityStore.ts`, `tests/artistProfile.test.ts`, `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`
- **Changes:** `package.json`, `package-lock.json`, `src/server/app.ts`, `src/server/index.ts`, `.env.example`

**Owner step first, for the real-Clerk check only:** create the Clerk application and put the two keys in `.env`. Never paste a value into chat, a document or a commit.

**Steps**
1. Migration `0002`: add `artists.clerk_user_id text` with a unique constraint, null allowed.
2. `artistProfile.ts`: plain functions for the name, slug and bio rules and for making a slug from a name, as in "Profile rules and errors" in `docs/ARCHITECTURE.md`. No imports from the server or web.
3. `identityStore.ts`: find the artist by Clerk user id; create one with `ON CONFLICT (clerk_user_id) DO NOTHING` and select again; update name, slug, bio; map a unique slug violation to a slug-taken result. All SQL stays here.
4. `routes.ts`: `GET /api/me` and `PATCH /api/me` as in the ARCHITECTURE table, built from an injected auth reader and Clerk-profile reader. No user: 401 `{ "error": "unauthorized" }`. Keys absent: 503 `{ "error": "auth_not_configured" }`. Invalid input: 400 with the field. Slug taken: 409.
5. Wire it: add `@clerk/express`; `app.ts` mounts the identity routes with `clerkMiddleware`, given the publishable key explicitly from `VITE_CLERK_PUBLISHABLE_KEY`, on the identity routes only. `index.ts` passes the real readers. The server must still start with no keys.
6. `.env.example` gains the two key names with no values.
7. Tests: profile rule cases; route tests with fake readers (401, 503, lazy create once, second call returns the same artist, edit, invalid field, slug taken, response never contains the Clerk user id); store tests against the disposable database (create twice at once gives one artist; unique slug; seed artists untouched), skipped and reported when `DATABASE_URL` is unset.

**Acceptance criteria (Aspiring Creator, Independent Interactive Artist, Curious Visitor)**
- An Aspiring Creator's first signed-in call creates exactly one artist with a name taken from their Clerk profile and a usable slug.
- An Independent Interactive Artist can change name, slug and bio, and a taken or invalid slug gives a plain, specific error.
- A Curious Visitor's routes (`/api/pieces`, `/api/pieces/:slug`, render, `/api/artists/:slug`) answer exactly as before, with or without keys.
- A call with no session answers 401, and with no keys answers 503; the public routes keep working in both cases.

**Pass test:** `npm run check && npm test && npm run test:e2e` pass with a disposable database and no Clerk keys set (the 503 and the public routes proven). With the owner's keys in `.env`, one header-only call (`Authorization: Bearer` with a token from a signed-in test session) to `GET /api/me` answers 200; report the status codes only, never a token or key.

**Stop line:** stop once the pass test passes. No web screens, no webhook, no other Clerk features, no publishing. If `@clerk/express` cannot accept the publishable key as an option or reads only a cookie, stop and report; do not invent a workaround.

---

## Issue 17: Clerk web, sign-in screens and account panel

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/clerk-web-account`
- **Depends on:** 16
- **Creates:** `src/web/features/identity/AuthControls.tsx`, `src/web/features/identity/SignInPage.tsx`, `src/web/features/identity/SignUpPage.tsx`, `src/web/features/identity/AccountPage.tsx`, `src/web/features/identity/SecurityPage.tsx`, `src/web/features/identity/identityApi.ts`
- **Changes:** `package.json`, `package-lock.json`, `src/web/main.tsx`, `src/web/App.tsx`, `src/web/styles.css`

**Steps**
1. Add `@clerk/clerk-react`. In `main.tsx`, wrap the app in `ClerkProvider` using `VITE_CLERK_PUBLISHABLE_KEY` only when it is set; when it is not, render the app as in slice 1 and show no auth controls.
2. In `App.tsx`, add the routes `/sign-in/*`, `/sign-up/*`, `/account`, `/account/security`, and mount `AuthControls` in the corner as in `docs/DESIGN.md`. Nothing else in `App.tsx` changes.
3. `SignInPage` and `SignUpPage`: Clerk's prebuilt components with path routing, the name and line above, "Back to the universe" below, themed through appearance options only.
4. `AccountPage`: the Name, Address and Bio form with Save, "Saved", the plain states and field errors, and "See your artist page", through `identityApi.ts`, which sends the Clerk session token as an `Authorization: Bearer` header. A signed-out visitor is sent to `/sign-in`.
5. `SecurityPage`: Clerk's own profile component under path routing at `/account/security`, with a link back to `/account`.
6. `AuthControls`: "Sign in" when signed out; "Account" and Clerk's user menu when signed in. Styles go in `styles.css`; slice 1 universe, grid and page styles are not edited.

**Acceptance criteria (Curious Visitor, Tinkerer, Aspiring Creator, Independent Interactive Artist)**
- A Curious Visitor at 375 and 1280 pixels sees the universe exactly as before, plus one small "Sign in" link; planets, switch and layout are unchanged.
- A Tinkerer can sign up, land on `/account`, sign out and sign in again.
- An Aspiring Creator sees their name filled in on first visit and an artist page that shows it.
- An Independent Interactive Artist can edit name, address and bio, sees "Saved", and finds the changes on `/artist/<new address>`.
- With no Clerk key set, the app looks and works as in slice 1 with no sign-in link.
- Both new screens work at 375 and 1280 pixels with no sideways scrolling, and every control is keyboard reachable and at least 44 pixels to tap.

**Pass test:** after `npm run check && npm test && npm run build`, confirm each criterion in a browser at 375 and 1280 pixels against a disposable development database, once with the keys in `.env` and once with none. Report any step that needs the Clerk dashboard rather than app code.

**Stop line:** stop once the pass test passes. No publishing, no workspace, no pieces list, no avatar upload, no custom sign-in form. If the signed-out universe differs from slice 1 in any way other than the link, stop and report.

---

## Issue 18: e2e auth coverage

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `test/e2e-auth`
- **Depends on:** 17
- **Creates:** `tests/e2e/auth.setup.ts`, `tests/e2e/auth.spec.ts`
- **Changes:** `playwright.config.ts`, `package.json`, `package-lock.json`, `.env.example`

**Owner step first:** create one test user in the Clerk development instance and put its email in `.env` as `E2E_CLERK_USER_EMAIL`. No password is stored anywhere.

**Steps**
1. Add `@clerk/testing` as a dev dependency; add the name `E2E_CLERK_USER_EMAIL` to `.env.example` with no value.
2. `auth.setup.ts`: Clerk's testing setup, then a sign-in of that user by email through `CLERK_SECRET_KEY`, saving the signed-in browser state for the specs.
3. `auth.spec.ts`, signed out: the home shows the planets and the switch plus one "Sign in" link; `/account` leads to the sign-in screen; `GET /api/me` without a session answers 401; the sign-in and sign-up screens render their components.
4. `auth.spec.ts`, signed in: the account panel shows an artist with a name and address; editing the bio and reloading keeps it; `/artist/<address>` shows that bio; a taken address shows "That address is taken."; "Sign-in and security" opens Clerk's profile; sign out returns to the home with the "Sign in" link. The spec restores the bio it changed.
5. Wire the config so these specs run in both projects when the keys and the test user are set, and skip with a printed reason, never a silent pass, when they are not. Against `E2E_BASE_URL` addresses that are not local, only the signed-out specs run.
6. Sign-up completion (email code) is not automated. ASSUMPTION.

**Acceptance criteria (Curious Visitor, Tinkerer, Aspiring Creator, Independent Interactive Artist)**
- A Curious Visitor's signed-out experience is proven unchanged by a test, at 375 and 1280 pixels.
- A Tinkerer's sign-in and sign-out are proven.
- An Aspiring Creator's account shows an artist page, and an Independent Interactive Artist's edit and its public result are proven, including the taken-address error.

**Pass test:** with a disposable database, the keys and the test user set, `npm run check && npm test && npm run test:e2e` pass in both projects with no skips; with the keys unset, the auth specs skip with a printed reason and the public specs still pass.

**Stop line:** stop once the pass test passes. No production-data sign-in, no sign-up automation, no extra browsers. Report any key or token value if one appears in output; do not paste it.

---

## Issue 19: Slice 2 review

- **Tool:** OpenCode Go
- **Model:** Claude Haiku 5.5
- **Mode:** read and report (CONFIRMED from the routing sheet, as stated by the owner). No edits in a review run.
- **Depends on:** 18
- **Creates or changes:** no files

**Steps**
1. Read the main branch against `AGENTS.md`, `docs/ARCHITECTURE.md` ("Slice 2 amendments"), `docs/DESIGN.md` (slice 2) and the acceptance criteria of Issues 13 to 18.
2. Check in particular: no key or token value anywhere in the repository, history or tests; public routes unchanged and keyless-safe; the 401 and 503 answers; the artist route never returning the Clerk user id; the lazy create being safe for two requests at once; migrations never editing an applied file; the boundary test covering the six rules; the signed-out universe unchanged except one link; `.env.example` holding names only.
3. Report each finding with its file, line, what goes wrong and for whom. Say what was not checked.

**Acceptance criteria (all four profiles)**
- The report states whether each of the Curious Visitor, Tinkerer, Aspiring Creator and Independent Interactive Artist can do what slice 2 promises them.
- Each finding is marked blocking or not blocking for that person or for their safety.

**Pass test:** a written report, returned to the owner, that answers every check in steps 1 and 2, and `git status` shows no changes.

**Stop line:** stop after one report. No edits, commits, pushes or merges. Fixes become new issues if the owner asks.

---

## Issue 20: Replit deploy

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/replit-deploy-slice2`
- **Depends on:** 19, with blocking findings settled
- **Creates:** none
- **Changes:** `docs/ARCHITECTURE.md` (the "Run and deploy on Replit" section and the "Keys and where they live" section only); `.replit` only if a verified need appears

**Owner steps first:** add `VITE_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` as Replit secrets; allow the Replit address in the Clerk application; publish or approve the publish. Key values stay in Replit secrets and are never pasted.

**Steps**
1. Verify each LIKELY or ASSUMPTION item in "Keys and where they live" and "Clerk design" in the real Replit app: whether the deployment build sees the publishable key at build time, whether the deployed server sees the secret key, whether migrations run on start in workspace and deployment, and whether the deployed address works with the development or production Clerk keys. Claim nothing from them before this check.
2. Run in the workspace, then deploy once, then redeploy once.
3. Run the signed-out smoke against the deployed address: `E2E_BASE_URL=<deployed address> npm run test:e2e`.
4. Do one signed-in walk by hand on the deployed address (sign in, open `/account`, edit the bio, see it on the artist page, sign out), by the owner or with the owner present.
5. Update only the two named sections with what was seen, changing grades only where verified. If the deployed address needs development keys until augmentrart.com is attached, state it there and report it for the owner's ruling.

**Acceptance criteria (all four profiles)**
- A Curious Visitor on the deployed address, on a phone and on a desktop, sees the universe unchanged plus the "Sign in" link, opens a planet, views the piece and reaches the artist.
- A Tinkerer, an Aspiring Creator and an Independent Interactive Artist can sign in on the deployed address, reach their account panel, edit their profile, and see it on their public artist page.
- A restart and a redeploy keep the same six public pieces, add no duplicate artist for a returning user, and record no migration twice.

**Pass test:** the smoke run and the signed-in walk both succeed on the deployed address, and again after one redeploy; the `schema_migrations` table lists `0001` and `0002` once each.

**Stop line:** stop once the pass test passes. No custom domain, no second host or database, no change to any key value outside Replit secrets. If Replit or Clerk behaves unlike the plan in a way these two sections cannot settle, stop and report.

---

## Later slices (scope lines only)

Planning for these starts after slice 2 is reviewed. Nothing here is an issue yet. CONFIRMED (owner allocation map, Dec 6, 2026).

- **Slice 3: workspace, publishing, admin panel and library starter templates.** A signed-in artist's workspace; publish as the draft, active, archived status change; an admin panel; starter templates for Three.js, A-Frame, SVG, p5.js and c2.js, all five proven to run in the piece frame on Dec 6, 2026 (proof branch `proof/library-pieces`).
- **Slice 4: uploads and the file-serving route.**
- **Slice 5: simple AI creation.** One plain prompt, one run, one piece out, using the target list in `AGENTS.md`.
- **Slice 6: blogging, feed and reactions.**
