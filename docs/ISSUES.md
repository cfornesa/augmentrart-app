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

# AugmentrART issues, slice 3 (workspace, publishing, admin panel, library templates)

Build in the order shown, after slice 2 is complete on `main` (it is, at `a94951a`). Read `AGENTS.md`, `docs/ARCHITECTURE.md` (especially "Slice 3 amendments") and `docs/DESIGN.md` (especially the slice 3 section) first. This list is a plan. It is not a go to start any issue; each issue starts when the owner sends a prompt for it, and a planning answer is never an implementation go. The "Rules for every issue" of the slice 1 list above apply unchanged, with these additions for slice 3:

- Any issue that touches sign-in or identity names its **deployed-walk proof** and does not count the local `@clerk/testing` pass as proof of the hosted form. The walks run in Issue 40. CONFIRMED (owner ruling, lesson of slice 2).
- No issue hard-deletes live data. Deletes are `deleted_at` flags. Every write goes through one named function in a store file under `src/server/db/`.
- Keys and ids: slice 3 adds one name, `ADMIN_CLERK_USER_ID`. Its value lives only in `.env` locally and in Replit secrets when deployed. No report, comment, document or commit may quote it, a Clerk key or a token.
- Implementation tool, model and mode for every build issue: Codex, GPT Luna 6.1, Medium, as in slices 1 and 2. The review issue runs on OpenCode Go with Claude Haiku 5.5 in read-and-report mode.

Numbering: the numbers here are labels. Slice 3 issues are labelled 23 to 40 (GitHub issues 21 and 22 are closed and are not part of this list). GitHub issues are created in dependency order after the plan is approved; if a number shifts at creation, the created number governs and Muse records the mapping. CONFIRMED (owner ruling, Dec 11, 2026).

Grades: **CONFIRMED** (read in a named source), **LIKELY**, **ASSUMPTION**.

Scope: slice 3 is not the full application. It adds no upload (slice 4), no AI creation (slice 5), no fork feature, no blogging, feed or reactions (slice 6), no event log and no edges table. The domain move to augmentrart.com comes after slice 6.

## Order

| # | Issue | Depends on | Needs the owner during the work |
|---|---|---|---|
| 23 | Soft delete foundation | 22 (slice 2 complete) | no, if a disposable Postgres is available (ASSUMPTION) |
| 24 | Workspace server | 23 | partly: the Clerk keys for the real-Clerk check |
| 25 | Workspace screen | 24 | partly: the same keys |
| 26 | Account deletion | 23 | partly: a throwaway test account for the by-hand check |
| 27 | Editor server and version graph | 24 | partly: the Clerk keys |
| 28 | Editor screen | 27, 25 | partly: the Clerk keys |
| 29 | Publishing server | 27 | partly: the Clerk keys |
| 30 | Publishing screen | 29, 28 | partly: the Clerk keys |
| 31 | Admin server | 23, 29 | yes: the owner's own Clerk user id as `ADMIN_CLERK_USER_ID` |
| 32 | Admin screen | 31 | yes: the same |
| 33 | Directory consent | 26 | partly: the Clerk keys |
| 34 | Directory page | 33 | no |
| 35 | Artist photo with its own consent | 34 | partly: the Clerk keys |
| 36 | Library templates | 28 | no |
| 37 | e2e for slice 3 flows | 36, 35, 34, 32, 30 | yes: the existing test user |
| 38 | Profile styling | 35, 37 | partly: the Clerk keys |
| 39 | Slice 3 review | 38 | no |
| 40 | Replit deploy and deployed walk | 39 | yes |

Issues that need no key come as early as dependency allows. Issue 40 is last because only the owner can add a Replit secret and publish. Each migration file takes the next free number at merge; the numbers named below follow the order in this table.

---

## Issue 23: Soft delete foundation

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/soft-delete`
- **Depends on:** 22 (slice 2 complete)
- **Creates:** `src/server/db/migrations/0003_soft_delete.sql`
- **Changes:** `src/core/piece.ts`, `src/server/db/store.ts`, `tests/pieceDocument.test.ts`, `tests/store.test.ts`, `tests/migrate.test.ts` (only if it lists the recorded migrations)

**Steps**
1. Migration `0003`: add `deleted_at timestamptz` (null allowed, no default) to `pieces` and to `artists`.
2. In `src/core/piece.ts`, add optional `deletedAt` to `Piece` and to `Artist`, and make `isPublicPiece` false when either is set. Optional fields keep slice 1 callers and tests compiling.
3. In `src/server/db/store.ts`, add "piece not deleted and artist not deleted" to the one `PUBLIC_PIECE` query, to the count query for the list, and "artist not deleted" to the artist query. No other read changes and no new store function.
4. Tests: core cases for both flags; store cases against the disposable database: a soft-deleted piece leaves the list, the total, the piece read and the artist page; a soft-deleted artist removes the artist page and every one of their pieces; clearing `deleted_at` brings them back; seeds unchanged (six public pieces). The tests set `deleted_at` by direct SQL, since no route exists yet.

**Acceptance criteria (Curious Visitor, Independent Interactive Artist)**
- A Curious Visitor sees the same six public pieces after the change, and never sees a deleted piece or a piece of a deleted artist, on any public route.
- For an Independent Interactive Artist, a deleted piece or artist leaves every public view at once and returns, unchanged, when restored.
- Running `npm run db:setup` twice adds and changes nothing.

**Pass test:** with a disposable `DATABASE_URL`, `npm run db:setup && npm test && npm run check && npm run test:e2e` pass with no skipped database tests, and `schema_migrations` lists `0001`, `0002` and `0003` once each.

**Stop line:** stop once the pass test passes. No route, no screen, no delete button, no hard delete. If a slice 1 read does not go through the three queries named in step 3, stop and report; do not edit other files.

---

## Issue 24: Workspace server

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/workspace-server`
- **Depends on:** 23
- **Creates:** `src/core/pieceRules.ts`, `src/server/requireArtist.ts`, `src/server/db/ownerLookup.ts`, `src/server/db/workspaceStore.ts`, `src/server/features/workspace/routes.ts`, `tests/pieceRules.test.ts`, `tests/workspaceRoutes.test.ts`, `tests/workspaceStore.test.ts`
- **Changes:** `src/server/app.ts`, `src/server/index.ts`

