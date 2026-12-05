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