**Owner step first, for the real-Clerk check only:** the owner's Clerk keys stay in `.env`. Never paste a value anywhere.

**Steps**
1. `pieceRules.ts`: plain functions for the title rule (trimmed, 1 to 80 characters, default "Untitled piece") and for making a piece slug from a title (lowercase letters, digits and hyphens, up to 40 characters, a number added until free). No imports from the server or web.
2. `ownerLookup.ts`: one query, artist id and deleted state by Clerk user id. `requireArtist.ts`: the shared guard in "Wiring that every signed-in feature shares" (401, 503, 404 `no_artist`, 410 `account_deleted`), built from the injected readers.
3. `workspaceStore.ts`: list the artist's own non-deleted pieces; create a draft with version 1 (empty code) and the pointer set, in one transaction, retrying the slug number on a unique violation; soft-delete the artist's own piece. All SQL stays here.
4. `routes.ts`: `GET` and `POST /api/workspace/pieces` and `DELETE /api/workspace/pieces/:slug` as in the ARCHITECTURE table. An unknown, deleted or someone else's piece answers 404 `not_found`.
5. Wire it: mount the router in `app.ts` and add `/api/workspace` to the pattern that guards `clerkMiddleware`; `index.ts` passes the store. The server still starts with no keys.
6. Tests: rule cases; route tests with fake readers (401, 503, no artist, deleted artist, list shows only own pieces, create answers a usable slug, delete of own piece, delete of another artist's piece answers 404, no answer holds a Clerk user id); store tests against the disposable database (two creates with the same title get different slugs, two creates at once both succeed, delete leaves the row and hides it from public reads).

**Acceptance criteria (Aspiring Creator, Independent Interactive Artist, Curious Visitor)**
- An Aspiring Creator's first create makes one draft with an address of its own.
- An Independent Interactive Artist can list and delete only their own pieces.
- A Curious Visitor's routes answer exactly as before, with or without keys, and a new draft never appears on any public route.

**Pass test:** `npm run check && npm test && npm run test:e2e` pass with a disposable database. With the owner's keys in `.env`, one header-only call (`Authorization: Bearer` from a signed-in test session) to `GET /api/workspace/pieces` answers 200; report status codes only.

**Stop line:** stop once the pass test passes. No screens, no editor or publish routes, no templates, no hard delete. If `requireArtist` cannot be built from the existing readers without editing identity files, stop and report.

---

## Issue 25: Workspace screen

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/workspace-web`
- **Depends on:** 24
- **Creates:** `src/web/features/workspace/WorkspacePage.tsx`, `src/web/features/workspace/workspaceApi.ts`
- **Changes:** `src/web/App.tsx`, `src/web/features/identity/AuthControls.tsx`, `src/web/styles.css`, `tests/e2e/auth.spec.ts` (only the assertions on the corner's exact link set)

**Steps**
1. Add the route `/workspace` inside the block that exists only when the Clerk key is set. A signed-out visitor is sent to `/sign-in`.
2. `WorkspacePage` as in `docs/DESIGN.md`: the three groups, row actions, **New piece** (a blank piece until Issue 36), the delete question, and the states for loading, failure, empty, no artist yet and deleted account. Row links go to `/workspace/piece/:slug` and `/workspace/piece/:slug/publish` by address; those screens arrive in later issues.
3. `workspaceApi.ts` sends the Clerk session token as `Authorization: Bearer`, as `identityApi.ts` does.
4. `AuthControls` gains a **Workspace** link when signed in. Styles go in `styles.css`.

**Acceptance criteria (Tinkerer, Aspiring Creator, Independent Interactive Artist, Curious Visitor)**
- A Tinkerer signs in and reaches **Workspace** from the corner in one click.
- An Aspiring Creator makes a first piece and sees it under Drafts with its state word.
- An Independent Interactive Artist deletes a piece after one question and it leaves the list.
- A Curious Visitor's signed-out screens look and work as before.
- With no Clerk key set the app shows no Workspace link and no workspace route.
- At 375 and 1280 pixels there is no sideways scrolling and every control is keyboard reachable and at least 44 pixels to tap.

**Pass test:** after `npm run check && npm test && npm run build && npm run test:e2e`, confirm each criterion in a browser at 375 and 1280 pixels against a disposable database, once with the keys and once with none. Deployed-walk proof: none for this issue beyond the Workspace link, which Issue 40 includes in its sign-in walk.

**Stop line:** stop once the pass test passes. No editor, no publish, no template chooser. If the corner assertion in `auth.spec.ts` fails for any reason other than the new link, stop and report.

---

## Issue 26: Account deletion

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/account-delete`
- **Depends on:** 23
- **Creates:** none
- **Changes:** `src/server/db/identityStore.ts`, `src/server/features/identity/routes.ts`, `src/web/features/identity/AccountPage.tsx`, `src/web/features/identity/identityApi.ts`, `src/web/styles.css`, `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`

**Owner step first, for the by-hand check only:** one throwaway account in the Clerk development instance. The e2e test user is never deleted.

**Steps**
1. `identityStore.ts`: the find function also tells whether the artist is deleted; add `softDeleteByClerkUserId` setting `deleted_at` where it is null. The row, its slug and its Clerk link stay.
2. `routes.ts`: `DELETE /api/me` answers 204. `GET` and `PATCH /api/me` answer 410 `{ "error": "account_deleted" }` for a deleted artist, and lazy creation never makes a second artist for that Clerk user.
3. `AccountPage`: a quiet "Delete my account" button at the bottom, one question as written in `docs/DESIGN.md`, and after deletion the plain message "Your account was deleted. Contact the admin to bring it back." with a sign-out link.
4. Tests: route cases (204, then 410 on `GET`, `PATCH` and a second `DELETE`; no new artist created on the next `GET`); store cases (the row remains, the slug stays reserved, public reads hide the artist and every piece of theirs; clearing `deleted_at` restores them).

**Acceptance criteria (Independent Interactive Artist, Curious Visitor)**
- An Independent Interactive Artist can delete their account; their artist page and all their pieces answer "We could not find that." at once, and signing in again does not create a second artist.
- A Curious Visitor never sees them in any list or page.

**Pass test:** `npm run check && npm test && npm run test:e2e` pass with a disposable database; then, by hand with the throwaway account, delete it and confirm both criteria at 375 and 1280 pixels. **Deployed-walk proof:** on the live site with a throwaway account, sign in on the hosted form, delete the account, confirm the artist page is gone; the admin restores it (Issue 40).

**Stop line:** stop once the pass test passes. No hard delete, no removal of the Clerk user, no restore screen (the admin panel restores), no data export.

---

## Issue 27: Editor server and version graph

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/editor-server`
- **Depends on:** 24
- **Creates:** `src/server/db/migrations/0004_version_graph.sql`, `src/core/versionRules.ts`, `src/server/db/editorStore.ts`, `src/server/features/editor/routes.ts`, `tests/versionRules.test.ts`, `tests/editorRoutes.test.ts`, `tests/editorStore.test.ts`
- **Changes:** `src/server/app.ts`, `src/server/index.ts`, `tests/migrate.test.ts` (only if it lists the recorded migrations)

**Steps**
1. Migration `0004`: add `parent_version_id integer` (null allowed, references `piece_versions(id)`) and `deleted_at timestamptz` to `piece_versions`. Seed versions keep a null parent.
2. `versionRules.ts`: plain functions for the code limits (each field up to 100,000 characters) and for choosing the undo target (the nearest not-deleted ancestor of the current version).
3. `editorStore.ts`: read a piece for its owner with its current version and the not-deleted versions list; rename; save (lock the piece row, check `baseVersionId` is the current version, insert the next number, parent = base, move the pointer, bump `updated_at`); undo; restore (new version copying an old one, parent = the current version); soft-delete a version (never the current one). No statement updates the code fields of an existing version.
4. `routes.ts`: the six editor routes in the ARCHITECTURE table, owner only, with `stale`, `nothing_to_undo`, `current_version`, 400 with the field, and 404 `not_found`.
5. `app.ts`: mount the router, add `/api/editor` to the `clerkMiddleware` pattern and raise the JSON body limit to 1 MB, with 413 `{ "error": "too_large" }` for a body over it. `index.ts` passes the store.
6. Tests: rule cases (limits, undo target skips a deleted ancestor); route cases with fake readers (every error answer; save makes version N+1 with the right parent; restore copies content; another artist's piece answers 404; no answer holds a Clerk user id); store cases against the disposable database (the old row is unchanged after a save, two saves at once get different numbers and one answers `stale`, a deleted version leaves the list but its children stay, a migration `0004` run on a database with the seeds leaves the six public pieces).

**Acceptance criteria (Aspiring Creator, Independent Interactive Artist, Curious Visitor)**
- An Aspiring Creator's save makes a new version and keeps the old one.
- An Independent Interactive Artist can undo, restore an earlier version as a new version, and remove a version that is not current; nothing already saved is ever changed.
- A Curious Visitor's public routes answer as before, and see a published piece change only when its pointer moves.

**Pass test:** `npm run check && npm test && npm run test:e2e` pass with a disposable database and no skipped database tests; with the owner's keys, one header-only call to `GET /api/editor/pieces/:slug` for the owner's own piece answers 200; status codes only.

**Stop line:** stop once the pass test passes. No screens, no AI fields, no publish route, no fork. If a save would need to edit an existing version row, stop and report.

---

## Issue 28: Editor screen

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/editor-web`
- **Depends on:** 27, 25
- **Creates:** `src/web/features/editor/EditorPage.tsx`, `src/web/features/editor/EditorPreview.tsx`, `src/web/features/editor/previewDocument.ts`, `src/web/features/editor/editorApi.ts`, `tests/editorParity.test.ts`
- **Changes:** `src/web/App.tsx`, `src/web/styles.css`

**Steps**
1. Add the route `/workspace/piece/:slug` inside the keyed block.
2. `previewDocument.ts`: one plain function from the editor's one state `{ htmlCode, cssCode, generatedCode }` and the title to `buildPieceDocument`. `EditorPreview` shows that string as `srcDoc` in a frame with `sandbox="allow-scripts"` only, accepts the piece-error message only from its own frame, and covers a failed frame with "This piece could not run." with **Undo** and **Try again**.
3. `EditorPage` as in `docs/DESIGN.md`: title, the piece, the prompt box and target picker (disabled except HTML, CSS and JS, with the one plain line), the three code tabs, Save, Undo, Earlier versions with Restore and Remove, the **Publish…** link, and the stale, too-large and leave-with-unsaved-changes states.
4. The preview refreshes a moment after typing stops. Save writes exactly the state shown.
5. `tests/editorParity.test.ts`: the preview document for a state equals `buildPieceDocument` of the same three fields, for an empty, a normal and a closing-tag-in-code case.

**Acceptance criteria (Tinkerer, Aspiring Creator, Independent Interactive Artist)**
- A Tinkerer changes the JS, sees the piece change within a moment, and can undo a break with one click.
- An Aspiring Creator saves and reloads the page and sees the same piece.
- An Independent Interactive Artist restores an earlier version and sees it as a new version in the list.
- Code and preview always show the same source: nothing on the screen changes the piece except the three fields.
- At 375 and 1280 pixels the layout matches `docs/DESIGN.md` with no sideways scrolling, 44-pixel targets and keyboard access.

**Pass test:** `npm run check && npm test && npm run build && npm run test:e2e`, then confirm each criterion in a browser at 375 and 1280 pixels with the keys, against a disposable database. For the broken case, save JS of `(`, see the plain error, press Undo, see the last good version.

**Stop line:** stop once the pass test passes. No AI, no diff or compare view, no autosave, no template chooser, no publish logic (the link only). The editor does not reuse `PieceFrame`.

---

## Issue 29: Publishing server

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/publishing-server`
- **Depends on:** 27
- **Creates:** `src/core/publishRules.ts`, `src/server/db/publishingStore.ts`, `src/server/features/publishing/routes.ts`, `tests/publishRules.test.ts`, `tests/publishingRoutes.test.ts`, `tests/publishingStore.test.ts`
- **Changes:** `src/server/app.ts`, `src/server/index.ts`

**Steps**
1. `publishRules.ts`: the allowed status moves (draft to active, active to draft, draft or active to archived, archived to draft), the rule that a publish needs a current version, and the description rule (0 to 1,000 characters, empty allowed).
2. `publishingStore.ts`: read a piece's state for its owner; change status (bumping `updated_at`) with an optional description, in one statement; change the description alone.
3. `routes.ts`: `GET`, `POST .../status` and `PATCH` as in the ARCHITECTURE table, owner only; 409 `not_allowed` for any other move; a description present means set it, absent means leave it as it is.
4. Mount in `app.ts`, add `/api/publishing` to the `clerkMiddleware` pattern; `index.ts` passes the store.
5. Tests: rule cases for every move and every refusal; route cases with fake readers; store cases against the disposable database: after a publish the piece is first in `GET /api/pieces`, readable at its piece and render addresses; after an unpublish or an archive both answer 404; a deleted piece answers 404 and cannot be published; another artist's piece answers 404.

**Acceptance criteria (Aspiring Creator, Independent Interactive Artist, Curious Visitor)**
- An Aspiring Creator publishes a draft and it is public at once.
- An Independent Interactive Artist publishes with a description, or without one, and the description is stored only if given.
- A Curious Visitor sees only active, not-deleted pieces of not-deleted artists, on every public route.

**Pass test:** `npm run check && npm test && npm run test:e2e` pass with a disposable database and no skipped database tests; with the owner's keys, one header-only `GET /api/publishing/pieces/:slug` answers 200; status codes only.

**Stop line:** stop once the pass test passes. No screens, no admin takedown, no scheduled publish, no separate published pointer. If publishing would need a column, stop and report.

---

## Issue 30: Publishing screen

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/publishing-web`
- **Depends on:** 29, 28
- **Creates:** `src/web/features/publishing/PublishPage.tsx`, `src/web/features/publishing/publishingApi.ts`
- **Changes:** `src/web/App.tsx`, `src/web/styles.css`

**Steps**
1. Add the route `/workspace/piece/:slug/publish` inside the keyed block.
2. `PublishPage` as in `docs/DESIGN.md`: the state word, the description box prefilled with the current description, **Publish with this description** and **Publish without a description** side by side for a draft, and the moves for the other states in plain words. The skip choice is always visible; the description is never required.
3. After a move, the plain confirmation line and a link to the public address or the universe.

**Acceptance criteria (Aspiring Creator, Independent Interactive Artist, Curious Visitor)**
- An Aspiring Creator publishes a first piece and finds it in the universe under their name.
- An Independent Interactive Artist is asked for a description in their own words at publish, can skip it in one click, and can unpublish to get back to drafts with nothing lost.
- A Curious Visitor sees the published piece with the title and the description it was published with, and nothing from drafts.
- At 375 and 1280 pixels the layout matches `docs/DESIGN.md`, with no sideways scrolling, 44-pixel targets and keyboard access.

**Pass test:** `npm run check && npm test && npm run build && npm run test:e2e`, then confirm each criterion in a browser at 375 and 1280 pixels with the keys, against a disposable database: publish with a description, unpublish, publish without one, put away, move to drafts.

**Stop line:** stop once the pass test passes. No scheduling, no sharing buttons, no editing of code on this page.

---

## Issue 31: Admin server

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/admin-server`
- **Depends on:** 23, 29
- **Creates:** `src/server/db/adminStore.ts`, `src/server/features/admin/routes.ts`, `tests/adminRoutes.test.ts`, `tests/adminStore.test.ts`
- **Changes:** `src/server/app.ts`, `src/server/index.ts`, `.env.example`

**Owner step first:** put your own Clerk user id in `.env` as `ADMIN_CLERK_USER_ID`. Never paste the value into chat, a document or a commit.

**Steps**
1. `.env.example` gains the name `ADMIN_CLERK_USER_ID` with no value.
2. `adminStore.ts`: list all artists and all pieces with the fields in the ARCHITECTURE admin section (never a Clerk id or email); set or clear `deleted_at` on a piece; set or clear `deleted_at` on an artist. No other write.
3. `routes.ts`: the guard (name unset 503 `admin_not_configured`; no session 401; any other user 403 `forbidden`) and the five routes in the ARCHITECTURE table. `index.ts` passes the name as read from the environment.
4. Mount in `app.ts` and add `/api/admin` to the `clerkMiddleware` pattern.
5. Tests: guard cases; route cases with fake readers; answers hold no `clerk` text and no email; no route edits code, status, bio or consent (those calls answer 404); store cases against the disposable database: delete and restore of a piece and of an artist have the public effects of Issue 23, row counts never fall, a piece of a deleted artist shows as hidden with its artist.

**Acceptance criteria (Independent Interactive Artist, Curious Visitor, the owner as sole admin)**
- The owner, signed in as the admin, lists every artist and piece and can delete and restore either.
- An Independent Interactive Artist's piece or page that the admin deleted leaves every public view and their workspace at once, and publishing cannot bring it back.
- A Curious Visitor never sees deleted rows. Any other signed-in person is refused.

**Pass test:** `npm run check && npm test && npm run test:e2e` pass with a disposable database. With the owner's keys and `ADMIN_CLERK_USER_ID` set, one header-only call to `GET /api/admin/me` with the owner's session answers 200, and with the e2e test user's session answers 403; status codes only. **Deployed-walk proof:** the owner signs in on the hosted form on the live site and opens the admin lists (Issue 40).

**Stop line:** stop once the pass test passes. No screen, no hard delete, no editing of any piece or bio, no second admin, no event log.

---

## Issue 32: Admin screen

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/admin-web`
- **Depends on:** 31
- **Creates:** `src/web/features/admin/AdminPage.tsx`, `src/web/features/admin/adminApi.ts`
- **Changes:** `src/web/App.tsx`, `src/web/styles.css`

**Steps**
1. Add the route `/admin` inside the keyed block, with no link anywhere.
2. `AdminPage` asks `GET /api/admin/me` first; for anyone who is not the admin, or signed out, it shows "We could not find that." with a link home. For the admin: the two lists, a filter box on each, and one Delete or Restore button per row with one question, as in `docs/DESIGN.md`.
3. The row updates from the answer; no second read.

**Acceptance criteria (Curious Visitor, Independent Interactive Artist, the owner as sole admin)**
- A Curious Visitor or any non-admin who opens `/admin` sees "We could not find that." and nothing else.
- The owner deletes and restores a piece and an artist from the panel and sees the change on the public site.
- At 375 and 1280 pixels the layout matches `docs/DESIGN.md`, with no sideways scrolling, 44-pixel targets and keyboard access.

**Pass test:** `npm run check && npm test && npm run build && npm run test:e2e`, then confirm each criterion in a browser at 375 and 1280 pixels, once as the admin and once as the e2e test user.

**Stop line:** stop once the pass test passes. No code viewer, no bulk actions, no counters or charts, no hard delete.

---

## Issue 33: Directory consent

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/directory-consent`
- **Depends on:** 26
- **Creates:** `src/server/db/migrations/0005_directory_consent.sql`
- **Changes:** `src/core/artistProfile.ts`, `src/server/db/identityStore.ts`, `src/server/features/identity/routes.ts`, `src/web/features/identity/AccountPage.tsx`, `src/web/features/identity/identityApi.ts`, `src/web/styles.css`, `tests/artistProfile.test.ts`, `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`

**Steps**
1. Migration `0005`: `artists.directory_listed boolean not null default false`. Every existing artist, seeds included, starts as not listed.
2. `artistProfile.ts`: a plain check that `directoryListed`, when present, is a boolean; the invalid-field answer may now name `directoryListed`.
3. Identity store and routes: `GET /api/me` returns `directoryListed`; `PATCH /api/me` accepts it, and a request without it leaves it as it is.
4. `AccountPage`: the **Your page** group with the toggle **Show me in the artist directory**, off by default, and the help line exactly as in `docs/DESIGN.md`. It saves with the existing Save button.
5. Tests: rule cases; route cases (default false, set true, set false, absent leaves it, wrong type answers 400); store cases (seeds unlisted, update persists).

**Acceptance criteria (Independent Interactive Artist, Aspiring Creator, Curious Visitor)**
- An Aspiring Creator's first visit shows the toggle off; nobody is listed unless they turn it on.
- An Independent Interactive Artist turns it on, sees "Saved", reloads and finds it on; turns it off and finds it off.
- A Curious Visitor sees no change anywhere yet (the page that lists artists arrives in Issue 34).
- Both widths: no sideways scrolling, 44-pixel targets, keyboard access.

**Pass test:** `npm run check && npm test && npm run build && npm run test:e2e`, then confirm each criterion in a browser at 375 and 1280 pixels with the keys. **Deployed-walk proof:** on the live site, sign in on the hosted form, turn the toggle on and off, and see it persist (Issue 40).

**Stop line:** stop once the pass test passes. No directory page, no photo, no other consent field. The default stays no.

---

## Issue 34: Directory page

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/directory`
- **Depends on:** 33
- **Creates:** `src/server/db/directoryStore.ts`, `src/server/features/directory/routes.ts`, `src/web/features/directory/DirectoryPage.tsx`, `src/web/features/directory/directoryApi.ts`, `tests/directoryRoutes.test.ts`, `tests/directoryStore.test.ts`
- **Changes:** `src/server/app.ts`, `src/server/index.ts`, `src/web/App.tsx`, `src/web/styles.css`, `tests/e2e/public.spec.ts`, `tests/e2e/auth.spec.ts` (only the assertions on the corner's exact link set)

**Steps**
1. `directoryStore.ts`: list artists with `directory_listed` true and `deleted_at` null, by name, up to 200: slug, name, bio only.
2. `GET /api/directory`, public, no Clerk middleware, `Cache-Control: no-store`. It answers `{ "artists": [...] }` and never holds a Clerk id or email.
3. `DirectoryPage` at `/artists` as in `docs/DESIGN.md`, with its empty line. `App.tsx` adds the route outside the keyed block and an **Artists** link in the corner, shown with or without keys.
4. Tests: default list is empty with the seeds; a listed artist appears; withdrawing consent removes them on the next call; a deleted artist is never listed whatever the toggle; the answer holds no Clerk id; the public pieces routes are unchanged.

**Acceptance criteria (Curious Visitor, Independent Interactive Artist)**
- A Curious Visitor opens **Artists**, sees only artists who chose to be listed, and opens an artist page from a card. The universe and grid look as before apart from the corner link.
- An Independent Interactive Artist who turns the toggle off leaves the page at once; no one is listed by default.
- With no Clerk key set the page and link still work.
- Both widths: no sideways scrolling, 44-pixel targets, keyboard access.

**Pass test:** `npm run check && npm test && npm run build && npm run test:e2e` pass; confirm in a browser at 375 and 1280 pixels the empty state with the seeds, then a listed artist, then the artist withdrawn.

**Stop line:** stop once the pass test passes. No photo, no search, no paging, no sorting choices.

---

## Issue 35: Artist photo with its own consent

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/artist-photo`
- **Depends on:** 34
- **Creates:** `src/server/db/migrations/0006_artist_photo.sql`
- **Changes:** `src/server/db/identityStore.ts`, `src/server/features/identity/routes.ts`, `src/server/index.ts`, `src/server/db/store.ts`, `src/server/db/directoryStore.ts`, `src/web/api.ts`, `src/web/screens/ArtistPage.tsx`, `src/web/features/identity/AccountPage.tsx`, `src/web/features/identity/identityApi.ts`, `src/web/features/directory/DirectoryPage.tsx`, `src/web/styles.css`, `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`, `tests/directoryStore.test.ts`, `tests/routes.test.ts`, `tests/store.test.ts`

**Owner step first, for the real-Clerk check only:** the Clerk keys are in `.env`; the owner's test account has a profile photo set in Clerk's own profile screen.

**Steps**
1. Migration `0006`: `artists.photo_url text` (null allowed) and `artists.photo_public boolean not null default false`.
2. The Clerk profile reader also returns the image address and whether an image exists (checked against the real Clerk user object first; if it does not give them, stop and report). `GET /api/me` stores the address when an image exists and it differs from the stored one, and clears it when none exists.
3. `GET /api/me` returns `photoUrl` (to its owner only) and `photoPublic`; `PATCH /api/me` accepts `photoPublic` and leaves it as it is when absent.
4. Public reads: the artist route returns `photoUrl` only when `photo_public` is true, and the directory returns it only for a listed artist with `photo_public` true. Nothing else reads `photo_url`.
5. `AccountPage`: the toggle **Show my profile photo on my artist page**, default off, separate from the directory toggle, with its help line as in `docs/DESIGN.md`, and the owner's own photo shown beside it. `ArtistPage` and `DirectoryPage` show the photo only when the answer has one; no placeholder.
6. Tests: route and store cases for every combination (no photo, photo and off, photo and on); the artist route and directory never return the address when off; turning off removes it from both at once.

**Acceptance criteria (Independent Interactive Artist, Aspiring Creator, Curious Visitor)**
- A person who signed in with a provider photo has no photo shown to anyone until they turn the photo toggle on.
- An Independent Interactive Artist turns it on and the photo appears on their artist page, and on the Artists page if they are also listed; off removes it from both at once.
- A Curious Visitor sees a photo only where the artist chose it, and never an address for a photo that is off.
- No upload exists. Both widths: no sideways scrolling, 44-pixel targets, keyboard access.

**Pass test:** `npm run check && npm test && npm run build && npm run test:e2e`, then confirm each criterion in a browser at 375 and 1280 pixels with the keys. **Deployed-walk proof:** on the live site, sign in on the hosted form, confirm the photo is off by default, turn it on and see it on the artist page, turn it off and see it gone (Issue 40).

**Stop line:** stop once the pass test passes. No upload, no cropping, no second photo field, no photo in any other view. The default stays off.

---

## Issue 36: Library templates

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/library-templates`
- **Depends on:** 28
- **Creates:** `src/core/templates/index.ts`, `src/core/templates/threejs.ts`, `src/core/templates/aframe.ts`, `src/core/templates/svg.ts`, `src/core/templates/p5.ts`, `src/core/templates/c2.ts`, `src/server/db/migrations/0007_piece_library.sql`, `tests/templates.test.ts`
- **Changes:** `src/server/db/workspaceStore.ts`, `src/server/features/workspace/routes.ts`, `src/web/features/workspace/WorkspacePage.tsx`, `src/web/features/workspace/workspaceApi.ts`, `src/web/styles.css`, `tests/workspaceRoutes.test.ts`, `tests/workspaceStore.test.ts`

**Steps**
1. Read branch `proof/library-pieces` at `1fc4edb4` (fetch it read-only; do not merge it). For each of Three.js, A-Frame, SVG, p5.js and c2.js, copy the proven piece code and its exact pinned version unchanged into one template file: `id`, plain `label`, `library`, `version`, and the three code fields. If the branch shows a way of loading a library that differs from "a pinned script address", follow the branch and report it.
2. `index.ts`: the list of the five plus a **Blank** starter. Core only; no web or server imports.
3. Migration `0007`: `pieces.library text` (null allowed). Set once at creation to the template's library id, null for Blank and every earlier piece.
4. `workspaceStore.ts` and `routes.ts`: `POST /api/workspace/pieces` accepts `templateId`; an unknown id answers 400 `{ "error": "invalid", "field": "templateId" }`; the draft's version 1 holds the template's code. The template data is copied, so a later template change never touches an existing piece.
5. `WorkspacePage`: **New piece** opens the chooser from `docs/DESIGN.md`; choosing one makes the draft and opens the editor.
6. Tests: every template has an exact version (digits and dots only, never a range or `latest`) and builds a page with `buildPieceDocument`; create from each template stores that code and library id; Blank stores null.

**Acceptance criteria (Tinkerer, Aspiring Creator)**
- A Tinkerer picks a library and sees the piece running in the editor at once, then changes a value and sees the change.
- An Aspiring Creator can start from any of the six choices and publish the result.
- One test piece per library (Three.js, A-Frame, SVG, p5.js, c2.js) runs in the sandboxed frame with no piece error, in the editor and, once published, on its public piece page, at 375 and 1280 pixels.

**Pass test:** `npm run check && npm test && npm run build`, then in a browser with the keys create one test piece from each of the five templates and confirm it runs in the editor and on its public page at both widths, with no error line and no sideways scrolling; report one result per library.

**Stop line:** stop once the pass test passes. No library beyond the five, no library switcher inside a piece, no integrity hashes unless the owner rules them in, no change to `buildPieceDocument`. If a proven piece needs a change to run in the editor frame, stop and report.

---

## Issue 37: e2e for slice 3 flows

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `test/e2e-slice3`
- **Depends on:** 36, 35, 34, 32, 30
- **Creates:** `tests/e2e/workspace.spec.ts`, `tests/e2e/editor.spec.ts`, `tests/e2e/publishing.spec.ts`, `tests/e2e/admin.spec.ts`, `tests/e2e/directory.spec.ts`, `tests/e2e/templates.spec.ts`
- **Changes:** `playwright.config.ts`

**Owner step first:** none new. The slice 2 test user in the development Clerk instance is used. To run the admin flows the owner may set `ADMIN_CLERK_USER_ID` to that test user's id in `.env` for the run; the specs do not require it.

**Steps**
1. Signed in, every spec in both projects, each soft-deleting what it created: `workspace` (create, list under Drafts, delete); `editor` (type code and see the preview change, save, reload and see the same page, a broken script shows the plain error and Undo restores, restore makes a new version, a stale save from a second page is refused); `publishing` (the description prompt shows both choices, publish with a description appears in the universe and grid and artist page, unpublish hides it, publish with the skip shows no description, archive and move to drafts); `directory` (default unlisted, toggle on lists the artist, off removes them; photo toggle default off, public only when on, off removes it); `templates` (one test piece per library runs in the editor and, published, on its public page).
2. `admin`: signed out and non-admin checks always run (401, 403, and `/admin` shows "We could not find that."); the admin flows (list, delete and restore a piece and an artist) run only if `GET /api/admin/me` answers 200 for the test user, and otherwise skip with the reason printed.
3. Skip rules as in slice 2: signed-in specs skip with a printed reason, never silently, when the keys or the test user are missing, and never run against a non-local `E2E_BASE_URL`. A template spec needs the network for the library address and says so when it fails.
4. `playwright.config.ts`: include the new specs in the signed-in projects; no other change.
5. A public smoke addition in the existing signed-out project: the **Artists** page opens and the corner shows the Artists link at both widths.

**Acceptance criteria (Curious Visitor, Tinkerer, Aspiring Creator, Independent Interactive Artist)**
- Each profile's slice 3 walk is proven in a real browser at 375 and 1280 pixels: the Curious Visitor sees only published pieces and the Artists page; the Tinkerer starts from a template; the Aspiring Creator publishes a first piece; the Independent Interactive Artist versions, describes, lists and unlists.
- The signed-out experience is proven unchanged apart from the corner links.

**Pass test:** with a disposable database, the keys and the test user set, `npm run check && npm test && npm run test:e2e` pass in both projects with no skips (the admin flows count as skipped only if the owner did not set `ADMIN_CLERK_USER_ID`, and the run says so); with the keys unset, the signed-in specs skip with a printed reason and the public specs still pass.

**Stop line:** stop once the pass test passes. No production-data sign-in, no sign-up automation, no extra browsers, no CI setup. Report any key, id or token value if one appears in output; do not paste it. Hosted sign-in is not proven here (standing rule); Issue 40 proves it.

---

## Issue 38: Profile styling

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/profile-accent`
- **Depends on:** 35, 37
- **Creates:** `src/server/db/migrations/0008_artist_accent.sql`, `src/core/artistAccent.ts`, `tests/artistAccent.test.ts`, `tests/e2e/accent.spec.ts`
- **Changes:** `src/server/db/identityStore.ts`, `src/server/features/identity/routes.ts`, `src/server/db/store.ts`, `src/web/api.ts`, `src/web/screens/ArtistPage.tsx`, `src/web/features/identity/AccountPage.tsx`, `src/web/features/identity/identityApi.ts`, `src/web/styles.css`, `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`, `tests/routes.test.ts`

This issue stands alone: the owner ruled it in on Dec 11, 2026 (CONFIRMED), no other issue depends on it except the slice 3 review, and it can be built or dropped without touching any other issue's files beyond those it names.

**Steps**
1. Migration `0008`: `artists.accent text` (null allowed; null means the default accent).
2. `artistAccent.ts`: the fixed list of six accents (an id and a plain name each) and a check that an id is on the list. Each accent must keep text readable on the dark ground (contrast at least 4.5 to 1), checked and recorded in the test. Free-form CSS is out of scope.
3. `GET` and `PATCH /api/me` carry `accent`; an id not on the list answers 400 `{ "error": "invalid", "field": "accent" }`; the artist route returns `accent` when set.
4. `AccountPage`: the accent choice in **Your page**, six named swatches as radio buttons plus **Default**. `ArtistPage` applies the accent as a CSS variable on that page only.
5. Tests: list and check cases; route and store cases; `accent.spec.ts` (choose an accent, see it on the artist page, choose Default and see the standard look, at both widths; same skip rules as slice 2).

**Acceptance criteria (Independent Interactive Artist, Curious Visitor)**
- An Independent Interactive Artist picks an accent, sees "Saved", and finds it on their artist page; Default returns the standard look.
- A Curious Visitor sees the chosen accent on that artist's page only; the universe, grid and every other page are unchanged.
- Both widths: no sideways scrolling, 44-pixel targets, keyboard access.

**Pass test:** `npm run check && npm test && npm run build && npm run test:e2e` pass with a disposable database, the keys and the test user. **Deployed-walk proof:** on the live site, sign in on the hosted form, choose an accent and see it on the artist page, then choose Default (Issue 40).

**Stop line:** stop once the pass test passes. No free-form CSS, no custom colour field, no theme for the universe, no per-piece styling.

---

## Issue 39: Slice 3 review

- **Tool:** OpenCode Go
- **Model:** Claude Haiku 5.5
- **Mode:** read and report (CONFIRMED from the routing sheet, as stated by the owner). No edits in a review run.
- **Depends on:** 38
- **Creates or changes:** no files

**Steps**
1. Read the main branch against `AGENTS.md`, `docs/ARCHITECTURE.md` ("Slice 3 amendments"), `docs/DESIGN.md` (slice 3) and the acceptance criteria of Issues 23 to 38.
2. Check in particular: no key, token or Clerk id value anywhere in the repository, history or tests; `ADMIN_CLERK_USER_ID` held as a name only; public routes unchanged and keyless-safe, and deleted pieces and artists excluded from every public route, including the directory and render; no hard delete anywhere (every `DELETE FROM` accounted for); no statement that updates the code fields of an existing version; the admin guard (503, 401, 403) and no admin answer holding a Clerk id or email; the directory and photo defaults both no, both read live, and consent withdrawal effective on the next read; `photo_url` never returned by a public route when the photo is off; the editor's one state and `buildPieceDocument` parity; the editor frame `sandbox="allow-scripts"` only; migrations `0003` to `0008` never editing an applied file; the boundary test passing with the new feature folders; template versions exact; the e2e skip rules honest (a printed reason, never a silent pass, and no signed-in run against a deployed address).
3. Report on the named risk "piece network access": pieces can make network requests from the frame and slice 3 lets any signed-in artist publish code; say what you see, and do not propose a gate without a named harm. The owner rules.
4. Report each finding with its file, line, what goes wrong and for whom. Say what was not checked.

**Acceptance criteria (all four profiles)**
- The report states whether each of the Curious Visitor, Tinkerer, Aspiring Creator and Independent Interactive Artist can do what slice 3 promises them.
- Each finding is marked blocking or not blocking for that person or for their safety.

**Pass test:** a written report, returned to the owner, that answers every check in steps 1 to 3, and `git status` shows no changes.

**Stop line:** stop after one report. No edits, commits, pushes or merges. Fixes become new issues if the owner asks.

---

## Issue 40: Replit deploy and deployed walk

- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/replit-deploy-slice3`
- **Depends on:** 39, with blocking findings settled
- **Creates:** none
- **Changes:** `docs/ARCHITECTURE.md` (the "Run and deploy on Replit" section and the "Keys and where they live" section only); `.replit` only if a verified need appears

**Owner steps first:** add `ADMIN_CLERK_USER_ID` as a Replit secret (your own Clerk user id; never paste the value); publish or approve the publish. A second, throwaway sign-in account is needed for the account-deletion step.

**Steps**
1. Verify in the real Replit app, claiming nothing before: migrations `0003` to `0008` run on start in the workspace and again in the deployment; the deployment sees `ADMIN_CLERK_USER_ID` as a secret; the live address still runs the development-instance keys, as recorded for slice 2.
2. Run in the workspace, deploy once, redeploy once.
3. Signed-out smoke on the deployed address: `E2E_BASE_URL=<deployed address> npm run test:e2e`.
4. Deployed walk, by the owner or with the owner present, on the hosted sign-in form (the proof for hosted auth, per the standing rule): sign in; open Workspace; make a piece from a library template; edit and save; undo once; publish with a description, and once publish without one; see it in the universe; unpublish; turn the directory toggle on and see the artist on the Artists page, then off and see them gone; with the photo toggle off confirm no photo shows, then on and see it, then off; choose an accent and see it on the artist page, then Default; open `/admin` as the owner and delete and restore one test piece; with the throwaway account, delete the account and confirm its page is gone, then restore it from `/admin`.
5. Update only the two named sections with what was seen, changing grades only where verified; record each issue's deployed-walk result (26, 31, 33, 35, 38).

**Acceptance criteria (all four profiles)**
- A Curious Visitor on the deployed address, on a phone and on a desktop, sees the universe, opens a planet, opens the Artists page and an artist page, and sees only published pieces and only artists who chose to be listed.
- A Tinkerer, an Aspiring Creator and an Independent Interactive Artist can do their slice 3 walk on the deployed address.
- A restart and a redeploy keep the same six public pieces, add no duplicate artist for a returning user, and record no migration twice.

**Pass test:** the smoke run and the deployed walk both succeed on the deployed address, and again after one redeploy; the `schema_migrations` table lists `0001` to `0008` once each.

**Stop line:** stop once the pass test passes. No custom domain, no second host or database, no change to any key value outside Replit secrets. If Replit or Clerk behaves unlike the plan in a way these two sections cannot settle, stop and report.

---

# Later slices (scope lines only)

Planning for slices 4 to 6 starts after slice 3 is reviewed. Nothing here is an issue yet. CONFIRMED (owner allocation map, Dec 6, 2026; graph rulings, Dec 11, 2026).

- **Slice 3: workspace, publishing, admin panel and library starter templates.** Planned above as Issues 23 to 40, with the opt-in artist directory, the opt-in profile photo, and fixed-list profile styling ruled in on Dec 11, 2026.
- **Slice 4: uploads and the file-serving route.** Full uploads of a user's own files; the profile photo stays read from Clerk until then.
- **Slice 5: simple AI creation.** One plain prompt, one run, one piece out, using the target list in `AGENTS.md`. Every AI edit writes through the editor's one state as code text and saves a new version (see "Editor and visual/code parity" in `docs/ARCHITECTURE.md`).
- **Slice 6: blogging, feed and reactions.** The event log is ideal from here; the derived edges table is added when forks need fast reads or reactions arrive. A fork feature, with its honest "source deleted" state, is planned with it or before it as the owner rules.
- **After slice 6:** the move to augmentrart.com.
