# AugmentrART issues, slice 1 (gallery)

Build in the order shown. Read `AGENTS.md`, `docs/ARCHITECTURE.md` and `docs/DESIGN.md` first. This list is a plan. It is not a go to start any issue; each issue starts when the owner sends a prompt for it.

Grades: **CONFIRMED** (read in a named source), **LIKELY**, **ASSUMPTION**.

## Rules for every issue

- One issue, one service. The prompt states the tool, exact model and mode at the top, as written on the issue. CONFIRMED (`CLAUDE.md`).
- Touch only the files the issue lists.
- Work on the branch the issue names. A build issue ends with: commit, push the branch, verify the remote tip with `git ls-remote`, report all three. CONFIRMED (`CLAUDE.md`).
- Merges happen in Codex after owner sign-off. Antigravity and OpenCode Go never merge. CONFIRMED (`CLAUDE.md`).
- Each issue starts from a main branch that holds the issues it depends on.
- Each issue has one pass test and one stop line, held in its build prompt (the stop line in part 1, the pass test in part 5). When the pass test passes, stop. When the stop line is reached, stop and report; do not widen the work.
- Delete nothing until all checks for the issue have passed.
- `docs/ISSUES.md` has three levels. **Slice** is the outer grouping. **Issue** sits inside its slice and keeps its number, title, status line and depends-on line. **Prompt** sits inside its issue: one sub-entry for each prompt that served the issue, of the kinds planning, build, merge, review, deploy, continuation, proof and documentation. A prompt sub-entry's header gives its kind, tool, model, mode and branch where one exists. Every prompt sub-entry carries five parts in this order: (1) Deliverables (what that prompt handed over), (2) Functionalities (what a user or the system can do because of it, in plain words), (3) Data structures and algorithms (the tables, fields, structures and rules it touched), (4) Testing (the tests it owned or ran, the cases that matter, and the proof it produced), (5) Criteria and pass test (the acceptance lines and their result for closed work, or their planned form for open work). Merge prompts carry the same five parts in short form: the deliverable is the verified merge, and the testing is the Step 0 checks, the diff file list and the remote tip check. An issue's acceptance criteria sit in its build prompt's part 5. CONFIRMED (owner rule, Dec 11, 2026; this replaces the four-part issue framing of the same date).
- The prompt inventory comes from the owner's starter archive and memory, because the repo does not record every prompt. Where the repo cannot show a prompt's own detail, that prompt's header carries `Grade: LIKELY`, and its facts are written from the archive entry. Where the archive and the repo disagree on a code fact, the repo governs. Prompts of open issues are in planned form and carry `ASSUMPTION` where they are not yet written or run.
- Each issue's work updates the relevant markdown as part of its close-out: the issue's own entry in `docs/ISSUES.md` gains its status, and the prompt sub-entries that served it gain their result and any framing correction the built result needs, and `docs/ARCHITECTURE.md` or `docs/DESIGN.md` are amended in the same pass when the work changes what they state. A merge is not complete until the documents match the built result. CONFIRMED (owner rule, Dec 11, 2026).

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
| 12 | Slice 1 review fixes | 10 | no |

Issues that run without the owner come first. Issue 11 is last because only the owner can create the Replit app and database. Issue 12 (the review fixes) is recorded here from the merge history; in time its merge came before Issue 11's.

---

## Planning set (slice 1)

Prompts that made and merged the slice 1 plan. They are not issues; they carry the same five parts.

### Prompt S1.1: planning prompt (slice 1)

- **Kind:** planning
- **Tool:** Claude Code
- **Model:** not recorded in the repo
- **Mode:** planning
- **Branch:** `docs/slice-1-planning`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The slice 1 plan as documents: `AGENTS.md`, `CLAUDE.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md` and the slice 1 list in `docs/ISSUES.md`.

**2. Functionalities**
Agents and the owner can start each issue from a stated plan with a pass test and a stop line.

**3. Data structures and algorithms**
The data model (artists, pieces, piece versions), the read routes and the piece document rule, as plans.

**4. Testing**
Documents have no code tests. Proof is the owner's read and sign-off, and the grades (CONFIRMED, LIKELY, ASSUMPTION) set at each load-bearing claim.

**5. Criteria and pass test**
- Every issue states tool, model, mode, pass test and stop line.

**Pass test:** the owner signs the plan off. **Result:** signed off; merged below.

### Prompt S1.2: approval-amendments note

- **Kind:** planning
- **Tool:** Claude Code
- **Model:** not recorded in the repo
- **Mode:** planning
- **Branch:** `docs/slice-1-planning`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The amendments the owner asked for when approving the plan, folded into the same documents.

**2. Functionalities**
The plan matches the owner's approval.

**3. Data structures and algorithms**
Whatever the amendments touched in the documents (none beyond the plan's own).

**4. Testing**
Documents have no code tests. Proof is the owner's read and sign-off, and the grades (CONFIRMED, LIKELY, ASSUMPTION) set at each load-bearing claim.

**5. Criteria and pass test**
- The amendments appear in the documents.

**Pass test:** the owner reads them and signs off. **Result:** signed off.

### Prompt S1.3: plan-cleanup note

- **Kind:** planning
- **Tool:** Claude Code
- **Model:** not recorded in the repo
- **Mode:** planning
- **Branch:** `docs/slice-1-planning`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
A cleanup pass over the plan documents before the merge.

**2. Functionalities**
The plan reads cleanly for the build runners.

**3. Data structures and algorithms**
None.

**4. Testing**
Documents have no code tests. Proof is the owner's read and sign-off, and the grades (CONFIRMED, LIKELY, ASSUMPTION) set at each load-bearing claim.

**5. Criteria and pass test**
- No contradictions left between the five documents.

**Pass test:** the owner signs off. **Result:** signed off.

### Prompt S1.4: merge of the planning documents

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** docs/slice-1-planning
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `docs/slice-1-planning` into `main` (merge commit `53960ec`), carrying the slice 1 planning documents.

**2. Functionalities**
Agents and the owner work from the merged plan. No user-facing behaviour.

**3. Data structures and algorithms**
None. Documents only.

**4. Testing**
Step 0 checks: origin and tips as named. Diff file list: `AGENTS.md`, `CLAUDE.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, `docs/ISSUES.md` (the files the merge commit shows). Remote tip checked with `git ls-remote`.

**5. Criteria and pass test**
- The diff holds only the named documents.
- The remote tip matches the local tip.

**Pass test:** both lines hold. **Result:** merged.

---

## Issue 1: Optional static universe proof

- **Depends on:** nothing. Nothing depends on this issue; it may be skipped.
- **Creates:** `prototypes/universe-proof.html`
- **Status:** Closed (GitHub, Dec 5, 2026). Optional proof; no `prototypes/` folder exists at the pinned main, so no file from it is part of the app.

Prompts for this issue, in order: 1.1: proof build; 1.2: continuation: on the new main tip.

### Prompt 1.1: proof build

- **Kind:** proof
- **Tool:** Antigravity
- **Model:** Gemini 4 Neon
- **Mode:** Orchestrator
- **Branch:** `proof/universe-static`

**1. Deliverables**
- One self-contained HTML file, `prototypes/universe-proof.html`, as planned.
- Built result: the pinned main holds no `prototypes/` folder. The proof was optional, nothing depends on it, and the app does not use it.

*Steps as planned*
1. Build one self-contained HTML file with no external files or libraries.
2. Show the universe home from `docs/DESIGN.md` with six made-up planets and titles, plus the Universe and Grid switch.
3. Use ordinary page elements and CSS. No canvas or WebGL.

**Stop line:** stop after the one file. No app code, no framework, no merge.

**2. Functionalities**
- A Curious Visitor, opening the file, sees six made-up planets with titles and can switch between Universe and Grid.
- Each planet is a link reachable by keyboard.

**3. Data structures and algorithms**
- No data and no store: six hard-coded planets in ordinary page elements and CSS. No canvas, no WebGL, no libraries.

**4. Testing**
Test files this prompt owned or changed: none (no new or changed test file is named).
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor)*
- Opening the file, a Curious Visitor sees named planets and can switch to a grid and back.
- At 375 and 1280 pixels wide there is no sideways scrolling and no overlapping labels.
- Each planet is a link that can be reached by keyboard.

**Pass test:** open the file from disk at 375 and 1280 pixels wide and confirm all three criteria, with one screenshot of each width.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 1.2: continuation: on the new main tip

- **Kind:** continuation
- **Tool:** Antigravity
- **Model:** Gemini 4 Neon
- **Mode:** Orchestrator (same runner conversation as the proof prompt)
- **Branch:** `proof/universe-static`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The proof branch worked on again against the new `main` tip. The proof stays one file and stays outside the app.

**2. Functionalities**
No new behaviour of its own; it lets the parent prompt reach its pass test.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: the branch and `main` tips as named. Proof: the same pass test as the build prompt (open the file at 375 and 1280 pixels).

**5. Criteria and pass test**
- The parent prompt's acceptance criteria and pass test (above) are the criteria. This continuation adds none.

**Pass test:** the parent's pass test passes after this continuation. **Result:** recorded through the issue's Closed status.

---

## Issue 2: Project scaffold

- **Depends on:** nothing
- **Creates:** `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.env.example`, `src/web/main.tsx`, `src/web/App.tsx`, `src/server/index.ts`, `src/server/app.ts`
- **Status:** Closed (GitHub, Dec 5, 2026). Built as planned; one later change in how the server starts is noted below.

Prompts for this issue, in order: 2.1: build; 2.2: merge of `feat/scaffold`.

### Prompt 2.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/scaffold`

**1. Deliverables**
- The scaffold files listed under Creates. At the pinned main `package.json` carries the scripts `dev:server`, `dev:web`, `build`, `start`, `db:setup`, `test`, `test:e2e` and `check`.
- Built result differs: the plan says the server starts without a database. That held for this issue only. At the pinned main `src/server/index.ts` creates the Postgres store at start and throws when `DATABASE_URL` is unset (`createPostgresStore` in `src/server/db/store.ts`).

*Steps as planned*
1. One `package.json` with React, `react-router`, Express, `pg`, `tsx`, Vite and TypeScript, and the scripts `dev:server`, `dev:web`, `build`, `start`, `db:setup` (runs `src/server/db/setup.ts`, written in Issue 4), `test` (runs `tests/*.test.ts`) and `check`.
2. Vite builds the interface to `dist/web` and proxies `/api` to the server in development.
3. `src/server/app.ts` exports a function that creates the app, serves `dist/web`, and returns `index.html` for other non-`/api` addresses. `src/server/index.ts` starts it on `PORT` or 3000.
4. The interface shows only the name "AugmentrART" and its line.
5. `.env.example` lists `DATABASE_URL` and `PORT` with no real values.
6. Leave `.gitignore`, `README.md` and `LICENSE` unchanged.

**Stop line:** stop once the pass test passes. No routes, database code or styling work.

**2. Functionalities**
- The app builds and runs; a Curious Visitor opening it sees the name and the line at phone and desktop width.
- Any non-`/api` address returns the interface page, so a link opened directly works.

**3. Data structures and algorithms**
- `createApp` in `src/server/app.ts` builds the Express app; static files come from `dist/web`; every address not starting with `/api` answers `index.html`.
- The port rule: `PORT`, else 3000. In development Vite proxies `/api` to the server.

**4. Testing**
Test files this prompt owned or changed: none (no new or changed test file is named).
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor)*
- A Curious Visitor opening the running app sees the name and the line, at phone and desktop width.
- The server starts without a database at this stage.

**Pass test:** `npm run check && npm run build && npm start`, then `curl -i http://localhost:3000/` answers 200 with the app page.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 2.2: merge of `feat/scaffold`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `feat/scaffold`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `feat/scaffold` into `main`, after owner sign-off, and the issue's close-out record. The merge commit is `cf3fa4f` in the history of `main`.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 3: Core piece model and document builder

- **Depends on:** 2
- **Creates:** `src/core/piece.ts`, `src/core/pieceDocument.ts`, `tests/pieceDocument.test.ts`
- **Status:** Closed (GitHub, Dec 5, 2026). Built as planned; the public rule was extended later by Issue 23.

Prompts for this issue, in order: 3.1: build; 3.2: merge of `feat/core-piece`.

### Prompt 3.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/core-piece`

**1. Deliverables**
- `src/core/piece.ts`, `src/core/pieceDocument.ts` and `tests/pieceDocument.test.ts`.
- Built result differs: `isPublicPiece` now also tests the soft-delete flags (Issue 23). `Artist` holds `slug`, `name`, `bio` and optional `deletedAt`; it carries no id.

*Steps as planned*
1. In `src/core/piece.ts`, define Artist, Piece, PieceVersion and the status values as in `docs/ARCHITECTURE.md`, and the rule: public means `active` with a current version.
2. In `src/core/pieceDocument.ts`, write `buildPieceDocument` as described under "One source for code and preview", including the error reporter that posts `{ type: 'augmentrart:piece-error' }` to the parent.
3. Core imports nothing from the server, the interface, or web-only or Node-only modules.
4. Test: the three code fields appear in the page; the reporter comes before the piece script; a closing script or style tag inside piece code does not cut the page; drafts, archived pieces and pieces with no current version are not public.

**Stop line:** stop once the pass test passes. No AI target code, no editing or version-switching logic.

**2. Functionalities**
- The system can say, by one rule, whether a piece is public, and can turn a piece's three code fields into one complete, safe page.
- A piece whose code contains closing tags still builds a whole page.

**3. Data structures and algorithms**
- Types: `Artist`, `Piece`, `PieceVersion` (`versionNumber`, `htmlCode`, `cssCode`, `generatedCode`) and the statuses `draft`, `active`, `archived`.
- Rule: public means status `active`, a current version, and (since Issue 23) neither the piece nor its artist deleted.
- `buildPieceDocument` steps: escape the title; replace `</style` in the CSS and `</script` in the JS with a safe form (case-insensitive); write the CSS in a style element and the HTML into the body; write the error reporter script first and the piece script second. The reporter posts `{ type: 'augmentrart:piece-error' }` to the parent on an uncaught error or an unhandled rejection.

**4. Testing**
Test files this prompt owned or changed: `tests/pieceDocument.test.ts`
Cases that matter (as planned):
- Test: the three code fields appear in the page; the reporter comes before the piece script; a closing script or style tag inside piece code does not cut the page; drafts, archived pieces and pieces with no current version are not public.
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor)*
- A Curious Visitor can only ever be shown `active` pieces, by this one rule.
- A piece whose code contains closing tags still builds a whole page.

**Pass test:** `npm test && npm run check` both pass, including the cases in step 4.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 3.2: merge of `feat/core-piece`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `feat/core-piece`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `feat/core-piece` into `main`, after owner sign-off, and the issue's close-out record. The merge commit is `336df79` in the history of `main`.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 4: Schema, store and seeds

- **Depends on:** 3
- **Creates:** `src/server/db/schema.sql`, `src/server/db/store.ts`, `src/server/db/setup.ts`, `src/server/db/seedData.ts`, `tests/store.test.ts`
- **Status:** Closed (GitHub, Dec 5, 2026). Built as planned; the schema file has since moved.

Prompts for this issue, in order: 4.1: build; 4.2: continuation: after local Postgres was started; 4.3: merge of `feat/data-seeds`.

### Prompt 4.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/data-seeds`

**1. Deliverables**
- Store, setup and seed code, and a store test.
- Built result differs: `src/server/db/schema.sql` no longer exists. Its content lives in `src/server/db/migrations/0001_slice1_schema.sql` (Issue 13), and `setup.ts` now calls the migration runner first.

*Steps as planned*
1. Write the three tables from `docs/ARCHITECTURE.md`; running the schema twice must be safe.
2. Write the seed data: two or three artists, six `active` pieces, one `draft` piece. Pieces use only their own HTML, CSS and JavaScript, no network files, and fill any frame size.
3. `setup.ts` applies the schema and inserts missing seeds, matched by slug, in one transaction under a database lock. It never updates or deletes.
4. `store.ts` defines the store the routes will use (list public pieces with total, get public piece by slug, get artist with public pieces) and its Postgres form. All SQL that reads or writes app data lives under `src/server/db/`.
5. Tests run against the database in `DATABASE_URL`, which must be a disposable development database. They run setup twice and check counts, order, paging, and that the draft is never returned. When `DATABASE_URL` is unset they are skipped, and the run says so.

**Stop line:** stop once the pass test passes. If no disposable Postgres is available, stop and report; do not count skipped tests as a pass.

**2. Functionalities**
- After `npm run db:setup` the database holds three artists, six `active` pieces and one `draft` piece (`paper-comet`); running it again adds and changes nothing.
- The store lists public pieces with a total, reads one public piece by slug, and reads an artist with their public pieces. The draft is never returned.

**3. Data structures and algorithms**
- Tables `artists`, `pieces`, `piece_versions` as in `docs/ARCHITECTURE.md`; a unique pair (`piece_id`, `version_number`); a partial index for the public list order; the `current_version_id` foreign key added after both tables exist, behind a guard.
- Seed steps, in one transaction under an advisory lock: insert each artist `ON CONFLICT (slug) DO NOTHING`; insert each piece `ON CONFLICT (slug) DO NOTHING RETURNING id`; only when a piece row was inserted, add its version 1 and set the pointer. Nothing is ever updated or deleted.
- Public list query: piece joined to artist and current version, status `active`, newest `updated_at` first then slug, with limit and offset, plus a count.

**4. Testing**
Test files this prompt owned or changed: `tests/store.test.ts`
Cases that matter (as planned):
- Tests run against the database in `DATABASE_URL`, which must be a disposable development database. They run setup twice and check counts, order, paging, and that the draft is never returned. When `DATABASE_URL` is unset they are skipped, and the run says so.
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor)*
- A Curious Visitor will find six pieces by named artists after one setup.
- Running setup again adds nothing and changes nothing.
- The draft piece never comes back from any read.

**Pass test:** `npm run db:setup && npm test && npm run check` with `DATABASE_URL` set, with no skipped tests.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 4.2: continuation: after local Postgres was started

- **Kind:** continuation
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium (same runner conversation as the build prompt)
- **Branch:** `feat/data-seeds`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The same build re-run once the owner had a local disposable Postgres running, so the store tests ran with no skips.

**2. Functionalities**
No new behaviour of its own; it lets the parent prompt reach its pass test.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
The Issue 4 pass test run with `DATABASE_URL` set: `npm run db:setup && npm test && npm run check`, no skipped tests (the stop line forbids counting skips as a pass).

**5. Criteria and pass test**
- The parent prompt's acceptance criteria and pass test (above) are the criteria. This continuation adds none.

**Pass test:** the parent's pass test passes after this continuation. **Result:** recorded through the issue's Closed status.

### Prompt 4.3: merge of `feat/data-seeds`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `feat/data-seeds`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `feat/data-seeds` into `main`, after owner sign-off, and the issue's close-out record. The merge commit is `91df402` in the history of `main`.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 5: Read routes

- **Depends on:** 4
- **Creates:** `src/server/routes.ts`, `tests/routes.test.ts`
- **Changes:** `src/server/app.ts`, `src/server/index.ts`
- **Status:** Closed (GitHub, Dec 5, 2026). Built as planned; `createApp` has since gained a second argument.

Prompts for this issue, in order: 5.1: build; 5.2: merge of `feat/read-routes`.

### Prompt 5.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/read-routes`

**1. Deliverables**
- `src/server/routes.ts` and `tests/routes.test.ts`; `app.ts` and `index.ts` changed to pass the store.
- Built result differs: `createApp(store, identity?)` now takes an optional second argument for sign-in (Issue 16); the four read routes are unchanged.

*Steps as planned*
1. Add the four routes from `docs/ARCHITECTURE.md`, with the stated shapes, limits and error answers.
2. The render route uses `buildPieceDocument` and sends `Content-Security-Policy: sandbox allow-scripts`.
3. `createApp` takes a store; `index.ts` passes the Postgres store.
4. Route tests use a small in-memory store defined in the test file, so they need no database.

**Stop line:** stop once the pass test passes. No write routes, no sign-in, no extra routes.

**2. Functionalities**
- A Curious Visitor's browser can fetch the list, one piece, its rendered page and its artist.
- Drafts, archived and unknown slugs answer 404.

**3. Data structures and algorithms**
- Routes: `GET /api/pieces`, `GET /api/pieces/:slug`, `GET /api/pieces/:slug/render`, `GET /api/artists/:slug`.
- Rules: `limit` defaults to 24 and is capped at 100 (zero or a non-whole number falls back to 24); `offset` defaults to 0; not found answers 404 `{ error: 'not_found' }`; a fault answers 500 `{ error: 'server_error' }`.
- The render route builds the page with `buildPieceDocument` and sends `Content-Security-Policy: sandbox allow-scripts`.

**4. Testing**
Test files this prompt owned or changed: `tests/routes.test.ts`
Cases that matter (as planned):
- Route tests use a small in-memory store defined in the test file, so they need no database.
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor)*
- A Curious Visitor can fetch the list, one piece, its rendered page and its artist.
- Drafts, archived and unknown slugs answer 404.
- The rendered page arrives with the sandbox header.

**Pass test:** `npm test && npm run check`, with route tests covering all four routes, the 404 cases, the limit cap and the header. (The database tests from Issue 4 may show as skipped here if `DATABASE_URL` is unset.)

**Result:** passed; recorded by the issue's Closed status.

### Prompt 5.2: merge of `feat/read-routes`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `feat/read-routes`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `feat/read-routes` into `main`, after owner sign-off, and the issue's close-out record. The merge commit is `277f44e` in the history of `main`.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 6: Web shell and grid view

- **Depends on:** 5
- **Creates:** `src/web/api.ts`, `src/web/styles.css`, `src/web/screens/GalleryHome.tsx`, `src/web/components/GridView.tsx`, `src/web/universeLayout.ts`
- **Changes:** `src/web/main.tsx`, `src/web/App.tsx`
- **Status:** Closed (GitHub, Dec 5, 2026). Built as planned; the header and footer carry two plain lines the plan did not name.

Prompts for this issue, in order: 6.1: build; 6.2: merge of `feat/web-grid`.

### Prompt 6.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/web-grid`

**1. Deliverables**
- `api.ts`, `styles.css`, `GalleryHome.tsx`, `GridView.tsx`, `universeLayout.ts`, and page addresses in `App.tsx`.
- Built result differs: the header also shows the line "A universe gallery" above the name, and the page ends with the footer line "A little room for the extraordinary." (`src/web/screens/GalleryHome.tsx`).

*Steps as planned*
1. Set up page addresses, with `/` showing the gallery home and unknown addresses showing "We could not find that."
2. `api.ts` fetches the gallery list.
3. `universeLayout.ts` gets one plain function that turns a slug into a steady colour.
4. Build the grid view as in `docs/DESIGN.md`: cards, "More worlds", loading, error and empty states. Until Issue 7, the home screen shows the grid.
5. Card and artist links point to `/piece/:slug` and `/artist/:slug`; those screens arrive in Issues 8 and 9.

**Stop line:** stop once the pass test passes. No universe view, piece page or artist page.

**2. Functionalities**
- A Curious Visitor sees all public pieces as cards with title and artist, loads more with "More worlds", and sees a plain error with "Try again" when the server is down.
- One card per row on a phone, two to four on desktop.

**3. Data structures and algorithms**
- `GalleryHome` state: the pieces so far, the total, loading, loading-more and error. First page is 24; "More worlds" asks for the next 24 using the number already held as the offset.
- `colourForSlug`: a 32-bit hash of the slug turned into a hue (`hsl(hue 68% 58%)`), so a piece keeps its colour on every visit.

**4. Testing**
Test files this prompt owned or changed: none (no new or changed test file is named).
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor)*
- A Curious Visitor sees all public pieces as cards with title and artist.
- At 375 pixels: one card per row, no sideways scrolling. At 1280 pixels: two to four per row.
- With the server stopped, the visitor sees the plain error and a "Try again" button.

**Pass test:** with a set-up database, run the app and confirm the three criteria in a browser at 375 and 1280 pixels, after `npm run check && npm run build` succeed.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 6.2: merge of `feat/web-grid`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `feat/web-grid`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `feat/web-grid` into `main`, after owner sign-off, and the issue's close-out record. The merge commit is `3611711` in the history of `main`.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 7: Universe view as home

- **Depends on:** 6
- **Creates:** `src/web/components/UniverseView.tsx`, `tests/universeLayout.test.ts`
- **Changes:** `src/web/universeLayout.ts`, `src/web/screens/GalleryHome.tsx`, `src/web/styles.css`
- **Status:** Closed (GitHub, Dec 5, 2026). Built as planned.

Prompts for this issue, in order: 7.1: build; 7.2: merge of `feat/universe-home`.

### Prompt 7.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/universe-home`

**1. Deliverables**
- `UniverseView.tsx`, `tests/universeLayout.test.ts`, and changes to `universeLayout.ts`, `GalleryHome.tsx` and `styles.css`.
- Built result differs: `UniverseView` works out its column count itself as well as calling `layoutPlanets`, so the rule exists in two places (`src/web/components/UniverseView.tsx`, `src/web/universeLayout.ts`).

*Steps as planned*
1. Add plain layout functions: from the list of slugs and the available width, give each planet a column, a small steady offset and a size.
2. Test: same input gives same output; adding pieces to the end does not move earlier ones; planet boxes, labels included, do not overlap for 48 pieces at widths 343 and 1200.
3. Build the universe view as in `docs/DESIGN.md`, with each planet a real link. No canvas, WebGL or new libraries.
4. `/` shows the universe, `/?view=grid` shows the grid, and the switch moves between them. "More worlds" works in both.
5. If `prototypes/universe-proof.html` exists in the main branch, it may be read for look only.

**Stop line:** stop once the pass test passes. No zooming, dragging, 3D or sound.

**2. Functionalities**
- A Curious Visitor arrives at the universe and sees every public piece as a named planet that is a real link; the grid is one click away (`/?view=grid`) and shows the same pieces.
- Motion stops under reduced motion; no sideways scrolling at 375 pixels.

**3. Data structures and algorithms**
- `layoutPlanets(slugs, width)`: columns are 2 below 700 pixels, else the width divided by 190, kept between 3 and 6. Each planet gets column = index mod columns, a row, a small offset (-4 to 4 pixels each way) and a size (54 to 72 pixels) from a hash of its slug.
- Because the result depends only on the slug and its position, adding pieces at the end never moves earlier planets.

**4. Testing**
Test files this prompt owned or changed: `tests/universeLayout.test.ts`
Cases that matter (as planned):
- Test: same input gives same output; adding pieces to the end does not move earlier ones; planet boxes, labels included, do not overlap for 48 pieces at widths 343 and 1200.
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor)*
- A Curious Visitor arrives at the universe and sees every public piece as a named planet.
- One click or tap on a planet goes to `/piece/:slug`.
- The grid is one click away and shows the same pieces.
- Planets can be reached by keyboard, and motion stops under reduced motion.
- No sideways scrolling at 375 pixels.

**Pass test:** `npm test && npm run check && npm run build`, then confirm the five criteria in a browser at 375 and 1280 pixels.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 7.2: merge of `feat/universe-home`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `feat/universe-home`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `feat/universe-home` into `main`, after owner sign-off, and the issue's close-out record. The merge commit is `d2574b4` in the history of `main`.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 8: Piece page and sandboxed frame

- **Depends on:** 7
- **Creates:** `src/web/screens/PiecePage.tsx`, `src/web/components/PieceFrame.tsx`
- **Changes:** `src/web/App.tsx`, `src/web/api.ts`, `src/web/styles.css`
- **Status:** Closed (GitHub, Dec 6, 2026). Built as planned.

Prompts for this issue, in order: 8.1: build; 8.2: merge of `feat/piece-page`.

### Prompt 8.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/piece-page`

**1. Deliverables**
- `PiecePage.tsx`, `PieceFrame.tsx`, and changes to `App.tsx`, `api.ts` and `styles.css`.

*Steps as planned*
1. Add the `/piece/:slug` page and its data fetch.
2. `PieceFrame` builds the page with `buildPieceDocument` and shows it in an iframe as `srcDoc` with `sandbox="allow-scripts"` only.
3. Listen for the error message before the frame can send it, accept it only from that frame's own window, and show "This piece could not run." with "Try again" and "Back to the universe". "Try again" reloads the frame.
4. Show title, artist link, description, "Open on its own" (the render route) and "Back to the universe", laid out as in `docs/DESIGN.md`.
5. Slice 1 shows the plain error only. Do not build a last-good-version fallback (owner ruling).

**Stop line:** stop once the pass test passes. No editing, versions list, AI or sharing features.

**2. Functionalities**
- A Curious Visitor opens a planet and sees the piece running large, with title, artist link and description, "Open on its own" and "Back to the universe".
- A piece with a broken script shows "This piece could not run." with "Try again" and "Back to the universe"; the rest of the page keeps working. An unknown or draft address shows "We could not find that."

**3. Data structures and algorithms**
- `PieceFrame` builds the page with `buildPieceDocument` as `srcDoc` in an iframe with `sandbox="allow-scripts"` only.
- Error rule: listen for `message` events; accept one only when `event.source` is that frame's own window and the type is `augmentrart:piece-error`; then set failed. "Try again" clears failed and remounts the frame (a counter changes its key).
- Data: `GET /api/pieces/:slug`; 404 means not found; any other failure shows the load error.

**4. Testing**
Test files this prompt owned or changed: none (no new or changed test file is named).
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor)*
- A Curious Visitor opens a planet and sees the piece running large, with title, artist and description.
- A piece with a broken script shows the plain error while the rest of the page works.
- Layout matches the design at 375 and 1280 pixels, and the page can be scrolled on a phone.
- A draft or unknown address shows "We could not find that."

**Pass test:** after `npm run check && npm run build`, confirm the four criteria in a browser against a disposable development database. For the broken case, set one piece's current version `generated_code` to `(` in that database, check the error, then set the original text back.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 8.2: merge of `feat/piece-page`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `feat/piece-page`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `feat/piece-page` into `main`, after owner sign-off, and the issue's close-out record. The merge commit is `3234b14` in the history of `main`.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 9: Artist page

- **Depends on:** 8
- **Creates:** `src/web/screens/ArtistPage.tsx`
- **Changes:** `src/web/App.tsx`, `src/web/api.ts`, `src/web/styles.css`
- **Status:** Closed (GitHub, Dec 6, 2026). Built as planned; the artist screen shows no "Pieces by this artist" heading.

Prompts for this issue, in order: 9.1: build; 9.2: merge of `feat/artist-page`.

### Prompt 9.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/artist-page`

**1. Deliverables**
- `ArtistPage.tsx`, and changes to `App.tsx`, `api.ts` and `styles.css`.
- Built result differs from `docs/DESIGN.md`, which names a "Pieces by this artist" heading: the screen shows the small label "Artist", the name, the bio (left out when empty) and the cards directly (`src/web/screens/ArtistPage.tsx`). `docs/DESIGN.md` is corrected in this pass.

*Steps as planned*
1. Add the `/artist/:slug` page and its data fetch.
2. Show name, bio and the artist's pieces using `GridView` as it is.
3. Add "Back to the universe", loading, error, empty and not-found states.

**Stop line:** stop once the pass test passes. No profile editing or other artist features. If `GridView` cannot be reused unchanged, stop and report.

**2. Functionalities**
- From a piece page or a card a Curious Visitor reaches the artist and sees only that artist's public pieces, each card opening its piece.
- States: loading, error with "Try again", "No pieces yet.", and "We could not find that."

**3. Data structures and algorithms**
- `GET /api/artists/:slug` returns the artist and all their public pieces (no paging). The screen reuses `GridView` unchanged.

**4. Testing**
Test files this prompt owned or changed: none (no new or changed test file is named).
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor)*
- From a piece page or a card, a Curious Visitor reaches the artist and sees only that artist's public pieces.
- Each card there opens its piece.
- Layout matches the design at 375 and 1280 pixels.

**Pass test:** after `npm run check && npm run build`, walk universe, piece, artist, piece, universe in a browser at 375 and 1280 pixels and confirm the three criteria.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 9.2: merge of `feat/artist-page`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `feat/artist-page`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `feat/artist-page` into `main`, after owner sign-off, and the issue's close-out record. The merge commit is `23a0b85` in the history of `main`.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 10: Slice 1 review

- **Depends on:** 9
- **Creates or changes:** no files
- **Status:** Closed (GitHub, Dec 6, 2026). Review run; its findings went to GitHub issue 12, which is closed.

Prompts for this issue, in order: 10.1: review run; 10.2: continuation: first continuation; 10.3: continuation: second continuation.

### Prompt 10.1: review run

- **Kind:** review
- **Tool:** OpenCode Go
- **Model:** Claude Haiku 5.5
- **Mode:** read and report (CONFIRMED from the routing sheet, as stated by the owner). No edits in a review run.

**1. Deliverables**
- A written review report returned to the owner. No files.

*Steps as planned*
1. Read the main branch against `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md` and the acceptance criteria of Issues 2 to 9.
2. Check in particular: layer boundaries, the frame sandbox and the render header, drafts staying hidden, and no secrets in the repo.
3. Report each finding with its file, line, what goes wrong and for whom. Say what was not checked.

**Stop line:** stop after one report. No edits, commits, pushes or merges. Fixes become new issues if the owner asks.

**2. Functionalities**
- The owner learns whether a Curious Visitor can arrive, open a planet, view a piece and reach its artist, and which findings block that or their safety.

**3. Data structures and algorithms**
- No data or code. The method is a read of `main` against the rules and the acceptance criteria of Issues 2 to 9, with the named checks (layer boundaries, sandbox and render header, drafts hidden, no secrets), each finding tied to a file and line.

**4. Testing**
No tests are written or run: a review run is read and report, with no edits.
Checks it ran are the named checks in the planned steps (part 1). Proof: the written report, and `git status` showing no changes.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor)*
- The report states whether a Curious Visitor can arrive, open a planet, view a piece and reach its artist.
- Each finding is marked blocking or not blocking for that visitor or their safety.

**Pass test:** a written report, returned to the owner, that answers every check in steps 1 and 2, and `git status` shows no changes.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 10.2: continuation: first continuation

- **Kind:** continuation
- **Tool:** OpenCode Go
- **Model:** Claude Haiku 5.5
- **Mode:** read and report (same runner conversation as the review prompt)
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
A further read-and-report turn in the same OpenCode Go session. No files.

**2. Functionalities**
No new behaviour of its own; it lets the parent prompt reach its pass test.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
No tests. Proof: the written answer, and `git status` showing no changes.

**5. Criteria and pass test**
- The parent prompt's acceptance criteria and pass test (above) are the criteria. This continuation adds none.

**Pass test:** the parent's pass test passes after this continuation. **Result:** recorded through the issue's Closed status.

### Prompt 10.3: continuation: second continuation

- **Kind:** continuation
- **Tool:** OpenCode Go
- **Model:** Claude Haiku 5.5
- **Mode:** read and report (same runner conversation as the review prompt)
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
A second further read-and-report turn in the same session. No files. The findings went to GitHub issue 12.

**2. Functionalities**
No new behaviour of its own; it lets the parent prompt reach its pass test.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
No tests. Proof: the written answer, and `git status` showing no changes.

**5. Criteria and pass test**
- The parent prompt's acceptance criteria and pass test (above) are the criteria. This continuation adds none.

**Pass test:** the parent's pass test passes after this continuation. **Result:** recorded through the issue's Closed status.

---

## Issue 11: Replit run and deploy

- **Depends on:** 10, with blocking findings settled
- **Creates:** `.replit`
- **Changes:** `docs/ARCHITECTURE.md` (the "Run and deploy on Replit" section only)
- **Status:** Closed (GitHub, Dec 6, 2026). The deployed address is live; the verified facts are in `docs/ARCHITECTURE.md`, "Run and deploy on Replit".

Prompts for this issue, in order: 11.1: deploy; 11.2: continuation: Replit app creation; 11.3: continuation: first publish; 11.4: continuation: republish.

### Prompt 11.1: deploy

- **Kind:** deploy
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/replit-deploy`

**1. Deliverables**
- `.replit` and the verified "Run and deploy on Replit" section of `docs/ARCHITECTURE.md`.
- Built result: the live site is `https://augmentrart-app.replit.app`.

**Owner steps first:** create the one Replit app from this repo and add its Postgres database. Any publish or deploy action is done or approved by the owner.

*Steps as planned*
1. Verify each LIKELY item under "Run and deploy on Replit" in the real Replit app: file syntax, build and run commands, port mapping, `DATABASE_URL`, and how development and deployed databases and secrets are separated. Claim nothing from them before this check.
2. Write `.replit` from what was verified.
3. Run in the workspace, then deploy once.
4. Update that one section of `docs/ARCHITECTURE.md` with what was seen, changing grades only where verified.

**Stop line:** stop once the pass test passes. No custom domain, second host or second database. If Replit behaves unlike the plan in a way `.replit` cannot settle, stop and report.

**2. Functionalities**
- A Curious Visitor on the deployed address sees the universe, opens a planet, views the piece and reaches the artist; a restart adds no duplicate pieces.

**3. Data structures and algorithms**
- `.replit`: module `nodejs-22`; run `npm run db:setup && npm start`; deployment target Autoscale; deployment build `npm ci && npm run build`.
- Start rule: every start runs the idempotent setup (migrations, then missing seeds), then serves.

**4. Testing**
Test files this prompt owned or changed: none (no new or changed test file is named).
Proof also includes the signed-out smoke on the deployed address (`E2E_BASE_URL=<deployed address> npm run test:e2e`) as the planned steps say.
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor)*
- A Curious Visitor opening the deployed address on a phone and on a desktop sees the universe, opens a planet, views the piece and reaches the artist.
- A restart adds no duplicate pieces.

**Pass test:** that visitor walk succeeds on the deployed address, and again after one redeploy with the same six public pieces.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 11.2: continuation: Replit app creation

- **Kind:** continuation
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium (same runner conversation as the deploy prompt)
- **Branch:** `feat/replit-deploy`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The owner created the one Replit app from the repo and added its Postgres database; the runner continued once that existed (owner step first).

**2. Functionalities**
No new behaviour of its own; it lets the parent prompt reach its pass test.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Proof: the app and database exist and `DATABASE_URL` is seen by the workspace; recorded in the "Run and deploy on Replit" section.

**5. Criteria and pass test**
- The parent prompt's acceptance criteria and pass test (above) are the criteria. This continuation adds none.

**Pass test:** the parent's pass test passes after this continuation. **Result:** recorded through the issue's Closed status.

### Prompt 11.3: continuation: first publish

- **Kind:** continuation
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium (same runner conversation as the deploy prompt)
- **Branch:** `feat/replit-deploy`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The first deploy, approved or done by the owner. The live site is `https://augmentrart-app.replit.app`.

**2. Functionalities**
No new behaviour of its own; it lets the parent prompt reach its pass test.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Proof: the visitor walk on the deployed address at phone and desktop width.

**5. Criteria and pass test**
- The parent prompt's acceptance criteria and pass test (above) are the criteria. This continuation adds none.

**Pass test:** the parent's pass test passes after this continuation. **Result:** recorded through the issue's Closed status.

### Prompt 11.4: continuation: republish

- **Kind:** continuation
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium (same runner conversation as the deploy prompt)
- **Branch:** `feat/replit-deploy`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
One redeploy to prove a restart adds no duplicate pieces.

**2. Functionalities**
No new behaviour of its own; it lets the parent prompt reach its pass test.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Proof: the same visitor walk after the redeploy, with the same six public pieces.

**5. Criteria and pass test**
- The parent prompt's acceptance criteria and pass test (above) are the criteria. This continuation adds none.

**Pass test:** the parent's pass test passes after this continuation. **Result:** recorded through the issue's Closed status.

---

## Issue 12: Slice 1 review fixes

- **Depends on:** 10
- **Changes:** `src/server/routes.ts`, `src/web/screens/GalleryHome.tsx`, `src/web/styles.css`, `tsconfig.json` (the four files the merge shows)
- **Status:** Closed (GitHub). Merged into `main` as `1535398` ("Merge review fixes (#12)"). This entry is new in this pass: the earlier list named GitHub issue 12 only in passing. LIKELY for what the findings were; CONFIRMED for the four files and the merge.

Prompts for this issue, in order: 12.1: build; 12.2: merge of `fix/review-findings`.

### Prompt 12.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/review-findings`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
- The fixes for the findings of the Issue 10 review, on one branch: one commit, "Fix review findings before Replit", touching the four files above.

*Steps as planned*
1. Fix each finding the Issue 10 report marked blocking, and any non-blocking one the owner chose to include, in the files above only.
2. Run the project checks.

**Stop line:** stop once the pass test passes. No new features and no edits outside the files the fixes need.

**2. Functionalities**
- The blocking findings that Issue 11 waited on are settled before the Replit deploy. The findings themselves are in GitHub issue 12 and are not repeated here (LIKELY).

**3. Data structures and algorithms**
- No schema change and no new file. The touched files are the read routes, the gallery home screen, the stylesheet and the TypeScript config.

**4. Testing**
Test files this prompt owned or changed: none (no new or changed test file is named).
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor)*
- The findings marked blocking in the Issue 10 report are settled.
- The slice 1 walk (universe, piece, artist, back) still works.

**Pass test:** `npm test && npm run check && npm run build` pass on the branch, and the Issue 10 blocking findings are shown settled.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 12.2: merge of `fix/review-findings`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `fix/review-findings`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `fix/review-findings` into `main`, after owner sign-off, and the issue's close-out record. The merge commit is `1535398` ("Merge review fixes (#12)"). The archive says this merge also carried the deploy record; the repo shows `1535398` changing only the four source files, and the deploy record (`.replit`, `docs/ARCHITECTURE.md`) arriving in `467ef40` (the Issue 11 branch merge). The archive claim is LIKELY and not seen in the diff.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

# AugmentrART issues, slice 2 (identity and accounts)

Build in the order shown, after slice 1 is complete on `main`. Read `AGENTS.md`, `docs/ARCHITECTURE.md` (especially "Slice 2 amendments") and `docs/DESIGN.md` (especially the slice 2 section) first. This list is a plan. It is not a go to start any issue; each issue starts when the owner sends a prompt for it. The "Rules for every issue" of the slice 1 list above apply unchanged.

Numbering: slice 2 issues are numbered 13 to 22. Issue 12 is the closed slice 1 review-fixes issue and is now recorded under slice 1. Issues 21 and 22 are the closed review-fixes and Clerk Core 3 follow-ups, recorded at the end of this slice.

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
| 21 | Slice 2 review fixes | 19 | no |
| 22 | Clerk Core 3 upgrade | 20, 21 | partly: the hosted sign-in check |

The feature folder rule (see `docs/ARCHITECTURE.md`) takes effect when Issue 14 can enforce it; the first feature module is created in Issue 16. No issue creates an empty folder for it.

Owner step, outside every issue: create the Clerk application in the owner's own Clerk workspace and hold its keys. Issue 16 and Issue 17 each have a keys-absent pass test, so they can be proven before that step; the real-Clerk checks wait for it.

---

## Planning set (slice 2)

Prompts that made and merged the slice 2 plan.

### Prompt S2.1: planning prompt (starter-slice2)

- **Kind:** planning
- **Tool:** Claude Code
- **Model:** not recorded in the repo
- **Mode:** planning
- **Branch:** `docs/slice-2-planning`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The slice 2 plan as documents: the slice 2 list in `docs/ISSUES.md`, "Slice 2 amendments" in `docs/ARCHITECTURE.md`, the slice 2 section of `docs/DESIGN.md`, and matching changes to `AGENTS.md` and `CLAUDE.md`.

**2. Functionalities**
Agents and the owner can start Issues 13 to 20 from a stated plan.

**3. Data structures and algorithms**
Plans for numbered migrations, the Clerk link on artists, the identity routes and the feature folder rule.

**4. Testing**
Documents have no code tests. Proof is the owner's read and sign-off, and the grades (CONFIRMED, LIKELY, ASSUMPTION) set at each load-bearing claim.

**5. Criteria and pass test**
- Every issue states tool, model, mode, pass test and stop line.

**Pass test:** the owner signs the plan off. **Result:** signed off; merged below.

### Prompt S2.2: merge of the planning documents

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** docs/slice-2-planning
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `docs/slice-2-planning` into `main` (merge commit `046b0c4`), carrying the slice 2 planning documents.

**2. Functionalities**
Agents and the owner work from the merged plan. No user-facing behaviour.

**3. Data structures and algorithms**
None. Documents only.

**4. Testing**
Step 0 checks: origin and tips as named. Diff file list: `AGENTS.md`, `CLAUDE.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, `docs/ISSUES.md` (the files the merge commit shows). Remote tip checked with `git ls-remote`.

**5. Criteria and pass test**
- The diff holds only the named documents.
- The remote tip matches the local tip.

**Pass test:** both lines hold. **Result:** merged.

---

## Issue 13: Numbered migrations

- **Depends on:** 11 and GitHub issue 12 (closed)
- **Creates:** `src/server/db/migrate.ts`, `src/server/db/migrations/0001_slice1_schema.sql`, `tests/migrate.test.ts`
- **Changes:** `src/server/db/setup.ts`
- **Removes:** `src/server/db/schema.sql`, only by moving it to `0001_slice1_schema.sql` (git move), after the pass test passes
- **Status:** Closed (GitHub, Dec 6, 2026). Built as planned.

Prompts for this issue, in order: 13.1: build; 13.2: merge of `feat/migrations`.

### Prompt 13.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/migrations`

**1. Deliverables**
- `src/server/db/migrate.ts`, `migrations/0001_slice1_schema.sql` (moved from `schema.sql`), `tests/migrate.test.ts`, and `setup.ts` changed to call the runner.

*Steps as planned*
1. Move `schema.sql` to `src/server/db/migrations/0001_slice1_schema.sql` with its content unchanged.
2. Write `migrate.ts` as described under "Numbered migrations" in `docs/ARCHITECTURE.md`: a `schema_migrations` table, the advisory lock, files applied in number order, each in one transaction and recorded in it, a failing file rolls back and stops the run.
3. In `setup.ts`, replace the read-and-run of `schema.sql` with a call to the runner. Seeding stays exactly as it is.
4. Tests (against `DATABASE_URL`, a disposable development database): a fresh database ends with all tables and one recorded migration; running twice records nothing new; a database created by the old `schema.sql` (the test applies the moved file directly to simulate it, with seed rows present) ends with the same tables, columns and row counts as before, plus the recorded migration; a deliberately failing temporary migration file rolls back and records nothing.

**Stop line:** stop once the pass test passes. No new tables or columns, no change to seeds, no change to `.replit`. If no disposable Postgres is available, stop and report; skipped tests are not a pass.

**2. Functionalities**
- Schema changes are now numbered files, each applied once and recorded. An Independent Interactive Artist's later account data has an ordered place to grow.
- Running `npm run db:setup` twice adds and changes nothing; the six public pieces are unchanged.

**3. Data structures and algorithms**
- Table `schema_migrations` (`version` text primary key, `applied_at` timestamp).
- Runner steps: take a session advisory lock (key from the text `augmentrart schema and seed setup`); create `schema_migrations` if missing; list files in the folder whose names match four digits, an underscore, lowercase name and `.sql`, sorted; for each file not recorded, begin a transaction, run it, record it, commit; on a failure roll back and stop the run; release the lock.
- `setup.ts` runs the runner first, then seeds under the same lock key.

**4. Testing**
Test files this prompt owned or changed: `tests/migrate.test.ts`
Cases that matter (as planned):
- Tests (against `DATABASE_URL`, a disposable development database): a fresh database ends with all tables and one recorded migration; running twice records nothing new; a database created by the old `schema.sql` (the test applies the moved file directly to simulate it, with seed rows present) ends with the same tables, columns and row counts as before, plus the recorded migration; a deliberately failing temporary migration file rolls back and records nothing.
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor, Independent Interactive Artist)*
- A Curious Visitor sees the same six public pieces after the change; no piece, version or artist row changes.
- An Independent Interactive Artist's later account data has an ordered, recorded place to grow (every later schema change is a numbered file that is recorded once).
- Running `npm run db:setup` twice adds and changes nothing.

**Pass test:** with `DATABASE_URL` set to a disposable database, `npm run db:setup && npm test && npm run check` pass with no skipped tests, and the table and column lists before and after the runner match for a database made by the old schema.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 13.2: merge of `feat/migrations`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `feat/migrations`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `feat/migrations` into `main`, after owner sign-off, and the issue's close-out record. The merge commit is `39f7562` in the history of `main`.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 14: Boundary test

- **Depends on:** 13
- **Creates:** `tests/boundaries.test.ts`
- **Changes:** none
- **Status:** Closed (GitHub, Dec 6, 2026). Built as planned.

Prompts for this issue, in order: 14.1: build; 14.2: merge of `test/boundaries`.

### Prompt 14.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `test/boundaries`

**1. Deliverables**
- `tests/boundaries.test.ts`.

*Steps as planned*
1. Write the one test file with the six rules in `docs/ARCHITECTURE.md`, "Boundary test": core stays plain, interface stays screens, server stays server, `pg` only under `src/server/db/`, features do not import each other, features are imported only by the four composition roots.
2. Read import, re-export and dynamic-import strings from every `.ts` and `.tsx` file under `src/` with a plain pattern; report each failure with its file and the import.
3. Include self-checks: small bad samples held in the test file that each rule must flag, and one good sample that must pass.
4. Run it on `main` as it stands. If slice 1 already breaks a rule, stop and report; do not move or edit slice 1 files.

**Stop line:** stop once the pass test passes. No lint tools, no parser dependency, no edits outside the one new file.

**2. Functionalities**
- Every `npm test` checks that core is free of web and server code, SQL stays under `src/server/db/`, and features do not reach into each other; a bad import fails the run with the file named.

**3. Data structures and algorithms**
- Scan: read every `.ts` and `.tsx` file under `src/`; take import, `export ... from` and dynamic `import()` strings with one pattern; resolve relative paths; test each against six rules (core stays plain; interface stays screens; server stays server; `pg` only under `src/server/db/`; features do not import each other; features are imported only by `app.ts`, `index.ts`, `main.tsx` and `App.tsx`).
- Self-check: bad samples that each rule must flag and one good sample that must pass, held in the test file.

**4. Testing**
Test files this prompt owned or changed: `tests/boundaries.test.ts`
Cases that matter (as planned):
- Include self-checks: small bad samples held in the test file that each rule must flag, and one good sample that must pass.
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor)*
- The structure a Curious Visitor's gallery rests on (core free of web and server code, SQL in one place) is checked on every `npm test`.
- A temporary import that breaks any one rule makes `npm test` fail with the file named.

**Pass test:** `npm test && npm run check` pass; then, on a scratch change not committed, add one bad import for each rule in turn, confirm `npm test` fails naming the file, and revert each. Report the six results.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 14.2: merge of `test/boundaries`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `test/boundaries`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `test/boundaries` into `main`, after owner sign-off, and the issue's close-out record. The merge commit is `42d7658` in the history of `main`.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 15: Playwright setup and signed-out smoke

- **Depends on:** 14
- **Creates:** `playwright.config.ts`, `tests/e2e/public.spec.ts`
- **Changes:** `package.json`, `package-lock.json`, `.env.example`
- **Status:** Closed (GitHub, Dec 6, 2026). Built as planned; the config has grown since (see below).

Prompts for this issue, in order: 15.1: build; 15.2: merge of `feat/playwright`.

### Prompt 15.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/playwright`

**1. Deliverables**
- `playwright.config.ts`, `tests/e2e/public.spec.ts`, `package.json` and `.env.example` changes.
- Built result differs: the config now also defines two sign-in setup projects that exist only when the Clerk keys and test user are set and no `E2E_BASE_URL` is given (Issue 18), and runs one worker. The two main projects use the iPhone 13 and Desktop Chrome presets at 375 and 1280 pixels wide (`playwright.config.ts`).

*Steps as planned*
1. Add `@playwright/test` as a dev dependency and the script `test:e2e` (`playwright test`). `npm test` must not run these specs.
2. `playwright.config.ts`: two Chromium projects, phone (375 wide) and desktop (1280 wide); a `webServer` that runs `npm run build && npm run db:setup && npm start` and reuses a running server; when `E2E_BASE_URL` is set, use it as `baseURL` and start no server.
3. `public.spec.ts`, signed-out only: the universe home shows the named planets and the Universe and Grid switch; Grid shows cards; a planet opens its piece page and the piece frame is present; the artist link opens the artist page; an unknown address shows "We could not find that."; no sideways scrolling at either width.
4. `.env.example` gains the name `E2E_BASE_URL` with no value, with a one-line comment that it is optional.
5. Document the one-time browser install, `npx playwright install chromium`, in a comment at the top of `playwright.config.ts`. Do not add it to any install script.

**Stop line:** stop once the pass test passes. No Clerk, no signed-in specs, no extra browsers, no CI setup.

**2. Functionalities**
- A Curious Visitor's walk (universe, piece, artist, back) is proven in a real browser at both widths, locally or against a deployed address by setting `E2E_BASE_URL`.

**3. Data structures and algorithms**
- Config rule: with `E2E_BASE_URL` set, use it as the base address and start no server; otherwise start `npm run build && npm run db:setup && npm start` and reuse a server already running (unless run in CI).
- Specs live in `tests/e2e/` and end in `.spec.ts`, so the `tests/*.test.ts` glob in `npm test` never picks them up.

**4. Testing**
Test files this prompt owned or changed: `tests/e2e/public.spec.ts`
Cases that matter (as planned):
- `public.spec.ts`, signed-out only: the universe home shows the named planets and the Universe and Grid switch; Grid shows cards; a planet opens its piece page and the piece frame is present; the artist link opens the artist page; an unknown address shows "We could not find that."; no sideways scrolling at either width.
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor)*
- A Curious Visitor's walk (universe, piece, artist, back) is proven in a real browser at 375 and 1280 pixels.
- The same specs can be pointed at the deployed address with one setting.

**Pass test:** with a disposable set-up database, `npm run check && npm test && npm run test:e2e` pass, and `npm test` output lists no spec files. Then `E2E_BASE_URL=http://localhost:3000 npm run test:e2e` against an already running app also passes.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 15.2: merge of `feat/playwright`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `feat/playwright`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `feat/playwright` into `main`, after owner sign-off, and the issue's close-out record. The merge commit is `0b4de86` in the history of `main`.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 16: Clerk server and artist link

- **Depends on:** 15
- **Creates:** `src/server/db/migrations/0002_identity_clerk_link.sql`, `src/core/artistProfile.ts`, `src/server/features/identity/routes.ts`, `src/server/db/identityStore.ts`, `tests/artistProfile.test.ts`, `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`
- **Changes:** `package.json`, `package-lock.json`, `src/server/app.ts`, `src/server/index.ts`, `.env.example`
- **Status:** Closed (GitHub, Dec 6, 2026). Built as planned; the guard and the lazy-create loop sit where noted below.

Prompts for this issue, in order: 16.1: build; 16.2: merge of `feat/clerk-server`.

### Prompt 16.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/clerk-server`

**1. Deliverables**
- Migration `0002_identity_clerk_link.sql`, `src/core/artistProfile.ts`, `src/server/db/identityStore.ts`, `src/server/features/identity/routes.ts`, three tests, and changes to `app.ts`, `index.ts`, `.env.example` and the package files.
- Built result differs: the slug-retry loop for lazy creation lives in the routes file (`getOrCreate`, up to 1,000 tries, adding `-2`, `-3` and so on), not in the store. Sign-in is mounted only when the server has both keys; `clerkMiddleware` runs on `/api/me` only, through a pattern in `app.ts`. With no identity argument at all, `GET` and `PATCH /api/me` answer 503 from `app.ts` itself (`src/server/app.ts`, `src/server/features/identity/routes.ts`).

**Owner step first, for the real-Clerk check only:** create the Clerk application and put the two keys in `.env`. Never paste a value into chat, a document or a commit.

*Steps as planned*
1. Migration `0002`: add `artists.clerk_user_id text` with a unique constraint, null allowed.
2. `artistProfile.ts`: plain functions for the name, slug and bio rules and for making a slug from a name, as in "Profile rules and errors" in `docs/ARCHITECTURE.md`. No imports from the server or web.
3. `identityStore.ts`: find the artist by Clerk user id; create one with `ON CONFLICT (clerk_user_id) DO NOTHING` and select again; update name, slug, bio; map a unique slug violation to a slug-taken result. All SQL stays here.
4. `routes.ts`: `GET /api/me` and `PATCH /api/me` as in the ARCHITECTURE table, built from an injected auth reader and Clerk-profile reader. No user: 401 `{ "error": "unauthorized" }`. Keys absent: 503 `{ "error": "auth_not_configured" }`. Invalid input: 400 with the field. Slug taken: 409.
5. Wire it: add `@clerk/express`; `app.ts` mounts the identity routes with `clerkMiddleware`, given the publishable key explicitly from `VITE_CLERK_PUBLISHABLE_KEY`, on the identity routes only. `index.ts` passes the real readers. The server must still start with no keys.
6. `.env.example` gains the two key names with no values.
7. Tests: profile rule cases; route tests with fake readers (401, 503, lazy create once, second call returns the same artist, edit, invalid field, slug taken, response never contains the Clerk user id); store tests against the disposable database (create twice at once gives one artist; unique slug; seed artists untouched), skipped and reported when `DATABASE_URL` is unset.

**Stop line:** stop once the pass test passes. No web screens, no webhook, no other Clerk features, no publishing. If `@clerk/express` cannot accept the publishable key as an option or reads only a cookie, stop and report; do not invent a workaround.

**2. Functionalities**
- An Aspiring Creator's first signed-in call creates exactly one artist from their Clerk name with a usable address.
- An Independent Interactive Artist can change name, address and bio and gets a plain, specific error for a bad or taken address.
- No session answers 401; no keys answers 503; public routes keep working in both cases.

**3. Data structures and algorithms**
- Column `artists.clerk_user_id` text, unique, null allowed. Seed artists keep it empty; no public route returns it.
- Profile rules: name trimmed, 1 to 80 characters; bio up to 500; slug 3 to 40 of lowercase letters, digits and single hyphens, not `me`, `new` or `admin`. `makeArtistSlug` strips accents and symbols, falls back to `artist`.
- Lazy create: find by Clerk user id; else read name (full name, else username, else "New artist"), make a slug, insert `ON CONFLICT (clerk_user_id) DO NOTHING`, select again, and try the next numbered slug on a slug conflict (matched by the `artists_slug_key` constraint).
- Routes: `GET /api/me` and `PATCH /api/me` answer `{ artist: { slug, name, bio } }`; 400 `{ error: 'invalid', field }`; 409 `{ error: 'slug_taken' }`.

**4. Testing**
Test files this prompt owned or changed: `tests/artistProfile.test.ts`, `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`
Cases that matter (as planned):
- Tests: profile rule cases; route tests with fake readers (401, 503, lazy create once, second call returns the same artist, edit, invalid field, slug taken, response never contains the Clerk user id); store tests against the disposable database (create twice at once gives one artist; unique slug; seed artists untouched), skipped and reported when `DATABASE_URL` is unset.
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Aspiring Creator, Independent Interactive Artist, Curious Visitor)*
- An Aspiring Creator's first signed-in call creates exactly one artist with a name taken from their Clerk profile and a usable slug.
- An Independent Interactive Artist can change name, slug and bio, and a taken or invalid slug gives a plain, specific error.
- A Curious Visitor's routes (`/api/pieces`, `/api/pieces/:slug`, render, `/api/artists/:slug`) answer exactly as before, with or without keys.
- A call with no session answers 401, and with no keys answers 503; the public routes keep working in both cases.

**Pass test:** `npm run check && npm test && npm run test:e2e` pass with a disposable database and no Clerk keys set (the 503 and the public routes proven). With the owner's keys in `.env`, one header-only call (`Authorization: Bearer` with a token from a signed-in test session) to `GET /api/me` answers 200; report the status codes only, never a token or key.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 16.2: merge of `feat/clerk-server`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `feat/clerk-server`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `feat/clerk-server` into `main`, after owner sign-off, and the issue's close-out record. The merge commit is `f3da1d0` in the history of `main`.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 17: Clerk web, sign-in screens and account panel

- **Depends on:** 16
- **Creates:** `src/web/features/identity/AuthControls.tsx`, `src/web/features/identity/SignInPage.tsx`, `src/web/features/identity/SignUpPage.tsx`, `src/web/features/identity/AccountPage.tsx`, `src/web/features/identity/SecurityPage.tsx`, `src/web/features/identity/identityApi.ts`
- **Changes:** `package.json`, `package-lock.json`, `src/web/main.tsx`, `src/web/App.tsx`, `src/web/styles.css`
- **Status:** Closed (GitHub, Dec 6, 2026). Built as planned; the Clerk package is `@clerk/react` since the Core 3 upgrade (GitHub issue 22).

Prompts for this issue, in order: 17.1: build; 17.2: merge of `feat/clerk-web-account`.

### Prompt 17.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/clerk-web-account`

**1. Deliverables**
- Six files under `src/web/features/identity/` (`AuthControls`, `SignInPage`, `SignUpPage`, `AccountPage`, `SecurityPage`, `identityApi`) and changes to `main.tsx`, `App.tsx`, `styles.css` and the package files.
- Built result differs: the plan names `@clerk/clerk-react`; the app uses `@clerk/react` (`package.json`). Whether sign-in is shown is decided by the web build's own `VITE_CLERK_PUBLISHABLE_KEY` (`src/web/App.tsx`), not by the server.

*Steps as planned*
1. Add `@clerk/clerk-react`. In `main.tsx`, wrap the app in `ClerkProvider` using `VITE_CLERK_PUBLISHABLE_KEY` only when it is set; when it is not, render the app as in slice 1 and show no auth controls.
2. In `App.tsx`, add the routes `/sign-in/*`, `/sign-up/*`, `/account`, `/account/security`, and mount `AuthControls` in the corner as in `docs/DESIGN.md`. Nothing else in `App.tsx` changes.
3. `SignInPage` and `SignUpPage`: Clerk's prebuilt components with path routing, the name and line above, "Back to the universe" below, themed through appearance options only.
4. `AccountPage`: the Name, Address and Bio form with Save, "Saved", the plain states and field errors, and "See your artist page", through `identityApi.ts`, which sends the Clerk session token as an `Authorization: Bearer` header. A signed-out visitor is sent to `/sign-in`.
5. `SecurityPage`: Clerk's own profile component under path routing at `/account/security`, with a link back to `/account`.
6. `AuthControls`: "Sign in" when signed out; "Account" and Clerk's user menu when signed in. Styles go in `styles.css`; slice 1 universe, grid and page styles are not edited.

**Stop line:** stop once the pass test passes. No publishing, no workspace, no pieces list, no avatar upload, no custom sign-in form. If the signed-out universe differs from slice 1 in any way other than the link, stop and report.

**2. Functionalities**
- A Curious Visitor sees the universe as before plus one small "Sign in" link (none when the web build has no key).
- A Tinkerer signs up, lands on `/account`, signs out and in again. An Aspiring Creator finds their name filled in. An Independent Interactive Artist edits name, address and bio and sees "Saved".

**3. Data structures and algorithms**
- Addresses (only when the key is set): `/sign-in/*`, `/sign-up/*`, `/account`, `/account/security/*`. The corner is a fixed nav at the top right (`.auth-controls`).
- `identityApi` sends the Clerk session token as `Authorization: Bearer` on `GET` and `PATCH /api/me`.
- `AccountPage` rules: signed out or a 401 sends the visitor to `/sign-in`; field errors map from the server answer ("Name is needed.", "Address needs 3 to 40 letters, numbers or hyphens.", "That address is taken.", "Bio is too long."); changing the address shows a note that the old link stops working.

**4. Testing**
Test files this prompt owned or changed: none (no new or changed test file is named).
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor, Tinkerer, Aspiring Creator, Independent Interactive Artist)*
- A Curious Visitor at 375 and 1280 pixels sees the universe exactly as before, plus one small "Sign in" link; planets, switch and layout are unchanged.
- A Tinkerer can sign up, land on `/account`, sign out and sign in again.
- An Aspiring Creator sees their name filled in on first visit and an artist page that shows it.
- An Independent Interactive Artist can edit name, address and bio, sees "Saved", and finds the changes on `/artist/<new address>`.
- With no Clerk key set, the app looks and works as in slice 1 with no sign-in link.
- Both new screens work at 375 and 1280 pixels with no sideways scrolling, and every control is keyboard reachable and at least 44 pixels to tap.

**Pass test:** after `npm run check && npm test && npm run build`, confirm each criterion in a browser at 375 and 1280 pixels against a disposable development database, once with the keys in `.env` and once with none. Report any step that needs the Clerk dashboard rather than app code.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 17.2: merge of `feat/clerk-web-account`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `feat/clerk-web-account`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `feat/clerk-web-account` into `main`, after owner sign-off, and the issue's close-out record. The merge commit is `e994b03` in the history of `main`.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 18: e2e auth coverage

- **Depends on:** 17
- **Creates:** `tests/e2e/auth.setup.ts`, `tests/e2e/auth.spec.ts`
- **Changes:** `playwright.config.ts`, `package.json`, `package-lock.json`, `.env.example`
- **Status:** Closed (GitHub, Dec 7, 2026). Built as planned.

Prompts for this issue, in order: 18.1: build; 18.2: merge of `test/e2e-auth`.

### Prompt 18.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `test/e2e-auth`

**1. Deliverables**
- `tests/e2e/auth.setup.ts`, `tests/e2e/auth.spec.ts`, and changes to `playwright.config.ts`, the package files and `.env.example` (adds `E2E_CLERK_USER_EMAIL`).

**Owner step first:** create one test user in the Clerk development instance and put its email in `.env` as `E2E_CLERK_USER_EMAIL`. No password is stored anywhere.

*Steps as planned*
1. Add `@clerk/testing` as a dev dependency; add the name `E2E_CLERK_USER_EMAIL` to `.env.example` with no value.
2. `auth.setup.ts`: Clerk's testing setup, then a sign-in of that user by email through `CLERK_SECRET_KEY`, saving the signed-in browser state for the specs.
3. `auth.spec.ts`, signed out: the home shows the planets and the switch plus one "Sign in" link; `/account` leads to the sign-in screen; `GET /api/me` without a session answers 401; the sign-in and sign-up screens render their components.
4. `auth.spec.ts`, signed in: the account panel shows an artist with a name and address; editing the bio and reloading keeps it; `/artist/<address>` shows that bio; a taken address shows "That address is taken."; "Sign-in and security" opens Clerk's profile; sign out returns to the home with the "Sign in" link. The spec restores the bio it changed.
5. Wire the config so these specs run in both projects when the keys and the test user are set, and skip with a printed reason, never a silent pass, when they are not. Against `E2E_BASE_URL` addresses that are not local, only the signed-out specs run.
6. Sign-up completion (email code) is not automated. ASSUMPTION.

**Stop line:** stop once the pass test passes. No production-data sign-in, no sign-up automation, no extra browsers. Report any key or token value if one appears in output; do not paste it.

**2. Functionalities**
- A Curious Visitor's signed-out experience, a Tinkerer's sign-in and sign-out, and an artist's profile edit and its public result (including the taken-address error) are proven in a real browser at both widths.
- Signed-in specs skip with a printed reason, never silently, when the keys or the test user are missing, and never run against a deployed address.

**3. Data structures and algorithms**
- Setup: `clerkSetup` with the two keys, then `clerk.signIn` of the test user by email, saving the signed-in browser state to a file in the system temp folder per viewport (removed on exit).
- Skip rule: the specs read the three key and email names; a missing name builds the printed reason.

**4. Testing**
Test files this prompt owned or changed: `tests/e2e/auth.setup.ts`, `tests/e2e/auth.spec.ts`
Cases that matter (as planned):
- `auth.spec.ts`, signed out: the home shows the planets and the switch plus one "Sign in" link; `/account` leads to the sign-in screen; `GET /api/me` without a session answers 401; the sign-in and sign-up screens render their components.
- `auth.spec.ts`, signed in: the account panel shows an artist with a name and address; editing the bio and reloading keeps it; `/artist/<address>` shows that bio; a taken address shows "That address is taken."; "Sign-in and security" opens Clerk's profile; sign out returns to the home with the "Sign in" link. The spec restores the bio it changed.
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor, Tinkerer, Aspiring Creator, Independent Interactive Artist)*
- A Curious Visitor's signed-out experience is proven unchanged by a test, at 375 and 1280 pixels.
- A Tinkerer's sign-in and sign-out are proven.
- An Aspiring Creator's account shows an artist page, and an Independent Interactive Artist's edit and its public result are proven, including the taken-address error.

**Pass test:** with a disposable database, the keys and the test user set, `npm run check && npm test && npm run test:e2e` pass in both projects with no skips; with the keys unset, the auth specs skip with a printed reason and the public specs still pass.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 18.2: merge of `test/e2e-auth`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `test/e2e-auth`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `test/e2e-auth` into `main`, after owner sign-off, and the issue's close-out record.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 19: Slice 2 review

- **Depends on:** 18
- **Creates or changes:** no files
- **Status:** Closed (GitHub, Dec 7, 2026). Review run; findings went to GitHub issue 21, which is closed.

Prompts for this issue, in order: 19.1: review run.

### Prompt 19.1: review run

- **Kind:** review
- **Tool:** OpenCode Go
- **Model:** Claude Haiku 5.5
- **Mode:** read and report (CONFIRMED from the routing sheet, as stated by the owner). No edits in a review run.

**1. Deliverables**
- A written review report returned to the owner. No files.

*Steps as planned*
1. Read the main branch against `AGENTS.md`, `docs/ARCHITECTURE.md` ("Slice 2 amendments"), `docs/DESIGN.md` (slice 2) and the acceptance criteria of Issues 13 to 18.
2. Check in particular: no key or token value anywhere in the repository, history or tests; public routes unchanged and keyless-safe; the 401 and 503 answers; the artist route never returning the Clerk user id; the lazy create being safe for two requests at once; migrations never editing an applied file; the boundary test covering the six rules; the signed-out universe unchanged except one link; `.env.example` holding names only.
3. Report each finding with its file, line, what goes wrong and for whom. Say what was not checked.

**Stop line:** stop after one report. No edits, commits, pushes or merges. Fixes become new issues if the owner asks.

**2. Functionalities**
- The owner learns whether each of the four profiles can do what slice 2 promises, and which findings block.

**3. Data structures and algorithms**
- No data or code. A read of `main` against the slice 2 rules and Issues 13 to 18, with the named checks (no key values anywhere, public routes keyless-safe, the 401 and 503 answers, safe lazy create, applied migrations never edited).

**4. Testing**
No tests are written or run: a review run is read and report, with no edits.
Checks it ran are the named checks in the planned steps (part 1). Proof: the written report, and `git status` showing no changes.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (all four profiles)*
- The report states whether each of the Curious Visitor, Tinkerer, Aspiring Creator and Independent Interactive Artist can do what slice 2 promises them.
- Each finding is marked blocking or not blocking for that person or for their safety.

**Pass test:** a written report, returned to the owner, that answers every check in steps 1 and 2, and `git status` shows no changes.

**Result:** passed; recorded by the issue's Closed status.

---

## Issue 20: Replit deploy

- **Depends on:** 19, with blocking findings settled
- **Creates:** none
- **Changes:** `docs/ARCHITECTURE.md` (the "Run and deploy on Replit" section and the "Keys and where they live" section only); `.replit` only if a verified need appears
- **Status:** Closed (GitHub, Dec 7, 2026). Deployed; the verified facts are in `docs/ARCHITECTURE.md`, "Run and deploy on Replit". Hosted sign-in was blocked until the Core 3 upgrade (GitHub issue 22).

Prompts for this issue, in order: 20.1: deploy; 20.2: continuation: runner confirmation reply; 20.3: continuation: smoke recovery; 20.4: merge of `feat/replit-deploy-slice2`.

### Prompt 20.1: deploy

- **Kind:** deploy
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/replit-deploy-slice2`

**1. Deliverables**
- Updated "Run and deploy on Replit" and "Keys and where they live" sections of `docs/ARCHITECTURE.md`; `.replit` unchanged.
- Built result: the deployment build saw the publishable key; the deployed address runs on Clerk development-instance keys. The owner's signed-in walk stayed pending in the record, and GitHub issue 22 (Core 3 upgrade) followed because deployed sign-in was blocked.

**Owner steps first:** add `VITE_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` as Replit secrets; allow the Replit address in the Clerk application; publish or approve the publish. Key values stay in Replit secrets and are never pasted.

*Steps as planned*
1. Verify each LIKELY or ASSUMPTION item in "Keys and where they live" and "Clerk design" in the real Replit app: whether the deployment build sees the publishable key at build time, whether the deployed server sees the secret key, whether migrations run on start in workspace and deployment, and whether the deployed address works with the development or production Clerk keys. Claim nothing from them before this check.
2. Run in the workspace, then deploy once, then redeploy once.
3. Run the signed-out smoke against the deployed address: `E2E_BASE_URL=<deployed address> npm run test:e2e`.
4. Do one signed-in walk by hand on the deployed address (sign in, open `/account`, edit the bio, see it on the artist page, sign out), by the owner or with the owner present.
5. Update only the two named sections with what was seen, changing grades only where verified. If the deployed address needs development keys until augmentrart.com is attached, state it there and report it for the owner's ruling.

**Stop line:** stop once the pass test passes. No custom domain, no second host or database, no change to any key value outside Replit secrets. If Replit or Clerk behaves unlike the plan in a way these two sections cannot settle, stop and report.

**2. Functionalities**
- A Curious Visitor on the deployed address sees the universe unchanged plus the "Sign in" link; a restart and redeploy keep the six public pieces.

**3. Data structures and algorithms**
- Rule recorded: keys live in Replit secrets; migrations run on every start through `npm run db:setup`, so each recorded file runs once.

**4. Testing**
Test files this prompt owned or changed: none (no new or changed test file is named).
Proof also includes the signed-out smoke on the deployed address (`E2E_BASE_URL=<deployed address> npm run test:e2e`) as the planned steps say.
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (all four profiles)*
- A Curious Visitor on the deployed address, on a phone and on a desktop, sees the universe unchanged plus the "Sign in" link, opens a planet, views the piece and reaches the artist.
- A Tinkerer, an Aspiring Creator and an Independent Interactive Artist can sign in on the deployed address, reach their account panel, edit their profile, and see it on their public artist page.
- A restart and a redeploy keep the same six public pieces, add no duplicate artist for a returning user, and record no migration twice.

**Pass test:** the smoke run and the signed-in walk both succeed on the deployed address, and again after one redeploy; the `schema_migrations` table lists `0001` and `0002` once each.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 20.2: continuation: runner confirmation reply

- **Kind:** continuation
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium (same runner conversation as the deploy prompt)
- **Branch:** `feat/replit-deploy-slice2`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The owner's reply to the runner's confirmation question during the deploy (secrets added, publish approved).

**2. Functionalities**
No new behaviour of its own; it lets the parent prompt reach its pass test.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
No tests of its own. Proof: the deploy prompt's steps could proceed.

**5. Criteria and pass test**
- The parent prompt's acceptance criteria and pass test (above) are the criteria. This continuation adds none.

**Pass test:** the parent's pass test passes after this continuation. **Result:** recorded through the issue's Closed status.

### Prompt 20.3: continuation: smoke recovery

- **Kind:** continuation
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium (same runner conversation as the deploy prompt)
- **Branch:** `feat/replit-deploy-slice2`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
A recovery turn after the signed-out smoke on the deployed address failed or stalled, so the smoke could finish.

**2. Functionalities**
No new behaviour of its own; it lets the parent prompt reach its pass test.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
The signed-out smoke run again: `E2E_BASE_URL=<deployed address> npm run test:e2e`.

**5. Criteria and pass test**
- The parent prompt's acceptance criteria and pass test (above) are the criteria. This continuation adds none.

**Pass test:** the parent's pass test passes after this continuation. **Result:** recorded through the issue's Closed status.

### Prompt 20.4: merge of `feat/replit-deploy-slice2`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `feat/replit-deploy-slice2`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `feat/replit-deploy-slice2` into `main`, after owner sign-off, and the issue's close-out record. It carries the deploy record in `docs/ARCHITECTURE.md` (the two named sections).

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 21: Slice 2 review fixes

- **Depends on:** 19
- **Changes:** `playwright.config.ts`, `src/web/features/identity/AccountPage.tsx`, `tests/e2e/auth.spec.ts` (the three files the merge shows)
- **Status:** Closed (GitHub, Dec 7, 2026). Merged into `main` as `eb581bd` ("Merge slice 2 review fixes"). New entry in this pass; LIKELY for what the findings were, CONFIRMED for the three files and the merge. (The earlier lists called it GitHub issue 21.)

Prompts for this issue, in order: 21.1: build; 21.2: merge of `fix/review-findings-slice2`.

### Prompt 21.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/review-findings-slice2`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
- The fixes for the findings of the Issue 19 review: one commit, "Fix slice 2 review findings", touching the three files above.

*Steps as planned*
1. Fix each finding the Issue 19 report marked blocking, in the files above only.
2. Run the project checks, including the e2e run.

**Stop line:** stop once the pass test passes. No new features and no edits outside the files the fixes need.

**2. Functionalities**
- The blocking findings from the Issue 19 review are settled before the deploy. The findings themselves are in GitHub issue 21 and are not repeated here (LIKELY).

**3. Data structures and algorithms**
- No schema change and no new file. The touched files are the Playwright config, the account screen and the signed-in e2e spec.

**4. Testing**
Test files this prompt owned or changed: `tests/e2e/auth.spec.ts`
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (all four profiles)*
- The findings marked blocking in the Issue 19 report are settled.
- The slice 2 walks still work.

**Pass test:** `npm run check && npm test && npm run test:e2e` pass with a disposable database, and the Issue 19 blocking findings are shown settled.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 21.2: merge of `fix/review-findings-slice2`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `fix/review-findings-slice2`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `fix/review-findings-slice2` into `main`, after owner sign-off, and the issue's close-out record. The merge commit is `eb581bd` ("Merge slice 2 review fixes").

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 22: Clerk Core 3 upgrade

- **Depends on:** 20 (hosted sign-in was blocked on the deployed address), and 21
- **Changes:** `package.json`, `package-lock.json`, `src/web/main.tsx`, `src/web/features/identity/AccountPage.tsx`, `AuthControls.tsx`, `SecurityPage.tsx`, `SignInPage.tsx`, `SignUpPage.tsx` (the eight files the merge shows)
- **Status:** Closed (GitHub, Dec 7, 2026). Merged into `main` as `834d023` ("Merge branch 'fix/clerk-core3'"); the web package is `@clerk/react` since this change. New entry in this pass; LIKELY for the reason and the redeploy detail, CONFIRMED for the eight files and the merge.

Prompts for this issue, in order: 22.1: build; 22.2: merge of `fix/clerk-core3`; 22.3: redeploy; 22.4: continuation: dev-database sync.

### Prompt 22.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/clerk-core3`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
- One commit, "Upgrade Clerk packages to Core 3", touching the eight files above. A redeploy followed.

*Steps as planned*
1. Upgrade the Clerk packages to Core 3 and adjust the five identity screens and `main.tsx` to the new package.
2. Run the project checks, including the e2e run.
3. Redeploy and walk the hosted sign-in by hand with the owner.

**Stop line:** stop once the pass test passes. No new Clerk features and no key changes.

**2. Functionalities**
- Hosted sign-in works on the deployed address with the upgraded Clerk packages, so a Tinkerer, an Aspiring Creator and an Independent Interactive Artist can sign in there.

**3. Data structures and algorithms**
- No schema change. The identity screens move from `@clerk/clerk-react` to `@clerk/react`; the session token still goes to the server as `Authorization: Bearer`.

**4. Testing**
Test files this prompt owned or changed: none (no new or changed test file is named).
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Tinkerer, Aspiring Creator, Independent Interactive Artist)*
- The signed-out universe is unchanged apart from the sign-in link.
- Sign-in works on the hosted form on the deployed address.

**Pass test:** `npm run check && npm test && npm run build && npm run test:e2e` pass; then the hosted sign-in walk succeeds on the deployed address after the redeploy.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 22.2: merge of `fix/clerk-core3`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `fix/clerk-core3`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `fix/clerk-core3` into `main`, after owner sign-off, and the issue's close-out record. The merge commit is `834d023` in the history of `main`.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

### Prompt 22.3: redeploy

- **Kind:** deploy
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
A redeploy of the deployed address with the Core 3 packages, approved or done by the owner.

**2. Functionalities**
Hosted sign-in on the deployed address works with the upgraded Clerk packages.

**3. Data structures and algorithms**
None of its own; the deployment build reads the existing secrets.

**4. Testing**
The signed-out smoke on the deployed address (`E2E_BASE_URL=<deployed address> npm run test:e2e`) and the owner's hosted sign-in walk.

**5. Criteria and pass test**
- Sign-in works on the hosted form on the deployed address.
- A returning user gets no duplicate artist; no migration is recorded twice.

**Pass test:** both lines hold on the deployed address. **Result:** recorded through the issue's Closed status.

### Prompt 22.4: continuation: dev-database sync

- **Kind:** continuation
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium (same runner conversation as the redeploy prompt)
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The development database brought level with the deployed one so local runs and the test user match what the deployed address holds.

**2. Functionalities**
No new behaviour of its own; it lets the parent prompt reach its pass test.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
The Issue 4 and Issue 16 store tests run again against the synced disposable database, no skips.

**5. Criteria and pass test**
- The parent prompt's acceptance criteria and pass test (above) are the criteria. This continuation adds none.

**Pass test:** the parent's pass test passes after this continuation. **Result:** recorded through the issue's Closed status.

---

# AugmentrART issues, slice 3 (workspace, publishing, admin panel, library templates)

Build in the order shown, after slice 2 is complete on `main` (it is, at `a94951a`). Read `AGENTS.md`, `docs/ARCHITECTURE.md` (especially "Slice 3 amendments") and `docs/DESIGN.md` (especially the slice 3 section) first. This list is a plan. It is not a go to start any issue; each issue starts when the owner sends a prompt for it, and a planning answer is never an implementation go. The "Rules for every issue" of the slice 1 list above apply unchanged, with these additions for slice 3:

- Any issue that touches sign-in or identity names its **deployed-walk proof** and does not count the local `@clerk/testing` pass as proof of the hosted form. The walks run in Issue 40. CONFIRMED (owner ruling, lesson of slice 2).
- No issue hard-deletes live data. Deletes are `deleted_at` flags. Every write goes through one named function in a store file under `src/server/db/`.
- Keys and ids: slice 3 adds one name, `ADMIN_CLERK_USER_ID`. Its value lives only in `.env` locally and in Replit secrets when deployed. No report, comment, document or commit may quote it, a Clerk key or a token.
- Implementation tool, model and mode for every build issue: Codex, GPT Luna 6.1, Medium, as in slices 1 and 2. The review issue runs on OpenCode Go with Claude Haiku 5.5 in read-and-report mode.

Numbering: the numbers here are labels. Slice 3 issues are labelled 23 to 40 (Issues 21 and 22 are closed and are recorded under slice 2, not in this list). GitHub issues are created in dependency order after the plan is approved; if a number shifts at creation, the created number governs and Muse records the mapping. CONFIRMED (owner ruling, Dec 11, 2026).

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

## Planning set (slice 3)

The supporting proof that ran before the slice, and the prompts that made, revised and merged the slice 3 plan.

### Prompt S3.1: library-pieces proof prompt

- **Kind:** proof
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `proof/library-pieces` (never merged)
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
One proof commit on `proof/library-pieces`, `1fc4edb` ("Add disposable library piece proof seeds"), holding `prototypes/seed-library-pieces.ts`. It is not in `main`.

**2. Functionalities**
Shows that pieces built on Three.js, A-Frame, SVG, p5.js and c2.js run in the sandboxed frame. Issue 36 copies the proven code from it.

**3. Data structures and algorithms**
Seed pieces only: HTML, CSS and JS code fields and the exact library versions used.

**4. Testing**
The proof ran each seed piece in the sandboxed frame. The archive holds the run results; the repo holds only the seed file (LIKELY).

**5. Criteria and pass test**
- Each library piece runs in the frame with no piece error.

**Pass test:** one test piece per library runs. **Result:** proven (LIKELY); the branch was never merged by design.

### Prompt S3.2: planning prompt (slice 3)

- **Kind:** planning
- **Tool:** Claude Code
- **Model:** not recorded in the repo
- **Mode:** planning
- **Branch:** `docs/slice-3-planning`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The slice 3 plan as documents: the slice 3 list (Issues 23 to 40) in `docs/ISSUES.md`, "Slice 3 amendments" in `docs/ARCHITECTURE.md`, the slice 3 section of `docs/DESIGN.md`, and matching changes to `AGENTS.md` and `CLAUDE.md`. Commit `35c33b8`.

**2. Functionalities**
Agents and the owner can start Issues 23 to 40 from a stated plan.

**3. Data structures and algorithms**
Plans for soft delete, the workspace, the version graph, publishing, the admin panel, the directory, templates and profile styling.

**4. Testing**
Documents have no code tests. Proof is the owner's read and sign-off, and the grades (CONFIRMED, LIKELY, ASSUMPTION) set at each load-bearing claim.

**5. Criteria and pass test**
- Every issue states tool, model, mode, pass test and stop line.

**Pass test:** the owner signs the plan off. **Result:** signed off.

### Prompt S3.3: plan revision note (photo consent and styling rulings)

- **Kind:** planning
- **Tool:** Claude Code
- **Model:** not recorded in the repo
- **Mode:** planning
- **Branch:** `docs/slice-3-planning`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The plan revised for the owner's rulings on the opt-in artist directory, the opt-in profile photo with its own consent, and fixed-list profile styling (Dec 11, 2026).

**2. Functionalities**
The plan holds Issues 33 to 35 and 38 as ruled.

**3. Data structures and algorithms**
The consent defaults (both no) and the fixed accent list, as plans.

**4. Testing**
Documents have no code tests. Proof is the owner's read and sign-off, and the grades (CONFIRMED, LIKELY, ASSUMPTION) set at each load-bearing claim.

**5. Criteria and pass test**
- The three rulings appear in the plan and the issues.

**Pass test:** the owner signs off. **Result:** signed off; merged below.

### Prompt S3.4: merge of the planning documents

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** docs/slice-3-planning
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `docs/slice-3-planning` into `main` (merge commit `d386ce9`), carrying the slice 3 planning documents.

**2. Functionalities**
Agents and the owner work from the merged plan. No user-facing behaviour.

**3. Data structures and algorithms**
None. Documents only.

**4. Testing**
Step 0 checks: origin and tips as named. Diff file list: `AGENTS.md`, `CLAUDE.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, `docs/ISSUES.md` (the files the merge commit shows). Remote tip checked with `git ls-remote`.

**5. Criteria and pass test**
- The diff holds only the named documents.
- The remote tip matches the local tip.

**Pass test:** both lines hold. **Result:** merged.

---

## Issue 23: Soft delete foundation

- **Depends on:** 22 (slice 2 complete)
- **Creates:** `src/server/db/migrations/0003_soft_delete.sql`
- **Changes:** `src/core/piece.ts`, `src/server/db/store.ts`, `tests/pieceDocument.test.ts`, `tests/store.test.ts`, `tests/migrate.test.ts` (only if it lists the recorded migrations)
- **Status:** Closed (GitHub, Dec 11, 2026). Merged into the pinned main (`0a23650`).

Prompts for this issue, in order: 23.1: build; 23.2: merge of `feat/soft-delete`.

### Prompt 23.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/soft-delete`

**1. Deliverables**
- Migration `0003_soft_delete.sql`, and changes to `src/core/piece.ts`, `src/server/db/store.ts`, `tests/pieceDocument.test.ts`, `tests/store.test.ts` and `tests/migrate.test.ts`.
- Built as planned. One fact worth stating: the public queries filter deleted rows in SQL; `deletedAt` on the core types is set by no read yet and exists for the core rule (`src/core/piece.ts`, `src/server/db/store.ts`).

*Steps as planned*
1. Migration `0003`: add `deleted_at timestamptz` (null allowed, no default) to `pieces` and to `artists`.
2. In `src/core/piece.ts`, add optional `deletedAt` to `Piece` and to `Artist`, and make `isPublicPiece` false when either is set. Optional fields keep slice 1 callers and tests compiling.
3. In `src/server/db/store.ts`, add "piece not deleted and artist not deleted" to the one `PUBLIC_PIECE` query, to the count query for the list, and "artist not deleted" to the artist query. No other read changes and no new store function.
4. Tests: core cases for both flags; store cases against the disposable database: a soft-deleted piece leaves the list, the total, the piece read and the artist page; a soft-deleted artist removes the artist page and every one of their pieces; clearing `deleted_at` brings them back; seeds unchanged (six public pieces). The tests set `deleted_at` by direct SQL, since no route exists yet.

**Stop line:** stop once the pass test passes. No route, no screen, no delete button, no hard delete. If a slice 1 read does not go through the three queries named in step 3, stop and report; do not edit other files.

**2. Functionalities**
- A deleted piece, and every piece of a deleted artist, leaves the list, the total, the piece page, the render route and the artist page at once, and returns unchanged when `deleted_at` is cleared. The artist page of a deleted artist answers "We could not find that."
- The six public seed pieces are unchanged. No route, screen or delete button exists yet.

**3. Data structures and algorithms**
- Columns `pieces.deleted_at` and `artists.deleted_at`, timestamp, null while live, no default.
- The one `PUBLIC_PIECE` query and the count query add "piece not deleted and artist not deleted"; the artist query adds "artist not deleted". Because the check is a join condition, deleting an artist hides their pieces without changing any piece row.
- Core rule `isPublicPiece`: `active`, has a current version, not deleted, artist not deleted.

**4. Testing**
Test files this prompt owned or changed: `tests/pieceDocument.test.ts`, `tests/store.test.ts`, `tests/migrate.test.ts`
Cases that matter (as planned):
- Tests: core cases for both flags; store cases against the disposable database: a soft-deleted piece leaves the list, the total, the piece read and the artist page; a soft-deleted artist removes the artist page and every one of their pieces; clearing `deleted_at` brings them back; seeds unchanged (six public pieces). The tests set `deleted_at` by direct SQL, since no route exists yet.
Proof: the pass test in part 5.
Result: Passed; the issue is recorded Closed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor, Independent Interactive Artist)*
- A Curious Visitor sees the same six public pieces after the change, and never sees a deleted piece or a piece of a deleted artist, on any public route.
- For an Independent Interactive Artist, a deleted piece or artist leaves every public view at once and returns, unchanged, when restored.
- Running `npm run db:setup` twice adds and changes nothing.

**Pass test:** with a disposable `DATABASE_URL`, `npm run db:setup && npm test && npm run check && npm run test:e2e` pass with no skipped database tests, and `schema_migrations` lists `0001`, `0002` and `0003` once each.

**Result:** passed; recorded by the issue's Closed status.

### Prompt 23.2: merge of `feat/soft-delete`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `feat/soft-delete`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `feat/soft-delete` into `main`, after owner sign-off, and the issue's close-out record. The merge commit is `0a23650` in the history of `main`.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 24: Workspace server

- **Depends on:** 23
- **Creates:** `src/core/pieceRules.ts`, `src/server/requireArtist.ts`, `src/server/db/ownerLookup.ts`, `src/server/db/workspaceStore.ts`, `src/server/features/workspace/routes.ts`, `tests/pieceRules.test.ts`, `tests/workspaceRoutes.test.ts`, `tests/workspaceStore.test.ts`
- **Changes:** `src/server/app.ts`, `src/server/index.ts`
- **Status:** Closed (GitHub, Dec 11, 2026). Merged in `dc384eca0e1c74806cd6be3c512897cf7e3215e2`, Dec 11, 2026; 30 unit tests, check, build and 14 e2e passed.

Prompts for this issue, in order: 24.1: build; 24.2: merge of `feat/workspace-server`.

### Prompt 24.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/workspace-server`

**1. Deliverables**
- `src/core/pieceRules.ts`, `src/server/requireArtist.ts`, `src/server/db/ownerLookup.ts`, `src/server/db/workspaceStore.ts`, the workspace routes file and three tests, plus changes to `app.ts` and `index.ts`.
- No migration: slice 3's first new tables or columns arrive in later issues.
- Built result differs from the first plan: two helper files, `src/server/requireArtist.ts` and `src/server/db/ownerLookup.ts`, hold the shared guard and the owner lookup; and the guard already answers 410 `account_deleted` for a deleted artist, ahead of Issue 26, which adds the deletion itself (`src/server/requireArtist.ts`).

**Owner step first, for the real-Clerk check only:** the owner's Clerk keys stay in `.env`. Never paste a value anywhere.

*Steps as planned*
1. `pieceRules.ts`: plain functions for the title rule (trimmed, 1 to 80 characters, default "Untitled piece") and for making a piece slug from a title (lowercase letters, digits and hyphens, up to 40 characters, a number added until free). No imports from the server or web.
2. `ownerLookup.ts`: one query, artist id and deleted state by Clerk user id. `requireArtist.ts`: the shared guard in "Wiring that every signed-in feature shares" (401, 503, 404 `no_artist`, 410 `account_deleted`), built from the injected readers.
3. `workspaceStore.ts`: list the artist's own non-deleted pieces; create a draft with version 1 (empty code) and the pointer set, in one transaction, retrying the slug number on a unique violation; soft-delete the artist's own piece. All SQL stays here.
4. `routes.ts`: `GET` and `POST /api/workspace/pieces` and `DELETE /api/workspace/pieces/:slug` as in the ARCHITECTURE table. An unknown, deleted or someone else's piece answers 404 `not_found`.
5. Wire it: mount the router in `app.ts` and add `/api/workspace` to the pattern that guards `clerkMiddleware`; `index.ts` passes the store. The server still starts with no keys.
6. Tests: rule cases; route tests with fake readers (401, 503, no artist, deleted artist, list shows only own pieces, create answers a usable slug, delete of own piece, delete of another artist's piece answers 404, no answer holds a Clerk user id); store tests against the disposable database (two creates with the same title get different slugs, two creates at once both succeed, delete leaves the row and hides it from public reads).

**Stop line:** stop once the pass test passes. No screens, no editor or publish routes, no templates, no hard delete. If `requireArtist` cannot be built from the existing readers without editing identity files, stop and report.

**2. Functionalities**
- An Aspiring Creator's first create makes one draft with an address of its own.
- An Independent Interactive Artist can list and delete only their own pieces; a Curious Visitor's routes are unchanged and never show a draft.

**3. Data structures and algorithms**
- Title rule: trimmed, 1 to 80 characters, default "Untitled piece". Slug rule: lowercase letters, digits and hyphens, up to 40 characters, a number added until free.
- Guard `requireArtist`, in order: no keys 503 `auth_not_configured`; no session 401 `unauthorized`; no artist 404 `no_artist`; deleted artist 410 `account_deleted`; else the artist id (found by one query on Clerk user id).
- Create: one transaction making a draft piece, version 1 with empty code, and the pointer; on a slug collision retry with the next number. Delete: set the piece's `deleted_at`. List: own, not deleted. Another artist's or a missing piece answers 404 `not_found`.
- Routes: `GET` and `POST /api/workspace/pieces`, `DELETE /api/workspace/pieces/:slug`.

**4. Testing**
Test files this prompt owned or changed: `tests/pieceRules.test.ts`, `tests/workspaceRoutes.test.ts`, `tests/workspaceStore.test.ts`
Cases that matter (as planned):
- Tests: rule cases; route tests with fake readers (401, 503, no artist, deleted artist, list shows only own pieces, create answers a usable slug, delete of own piece, delete of another artist's piece answers 404, no answer holds a Clerk user id); store tests against the disposable database (two creates with the same title get different slugs, two creates at once both succeed, delete leaves the row and hides it from public reads).
Proof: the pass test in part 5.
Result: passed; merged in `dc384eca0e1c74806cd6be3c512897cf7e3215e2`, Dec 11, 2026; 30 unit tests, check, build and 14 e2e passed.

**5. Criteria and pass test**
*Acceptance criteria (Aspiring Creator, Independent Interactive Artist, Curious Visitor)*
- An Aspiring Creator's first create makes one draft with an address of its own.
- An Independent Interactive Artist can list and delete only their own pieces.
- A Curious Visitor's routes answer exactly as before, with or without keys, and a new draft never appears on any public route.

**Pass test:** `npm run check && npm test && npm run test:e2e` pass with a disposable database. With the owner's keys in `.env`, one header-only call (`Authorization: Bearer` from a signed-in test session) to `GET /api/workspace/pieces` answers 200; report status codes only.

**Result:** passed; merged in `dc384eca0e1c74806cd6be3c512897cf7e3215e2`, Dec 11, 2026; 30 unit tests, check, build and 14 e2e passed.

### Prompt 24.2: merge of `feat/workspace-server`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `feat/workspace-server`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `feat/workspace-server` into `main`, after owner sign-off, and the issue's close-out record. The merge commit is `dc384ec` in the history of `main`.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 25: Workspace screen

- **Depends on:** 24
- **Creates:** `src/web/features/workspace/WorkspacePage.tsx`, `src/web/features/workspace/workspaceApi.ts`
- **Changes:** `src/web/App.tsx`, `src/web/features/identity/AuthControls.tsx`, `src/web/styles.css`, `tests/e2e/auth.spec.ts` (only the assertions on the corner's exact link set)
- **Status:** Closed (GitHub, Dec 11, 2026). Merged in `99a03756b89a8b6fdf34726aafe17d8e1e0acccb`, Dec 11, 2026; check, 30 unit tests, build, and 14 e2e tests passed; the workspace walk passed at 375 and 1280 pixels.

Prompts for this issue, in order: 25.1: build; 25.2: merge of `feat/workspace-web`.

### Prompt 25.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/workspace-web`

**1. Deliverables**
- `WorkspacePage.tsx` and `workspaceApi.ts`, a **Workspace** link in the corner, and changes to `App.tsx`, `styles.css` and the corner assertions in `tests/e2e/auth.spec.ts`.

*Steps as planned*
1. Add the route `/workspace` inside the block that exists only when the Clerk key is set. A signed-out visitor is sent to `/sign-in`.
2. `WorkspacePage` as in `docs/DESIGN.md`: the three groups, row actions, **New piece** (a blank piece until Issue 36), the delete question, and the states for loading, failure, empty, no artist yet and deleted account. Row links go to `/workspace/piece/:slug` and `/workspace/piece/:slug/publish` by address; those screens arrive in later issues.
3. `workspaceApi.ts` sends the Clerk session token as `Authorization: Bearer`, as `identityApi.ts` does.
4. `AuthControls` gains a **Workspace** link when signed in. Styles go in `styles.css`.

**Stop line:** stop once the pass test passes. No editor, no publish, no template chooser. If the corner assertion in `auth.spec.ts` fails for any reason other than the new link, stop and report.

**2. Functionalities**
- A Tinkerer reaches Workspace from the corner in one click. An Aspiring Creator makes a first piece and sees it under Drafts with its state word. An Independent Interactive Artist deletes a piece after one question and it leaves the list.
- Signed-out screens and the no-key app are unchanged.

**3. Data structures and algorithms**
- Screen state: the list from `GET /api/workspace/pieces` grouped by status into Drafts, Published and Archived; states for loading, failure, empty, no artist yet and deleted account.
- Rule: the route exists only inside the keyed block of `App.tsx`; a signed-out visitor is sent to `/sign-in`.

**4. Testing**
Test files this prompt owned or changed: `tests/e2e/auth.spec.ts`
Proof: the pass test in part 5.
Result: passed; merged in `99a03756b89a8b6fdf34726aafe17d8e1e0acccb`, Dec 11, 2026; check, 30 unit tests, build, and 14 e2e tests passed; the workspace walk passed at 375 and 1280 pixels; the no-key build was clean.

**5. Criteria and pass test**
*Acceptance criteria (Tinkerer, Aspiring Creator, Independent Interactive Artist, Curious Visitor)*
- A Tinkerer signs in and reaches **Workspace** from the corner in one click.
- An Aspiring Creator makes a first piece and sees it under Drafts with its state word.
- An Independent Interactive Artist deletes a piece after one question and it leaves the list.
- A Curious Visitor's signed-out screens look and work as before.
- With no Clerk key set the app shows no Workspace link and no workspace route.
- At 375 and 1280 pixels there is no sideways scrolling and every control is keyboard reachable and at least 44 pixels to tap.

**Pass test:** after `npm run check && npm test && npm run build && npm run test:e2e`, confirm each criterion in a browser at 375 and 1280 pixels against a disposable database, once with the keys and once with none. Deployed-walk proof: none for this issue beyond the Workspace link, which Issue 40 includes in its sign-in walk.

**Result:** passed; merged in `99a03756b89a8b6fdf34726aafe17d8e1e0acccb`, Dec 11, 2026; check, 30 unit tests, build, and 14 e2e tests passed; the workspace walk passed at 375 and 1280 pixels; the no-key build was clean.

---

### Prompt 25.2: merge of `feat/workspace-web`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `feat/workspace-web`
- **Grade:** CONFIRMED (merge commit and parents from git history; the rejected first push and the remade merge from the closing comment on GitHub issue 25). The repo does not record this prompt's own text.

**1. Deliverables**
The verified merge of `feat/workspace-web` (tip `66a530a`) into `main`, after owner sign-off, and the issue's close-out record. The first merge push was rejected because `main` had advanced; the merge was remade on the re-pinned `main`. The merge commit is `99a03756b89a8b6fdf34726aafe17d8e1e0acccb`.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged; the issue is recorded Closed.

---

## Issue 26: Account deletion

- **Depends on:** 23
- **Creates:** none
- **Changes:** `src/server/db/identityStore.ts`, `src/server/features/identity/routes.ts`, `src/web/features/identity/AccountPage.tsx`, `src/web/features/identity/identityApi.ts`, `src/web/styles.css`, `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`
- **Status:** Closed: merged to `main` in merge commit `83629dddcb62f3fce58586081c29a3b7ba40aab9` on Dec 11, 2026; `npm run check`, 31 unit tests, build, and 14 e2e tests passed. The by-hand deletion walk was blocked for want of a throwaway Clerk account and is carried to Issue 40.

Prompts for this issue, in order: 26.1: build; 26.2: merge of `feat/account-delete`.

### Prompt 26.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/account-delete`
- Built on branch feat/account-delete.

**1. Deliverables**
- Changed files: `src/server/db/identityStore.ts`, `src/server/features/identity/routes.ts`, `src/web/features/identity/AccountPage.tsx`, `src/web/features/identity/identityApi.ts`, `src/web/styles.css`, `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`, and `docs/ISSUES.md`. No new files, no migration.

**Owner step first, for the by-hand check only:** one throwaway account in the Clerk development instance. The e2e test user is never deleted.

*Steps as planned*
1. `identityStore.ts`: the find function also tells whether the artist is deleted; add `softDeleteByClerkUserId` setting `deleted_at` where it is null. The row, its slug and its Clerk link stay.
2. `routes.ts`: `DELETE /api/me` answers 204. `GET` and `PATCH /api/me` answer 410 `{ "error": "account_deleted" }` for a deleted artist, and lazy creation never makes a second artist for that Clerk user.
3. `AccountPage`: a quiet "Delete my account" button at the bottom, one question as written in `docs/DESIGN.md`, and after deletion the plain message "Your account was deleted. Contact the admin to bring it back." with a sign-out link.
4. Tests: route cases (204, then 410 on `GET`, `PATCH` and a second `DELETE`; no new artist created on the next `GET`); store cases (the row remains, the slug stays reserved, public reads hide the artist and every piece of theirs; clearing `deleted_at` restores them).

**Stop line:** stop once the pass test passes. No hard delete, no removal of the Clerk user, no restore screen (the admin panel restores), no data export.

**2. Functionalities**
- An Independent Interactive Artist can delete their account: their artist page and every piece answer "We could not find that." at once, and signing in again never makes a second artist. The admin can restore.
- The Clerk user and the sign-in itself are untouched.

**3. Data structures and algorithms**
- `softDeleteByClerkUserId` sets `artists.deleted_at` where it is null; the row, slug and `clerk_user_id` stay, which is why lazy creation cannot make a second artist.
- `DELETE /api/me` answers 204; later `GET`, `PATCH` and `DELETE` answer 410 `account_deleted`.
- Screen: a quiet "Delete my account" button, one question, then the plain deleted message with a sign-out link.

**4. Testing**
Test files this prompt owned or changed: `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`
Cases run: route cases (204, then 410 on `GET`, `PATCH` and a second `DELETE`; no new artist created on the next `GET`); store cases (the row remains, the slug stays reserved, public artist and piece reads and the public list hide them; clearing `deleted_at` restores them).
- `npm run check`: PASS.
- `DATABASE_URL=postgresql:///augmentrart_scratch npm test`: PASS, 31 tests.
- `npm run build`: PASS.
- `npm run test:e2e`: PASS, 14 tests across phone and desktop. Initial Chromium launch failed before tests with MachPortRendezvousServer permission error 1100; the documented elevated rerun with a fresh in-clone `TMPDIR` passed. The bundled browser had no quarantine attribute.
- By-hand deletion at 375 and 1280 pixels: BLOCKED; no throwaway Clerk development account was supplied or created. The configured e2e user was not deleted.
- Deployed-walk proof: BLOCKED; Issue 40 owns the live-site walk and no throwaway account is available.

**5. Criteria and pass test**
*Acceptance criteria (Independent Interactive Artist, Curious Visitor)*
- An Independent Interactive Artist can delete their account; their artist page and all their pieces answer "We could not find that." at once, and signing in again does not create a second artist.
- A Curious Visitor never sees them in any list or page.

The route and store criteria pass in automated tests. The visible delete flow was built to the stated wording; the by-hand viewport deletion check is blocked until the owner creates a throwaway account. The deployed walk remains for Issue 40.

Plan difference: the account screen invokes DELETE through the existing injected profile-fetch function to preserve the feature import boundary; no user-facing wording or route behavior differs from the plan.

**Pass test:** `npm run check`, `npm test`, `npm run build` and `npm run test:e2e` pass with the disposable database. By-hand deletion at 375 and 1280 pixels is blocked because no throwaway Clerk development account was supplied or created; the e2e test user was preserved. **Deployed-walk proof:** deferred to Issue 40, which uses a throwaway account on the live site and admin restoration.

**Result:** automated pass; by-hand and deployed walks blocked as recorded above. Issue remains Open pending merge and owner follow-up.

### Prompt 26.2: merge of `feat/account-delete`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off (planned)
- **Branch:** `feat/account-delete`
- **Grade:** ASSUMPTION (planned form; not yet written or run)

**1. Deliverables**
The planned verified merge of `feat/account-delete` into `main`, after owner sign-off, and the issue's close-out record.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged to `main` with merge commit `83629dddcb62f3fce58586081c29a3b7ba40aab9`; new remote `main` tip `83629dddcb62f3fce58586081c29a3b7ba40aab9`.

---

## Issue 27: Editor server and version graph

- **Depends on:** 24
- **Creates:** `src/server/db/migrations/0004_version_graph.sql`, `src/core/versionRules.ts`, `src/server/db/editorStore.ts`, `src/server/features/editor/routes.ts`, `tests/versionRules.test.ts`, `tests/editorRoutes.test.ts`, `tests/editorStore.test.ts`
- **Changes:** `src/server/app.ts`, `src/server/index.ts`, `tests/migrate.test.ts` (only if it lists the recorded migrations)
- **Status:** Closed. Merged to `main` in merge commit `1a25bf22ca94d26ac38b695d1459c386d49d29d4` on Dec 11, 2026; 36 unit tests, check, build, and 14 e2e tests passed; migration 0004 is idempotent; the stale-save guard and version graph were proven.

Prompts for this issue, in order: 27.1: build; 27.2: merge of `feat/editor-server`.

### Prompt 27.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/editor-server`

**1. Deliverables**
- Added `src/server/db/migrations/0004_version_graph.sql`, `src/core/versionRules.ts`, `src/server/db/editorStore.ts`, `src/server/features/editor/routes.ts`, `tests/versionRules.test.ts`, `tests/editorRoutes.test.ts` and `tests/editorStore.test.ts`.
- Changed `src/server/app.ts`, `src/server/index.ts`, `tests/migrate.test.ts` and this prompt entry in `docs/ISSUES.md`.
- Built as planned; no scope or behavior differences.

*Steps as planned*
1. Migration `0004`: add `parent_version_id integer` (null allowed, references `piece_versions(id)`) and `deleted_at timestamptz` to `piece_versions`. Seed versions keep a null parent.
2. `versionRules.ts`: plain functions for the code limits (each field up to 100,000 characters) and for choosing the undo target (the nearest not-deleted ancestor of the current version).
3. `editorStore.ts`: read a piece for its owner with its current version and the not-deleted versions list; rename; save (lock the piece row, check `baseVersionId` is the current version, insert the next number, parent = base, move the pointer, bump `updated_at`); undo; restore (new version copying an old one, parent = the current version); soft-delete a version (never the current one). No statement updates the code fields of an existing version.
4. `routes.ts`: the six editor routes in the ARCHITECTURE table, owner only, with `stale`, `nothing_to_undo`, `current_version`, 400 with the field, and 404 `not_found`.
5. `app.ts`: mount the router, add `/api/editor` to the `clerkMiddleware` pattern and raise the JSON body limit to 1 MB, with 413 `{ "error": "too_large" }` for a body over it. `index.ts` passes the store.
6. Tests: rule cases (limits, undo target skips a deleted ancestor); route cases with fake readers (every error answer; save makes version N+1 with the right parent; restore copies content; another artist's piece answers 404; no answer holds a Clerk user id); store cases against the disposable database (the old row is unchanged after a save, two saves at once get different numbers and one answers `stale`, a deleted version leaves the list but its children stay, a migration `0004` run on a database with the seeds leaves the six public pieces).

**Stop line:** stop once the pass test passes. No screens, no AI fields, no publish route, no fork. If a save would need to edit an existing version row, stop and report.

**2. Functionalities**
- An Aspiring Creator's save makes a new version and keeps the old one. An Independent Interactive Artist can undo, restore an earlier version as a new version, and remove a version that is not current; nothing already saved is changed.
- A published piece changes publicly only when its pointer moves.

**3. Data structures and algorithms**
- Columns `piece_versions.parent_version_id` (references `piece_versions`, null allowed) and `piece_versions.deleted_at`. Seed versions keep a null parent.
- Save: lock the piece row, require `baseVersionId` to equal the current version (else 409 `stale`), insert the next version number with parent = base, move the pointer, bump `updated_at`. Two saves at once cannot take one number.
- Undo: move the pointer to the nearest not-deleted ancestor (409 `nothing_to_undo` if none). Restore: a new row copying an old one, parent = the current version. Remove: set `deleted_at`, never on the current version (409 `current_version`).
- Limits: each code field up to 100,000 characters (400 with the field); JSON body limit 1 MB (413 `too_large`).

**4. Testing**
Test files this prompt owned or changed: `tests/versionRules.test.ts`, `tests/editorRoutes.test.ts`, `tests/editorStore.test.ts`, `tests/migrate.test.ts`
Cases that matter (as planned):
- Rules: each code field accepts 100,000 characters and rejects 100,001; undo skips a deleted ancestor.
- Routes: guard and validation answers, stale save, no undo target, current-version delete, missing and foreign piece 404s, version N+1 with the right parent, restore copies all code fields, no answer exposes a Clerk user id, and an oversized JSON body returns 413 `too_large`.
- Store against `augmentrart_scratch`: old version code is unchanged after save; concurrent saves produce one new version and one `stale`; restore, undo, soft delete, child links and the six public seeds behave as planned.
- Migration idempotency: fresh setup records `0001` through `0004` once each; the second run adds none.
- Verification: `npm test` passed (36 tests, no skips); `npm run check` passed; `npm run build` passed; `npm run test:e2e` passed (14 tests, phone and desktop); the owner's header-only `GET /api/editor/pieces/:slug` returned status 200. A source check found no store statement updates existing version code fields.
- Result: pass.

**5. Criteria and pass test**
*Acceptance criteria (Aspiring Creator, Independent Interactive Artist, Curious Visitor)*
- An Aspiring Creator's save makes a new version and keeps the old one.
- An Independent Interactive Artist can undo, restore an earlier version as a new version, and remove a version that is not current; nothing already saved is ever changed.
- A Curious Visitor's public routes answer as before, and see a published piece change only when its pointer moves.

**Pass test:** `npm run check && npm test && npm run test:e2e` pass with a disposable database and no skipped database tests; with the owner's keys, one header-only call to `GET /api/editor/pieces/:slug` for the owner's own piece answers 200; status codes only.

**Result:** built and pass test passed on `feat/editor-server`.

### Prompt 27.2: merge of `feat/editor-server`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off (planned)
- **Branch:** `feat/editor-server`
- **Grade:** ASSUMPTION (planned form; not yet written or run)

**1. Deliverables**
The planned verified merge of `feat/editor-server` into `main`, after owner sign-off, and the issue's close-out record.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged to `main` with merge commit `1a25bf22ca94d26ac38b695d1459c386d49d29d4`; new remote `main` tip `1a25bf22ca94d26ac38b695d1459c386d49d29d4`.

---

## Issue 28: Editor screen

- **Depends on:** 27, 25
- **Creates:** `src/web/features/editor/EditorPage.tsx`, `src/web/features/editor/EditorPreview.tsx`, `src/web/features/editor/previewDocument.ts`, `src/web/features/editor/editorApi.ts`, `tests/editorParity.test.ts`
- **Changes:** `src/web/App.tsx`, `src/web/styles.css`
- **Status:** Closed — merged to `main` in merge commit `e6c8ae0edce68dfe0bde09f3ec71441e263790b6` on Dec 11, 2026; check, 39 unit tests, build, and 14 e2e tests passed; the editor walk passed at 375px and 1280px.

Prompts for this issue, in order: 28.1: build; 28.2: merge of `feat/editor-web`.

### Prompt 28.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/editor-web`

**1. Deliverables**
- Changed files: `src/web/features/editor/EditorPage.tsx`, `src/web/features/editor/EditorPreview.tsx`, `src/web/features/editor/previewDocument.ts`, `src/web/features/editor/editorApi.ts`, `tests/editorParity.test.ts`, `src/web/App.tsx`, `src/web/styles.css`, and this `docs/ISSUES.md` entry.
- Built result differs: `App.tsx` supplies the editor API, preview component and preview document builder from the composition root to keep feature imports within the repository boundary rule.

*Steps as planned*
1. Add the route `/workspace/piece/:slug` inside the keyed block.
2. `previewDocument.ts`: one plain function from the editor's one state `{ htmlCode, cssCode, generatedCode }` and the title to `buildPieceDocument`. `EditorPreview` shows that string as `srcDoc` in a frame with `sandbox="allow-scripts"` only, accepts the piece-error message only from its own frame, and covers a failed frame with "This piece could not run." with **Undo** and **Try again**.
3. `EditorPage` as in `docs/DESIGN.md`: title, the piece, the prompt box and target picker (disabled except HTML, CSS and JS, with the one plain line), the three code tabs, Save, Undo, Earlier versions with Restore and Remove, the **Publish…** link, and the stale, too-large and leave-with-unsaved-changes states.
4. The preview refreshes a moment after typing stops. Save writes exactly the state shown.
5. `tests/editorParity.test.ts`: the preview document for a state equals `buildPieceDocument` of the same three fields, for an empty, a normal and a closing-tag-in-code case.

**Stop line:** stop once the pass test passes. No AI, no diff or compare view, no autosave, no template chooser, no publish logic (the link only). The editor does not reuse `PieceFrame`.

**2. Functionalities**
- A Tinkerer changes the JS and sees the piece change within a moment, and undoes a break in one click. An Aspiring Creator saves, reloads and sees the same piece. An Independent Interactive Artist restores an earlier version and sees it as a new version.
- The prompt box and the first five targets are shown disabled with one plain line; HTML, CSS and JS work.

**3. Data structures and algorithms**
- One editor state `{ htmlCode, cssCode, generatedCode }`; the preview is always `buildPieceDocument` of it, set as `srcDoc` in a frame with `sandbox="allow-scripts"` only; Save writes exactly that state.
- Rules: the preview refreshes a moment after typing stops; a stale save shows "Load the latest"; leaving with unsaved changes asks once.
- Parity test: the preview document equals `buildPieceDocument` of the same three fields for an empty, a normal and a closing-tag case.

**4. Testing**
Test files this prompt owned or changed: `tests/editorParity.test.ts`
Cases that matter (as planned):
- `tests/editorParity.test.ts`: the preview document for a state equals `buildPieceDocument` of the same three fields, for an empty, a normal and a closing-tag-in-code case.
- `npm run check`: passed.
- `npm test` with `DATABASE_URL=postgresql://localhost/augmentrart_scratch`: passed, 39 tests, no skips.
- `npm run build`: passed.
- `npm run test:e2e` with the configured Clerk keys and the scratch database: passed, 14 existing Playwright tests across phone and desktop.
- Signed-in editor browser walk at 375px and 1280px: passed. Changed JS and saw the preview update; saved and reloaded; saved broken JS, saw the error cover, retried and undid to the last good code; restored an earlier version as a new version; confirmed a stale save and loaded the latest; confirmed the too-large state using a simulated 413 response; confirmed the leave-with-unsaved-changes prompt. Checked no horizontal scrolling and a 44px target picker at both widths.
- The first Chromium launch failed before a check ran with MachPortRendezvousServer permission error 1100. The bundled binary had no quarantine attribute; the task's elevated rerun with a fresh temporary directory inside the clone passed.
- Local Homebrew PostgreSQL 17 was already started; the disposable `augmentrart_scratch` database was used.
Result: passed for the checks and browser cases above.

**5. Criteria and pass test**
*Acceptance criteria (Tinkerer, Aspiring Creator, Independent Interactive Artist)*
- A Tinkerer changes the JS, sees the piece change within a moment, and can undo a break with one click.
- An Aspiring Creator saves and reloads the page and sees the same piece.
- An Independent Interactive Artist restores an earlier version and sees it as a new version in the list.
- Code and preview always show the same source: nothing on the screen changes the piece except the three fields.
- At 375 and 1280 pixels the layout matches `docs/DESIGN.md` with no sideways scrolling, 44-pixel targets and keyboard access.

**Pass test:** `npm run check && npm test && npm run build && npm run test:e2e`, then confirm each criterion in a browser at 375 and 1280 pixels with the keys, against a disposable database. For the broken case, save JS of `(`, see the plain error, press Undo, see the last good version.

**Result:** built on `feat/editor-web`; the pass test passed. Issue remains Open pending merge.

### Prompt 28.2: merge of `feat/editor-web`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off (planned)
- **Branch:** `feat/editor-web`
- **Grade:** ASSUMPTION (planned form; not yet written or run)

**1. Deliverables**
The planned verified merge of `feat/editor-web` into `main`, after owner sign-off, and the issue's close-out record.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged to `main` with merge commit `e6c8ae0edce68dfe0bde09f3ec71441e263790b6`; new remote `main` tip `e6c8ae0edce68dfe0bde09f3ec71441e263790b6`.

---

## Issue 29: Publishing server

- **Depends on:** 27
- **Creates:** `src/core/publishRules.ts`, `src/server/db/publishingStore.ts`, `src/server/features/publishing/routes.ts`, `tests/publishRules.test.ts`, `tests/publishingRoutes.test.ts`, `tests/publishingStore.test.ts`
- **Changes:** `src/server/app.ts`, `src/server/index.ts`
- **Status:** Closed. Merged to `main` in merge commit `ad5e634514884343c68ee5b49b1768efa0cb421b` on Dec 11, 2026; `npm run check`, 43 unit tests, build, and 14 e2e tests passed. The saved-session GET check is recorded as unproven and carried to the issue #40 walk.

Prompts for this issue, in order: 29.1: build; 29.2: merge of `feat/publishing-server`.

### Prompt 29.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/publishing-server`

**1. Deliverables**
- Changed files: `src/core/publishRules.ts`, `src/server/db/publishingStore.ts`, `src/server/features/publishing/routes.ts`, `tests/publishRules.test.ts`, `tests/publishingRoutes.test.ts`, `tests/publishingStore.test.ts`, `src/server/app.ts`, `src/server/index.ts`, and this prompt entry in `docs/ISSUES.md`. No migration.

*Steps as planned*
1. `publishRules.ts`: the allowed status moves (draft to active, active to draft, draft or active to archived, archived to draft), the rule that a publish needs a current version, and the description rule (0 to 1,000 characters, empty allowed).
2. `publishingStore.ts`: read a piece's state for its owner; change status (bumping `updated_at`) with an optional description, in one statement; change the description alone.
3. `routes.ts`: `GET`, `POST .../status` and `PATCH` as in the ARCHITECTURE table, owner only; 409 `not_allowed` for any other move; a description present means set it, absent means leave it as it is.
4. Mount in `app.ts`, add `/api/publishing` to the `clerkMiddleware` pattern; `index.ts` passes the store.
5. Tests: rule cases for every move and every refusal; route cases with fake readers; store cases against the disposable database: after a publish the piece is first in `GET /api/pieces`, readable at its piece and render addresses; after an unpublish or an archive both answer 404; a deleted piece answers 404 and cannot be published; another artist's piece answers 404.

**Stop line:** stop once the pass test passes. No screens, no admin takedown, no scheduled publish, no separate published pointer. If publishing would need a column, stop and report.

**2. Functionalities**
- An Aspiring Creator publishes a draft and it is public at once. An Independent Interactive Artist publishes with or without a description; the description is stored only if given.
- A Curious Visitor sees only active, not-deleted pieces of not-deleted artists.
- Differences from plan: The owner-session GET acceptance check remains unproven; see Testing.

**3. Data structures and algorithms**
- Status moves: draft to active, active to draft, draft or active to archived, archived to draft; any other answers 409 `not_allowed`. A publish needs a current version.
- Description rule: 0 to 1,000 characters, empty allowed. A status change bumps `updated_at` (so a published piece is first in the universe) and sets the description in the same statement when one is given; absent means leave it.
- Routes: `GET /api/publishing/pieces/:slug`, `POST .../status`, `PATCH ...` (description). A deleted, missing or another artist's piece answers 404.

**4. Testing**
Test files: `tests/publishRules.test.ts`, `tests/publishingRoutes.test.ts`, `tests/publishingStore.test.ts`.
- `npm run check`: pass.
- `npm test` against `augmentrart_scratch`: pass, 43 passed, 0 failed, 0 skipped. This includes every allowed and refused move; publish ordering and piece/render visibility; 404 after unpublish and archive; deleted-piece refusal; and other-artist 404.
- `npm run build`: pass.
- `npm run test:e2e` with the configured keys and scratch database: pass, 14 passed, 0 skipped. Chromium needed the specified elevated-access retry after the MachPortRendezvousServer 1100 launch fault.
- Header-only signed-in GET smoke check: blocked; the standalone request returned 401 when reusing the saved e2e browser state. The route tests return 200 with an authenticated fake reader, and the signed-in e2e setup passed, but this separate owner-session check is not proven.

**5. Criteria and pass test**
*Acceptance criteria (Aspiring Creator, Independent Interactive Artist, Curious Visitor)*
- An Aspiring Creator publishes a draft and it is public at once.
- An Independent Interactive Artist publishes with a description, or without one, and the description is stored only if given.
- A Curious Visitor sees only active, not-deleted pieces of not-deleted artists, on every public route.

**Pass test:** `npm run check`, `npm test`, `npm run build` and `npm run test:e2e` pass with the disposable database and no skipped tests. Result: all automated checks pass; the separate owner-session GET remains blocked as recorded in part 4.

**Result:** built; automated pass tests passed, owner-session GET awaiting a valid session proof.

### Prompt 29.2: merge of `feat/publishing-server`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off (planned)
- **Branch:** `feat/publishing-server`
- **Grade:** ASSUMPTION (planned form; not yet written or run)

**1. Deliverables**
The planned verified merge of `feat/publishing-server` into `main`, after owner sign-off, and the issue's close-out record.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged to `main` with merge commit `ad5e634514884343c68ee5b49b1768efa0cb421b`; new remote `main` tip `ad5e634514884343c68ee5b49b1768efa0cb421b`.

---

## Issue 30: Publishing screen

- **Depends on:** 29, 28
- **Creates:** `src/web/features/publishing/PublishPage.tsx`, `src/web/features/publishing/publishingApi.ts`
- **Changes:** `src/web/App.tsx`, `src/web/styles.css`
- **Status:** Closed — merged to `main` in merge commit `b311a9f690b298a3fcfb01ea024149a096c21004` on Dec 11, 2026; `npm run check`, 43 unit tests, build, and 14 e2e tests passed; the publishing walk passed at 375 and 1280 pixels.

Prompts for this issue, in order: 30.1: build; 30.2: merge of `feat/publishing-web`.

### Prompt 30.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/publishing-web`

**1. Deliverables**
- `src/web/features/publishing/PublishPage.tsx`
- `src/web/features/publishing/publishingApi.ts`
- Changes to `src/web/App.tsx` and `src/web/styles.css`
- This prompt's result in `docs/ISSUES.md`

*Steps as planned*
1. Add the route `/workspace/piece/:slug/publish` inside the keyed block.
2. `PublishPage` as in `docs/DESIGN.md`: the state word, the description box prefilled with the current description, **Publish with this description** and **Publish without a description** side by side for a draft, and the moves for the other states in plain words. The skip choice is always visible; the description is never required.
3. After a move, the plain confirmation line and a link to the public address or the universe.

Built result differs from the design: archive and restore also show plain confirmation lines with a link back to the workspace, fulfilling prompt 30.1's after-each-move requirement.

**Stop line:** stop once the pass test passes. No scheduling, no sharing buttons, no editing of code on this page.

**2. Functionalities**
- An Aspiring Creator publishes a first piece and finds it in the universe. An Independent Interactive Artist is asked for a description in their own words, can skip it in one click, and can unpublish to drafts with nothing lost.
- A Curious Visitor sees the title and the description it was published with, and nothing from drafts.

**3. Data structures and algorithms**
- Screen shows the state word, the description box prefilled, **Publish with this description** and **Publish without a description** side by side for a draft, and the other moves in plain words.
- After each move: the plain confirmation line and a link to the public address or the universe.

**4. Testing**
Test files this prompt owned or changed: none (the issue names no test file).
- `npm run check`: pass.
- `npm test` with `DATABASE_URL` set to the disposable `augmentrart_scratch`: pass, 43 passed, 0 failed, 0 skipped.
- `npm run build`: pass.
- `npm run test:e2e` with the configured Clerk keys and scratch database: pass, 14 passed on phone and desktop. The first browser launch stopped before tests with the known MachPortRendezvousServer 1100 error; after the prescribed elevated retry, the suite passed.
- Browser publishing walk at 375 and 1280 pixels: pass at both widths. Published with a description and found the piece in the universe; unpublishing preserved it and hid it publicly; published without a description; archived and restored it to drafts; confirmed the public page showed the published description and no draft data; confirmed keyboard focus, 44-pixel targets, layout and no sideways scroll.

**5. Criteria and pass test**
*Acceptance criteria (Aspiring Creator, Independent Interactive Artist, Curious Visitor)*
- An Aspiring Creator publishes a first piece and finds it in the universe under their name.
- An Independent Interactive Artist is asked for a description in their own words at publish, can skip it in one click, and can unpublish to get back to drafts with nothing lost.
- A Curious Visitor sees the published piece with the title and the description it was published with, and nothing from drafts.
- At 375 and 1280 pixels the layout matches `docs/DESIGN.md`, with no sideways scrolling, 44-pixel targets and keyboard access.

**Pass test:** `npm run check && npm test && npm run build && npm run test:e2e`, then confirm each criterion in a browser at 375 and 1280 pixels with the keys, against a disposable database: publish with a description, unpublish, publish without one, put away, move to drafts.

**Result:** pass. Aspiring Creator publishes a first piece and finds it in the universe under their name: pass at 375 and 1280 pixels. Independent Interactive Artist can publish with a description or skip it, then unpublish with the description intact: pass at both widths. Curious Visitor sees the published title and description, while drafts and archived pieces are hidden: pass at both widths. Layout, 44-pixel targets, keyboard access and no sideways scrolling: pass at both widths. No scheduling, sharing controls or code editing were added.

### Prompt 30.2: merge of `feat/publishing-web`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off (planned)
- **Branch:** `feat/publishing-web`
- **Grade:** ASSUMPTION (planned form; not yet written or run)

**1. Deliverables**
The planned verified merge of `feat/publishing-web` into `main`, after owner sign-off, and the issue's close-out record.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged to `main` with merge commit `b311a9f690b298a3fcfb01ea024149a096c21004`; new remote `main` tip `b311a9f690b298a3fcfb01ea024149a096c21004`.

---

## Issue 31: Admin server

- **Depends on:** 23, 29
- **Creates:** `src/server/db/adminStore.ts`, `src/server/features/admin/routes.ts`, `tests/adminRoutes.test.ts`, `tests/adminStore.test.ts`
- **Changes:** `src/server/app.ts`, `src/server/index.ts`, `.env.example`
- **Status:** Closed. Merged to `main` in merge commit `51c4ea87399e1264faad625d200a4c2d73cbbbbb` on Dec 11, 2026; check, build, 46 unit tests, and 14 e2e tests passed. The live non-admin 403 remains unproven and is carried to the Issue 40 walk.

Prompts for this issue, in order: 31.1: build; 31.2: merge of `feat/admin-server`.

### Prompt 31.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/admin-server`

**1. Deliverables**
- Changed files: `.env.example`, `docs/ISSUES.md`, `src/server/app.ts`, `src/server/db/adminStore.ts`, `src/server/features/admin/routes.ts`, `src/server/index.ts`, `tests/adminRoutes.test.ts`, `tests/adminStore.test.ts`.
- `.env.example` adds `ADMIN_CLERK_USER_ID` with no value. The admin store lists up to 500 artists and pieces and only sets or clears their `deleted_at`; the routes add the guard and the five planned endpoints. The app mounts the routes and Clerk middleware covers `/api/admin`.
- Plan difference: the directory flag is read from the artist row when that column exists and defaults to false on the current schema, which does not yet have it.
- Plan difference: the configured e2e test account's header-only request returned 200, so the required live 403 for a non-admin account could not be demonstrated with the supplied account.

**Owner step first:** put your own Clerk user id in `.env` as `ADMIN_CLERK_USER_ID`. Never paste the value into chat, a document or a commit.

Built on branch `feat/admin-server`.

*Steps as planned*
1. `.env.example` gains the name `ADMIN_CLERK_USER_ID` with no value.
2. `adminStore.ts`: list all artists and all pieces with the fields in the ARCHITECTURE admin section (never a Clerk id or email); set or clear `deleted_at` on a piece; set or clear `deleted_at` on an artist. No other write.
3. `routes.ts`: the guard (name unset 503 `admin_not_configured`; no session 401; any other user 403 `forbidden`) and the five routes in the ARCHITECTURE table. `index.ts` passes the name as read from the environment.
4. Mount in `app.ts` and add `/api/admin` to the `clerkMiddleware` pattern.
5. Tests: guard cases; route cases with fake readers; answers hold no `clerk` text and no email; no route edits code, status, bio or consent (those calls answer 404); store cases against the disposable database: delete and restore of a piece and of an artist have the public effects of Issue 23, row counts never fall, a piece of a deleted artist shows as hidden with its artist.

**Stop line:** stop once the pass test passes. No screen, no hard delete, no editing of any piece or bio, no second admin, no event log.

**2. Functionalities**
- The owner, signed in as admin, lists every artist and piece and can delete and restore either. A piece or page the admin deleted leaves every public view and the owner artist's workspace at once, and publishing cannot bring it back.
- Any other signed-in person is refused.

**3. Data structures and algorithms**
- Guard: the name unset gives 503 `admin_not_configured`; no session 401; another user 403 `forbidden`; else allowed.
- Reads: all artists and all pieces, newest change first, up to 500 rows each, never a Clerk id or email. Writes: set or clear `deleted_at` on a piece or an artist; no other write; no hard delete.
- Routes: `GET /api/admin/me`, `GET /api/admin/artists`, `GET /api/admin/pieces`, `PATCH /api/admin/artists/:slug` and `PATCH /api/admin/pieces/:slug` with `{ deleted }`. Each write answers the changed row.

**4. Testing**
Test files this prompt owned or changed: `tests/adminRoutes.test.ts`, `tests/adminStore.test.ts`
- Pass: `npm run check`.
- Pass: `npm test` against `augmentrart_scratch` (46 passed, 0 failed); includes 503, 401 and 403 guard cases, approved answer shapes, forbidden mutation paths (404), piece and artist delete/restore, public and workspace effects, publishing refusal, hidden-artist annotation, and stable row counts.
- Pass: `npm run build`.
- Pass: `npm run test:e2e` (14 passed) after the documented Chromium retry.
- Pass: header-only `/api/admin/me` without a session returned 401; the configured session returned 200.
- Not passed: the required live 403 call using the configured e2e test user. Its configured session returned 200, and no second-user session was supplied. The route-level fake-reader 403 case passes.
- Not run: deployed walk on the hosted sign-in form (Issue 40).

**5. Criteria and pass test**
*Acceptance criteria (Independent Interactive Artist, Curious Visitor, the owner as sole admin)*
- The owner, signed in as the admin, lists every artist and piece and can delete and restore either.
- An Independent Interactive Artist's piece or page that the admin deleted leaves every public view and their workspace at once, and publishing cannot bring it back.
- A Curious Visitor never sees deleted rows. Any other signed-in person is refused.

**Pass test:** `npm run check`, `npm test`, `npm run build` and `npm run test:e2e` pass with the disposable database. The configured session returned 200 and the signed-out call returned 401. The e2e test user's expected 403 is not proven because the configured session is authorized as admin; no second user was supplied or created. The route-level 403 test passes. **Deployed-walk proof:** the owner signs in on the hosted form on the live site and opens the admin lists (Issue 40); not run.

**Result:** build and code checks pass; the full pass test is incomplete pending a non-admin session for the live 403 call. The issue status remains Open.

### Prompt 31.2: merge of `feat/admin-server`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off (planned)
- **Branch:** `feat/admin-server`
- **Grade:** ASSUMPTION (planned form; not yet written or run)

**1. Deliverables**
The planned verified merge of `feat/admin-server` into `main`, after owner sign-off, and the issue's close-out record.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged to `main` with merge commit `51c4ea87399e1264faad625d200a4c2d73cbbbbb`; new remote `main` tip `51c4ea87399e1264faad625d200a4c2d73cbbbbb`. The verified diff contains exactly `.env.example`, `docs/ISSUES.md`, `src/server/app.ts`, `src/server/db/adminStore.ts`, `src/server/features/admin/routes.ts`, `src/server/index.ts`, `tests/adminRoutes.test.ts`, and `tests/adminStore.test.ts`. Check, build, 46 unit tests, and 14 e2e tests passed. The live non-admin 403 remains unproven and is carried to the Issue 40 walk.

---

## Issue 32: Admin screen

- **Depends on:** 31
- **Creates:** `src/web/features/admin/AdminPage.tsx`, `src/web/features/admin/adminApi.ts`
- **Changes:** `src/web/App.tsx`, `src/web/styles.css`
- **Status:** Closed. Merged to `main` in merge commit `d3e5cdc47f6e562210e4460e8b05f7d12af81c27` on Dec 11, 2026; check, 46 unit tests, build, and 14 e2e tests passed; the admin walk passed at both widths; the live non-admin browser check was blocked and carried to the Issue 40 walk.

Prompts for this issue, in order: 32.1: build; 32.2: merge of `feat/admin-web`.

### Prompt 32.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/admin-web`

**1. Deliverables**
- Exact changed files: `src/web/features/admin/AdminPage.tsx`, `src/web/features/admin/adminApi.ts`, `src/web/App.tsx`, `src/web/styles.css`, `docs/ISSUES.md`.
- Differences from the plan text: none.

*Steps as planned*
1. Add the route `/admin` inside the keyed block, with no link anywhere.
2. `AdminPage` asks `GET /api/admin/me` first; for anyone who is not the admin, or signed out, it shows "We could not find that." with a link home. For the admin: the two lists, a filter box on each, and one Delete or Restore button per row with one question, as in `docs/DESIGN.md`.
3. The row updates from the answer; no second read.

**Stop line:** stop once the pass test passes. No code viewer, no bulk actions, no counters or charts, no hard delete.

**2. Functionalities**
- The owner deletes and restores a piece and an artist from `/admin` and sees the change on the public site. Anyone else who opens `/admin` sees "We could not find that." and nothing else.

**3. Data structures and algorithms**
- Rule: the screen asks `GET /api/admin/me` first; only a 200 shows the two lists, each with a filter box (name or address) and one Delete or Restore button per row with one question.
- The row updates from the write's answer; there is no second read. No link to `/admin` exists anywhere.

**4. Testing**
Test files this prompt owned or changed: none (no new or changed test file is named).
Proof and results:
- `npm run check`: PASS.
- `npm test` with `DATABASE_URL=postgresql:///augmentrart_scratch`: PASS, 46/46.
- `npm run build`: PASS.
- `npm run test:e2e`: PASS, 14/14 at 375 and 1280 pixels. Chromium first hit the documented MachPortRendezvous error 1100; after checking that quarantine was absent and retrying with elevated access and fresh clone-local `TMPDIR`, the suite passed.
- Admin browser walk at 375 and 1280 pixels: PASS for signed-out denial, simulated non-admin 403 denial, filters, delete and restore for a piece and artist, public visibility changing and returning, no `/admin` link, no sideways scrolling, keyboard tab access and 44-pixel targets.
- Live non-admin Clerk browser session: BLOCKED; only the configured admin test user was available. The server's non-admin 403 behavior passes `tests/adminRoutes.test.ts`, and the browser's 403 response path was exercised with a mocked response.
Result: checks passed; live non-admin session check blocked as recorded above.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor, Independent Interactive Artist, the owner as sole admin)*
- A Curious Visitor or any non-admin who opens `/admin` sees "We could not find that." and nothing else.
- The owner deletes and restores a piece and an artist from the panel and sees the change on the public site.
- At 375 and 1280 pixels the layout matches `docs/DESIGN.md`, with no sideways scrolling, 44-pixel targets and keyboard access.

**Pass test:** `npm run check && npm test && npm run build && npm run test:e2e`, then confirm each criterion in a browser at 375 and 1280 pixels, once as the admin and once as the e2e test user. Results: check PASS; unit tests PASS (46/46); build PASS; e2e PASS (14/14); admin and signed-out browser walk PASS at both widths; live non-admin browser walk BLOCKED because no non-admin session was available. Admin delete and restore updated public visibility as expected; layout, 44-pixel targets, and keyboard access passed; no `/admin` link was found.

**Result:** built; pass checks recorded above. The live non-admin session criterion is blocked for lack of a session.

### Prompt 32.2: merge of `feat/admin-web`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off (planned)
- **Branch:** `feat/admin-web`
- **Grade:** ASSUMPTION (planned form; not yet written or run)

**1. Deliverables**
The planned verified merge of `feat/admin-web` into `main`, after owner sign-off, and the issue's close-out record.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged to `main` with merge commit `d3e5cdc47f6e562210e4460e8b05f7d12af81c27`; new remote `main` tip `d3e5cdc47f6e562210e4460e8b05f7d12af81c27`.

---

## Issue 33: Directory consent

- **Depends on:** 26
- **Creates:** `src/server/db/migrations/0005_directory_consent.sql`
- **Changes:** `src/core/artistProfile.ts`, `src/server/db/identityStore.ts`, `src/server/features/identity/routes.ts`, `src/web/features/identity/AccountPage.tsx`, `src/web/features/identity/identityApi.ts`, `src/web/styles.css`, `tests/artistProfile.test.ts`, `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`
- **Status:** Closed. Merged to `main` in merge commit `c302d5ce86dc99899b86e75b31036dad23988381` on Dec 11, 2026; check, build, 47 unit tests, and 14 e2e tests passed; migration 0005 is idempotent; the two scope rulings are recorded in this entry.

Prompts for this issue, in order: 33.1: build; 33.2: merge of `feat/directory-consent`.

### Prompt 33.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/directory-consent`

**1. Deliverables**
- Exact files changed: `src/server/db/migrations/0005_directory_consent.sql`, `src/core/artistProfile.ts`, `src/server/db/identityStore.ts`, `src/server/features/identity/routes.ts`, `src/web/features/identity/AccountPage.tsx`, `src/web/features/identity/identityApi.ts`, `src/web/styles.css`, `tests/artistProfile.test.ts`, `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`, `tests/migrate.test.ts`, and `docs/ISSUES.md`.

*Steps as planned*
1. Migration `0005`: `artists.directory_listed boolean not null default false`. Every existing artist, seeds included, starts as not listed.
2. `artistProfile.ts`: a plain check that `directoryListed`, when present, is a boolean; the invalid-field answer may now name `directoryListed`.
3. Identity store and routes: `GET /api/me` returns `directoryListed`; `PATCH /api/me` accepts it, and a request without it leaves it as it is.
4. `AccountPage`: the **Your page** group with the toggle **Show me in the artist directory**, off by default, and the help line exactly as in `docs/DESIGN.md`. It saves with the existing Save button.
5. Tests: rule cases; route cases (default false, set true, set false, absent leaves it, wrong type answers 400); store cases (seeds unlisted, update persists).

*Difference from plan*
- No product behavior differs from the planned result.

**Stop line:** stop once the pass test passes. No directory page, no photo, no other consent field. The default stays no.

**2. Functionalities**
- An Aspiring Creator's first visit shows the toggle **Show me in the artist directory** off; an Independent Interactive Artist turns it on, sees "Saved", and finds it on after reload.
- A Curious Visitor sees no change yet; the listing page arrives in Issue 34.

**3. Data structures and algorithms**
- Column `artists.directory_listed` boolean, not null, default false; every existing artist starts unlisted.
- Rule: `directoryListed`, when present in a `PATCH /api/me`, must be a boolean (else 400 naming it); absent leaves it as it is. `GET /api/me` returns it.

**4. Testing**
Test files this prompt owned or changed: `tests/artistProfile.test.ts`, `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`, `tests/migrate.test.ts`
Cases that matter (as planned):
- Tests: rule cases; route cases (default false, set true, set false, absent leaves it, wrong type answers 400); store cases (seeds unlisted, update persists).
The old-schema shape expectation now includes `artists.directory_listed:boolean` and separately asserts not null with default false, because migration 0005 adds that column; the comparison excludes no columns.
Proof: the pass test in part 5.
Result: `tests/migrate.test.ts` expects migrations 0001–0005 once each and checks the complete old-plus-new schema, including `directory_listed` as boolean, not null, default false. The earlier `tests/store.test.ts` order failure came from leftover scratch state (4 artists and 9 pieces instead of the 3 seed artists and 7 seed pieces); recreating the disposable database resolved it, and the test passed unchanged. The final DB-backed `npm test` passed 47/47 tests. `npm run check` and `npm run build` passed; `npm run test:e2e` passed all 14 tests. The direct account walk passed at 375 and 1280 pixels: toggle off on first visit, on after save and reload, then off after save and reload. Two setup runs after the unit suite left migrations 0001–0005 recorded exactly once each.

**5. Criteria and pass test**
*Acceptance criteria (Independent Interactive Artist, Aspiring Creator, Curious Visitor)*
- An Aspiring Creator's first visit shows the toggle off; nobody is listed unless they turn it on.
- An Independent Interactive Artist turns it on, sees "Saved", reloads and finds it on; turns it off and finds it off.
- A Curious Visitor sees no change anywhere yet (the page that lists artists arrives in Issue 34).
- Both widths: no sideways scrolling, 44-pixel targets, keyboard access.

**Pass test:** `npm test` PASS (47/47, DB-backed); `npm run check` PASS; `npm run build` PASS; `npm run test:e2e` PASS (14/14); migration idempotency PASS (0001–0005 recorded once, second setup added none); consent rule, route, and store cases PASS; account toggle walk PASS at 375 and 1280 pixels, including off-by-default, save, reload persistence, and restore to off. The store-order failure was resolved by recreating `augmentrart_scratch`; `tests/store.test.ts` remains unchanged. **Deployed-walk proof:** on the live site, sign in on the hosted form, turn the toggle on and off, and see it persist (Issue 40).

**Result:** Built on branch `feat/directory-consent`, awaiting merge. All local pass criteria passed; deployed-walk proof remains planned for Issue 40.

### Prompt 33.2: merge of `feat/directory-consent`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off (planned)
- **Branch:** `feat/directory-consent`
- **Grade:** ASSUMPTION (planned form; not yet written or run)

**1. Deliverables**
The planned verified merge of `feat/directory-consent` into `main`, after owner sign-off, and the issue's close-out record.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged to `main` with merge commit `c302d5ce86dc99899b86e75b31036dad23988381`; new remote `main` tip `c302d5ce86dc99899b86e75b31036dad23988381`.

---

## Issue 34: Directory page

- **Depends on:** 33
- **Creates:** `src/server/db/directoryStore.ts`, `src/server/features/directory/routes.ts`, `src/web/features/directory/DirectoryPage.tsx`, `src/web/features/directory/directoryApi.ts`, `tests/directoryRoutes.test.ts`, `tests/directoryStore.test.ts`
- **Changes:** `src/server/app.ts`, `src/server/index.ts`, `src/web/App.tsx`, `src/web/styles.css`, `tests/e2e/public.spec.ts`, `tests/e2e/auth.spec.ts` (only the assertions on the corner's exact link set)
- **Status:** Closed (merged to `main` in merge commit `dfab34bc89cac781543f7216adbf8b7ccea2aedd`, Dec 11, 2026; check, 49 unit tests, build, and the keyed e2e run 16 of 16 passed; the directory walk passed at both widths across the empty, listed, and withdrawn states).

Prompts for this issue, in order: 34.1: build; 34.2: merge of `feat/directory`.

### Prompt 34.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/directory`

**1. Deliverables**
- Exact files changed: `src/server/db/directoryStore.ts`, `src/server/features/directory/routes.ts`, `src/web/features/directory/DirectoryPage.tsx`, `src/web/features/directory/directoryApi.ts`, `tests/directoryRoutes.test.ts`, `tests/directoryStore.test.ts`, `src/server/app.ts`, `src/server/index.ts`, `src/web/App.tsx`, `src/web/styles.css`, `tests/e2e/public.spec.ts`, `tests/e2e/auth.spec.ts`, and `docs/ISSUES.md`.
- Plan differences: none. The **Artists** corner link is an always-visible Directory navigation in `App.tsx`, separate from the Clerk account controls.

*Steps as planned*
1. `directoryStore.ts`: list artists with `directory_listed` true and `deleted_at` null, by name, up to 200: slug, name, bio only.
2. `GET /api/directory`, public, no Clerk middleware, `Cache-Control: no-store`. It answers `{ "artists": [...] }` and never holds a Clerk id or email.
3. `DirectoryPage` at `/artists` as in `docs/DESIGN.md`, with its empty line. `App.tsx` adds the route outside the keyed block and an **Artists** link in the corner, shown with or without keys.
4. Tests: default list is empty with the seeds; a listed artist appears; withdrawing consent removes them on the next call; a deleted artist is never listed whatever the toggle; the answer holds no Clerk id; the public pieces routes are unchanged.

**Stop line:** stop once the pass test passes. No photo, no search, no paging, no sorting choices.

**2. Functionalities**
- A Curious Visitor opens **Artists**, sees only listed artists, and opens an artist page from a card. The page shows the planned empty line when no artists are listed.
- The **Artists** link is visible with or without Clerk keys. The directory route is public and returns no Clerk id or email.

**3. Data structures and algorithms**
- Query: artists with `directory_listed` true and `deleted_at` null, ordered by name, limited to 200, selecting slug, name and bio only.
- Route: `GET /api/directory` is mounted before Clerk middleware, sets `Cache-Control: no-store`, answers `{ artists: [...] }`, and reads the store on every request. The response contains no Clerk id or email.

**4. Testing**
Test files this prompt owned or changed: `tests/directoryRoutes.test.ts`, `tests/directoryStore.test.ts`, `tests/e2e/public.spec.ts`, `tests/e2e/auth.spec.ts`.
- Directory store: default-off seed artists are absent; listed live artists appear; turning listing off removes an artist on the next call; deleted artists stay hidden even when listed; results are name ordered, capped at 200, and have only the three public fields.
- Directory route: public response, `no-store`, no key requirement, no Clerk id/email, immediate reflection of the store change; public pieces list response remains unchanged.
- Browser: public visitor walk and directory at 375 and 1280 pixels, empty seeded state, a listed artist card and artist page, then empty after withdrawal; corner link assertions with and without keys.
- Scratch database: `augmentrart_scratch` was freshly dropped and recreated before database setup and the DB-backed run.
- Results: `npm run check` PASS; `npm test` PASS (49/49, DB-backed); `npm run build` PASS with Clerk variables unset; no-key `npm run test:e2e` PASS (4 passed, 10 auth checks skipped for missing Clerk variables); keyed `npm run test:e2e` PASS (16/16). The initial Chromium MachPort 1100 launch was indeterminate; after the documented elevated rerun with a fresh `TMPDIR`, browser checks passed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor, Independent Interactive Artist)*
- A Curious Visitor opens **Artists**, sees only artists who chose to be listed, and opens an artist page from a card. The universe and grid look as before apart from the corner link.
- An Independent Interactive Artist who turns the toggle off leaves the page at once; no one is listed by default.
- With no Clerk key set the page and link still work.
- Both widths: no sideways scrolling, 44-pixel targets, keyboard access.

**Pass test:** PASS. `npm run check`, `npm test`, and `npm run build` passed. The no-key and keyed e2e runs passed as recorded in part 4. Browser checks at 375 and 1280 pixels confirmed the seeded empty state, a listed artist card linking to its artist page, and the empty state after withdrawal. Public pieces routes remain unchanged.

**Result:** Built on branch `feat/directory`; all local pass criteria passed.

### Prompt 34.2: merge of `feat/directory`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off (planned)
- **Branch:** `feat/directory`
- **Grade:** ASSUMPTION (planned form; not yet written or run)

**1. Deliverables**
The planned verified merge of `feat/directory` into `main`, after owner sign-off, and the issue's close-out record.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merge commit `dfab34bc89cac781543f7216adbf8b7ccea2aedd`; new remote `main` tip after merge `dfab34bc89cac781543f7216adbf8b7ccea2aedd`.

---

## Issue 35: Artist photo with its own consent

- **Depends on:** 34
- **Creates:** `src/server/db/migrations/0006_artist_photo.sql`
- **Changes:** `src/server/db/identityStore.ts`, `src/server/features/identity/routes.ts`, `src/server/index.ts`, `src/server/db/store.ts`, `src/server/db/directoryStore.ts`, `src/web/api.ts`, `src/web/screens/ArtistPage.tsx`, `src/web/features/identity/AccountPage.tsx`, `src/web/features/identity/identityApi.ts`, `src/web/features/directory/DirectoryPage.tsx`, `src/web/styles.css`, `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`, `tests/directoryStore.test.ts`, `tests/routes.test.ts`, `tests/store.test.ts`
- **Status:** Closed (merged to main in merge commit `fec0df37d82397b3ab661e01888c8d3c332ceca9` on Dec 11, 2026; check, 50 unit tests, build, and 16 e2e tests passed; migrations 0001-0006 idempotent; photo consent cases passed for every combination).

Prompts for this issue, in order: 35.1: build; 35.2: merge of `feat/artist-photo`.

### Prompt 35.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/artist-photo`

**1. Deliverables**
- Migration `src/server/db/migrations/0006_artist_photo.sql`; changes to `src/server/db/identityStore.ts`, `src/server/db/store.ts`, `src/server/db/directoryStore.ts`, `src/server/features/identity/routes.ts`, `src/server/index.ts`, `src/web/api.ts`, `src/web/features/identity/identityApi.ts`, `src/web/features/identity/AccountPage.tsx`, `src/web/screens/ArtistPage.tsx`, `src/web/features/directory/DirectoryPage.tsx`, `src/web/styles.css`, and tests `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`, `tests/directoryStore.test.ts`, `tests/routes.test.ts`, `tests/store.test.ts`. Under the standing migration-test allowance, `tests/migrate.test.ts` also changes only for the 0001-0006 expectation and full column definitions.

**Owner step first, for the real-Clerk check only:** the Clerk keys are in `.env`; the owner's test account has a profile photo set in Clerk's own profile screen.

*Steps as planned*
1. Migration `0006`: `artists.photo_url text` (null allowed) and `artists.photo_public boolean not null default false`.
2. The Clerk profile reader also returns the image address and whether an image exists (checked against the real Clerk user object first; if it does not give them, stop and report). `GET /api/me` stores the address when an image exists and it differs from the stored one, and clears it when none exists.
3. `GET /api/me` returns `photoUrl` (to its owner only) and `photoPublic`; `PATCH /api/me` accepts `photoPublic` and leaves it as it is when absent.
4. Public reads: the artist route returns `photoUrl` only when `photo_public` is true, and the directory returns it only for a listed artist with `photo_public` true. Nothing else reads `photo_url`.
5. `AccountPage`: the toggle **Show my profile photo on my artist page**, default off, separate from the directory toggle, with its help line as in `docs/DESIGN.md`, and the owner's own photo shown beside it. `ArtistPage` and `DirectoryPage` show the photo only when the answer has one; no placeholder.
6. Tests: route and store cases for every combination (no photo, photo and off, photo and on); the artist route and directory never return the address when off; turning off removes it from both at once.

**Stop line:** stop once the pass test passes. No upload, no cropping, no second photo field, no photo in any other view. The default stays off.

**2. Functionalities**
- A person who signed in with a provider photo has no photo shown to anyone until they turn on **Show my profile photo on my artist page**. Turning it on shows the photo on their artist page and, if they are listed, on the Artists page; off removes it from both at once.
- No upload exists.

**3. Data structures and algorithms**
- Columns `artists.photo_url` text (null allowed) and `artists.photo_public` boolean, not null, default false.
- Refresh rule: at `GET /api/me`, if Clerk reports an image and its address differs from the stored one, store it; if Clerk reports none, clear it.
- Read rule: the artist route returns `photoUrl` only when `photo_public` is true; the directory returns it only for a listed artist with `photo_public` true; the owner sees their own `photoUrl` in `GET /api/me` to preview.

**4. Testing**
Test files this prompt owned or changed: `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`, `tests/directoryStore.test.ts`, `tests/routes.test.ts`, `tests/store.test.ts`; `tests/migrate.test.ts` under its standing allowance.
Cases that matter (as planned):
- Tests: route and store cases for every combination (no photo, photo and off, photo and on); the artist route and directory never return the address when off; turning off removes it from both at once.
Proof: the pass test in part 5.
Result: `npm run check` PASS; `DATABASE_URL=postgresql:///augmentrart_scratch npm test` PASS (50/50, no skips); `npm run build` PASS; `npm run test:e2e` PASS (16/16 at phone and desktop after documented Chromium retry). A temporary authenticated Playwright photo walk PASS at 375 and 1280 pixels: account photo preview, default off, on/off artist and listed directory display, no horizontal overflow, 44-pixel toggle row, and keyboard focus. Freshly recreated `augmentrart_scratch`; two setup runs recorded migrations 0001-0006 exactly once. Identity route/store photo cases, artist-route consent gate, directory consent gate, and immediate withdrawal PASS. Real Clerk user object exposes `image_url` with an image; the test account image address is not recorded here. Deployed hosted sign-in walk remains for Issue 40.

**5. Criteria and pass test**
*Acceptance criteria (Independent Interactive Artist, Aspiring Creator, Curious Visitor)*
- PASS: provider photo refreshes to the owner's private `/api/me` response; consent defaults off and public reads return no address while off. The owner preview and default-off state passed in the authenticated browser walk.
- PASS: consent on exposes the image on the artist and listed directory reads; off removes it from both on the next read, confirmed in stores and in the authenticated browser walk at 375 and 1280 pixels.
- PASS: artist and directory stores withhold the image address while consent is off; visitor route and layout checks pass at both widths.
- PASS: no upload was added. The photo interaction walk confirms no horizontal overflow, a 44-pixel toggle row, and keyboard focus at both widths.

**Pass test:** `npm run check && npm test && npm run build && npm run test:e2e` PASS; disposable database migration idempotency, route/store combinations, and authenticated photo UI walk at 375 and 1280 pixels PASS. **Deployed-walk proof:** on the live site, sign in on the hosted form, confirm the photo is off by default, turn it on and see it on the artist page, turn it off and see it gone (Issue 40).

**Result:** build committed after unit, check, build, e2e, and disposable database tests; photo-specific UI browser walk is blocked as recorded above.

### Prompt 35.2: merge of `feat/artist-photo`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off (planned)
- **Branch:** `feat/artist-photo`
- **Grade:** ASSUMPTION (planned form; not yet written or run)

**1. Deliverables**
The planned verified merge of `feat/artist-photo` into `main`, after owner sign-off, and the issue's close-out record.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merge commit `fec0df37d82397b3ab661e01888c8d3c332ceca9`; new remote `main` tip after merge `fec0df37d82397b3ab661e01888c8d3c332ceca9`.

---

## Issue 36: Library templates

- **Depends on:** 28
- **Creates:** `src/core/templates/index.ts`, `src/core/templates/threejs.ts`, `src/core/templates/aframe.ts`, `src/core/templates/svg.ts`, `src/core/templates/p5.ts`, `src/core/templates/c2.ts`, `src/server/db/migrations/0007_piece_library.sql`, `tests/templates.test.ts`
- **Changes:** `src/server/db/workspaceStore.ts`, `src/server/features/workspace/routes.ts`, `src/web/features/workspace/WorkspacePage.tsx`, `src/web/features/workspace/workspaceApi.ts`, `src/web/styles.css`, `tests/workspaceRoutes.test.ts`, `tests/workspaceStore.test.ts`
- **Status:** Closed. Merged to `main` on Dec 11, 2026 in merge commit `cc0246b63dc1aef7285037ac43bad3aea702e8d1`; `npm run check`, 52 unit tests, build, and 16 e2e tests passed; migrations 0001–0007 are idempotent; all five library templates run in the editor and on public pages.

Prompts for this issue, in order: 36.1: build; 36.2: merge of `feat/library-templates`.

### Prompt 36.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/library-templates`

**1. Deliverables**
- Exact files changed: `src/core/templates/index.ts`, `src/core/templates/threejs.ts`, `src/core/templates/aframe.ts`, `src/core/templates/svg.ts`, `src/core/templates/p5.ts`, `src/core/templates/c2.ts`, `src/server/db/migrations/0007_piece_library.sql`, `src/server/db/workspaceStore.ts`, `src/server/features/workspace/routes.ts`, `src/web/features/workspace/WorkspacePage.tsx`, `src/web/features/workspace/workspaceApi.ts`, `src/web/styles.css`, `tests/templates.test.ts`, `tests/workspaceRoutes.test.ts`, `tests/workspaceStore.test.ts`, `tests/migrate.test.ts` (the standing migration-test allowance), and `docs/ISSUES.md` (this result record).

*Steps as planned*
1. Read branch `proof/library-pieces` at `1fc4edb4` (fetch it read-only; do not merge it). For each of Three.js, A-Frame, SVG, p5.js and c2.js, copy the proven piece code and its exact pinned version unchanged into one template file: `id`, plain `label`, `library`, `version`, and the three code fields. If the branch shows a way of loading a library that differs from "a pinned script address", follow the branch and report it.
2. `index.ts`: the list of the five plus a **Blank** starter. Core only; no web or server imports.
3. Migration `0007`: `pieces.library text` (null allowed). Set once at creation to the template's library id, null for Blank and every earlier piece.
4. `workspaceStore.ts` and `routes.ts`: `POST /api/workspace/pieces` accepts `templateId`; an unknown id answers 400 `{ "error": "invalid", "field": "templateId" }`; the draft's version 1 holds the template's code. The template data is copied, so a later template change never touches an existing piece.
5. `WorkspacePage`: **New piece** opens the chooser from `docs/DESIGN.md`; choosing one makes the draft and opens the editor.
6. Tests: every template has an exact version (digits and dots only, never a range or `latest`) and builds a page with `buildPieceDocument`; create from each template stores that code and library id; Blank stores null.

Built result differs: SVG is inline and has no external script address, as on the proof branch; the template records version `1.1`.

**Stop line:** stop once the pass test passes. No library beyond the five, no library switcher inside a piece, no integrity hashes unless the owner rules them in, no change to `buildPieceDocument`. If a proven piece needs a change to run in the editor frame, stop and report.

**2. Functionalities**
- A Tinkerer picks a library and sees the piece running in the editor at once. An Aspiring Creator can start from any of six choices (Blank, Three.js, A-Frame, SVG, p5.js, c2.js) and publish the result.

**3. Data structures and algorithms**
- Template entry: `id`, plain `label`, `library`, `version` (digits and dots only), and the three code fields, copied unchanged from branch `proof/library-pieces` at `1fc4edb4`.
- Column `pieces.library` text, null allowed, set once at creation to the template's library id (null for Blank and every earlier piece).
- Create: `POST /api/workspace/pieces` with `templateId`; an unknown id answers 400 naming `templateId`; version 1 gets a copy of the template code, so later template changes never touch an existing piece.

**4. Testing**
Test files this prompt owned or changed: `tests/templates.test.ts`, `tests/workspaceRoutes.test.ts`, `tests/workspaceStore.test.ts`, and `tests/migrate.test.ts` (only the allowed migration 0007 expectations and nullable column shape).
Cases that matter (as planned):
- Tests: every template has an exact version (digits and dots only, never a range or `latest`) and builds a page with `buildPieceDocument`; create from each template stores that code and library id; Blank stores null.
Proof: the pass test in part 5.
Result: Passed. `npm run check`; `npm test` (52 passed); `npm run build`; Playwright (16 passed). Freshly recreated `augmentrart_scratch` recorded migrations 0001–0007 once each; a second setup added none. Template tests passed; all five templates created version 1 with their exact code and library id, Blank stored null, and an unknown id returned 400 with `field: templateId`. The signed-in workspace chooser opened and created a piece that opened in the editor at 375px and 1280px. Each of Three.js, A-Frame, SVG, p5.js and c2.js ran in the editor and on its public page at both widths with no piece error or sideways scrolling. The first Chromium launch hit macOS error 1100 before checks ran; the approved retry with a clone-local `TMPDIR` passed.

**5. Criteria and pass test**
*Acceptance criteria (Tinkerer, Aspiring Creator)*
- A Tinkerer picks a library and sees the piece running in the editor at once, then changes a value and sees the change.
- An Aspiring Creator can start from any of the six choices and publish the result.
- One test piece per library (Three.js, A-Frame, SVG, p5.js, c2.js) runs in the sandboxed frame with no piece error, in the editor and, once published, on its public piece page, at 375 and 1280 pixels.

**Pass test:** `npm run check && npm test && npm run build`, then in a browser with the keys create one test piece from each of the five templates and confirm it runs in the editor and on its public page at both widths, with no error line and no sideways scrolling; report one result per library.

**Result:** passed. Each of Three.js, A-Frame, SVG, p5.js and c2.js ran in its sandboxed editor frame and public page at 375px and 1280px, with no piece error and no horizontal overflow. The chooser-to-editor walk passed at both widths. The six starter choices, including Blank, are available; publishing a selected template succeeded.

### Prompt 36.2: merge of `feat/library-templates`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off (planned)
- **Branch:** `feat/library-templates`
- **Grade:** ASSUMPTION (planned form; not yet written or run)

**1. Deliverables**
The planned verified merge of `feat/library-templates` into `main`, after owner sign-off, and the issue's close-out record.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged to `main` with merge commit `cc0246b63dc1aef7285037ac43bad3aea702e8d1`; new remote `main` tip `cc0246b63dc1aef7285037ac43bad3aea702e8d1`.

---

## Issue 37: e2e for slice 3 flows

- **Depends on:** 36, 35, 34, 32, 30
- **Creates:** `tests/e2e/workspace.spec.ts`, `tests/e2e/editor.spec.ts`, `tests/e2e/publishing.spec.ts`, `tests/e2e/admin.spec.ts`, `tests/e2e/directory.spec.ts`, `tests/e2e/templates.spec.ts`
- **Changes:** `playwright.config.ts`, `tests/e2e/public.spec.ts`
- **Status:** Closed. Merged to `main` in merge commit `d43e312ebfad44a3d012b57cf4bf78f69c6a1ff8` on Dec 11, 2026; check, 52 unit tests, build, and 42 e2e tests passed across both projects with zero failures and zero skips; no application defect exposed.

Prompts for this issue, in order: 37.1: test build; 37.2: merge of `test/e2e-slice3`.

### Prompt 37.1: test build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `test/e2e-slice3`

**1. Deliverables**
- Changed exactly: `tests/e2e/workspace.spec.ts`, `tests/e2e/editor.spec.ts`, `tests/e2e/publishing.spec.ts`, `tests/e2e/admin.spec.ts`, `tests/e2e/directory.spec.ts`, `tests/e2e/templates.spec.ts`, `tests/e2e/public.spec.ts`, `playwright.config.ts`, and `docs/ISSUES.md`.
- Six new Playwright specs, the Artists page and corner-link public smoke addition, and the signed-in project selection change.

**Owner step first:** none new. The slice 2 test user in the development Clerk instance is used. To run the admin flows the owner may set `ADMIN_CLERK_USER_ID` to that test user's id in `.env` for the run; the specs do not require it.

*Steps as planned*
1. Signed in, every spec in both projects, each soft-deleting what it created: `workspace` (create, list under Drafts, delete); `editor` (type code and see the preview change, save, reload and see the same page, a broken script shows the plain error and Undo restores, restore makes a new version, a stale save from a second page is refused); `publishing` (the description prompt shows both choices, publish with a description appears in the universe and grid and artist page, unpublish hides it, publish with the skip shows no description, archive and move to drafts); `directory` (default unlisted, toggle on lists the artist, off removes them; photo toggle default off, public only when on, off removes it); `templates` (one test piece per library runs in the editor and, published, on its public page).
2. `admin`: signed out and non-admin checks always run (401, 403, and `/admin` shows "We could not find that."); the admin flows (list, delete and restore a piece and an artist) run only if `GET /api/admin/me` answers 200 for the test user, and otherwise skip with the reason printed.
3. Skip rules as in slice 2: signed-in specs skip with a printed reason, never silently, when the keys or the test user are missing, and never run against a non-local `E2E_BASE_URL`. A template spec needs the network for the library address and says so when it fails.
4. `playwright.config.ts`: include the new specs in the signed-in projects; no other change.
5. A public smoke addition in the existing signed-out project: the **Artists** page opens and the corner shows the Artists link at both widths.

**Stop line:** stop once the pass test passes. No production-data sign-in, no sign-up automation, no extra browsers, no CI setup. Report any key, id or token value if one appears in output; do not paste it. Hosted sign-in is not proven here (standing rule); Issue 40 proves it.

**2. Functionalities**
- Each profile's slice 3 walk is proven in a real browser at 375 and 1280 pixels, and the signed-out experience is proven unchanged apart from the corner links.

**3. Data structures and algorithms**
- Rules: each signed-in spec soft-deletes what it made; signed-in specs skip with a printed reason when keys or the test user are missing and never run against a non-local `E2E_BASE_URL`; admin flows run only if `GET /api/admin/me` answers 200 for the test user; template specs need the network and say so.
- No data structures of its own.

**4. Testing**
Test files this prompt owned or changed: `tests/e2e/workspace.spec.ts`, `tests/e2e/editor.spec.ts`, `tests/e2e/publishing.spec.ts`, `tests/e2e/admin.spec.ts`, `tests/e2e/directory.spec.ts`, `tests/e2e/templates.spec.ts`, `tests/e2e/public.spec.ts`
Proof: full local run against freshly recreated disposable `augmentrart_scratch`.
[CONFIRMED] `npm run check` passed; `npm test` passed (52 passed, 0 failed, 0 skipped); `npm run build` passed; `npm run test:e2e` passed (42 passed across phone and desktop, 0 failed, 0 skipped).
[CONFIRMED] In both phone and desktop: workspace passed; editor passed; publishing passed; directory passed; admin signed-out checks passed; admin list/delete/restore passed; all five template cases passed; Artists page/corner-link smoke passed. Existing auth and public specs also passed in both projects.
Built result differences, one line each:
The configured test user is an admin, so the non-admin browser view check used an explicit simulated 403 response and printed that reason; the server-side 403 guard passed in the existing unit suite.
No specs skipped.
No application defect exposed.

**5. Criteria and pass test**
*Acceptance criteria (Curious Visitor, Tinkerer, Aspiring Creator, Independent Interactive Artist)*
- Each profile's slice 3 walk is proven in a real browser at 375 and 1280 pixels: the Curious Visitor sees only published pieces and the Artists page; the Tinkerer starts from a template; the Aspiring Creator publishes a first piece; the Independent Interactive Artist versions, describes, lists and unlists.
- The signed-out experience is proven unchanged apart from the corner links.

**Pass test:** [CONFIRMED] with `augmentrart_scratch` freshly recreated and the configured local Clerk test user available, `npm run check`, `npm test`, `npm run build`, and `npm run test:e2e` pass; the Playwright run passes in both viewport projects with no skips. If required keys are missing or `E2E_BASE_URL` points to a non-local host, signed-in spec files print the skip reason; public checks remain active.

**Result:** [CONFIRMED] built and verified on `test/e2e-slice3`; no application defects exposed.

### Prompt 37.2: merge of `test/e2e-slice3`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off (planned)
- **Branch:** `test/e2e-slice3`
- **Grade:** ASSUMPTION (planned form; not yet written or run)

**1. Deliverables**
The planned verified merge of `test/e2e-slice3` into `main`, after owner sign-off, and the issue's close-out record.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged to `main` in merge commit `d43e312ebfad44a3d012b57cf4bf78f69c6a1ff8`; new `main` tip `d43e312ebfad44a3d012b57cf4bf78f69c6a1ff8`.

---

## Issue 38: Profile styling

- **Depends on:** 35, 37
- **Creates:** `src/server/db/migrations/0008_artist_accent.sql`, `src/core/artistAccent.ts`, `tests/artistAccent.test.ts`, `tests/e2e/accent.spec.ts`
- **Changes:** `src/server/db/identityStore.ts`, `src/server/features/identity/routes.ts`, `src/server/db/store.ts`, `src/web/api.ts`, `src/web/screens/ArtistPage.tsx`, `src/web/features/identity/AccountPage.tsx`, `src/web/features/identity/identityApi.ts`, `src/web/styles.css`, `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`, `tests/routes.test.ts`, `tests/migrate.test.ts` (standing allowance), `playwright.config.ts` (scope ruling)
- **Status:** Closed. Merged to `main` in merge commit `5504a20a0d0b09529c13ee5e6aa617fc9b671eba` on Dec 11, 2026. `npm run check`, `npm run build`, 54 unit tests, and 44 e2e tests passed; migrations 0001–0008 are idempotent. The six accents' computed contrast ratios on `#0d0b14` are Violet `11.62:1`, Coral `9.88:1`, Amber `13.72:1`, Mint `12.95:1`, Sky `12.43:1`, and Rose `11.31:1`, all above the `4.5:1` floor.

This issue stands alone: the owner ruled it in on Dec 11, 2026 (CONFIRMED), no other issue depends on it except the slice 3 review, and it can be built or dropped without touching any other issue's files beyond those it names.

Prompts for this issue, in order: 38.1: build; 38.2: merge of `feat/profile-accent`.

### Prompt 38.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/profile-accent`

**1. Deliverables**
- Created: `src/server/db/migrations/0008_artist_accent.sql`, `src/core/artistAccent.ts`, `tests/artistAccent.test.ts`, `tests/e2e/accent.spec.ts`.
- Changed: `src/server/db/identityStore.ts`, `src/server/features/identity/routes.ts`, `src/server/db/store.ts`, `src/web/api.ts`, `src/web/screens/ArtistPage.tsx`, `src/web/features/identity/AccountPage.tsx`, `src/web/features/identity/identityApi.ts`, `src/web/styles.css`, `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`, `tests/routes.test.ts`, `tests/migrate.test.ts` (standing allowance), `playwright.config.ts` (scope ruling), and `docs/ISSUES.md` (this record).
- Built result differs from the plan: `playwright.config.ts` adds `accent.spec.ts` to the existing phone and desktop signed-in test patterns because the original patterns excluded it.
- Built result differs from the plan: `tests/migrate.test.ts` records migrations `0001`–`0008` and checks that `artists.accent` is nullable text, under the standing migration-test allowance.
- Accents shipped: `violet` — Violet; `coral` — Coral; `amber` — Amber; `mint` — Mint; `sky` — Sky; `rose` — Rose.
- Computed contrast ratios on `#0d0b14`: Violet `11.62:1`; Coral `9.88:1`; Amber `13.72:1`; Mint `12.95:1`; Sky `12.43:1`; Rose `11.31:1`.

*Steps as planned*
1. Migration `0008`: `artists.accent text` (null allowed; null means the default accent).
2. `artistAccent.ts`: the fixed list of six accents (an id and a plain name each) and a check that an id is on the list. Each accent must keep text readable on the dark ground (contrast at least 4.5 to 1), checked and recorded in the test. Free-form CSS is out of scope.
3. `GET` and `PATCH /api/me` carry `accent`; an id not on the list answers 400 `{ "error": "invalid", "field": "accent" }`; the artist route returns `accent` when set.
4. `AccountPage`: the accent choice in **Your page**, six named swatches as radio buttons plus **Default**. `ArtistPage` applies the accent as a CSS variable on that page only.
5. Tests: list and check cases; route and store cases; `accent.spec.ts` (choose an accent, see it on the artist page, choose Default and see the standard look, at both widths; same skip rules as slice 2). The existing phone and desktop signed-in test patterns include this spec.

**Stop line:** stop once the pass test passes. No free-form CSS, no custom colour field, no theme for the universe, no per-piece styling.

**2. Functionalities**
- An Independent Interactive Artist picks one of six named accents (or Default), sees "Saved", and finds it on their artist page only. A Curious Visitor sees it on that page only.

**3. Data structures and algorithms**
- Column `artists.accent` text, null allowed (null means the default accent).
- A fixed list of six ids and names: `violet` (Violet), `coral` (Coral), `amber` (Amber), `mint` (Mint), `sky` (Sky), `rose` (Rose). An id not on the list answers 400 `{ error: 'invalid', field: 'accent' }`.
- Computed WCAG contrast ratios against `#0d0b14`, recorded and asserted in `tests/artistAccent.test.ts`: Violet `11.62:1`, Coral `9.88:1`, Amber `13.72:1`, Mint `12.95:1`, Sky `12.43:1`, Rose `11.31:1` (all at least `4.5:1`).
- The artist route returns `accent` when set; the artist page applies it as a CSS variable on that page only.

**4. Testing**
Test files this prompt owned or changed: `tests/artistAccent.test.ts`, `tests/e2e/accent.spec.ts`, `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`, `tests/routes.test.ts`, `tests/migrate.test.ts` (standing allowance).
Cases and pass results:
- Accent list and membership checks: **PASS**.
- Computed contrast against `#0d0b14`: **PASS**, all six recorded ratios are above `4.5:1`.
- Identity route set, default, and invalid id (`400`, field `accent`); store set/read/default: **PASS**.
- Artist route includes a selected accent: **PASS**.
- Fresh migration setup records each migration `0001`–`0008` once; second run adds none; nullable `artists.accent text`: **PASS**. Migration-test allowance used only for the recorded migration list/count and the accent column shape.
- `npm test`: **PASS**, 54 passed, 0 failed, 0 skipped.
- `npm run check`: **PASS**.
- `npm run build`: **PASS**.
- `npm run test:e2e`: **PASS**, 44 passed. The accent walk passed in both phone and desktop projects, including accent selection, Default, no sideways scroll, 44-pixel choices, and keyboard radio navigation.
- Database-backed checks used the freshly recreated disposable `augmentrart_scratch`; the Playwright run used the configured test user. No key or email value is recorded here.
- Chromium's first launch hit MachPort error 1100 before checks ran; the quarantine attribute was absent. The authorized elevated-access rerun with a fresh temporary directory succeeded; temporary files were removed.
Proof: the full pass test in part 5. Deployed-walk proof remains for Issue 40.
Result: Passed; this build is on `feat/profile-accent` and awaits merge. The issue status remains Open.

**5. Criteria and pass test**
*Acceptance criteria (Independent Interactive Artist, Curious Visitor)*
- An Independent Interactive Artist picks an accent, sees "Saved", and finds it on their artist page; Default returns the standard look.
- A Curious Visitor sees the chosen accent on that artist's page only; the universe, grid and every other page are unchanged.
- Both widths: no sideways scrolling, 44-pixel targets, keyboard access.

**Pass test:** `npm run check && npm test && npm run build && npm run test:e2e` pass with a disposable database, the keys and the test user. **Deployed-walk proof:** on the live site, sign in on the hosted form, choose an accent and see it on the artist page, then choose Default (Issue 40).

**Result:** passed on `feat/profile-accent`; awaiting merge.

### Prompt 38.2: merge of `feat/profile-accent`

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off (planned)
- **Branch:** `feat/profile-accent`
- **Grade:** ASSUMPTION (planned form; not yet written or run)

**1. Deliverables**
The planned verified merge of `feat/profile-accent` into `main`, after owner sign-off, and the issue's close-out record.

**2. Functionalities**
Later issues start from a `main` that holds this issue's result. Nothing new for a user: a merge adds no behaviour of its own.

**3. Data structures and algorithms**
None of its own. A merge changes no table, field or rule beyond what the build prompt delivered.

**4. Testing**
Step 0 checks before any write: `git remote -v` shows the named origin; the branch tip and the `main` tip are the ones the owner named. Then the diff file list is compared with the issue's Creates and Changes lines, the project checks run on the merged result (`npm test`, `npm run check`), and after the push `git ls-remote` shows the remote tip. Proof: the merge report with the three values.

**5. Criteria and pass test**
- The diff holds only files the issue names.
- The checks pass on the merged `main`.
- The remote tip matches the local tip.

**Pass test:** all three lines hold and the merge is reported. **Result:** merged to `main` in merge commit `5504a20a0d0b09529c13ee5e6aa617fc9b671eba`; first push verified remote `main` tip `5504a20a0d0b09529c13ee5e6aa617fc9b671eba`.

---

## Issue 39: Slice 3 review

- **Depends on:** 38
- **Creates or changes:** no files
- **Status:** Closed (GitHub, Dec 11, 2026). Review run, no branch and no merge, by design; one blocking finding (B1) and eleven non-blocking findings, with B1 and N2 fixed in Issue 41 before deploy.

Prompts for this issue, in order: 39.1: review run.

### Prompt 39.1: review run

- **Kind:** review
- **Tool:** OpenCode Go
- **Model:** Claude Haiku 5.5
- **Mode:** read and report (CONFIRMED from the routing sheet, as stated by the owner). No edits in a review run.

**1. Deliverables**
- A written review report returned to the owner. No files.

*Steps as planned*
1. Read the main branch against `AGENTS.md`, `docs/ARCHITECTURE.md` ("Slice 3 amendments"), `docs/DESIGN.md` (slice 3) and the acceptance criteria of Issues 23 to 38.
2. Check in particular: no key, token or Clerk id value anywhere in the repository, history or tests; `ADMIN_CLERK_USER_ID` held as a name only; public routes unchanged and keyless-safe, and deleted pieces and artists excluded from every public route, including the directory and render; no hard delete anywhere (every `DELETE FROM` accounted for); no statement that updates the code fields of an existing version; the admin guard (503, 401, 403) and no admin answer holding a Clerk id or email; the directory and photo defaults both no, both read live, and consent withdrawal effective on the next read; `photo_url` never returned by a public route when the photo is off; the editor's one state and `buildPieceDocument` parity; the editor frame `sandbox="allow-scripts"` only; migrations `0003` to `0008` never editing an applied file; the boundary test passing with the new feature folders; template versions exact; the e2e skip rules honest (a printed reason, never a silent pass, and no signed-in run against a deployed address).
3. Report on the named risk "piece network access": pieces can make network requests from the frame and slice 3 lets any signed-in artist publish code; say what you see, and do not propose a gate without a named harm. The owner rules.
4. Report each finding with its file, line, what goes wrong and for whom. Say what was not checked.

**Stop line:** stop after one report. No edits, commits, pushes or merges. Fixes become new issues if the owner asks.

**2. Functionalities**
- The owner learns whether each of the four profiles can do what slice 3 promises, which findings block, and what the named "piece network access" risk looks like in the code.

**3. Data structures and algorithms**
- No data or code. A read of `main` against the slice 3 rules and Issues 23 to 38 with the long named check list (no key, token or Clerk id values; deleted rows excluded everywhere public; no hard delete; no update of existing version code; the admin guard; consent defaults and live reads; sandbox attributes; migrations `0003` to `0008` unedited; exact template versions; honest skip rules).

**4. Testing**
No tests are written or run: a review run is read and report, with no edits.
Checks it ran are the named checks in the planned steps (part 1). Proof: the written report, and `git status` showing no changes.
Result: run on Dec 11, 2026, against `main` at `1899fd88e085f6e07cec8e459525d42d74388052`; one blocking finding (B1) and eleven non-blocking findings.

**5. Criteria and pass test**
*Acceptance criteria (all four profiles)*
- The report states whether each of the Curious Visitor, Tinkerer, Aspiring Creator and Independent Interactive Artist can do what slice 3 promises them.
- Each finding is marked blocking or not blocking for that person or for their safety.

**Pass test:** a written report, returned to the owner, that answers every check in steps 1 to 3, and `git status` shows no changes.

**Result:** report returned to the owner; B1 and N2 were fixed in Issue 41 before deploy.

---

## Issue 40: Replit deploy and deployed walk

- **Depends on:** 39, with blocking findings settled
- **Creates:** none
- **Changes:** `docs/ARCHITECTURE.md` (the "Run and deploy on Replit" and "Keys and where they live" sections only); `docs/ISSUES.md` (this issue's prompt entries)
- **Status:** Closed; merged to `main` in merge commit `2a9a1ab33daf0a28fff87e265960c1b6ceb78b11` on Dec 12, 2026.

Prompts for this issue, in order: 40.1: deploy; 40.2: merge of `feat/replit-deploy-slice3`.

### Prompt 40.1: deploy

- **Kind:** deploy
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/replit-deploy-slice3`

**1. Deliverables**
- The deploy record in the "Run and deploy on Replit" section, the `ADMIN_CLERK_USER_ID` name in "Keys and where they live", and this completed prompt entry. No app or `.replit` changes.
- Recorded workspace sync, migration review and owner approval, first Promote failure, production ledger repair, clean republish, deployed smoke and the walk outcomes for issues 26, 31, 33, 35 and 38.
- Recorded the existing `.replit` run command and the later smoke brittleness finding for the fixed seed count.

**2. Functionalities**
- The standing deploy command is `npm run db:setup && npm start`. Production schema and ledger agree after the approved repair; the final republish passed and the app is live at `https://augmentrart.com` and `https://augmentrart-app.replit.app`.
- The hosted deployed walk passed sign-in, workspace, Three.js template edit/save, undo, publish with description, publish without description and unpublish. The owner's `1st Three.js piece` remains published by choice.
- Issue 33 directory toggle cycle passed (artist listed then withdrawn; directory stands empty); issue 35 photo toggle cycle passed with the owner's real photo; issue 38 accent selection and return to Default passed; issue 31 live non-admin check passed; issue 26 throwaway account deletion and owner restore passed; `/admin` test-piece delete and restore passed.

**3. Data structures and algorithms**
- Replit proposed an additive 10-statement migration for slice 3 columns in migrations `0003`–`0008`; Muse reviewed it and the owner approved it. No statement dropped data.
- The first publish failed at Promote after columns were applied directly but production `schema_migrations` still ended at `0002`; deployment `npm run db:setup` retried migration `0003` and failed on existing `pieces.deleted_at`.
- A read-only production check then confirmed all nine slice 3 columns and the `piece_versions` parent key; counts were 4 artists, 7 pieces and 7 versions. With owner approval, six exact filename rows (`0003_soft_delete.sql`, `0004_version_graph.sql`, `0005_directory_consent.sql`, `0006_artist_photo.sql`, `0007_piece_library.sql`, `0008_artist_accent.sql`) were inserted into `schema_migrations`. Counts were unchanged and the ledger now agrees with schema.
- No data structure or algorithm was added by this documentation task.

**4. Testing**
- Deployed smoke against `https://augmentrart.com` on Dec 12, 2026: **14 passed, 28 skipped by design, 2 failed (44 total)**. The designed skips were signed-in flows restricted to a local app and signed-in auth skipped because `E2E_BASE_URL` was set.
- The two failures were phone and desktop variants of `tests/e2e/public.spec.ts:16`, “a signed-out visitor can explore the universe, piece, and artist.” At line 26, the spec expected 6 `.piece-card` elements and found 7. The seventh is the owner's `1st Three.js piece`, published in the deployed walk and left published by owner ruling. This is a brittle fixed seed-count expectation, not an app defect. Recorded finding, not fixed here: the test hardcodes the seed count, so it fails when a real piece is published; a later fix issue will make the assertion independent of the live count.
- The first sandboxed run could not launch Chromium. The suite was rerun outside the sandbox and produced the final counts above. The owner approved this interpretation on Dec 12, 2026.
- Final republish passed Provision, Security checks, Build, Bundle and Promote, with no migration review. The workspace was synced to `6309712d98a937a6a8bffdfc5b51f28720d55fe1`; the two Replit publish commits through `7a9d7bf4cb9a2707ec1b449575562abbbdc498c9` changed no files (the range diff is empty). `.replit` reads `npm run db:setup && npm start` and remained unchanged.
- Test files this prompt owned or changed: none.

**5. Criteria and pass test**
- The two named architecture sections truthfully record the approved deployment facts and `ADMIN_CLERK_USER_ID` by name only.
- The smoke counts are exact; the two failures are explained by the owner-approved published piece and brittle fixed seed-count expectation.
- The staged diff and commit include only `docs/ARCHITECTURE.md` and `docs/ISSUES.md`; the branch is pushed and the remote tip verified with `git ls-remote`.

**Pass test:** document the approved deploy and smoke record, verify only the two named docs changed, commit and push `feat/replit-deploy-slice3`, then verify the remote tip. **Result:** deploy record complete; awaiting merge.

### Prompt 40.2: merge of `feat/replit-deploy-slice3`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** merge after owner sign-off (planned)
- **Branch:** `feat/replit-deploy-slice3`
- **Grade:** ASSUMPTION (merge awaits owner sign-off)

**1. Deliverables**
The verified merge of `feat/replit-deploy-slice3` into `main` and the issue close-out record, after owner sign-off.

**2. Functionalities**
Later work starts from `main` with the deploy record. A merge adds no user-facing behavior.

**3. Data structures and algorithms**
None of its own; the merge adds no table, field or rule.

**4. Testing**
Review the named-file diff and run `npm test` and `npm run check` on the merged result once the merge is authorized. Verify the pushed tip with `git ls-remote`.

**5. Criteria and pass test**
After owner sign-off, merge the named branch, pass the project checks, verify the remote tip and report the merge commit. **Pass test:** all four facts are recorded. **Result:** awaiting owner sign-off.

## Issue 41: Fix review findings B1 and N2

- **Depends on:** 39
- **Creates or changes:** `tests/e2e/admin.spec.ts`; `tests/e2e/directory.spec.ts` (photo assertions only); `src/server/features/identity/routes.ts`; `src/server/index.ts`; `tests/identityRoutes.test.ts`; `tests/identityStore.test.ts`; `docs/ISSUES.md`. `src/server/db/identityStore.ts` was allowed if its call shape needed to change; it did not.
- **Status:** Closed. Merged to main in merge commit `33bb0e2039439828231b420afd53405f49125750` on Dec 12, 2026; check, build, and 55 unit tests passed; e2e passed in both admin configurations, with photo checks skipped because the test user has `hasImage` false.

Prompts for this issue, in order: 41.1 build; 41.2 merge.

### Prompt 41.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Regular mode, Medium reasoning
- **Branch:** `fix/review-b1-n2`

**1. Deliverables**
- Exact files changed: `tests/e2e/admin.spec.ts`, `tests/e2e/directory.spec.ts` (photo assertions only), `src/server/features/identity/routes.ts`, `src/server/index.ts`, `tests/identityRoutes.test.ts`, `tests/identityStore.test.ts`, and `docs/ISSUES.md`.
- Plan difference: `tests/e2e/directory.spec.ts` joined under owner ruling 1; its photo visibility assertions are isolated and gated on `/api/me` returning a `photoUrl`.
- Plan difference: `src/server/db/identityStore.ts` needed no change because `refreshPhoto` already stores and clears an address.

**2. Functionalities**
- The signed-out admin e2e check always runs and expects 503 with `admin_not_configured` when `ADMIN_CLERK_USER_ID` is absent and 401 when it is present. Signed-in admin checks print a reason and skip only when the endpoint returns 503.
- The directory consent walk runs in both configurations. Photo visibility assertions read `/api/me` and print a reason before skipping when no image exists.
- `/api/me` stores the Clerk image address only when `hasImage` is true and clears it when `hasImage` is false. Photo consent behavior is unchanged.

**3. Data structures and algorithms**
- `IdentityReaders.readClerkProfile` now carries `hasImage`; profile refresh derives the stored photo address from that flag.

**4. Testing**
- The Homebrew PostgreSQL 17 service was already `started`; its LaunchAgent and autostart state were not changed. `augmentrart_scratch` was freshly recreated for database-backed tests.
- `npm test` PASS (55/55, no skips); `npm run check` PASS; `npm run build` PASS.
- Full default-configuration `npm run test:e2e` PASS (40 passed, 6 skipped). Signed-in admin checks printed: `Admin flow skipped: ADMIN_CLERK_USER_ID is unset, so admin routes are not configured for this run.` The phone and desktop photo checks printed: `Photo visibility assertions skipped: the test user has no Clerk profile image; hasImage is false.` Directory consent and signed-out B1 checks passed in both viewports.
- Full configured `npm run test:e2e` PASS (44 passed, 2 skipped). The same photo reason was printed in both viewports. Admin checks ran in both viewports; the configured test user is an admin, so the non-admin browser view used the existing simulated 403 and printed that reason.
- The test user's Clerk record has `hasImage` false; its image address is a default avatar and is not stored or treated as a profile photo.
- Chromium initially hit MachPortRendezvous permission error 1100. The bundled binary had no quarantine attribute; rerunning with elevated access and a fresh clone-local `TMPDIR` passed.

**5. Criteria and pass test**
- `npm test`, `npm run check`, `npm run build`, and the full default and configured `npm run test:e2e` runs pass, with only the documented reasoned skips.
- The admin signed-out check runs and passes with the admin name unset and set; signed-in checks skip with a reason only when the endpoint reports 503.
- Unit cases pass for a present image being stored, no image being stored when `hasImage` is false, and a previously stored address being cleared when the image is gone.
- Directory consent passes in both full e2e configurations. Photo visibility is skipped with a reason because the test user's `hasImage` is false.

**Pass test:** all criteria pass with the documented reasoned e2e skips. **Result:** Built on branch fix/review-b1-n2.

### Prompt 41.2: merge of `fix/review-b1-n2`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** merge after owner sign-off
- **Branch:** `fix/review-b1-n2`

**1. Deliverables**
The verified merge of the seven build files into `main` and the issue close-out record.

**2. Functionalities**
No behaviour beyond the build prompt; this records the merged result.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
The project checks run on the merged result, and `git ls-remote` verifies the remote tip.

**5. Criteria and pass test**
- The merge contains the seven files named in prompt 41.1.
- The checks pass and the remote tip matches the reported merge commit.

**Pass test:** all lines hold; close Issue 41 after owner sign-off. **Result:** Merged to main in merge commit `33bb0e2039439828231b420afd53405f49125750`; new main tip `33bb0e2039439828231b420afd53405f49125750`.

---

## Documentation passes

Documentation-only prompts across the plan documents. They are not issues.

### Prompt D1.1: issue-framing prompt (documentation pass 1)

- **Kind:** documentation
- **Tool:** Claude Code
- **Model:** not recorded in the repo
- **Mode:** documentation
- **Branch:** `docs/issue-framing`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The four-part issue framing (Deliverables, Functionalities, Data structures and algorithms, then acceptance criteria and pass test), current architecture and design, and the close-out rule, in the five documents. Commit `859cd40`.

**2. Functionalities**
Every issue entry says what it hands over and what a user can do because of it.

**3. Data structures and algorithms**
None; documents only.

**4. Testing**
Documents have no code tests. Proof is the owner's read and sign-off, and the grades (CONFIRMED, LIKELY, ASSUMPTION) set at each load-bearing claim.

**5. Criteria and pass test**
- Every issue entry carries the four parts.

**Pass test:** the owner signs off. **Result:** signed off; merged below.

### Prompt D1.2: merge of the issue-framing documents

- **Kind:** merge
- **Tool:** Codex
- **Model:** not recorded in the repo
- **Mode:** merge after owner sign-off
- **Branch:** `docs/issue-framing`
- **Grade:** LIKELY (from the owner's starter archive; the repo does not record this prompt's own text)

**1. Deliverables**
The verified merge of `docs/issue-framing` into `main`, merge commit `6f4d0d4`.

**2. Functionalities**
The documents carry the four-part framing for all agents.

**3. Data structures and algorithms**
None. Documents only.

**4. Testing**
Step 0 checks; diff file list (`AGENTS.md`, `CLAUDE.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, `docs/ISSUES.md`); remote tip checked with `git ls-remote`.

**5. Criteria and pass test**
- The diff holds only the named documents.

**Pass test:** the line holds. **Result:** merged.

### Prompt D2.1: prompt-level structure (documentation pass 2, this pass)

- **Kind:** documentation
- **Tool:** Claude Code
- **Model:** Sonnet 5.5
- **Mode:** Regular mode (accept edits), Medium reasoning
- **Branch:** `docs/prompt-structure`
- **Grade:** CONFIRMED (this pass)

**1. Deliverables**
This restructured `docs/ISSUES.md` (slice, issue, prompt; five parts per prompt), the amended one-line close-out rule in `AGENTS.md` and `CLAUDE.md`, and the new entries for Issues 12, 21 and 22. `docs/ARCHITECTURE.md` and `docs/DESIGN.md` are not touched.

**2. Functionalities**
The owner and agents can read, for each prompt that served an issue, what it handed over, what it enabled, what it touched, how it was tested and how it passed.

**3. Data structures and algorithms**
The three-level structure itself: slice, issue (number, title, status, depends-on), prompt (kind, tool, model, mode, branch; five parts).

**4. Testing**
No code tests. Scans: every issue holds at least one prompt sub-entry; every prompt shows the five parts; the inventory is fully placed; Issue 24 reads Closed; the framing rule is stated in all three files; a scan for key patterns finds none; `git status` shows only the three named files.

**5. Criteria and pass test**
- All the scans above pass.

**Pass test:** the scans pass and the branch is pushed with the remote tip verified by `git ls-remote`. **Result:** Open until merged (the merge happens in Codex after owner sign-off, in a later conversation).

### Prompt D3.1: documentation pass 3 close-out

- **Kind:** merge close-out
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `docs/status-repair`
- **Date:** Dec 12, 2026
- **Build commit:** `387f00689b6ae1ddf100efd6f18fc96f18aaea68`

**1. Deliverables**
The documentation pass 3 merge and this close-out record. Merge commit `19b30e93b16e2add1aceb5412a706e1bced75927`.

**2. Functionalities**
Issue 25 gained its 25.2 merge entry and Closed status; Issue 39 is Closed as a review run. The ARCHITECTURE domain sentence and CLAUDE phrase were corrected, with a same-class sweep of `docs/ARCHITECTURE.md`, `docs/DESIGN.md` and `CLAUDE.md`.

**3. Data structures and algorithms**
None. Documentation only.

**4. Testing**
No code tests. The four documentation files match the build branch byte for byte after merge; the close-out diff changes only `docs/ISSUES.md`; pushed remote tip verified with `git ls-remote`.

**5. Criteria and pass test**
- The merge and close-out are separate commits on `main`, both pushed; the four-file merge diff is empty against the build branch.

**Pass test:** both commits are on the verified remote `main` tip and the documentation checks pass. **Result:** passed; close-out pushed and remote tip verified.

---

# AugmentrART issues, slice 4 (uploads)

**Numbering rule.** The slice 4 GitHub issues were created Dec 13, 2026, in the owner's order. Numbers 42 to 53 stand assigned to S4-00 to S4-11 in that order; the walk-feedback set takes numbers from 54. The keys S4-00 to S4-11 are local to this slice and are in dependency order. CONFIRMED (owner ruling, Dec 13, 2026).

Build in the order shown. Read `AGENTS.md`, `docs/ARCHITECTURE.md` ("Slice 4 amendments") and `docs/DESIGN.md` (the slice 4 section) first. This list is a plan. It is not a go to start any issue; each issue starts when the owner sends a prompt for it, and a planning or registry answer is a ruling to record, never an implementation go.

The "Rules for every issue" above apply, with these additions for slice 4:

- **One prompt, one model.** Routing is per prompt (owner Option B ruling, Dec 13, 2026). A prompt that starts on one model ends on that model, or stops and reports. Server build: Codex, GPT Luna 6.1, Medium. Visual build: Claude Code, Claude Sonnet 5.5, regular mode, Medium. Review: OpenCode Go, Claude Haiku 5.5, read and report. Merges, deploy and deployed walk: Codex, GPT Luna 6.1, Medium. Planning and documentation: Claude Code, Claude Sonnet 5.5. No slice 4 issue names a whole-view prototype, so no Antigravity prompt exists.
- **Documentation is part of every prompt.** Every implementation prompt updates its own entry here in the same commit; every merge carries a second, close-out commit that flips the status to Closed with the merge hash and proof. Where a build changes what `docs/ARCHITECTURE.md` or `docs/DESIGN.md` states, those files change in that same commit and are then part of the issue's files.
- **Visual work** passes only with a live walk and a screenshot check at 375 and 1280 pixels. Code that compiles is not a pass.
- **Read the code as it is.** The walk-feedback set may have changed files named here. If it has changed what an issue relies on, the prompt stops and reports.
- No issue hard-deletes a row or a stored file a user uploaded. No key or token value appears in any file, report or commit.
- No real test users exist: testing is simulated, and no public claim rests on a simulation.

Grades: **CONFIRMED** (read in a named source), **LIKELY**, **ASSUMPTION**.

**Owner rulings on this plan, Dec 13, 2026** (rulings to record, not a go to implement). CONFIRMED:

1. Access rule accepted: a file is public only while the current version of a published piece by the same artist uses it; otherwise it answers not found, except to the owner. The owner preview token authorises **one file id only**, for one hour.
2. Upload cap accepted: 10 MB per file. No limit on the number of files per artist in slice 4.
3. Token key accepted: derived one way from the Clerk secret by HMAC with a fixed label. The secret is never the token and never appears in a file address. Rotating it ends all live preview tokens at once, which is acceptable.
4. `.gltf`: self-contained only; otherwise the person is asked for a `.glb` in plain words.
5. Deletion accepted: pieces keep their code and show a gap, no undo in slice 4, bytes kept, account deletion hides all files. The screen must warn of the gap and of no undo before a delete (S4-08).
6. Upload handling accepted as a recorded deviation: the whole file is read into memory and checked before it is stored. Serving streams.
7. Compressed models accepted: Draco, KTX2 and meshopt decoders may be fetched from Google; the element stays self-hosted; S4-06 records the fetch as observed.
8. S4-09 routing accepted: Codex, GPT Luna 6.1, Medium, as in slice 3.

## Order

| Key | Issue | Depends on | Build tool and model | Needs the owner |
|---|---|---|---|---|
| S4-01 | Storage service and files record | slice 3 on `main` | Codex, GPT Luna 6.1 | no |
| S4-02 | Upload route and validation | S4-01 | Codex, GPT Luna 6.1 | no (cap ruled: 10 MB) |
| S4-03 | File serving route and access rule | S4-02 | Codex, GPT Luna 6.1 | no (access rule ruled) |
| S4-04 | Uploads screen | S4-03 | Claude Code, Claude Sonnet 5.5 | keys for the walk |
| S4-05 | Add a picture in the editor | S4-04 | Claude Code, Claude Sonnet 5.5 | keys for the walk |
| S4-06 | 3D element and add a model | S4-05 | Claude Code, Claude Sonnet 5.5 | keys for the walk |
| S4-07 | Delete a file: server | S4-03 | Codex, GPT Luna 6.1 | no |
| S4-08 | Delete a file: screen | S4-04, S4-07 | Claude Code, Claude Sonnet 5.5 | keys for the walk |
| S4-09 | e2e for slice 4 | S4-06, S4-08 | Codex, GPT Luna 6.1 | the existing test user |
| S4-10 | Slice 4 review | S4-09 | OpenCode Go, Claude Haiku 5.5 | no |
| S4-12 | Fix the upload parser stall | S4-10 | Codex, GPT Luna 6.1 | no |
| S4-11 | Replit deploy and deployed walk | S4-10 | Codex, GPT Luna 6.1 | yes |

Two orderings are **staging choices, not dependencies**: slice 4 as a whole starts after the walk-feedback set (the owner's order), and S4-07 sits after S4-06 although it needs only S4-03. No issue needs a later one in order to be built.

---

## Planning set (slice 4)

### Prompt S4-00: planning prompt (slice 4)

- **Kind:** planning
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** Plan Mode, Medium
- **Branch:** `docs/slice-4-planning`
- **GitHub number:** 42
- **Status:** Closed (Dec 13, 2026; merge `6e25989f110a2e42818f102fbc32acd23fbbcf10`)

**1. Deliverables**
The slice 4 amendments in `docs/ARCHITECTURE.md`, the slice 4 section of `docs/DESIGN.md`, and this section of `docs/ISSUES.md`.

**2. Functionalities**
Planning only, no code. Agents and the owner can start S4-01 to S4-11 from a stated plan.

**3. Data structures and algorithms**
None built. The `files` table, the storage, upload, serving and access designs, and the `<model-viewer>` hosting are recorded as plans.

**4. Testing**
The acceptance criteria of the planning starter: every planned area maps to an issue in dependency order; each prompt has five parts and a routing header; the access rule, the `.gltf` answer, the cap and the deletion results are stated and graded; only the three documents changed.

**5. Criteria and pass test**
**Pass test:** the three documents are committed and pushed on `docs/slice-4-planning`, the remote tip is verified with `git ls-remote`, and `git status` shows nothing else changed. **Result:** Closed Dec 13, 2026. Owner's eight rulings are recorded below. Merge commit `6e25989f110a2e42818f102fbc32acd23fbbcf10`; origin was `https://github.com/cfornesa/augmentrart-app.git`, planning branch tip was `efa6cb0cd788768deb1a0baaca2710fad3426900`, pre-merge main was `796d463de3c8d5af4c0a3f3f7d7de67b700e35f0`; diff file list was exactly `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, and `docs/ISSUES.md`. The renumber step was not needed because main was still at the allowed base tip.

### Prompt S4-00.1: continuation: owner rulings

- **Kind:** continuation
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `docs/slice-4-planning`
- **Status:** Closed (Dec 13, 2026; rulings carried by merge `6e25989f110a2e42818f102fbc32acd23fbbcf10`)

**1. Deliverables**
The eight owner rulings of Dec 13, 2026 recorded in the three documents, with rulings 1 (one-file token) and 5 (delete warning) changing the plan text.

**2. Functionalities**
Planning only, no code. The build prompts start from ruled answers.

**3. Data structures and algorithms**
None built. The planned token changes from one per artist to one per file.

**4. Testing**
No code tests. The diff holds only the three documents; remote tip checked with `git ls-remote`.

**5. Criteria and pass test**
Every ruling is recorded where it stands. **Pass test:** the commit is pushed and verified. **Result:** Closed Dec 13, 2026; all eight owner rulings listed below were included in the merged plan: one-file preview token, 10 MB cap with no file-count cap, HMAC-derived token key, self-contained `.gltf`, deletion gap/no undo/retained bytes with warning, whole-file memory validation before storage and streaming on serve, Google-hosted Draco/KTX2/meshopt decoders with observed fetch, and S4-09 routing to Codex GPT Luna 6.1 Medium. Merge commit `6e25989f110a2e42818f102fbc32acd23fbbcf10`.

### Prompt S4-00.3: continuation: Draco sample ruling

- **Kind:** continuation
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** Plan Mode, Medium
- **Branch:** `docs/slice-4-planning`
- **Status:** Closed (Dec 13, 2026; merge `6e25989f110a2e42818f102fbc32acd23fbbcf10`)

**1. Deliverables**
The owner's amendment of Dec 13, 2026: in S4-06 the runner makes the Draco sample itself. The delete warning stands unchanged.

**2. Functionalities**
Planning only, no code. S4-06 no longer waits on the owner for a sample.

**3. Data structures and algorithms**
None.

**4. Testing**
No code tests. The diff holds only `docs/ISSUES.md`; remote tip checked with `git ls-remote`.

**5. Criteria and pass test**
No line states the old sample rule. **Pass test:** the commit is pushed and verified. **Result:** Closed Dec 13, 2026; the owner's Draco amendment is retained: the S4-06 runner generates the sample itself, and the delete warning is unchanged. Merge commit `6e25989f110a2e42818f102fbc32acd23fbbcf10`.

### Prompt S4-00.2: merge of the planning documents

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `docs/slice-4-planning`
- **Status:** Closed (Dec 13, 2026)

**1. Deliverables**
First commit: the verified merge of `docs/slice-4-planning` into `main`, after owner sign-off. **Renumber step:** if the walk-feedback documents are already on `main`, resolve the overlap in the three documents and keep both sets in order, walk-feedback first, slice 4 second; assign no GitHub number; if the walk-feedback set added a migration or changed the public-piece rule, note it under S4-01 and S4-03. **Second commit:** flip S4-00, with its continuation entries S4-00.1 and S4-00.3, to Closed, record the merge hash, the proof and the owner's rulings.

**2. Functionalities**
Agents and the owner work from the merged plan. No user-facing behaviour.

**3. Data structures and algorithms**
None. Documents only.

**4. Testing**
Step 0: origin and tips as named. The diff holds only `docs/ARCHITECTURE.md`, `docs/DESIGN.md` and `docs/ISSUES.md`. Remote tip checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip; the slice 4 set is present, and where the walk-feedback set is present it precedes slice 4. **Result:** Closed Dec 13, 2026; the slice 4 plan and its Dec 13 owner rulings are on `main`. Step 0 passed: origin `https://github.com/cfornesa/augmentrart-app.git`; planning branch tip `efa6cb0cd788768deb1a0baaca2710fad3426900`; pre-merge main tip `796d463de3c8d5af4c0a3f3f7d7de67b700e35f0` (the allowed exact base state). The merge diff contains exactly `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, and `docs/ISSUES.md`; the renumber step was not needed. Merge commit `6e25989f110a2e42818f102fbc32acd23fbbcf10`. This entry was recorded and closed in the documentation close-out commit.

---

## S4-01: Storage service and files record

- **Depends on:** slice 3 complete on `main` (and, by staging order, the walk-feedback set)
- **Creates:** `src/server/storage/fileStorage.ts`, `appStorage.ts`, `diskStorage.ts`, `src/server/db/fileStore.ts`, `src/server/db/migrations/0009_files.sql`, `tests/fileStorage.test.ts`, `tests/fileStore.test.ts`
- **Changes:** `package.json`, `package-lock.json`, `.env.example` (the name `FILE_STORE_DIR` only), `tests/migrate.test.ts`, `docs/ISSUES.md`
- **GitHub number:** 43
- **Status:** Closed (Dec 13, 2026; merge `e93d2755595520a4f08c96eba0ff3f0b212e30e2`)
- **Serves:** all three signed-in profiles (groundwork); the Curious Visitor, who must see no change
- **What changes for existing users and pieces:** Nothing visible. One new table, no existing row touched.
- **Must not break:** `npm run db:setup` runs twice with no change; the boundary test; the running server, which this issue does not yet connect to storage.
- **Acceptance criteria and pass test:** in Prompt S4-01.1, part 5.

### Prompt S4-01.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/file-storage`

**1. Deliverables**
- The files listed above.
*Steps*
1. Add `@replit/object-storage`, pinned to an exact version.
2. `FileStorage` with `put`, `read`, `remove`; the App Storage adapter (client created on first use) and the folder adapter, chosen only when `FILE_STORE_DIR` is set.
3. Object names `uploads/<artistId>/<32 hex>.<ext>`; a helper that makes the id from 16 random bytes.
4. Migration `0009_files.sql` (next free number at merge), safe to run twice.
5. `fileStore.ts`: insert, list one artist's live files, find one live file whose artist is live.
- **Documentation, in the same commit:** update this prompt's entry below with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**.

**Does not do:** no upload route, no serving route, no screen, no delete.

**Stop line:** stop once the pass test passes. If the SDK's methods differ from those in `docs/ARCHITECTURE.md`, stop and report.

**2. Functionalities**
The server can keep a file's bytes in private storage and remember who owns it. Nobody can upload or fetch anything yet.

**3. Data structures and algorithms**
Table `files` (`id`, `artist_id`, `object_name`, `role`, `content_type`, `size_bytes`, `original_name`, `created_at`, `deleted_at`) with an index on `artist_id`; the columns and checks are in `docs/ARCHITECTURE.md`.

**4. Testing**
Folder adapter: put, read back the same bytes, remove, missing object. Store cases on the disposable database: insert and list own only; another artist's file absent; a deleted row or deleted artist not found; `role` and `content_type` checks reject other values. Migration listed once; running it again changes nothing.

**5. Criteria and pass test**
- Creating either storage adapter makes no network call, so a missing bucket fails only when a file is used.
- A stored file reads back byte for byte through the interface.
- No file bytes are in Postgres.

**Pass test:** with a disposable `DATABASE_URL`, `npm run db:setup` twice, `npm test` and `npm run check` pass with no skipped database tests. The App Storage adapter is **not** proven here; S4-11 proves it. **Result:** Open. Build completed on `feat/file-storage`. Added the exact `@replit/object-storage` 1.0.0 dependency; lazy App Storage and folder adapters; random 16-byte IDs and object naming; the safe `0009_files.sql` migration; and a Postgres file store for insert, artist-scoped live listing, and live-file/live-artist lookup. Updated the migration tests and added storage and store tests. The published 1.0.0 SDK declarations match the planned `uploadFromBytes`, `downloadAsStream`, and `delete` methods; no contract correction was needed. Framing correction: the old-schema migration test now expects the migration to add the new `files` table.

Commands and results: `npm run db:setup` passed twice against the disposable local `augmentrart_s4_01_test` database. The first full `npm test` run reported 57 passed, 1 failed, 0 skipped because of the stale old-schema table expectation; after correcting that expectation, `npm test` reported 58 passed, 0 failed, 0 skipped. `npm run check` passed; `git diff --check` passed. The App Storage service itself was not exercised, as planned.

### Prompt S4-01.2: merge of `feat/file-storage`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/file-storage`

**1. Deliverables**
First commit: the verified merge of `feat/file-storage` into `main`, after owner sign-off. **Second commit:** flip S4-01's status in this file to **Closed**, record the merge hash and the proof, and record this prompt's result. Not complete until the documents match the built result.

**2. Functionalities**
Later work starts from a `main` that holds this issue. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0 passed: origin `https://github.com/cfornesa/augmentrart-app.git`; `feat/file-storage` tip `a7f5d6e817cfa8aafd3c3da058303c7668fc5f7d`; pre-merge `main` tip `e06c0c01c730be0f56dbbcd556cc23d9ea21d14b`. The diff contains exactly `.env.example`, `docs/ISSUES.md`, `package.json`, `package-lock.json`, `src/server/db/fileStore.ts`, `src/server/db/migrations/0009_files.sql`, `src/server/storage/appStorage.ts`, `src/server/storage/diskStorage.ts`, `src/server/storage/fileStorage.ts`, `tests/fileStorage.test.ts`, `tests/fileStore.test.ts`, and `tests/migrate.test.ts`. On the merged result, `npm run db:setup` passed twice; `npm test` reported 58 passed, 0 failed, 0 skipped; `npm run check` passed. Push and `git ls-remote` verified main at merge `e93d2755595520a4f08c96eba0ff3f0b212e30e2`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and the status reads Closed. **Result:** Closed Dec 13, 2026. Step 0 matched the required origin and both pinned tips; the merged diff contained exactly the twelve files listed above; setup passed twice; `npm test` passed 58 tests with zero failures and zero skips; `npm run check` passed. Merge commit `e93d2755595520a4f08c96eba0ff3f0b212e30e2`; the branch remains in place. App Storage remains unproven until S4-11, as planned.

---

## S4-02: Upload route and validation

- **Depends on:** S4-01
- **Creates:** `src/core/uploadRules.ts`, `src/server/features/uploads/routes.ts`, `tests/uploadRules.test.ts`, `tests/uploadRoutes.test.ts`, `tests/fixtures/uploadBytes.ts` (builds small valid and invalid files in code)
- **Changes:** `src/server/app.ts`, `src/server/index.ts`, `docs/ISSUES.md`
- **GitHub number:** 44
- **Status:** Closed
- **Serves:** Tinkerer, Aspiring Creator, Independent Interactive Artist
- **What changes for existing users and pieces:** Signed-in artists get two new API routes. No screen yet; no piece changes.
- **Must not break:** the 1 MB JSON limit and every existing route; public routes stay keyless-safe; the gallery starts with no bucket configured.
- **Acceptance criteria and pass test:** in Prompt S4-02.1, part 5.

**S4-02 close-out (Dec 13, 2026):** Merge commit `a9205b0cdcab1bc28371d6d1fc3519f285814eb7`. Step 0 passed: origin `https://github.com/cfornesa/augmentrart-app.git`; `feat/upload-route` tip `b801da6c848db2ac0795b04d1a24596421220551`; pre-merge `main` tip `b54c0492284299bffbfabe9b1b9063a56203dd68`. The diff from pre-merge main contains exactly `docs/ISSUES.md`, `src/core/uploadRules.ts`, `src/server/features/uploads/routes.ts`, `src/server/app.ts`, `src/server/index.ts`, `tests/fixtures/uploadBytes.ts`, `tests/uploadRoutes.test.ts`, and `tests/uploadRules.test.ts`. On the merged result, `npm test`: 65 passed, 0 failed, 0 skipped; `npm run check`: passed. Push verified with `git ls-remote`: main at `a9205b0cdcab1bc28371d6d1fc3519f285814eb7`; `feat/upload-route` remains at `b801da6c848db2ac0795b04d1a24596421220551`.

### Prompt S4-02.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/upload-route`

**1. Deliverables**
- The files listed above.
*Steps*
1. `uploadRules.ts`: the cap constant (10 MB per file, owner ruling; no limit on the number of files), roles, type from bytes, the one-file rule for GLB and glTF, name trimming.
2. `POST /api/uploads` with the check order in `docs/ARCHITECTURE.md` ("Upload route and validation"): guard before body, `express.raw` with the cap, role, type, match, put, insert, remove on insert failure. The whole file is read into memory and checked before it is stored (a recorded deviation, owner ruling).
3. `GET /api/uploads`: own live files and `maxBytes`.
4. Mount in `app.ts`; add `uploads` to the `clerkMiddleware` path pattern; build storage and store in `index.ts`.
- **Documentation, in the same commit:** update this prompt's entry below with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**.

**Stop line:** stop once the pass test passes. No serving route, no screen, no delete, no SVG or any other type.

**2. Functionalities**
A signed-in artist can store a PNG, JPEG, GLB or self-contained glTF up to the cap, with its role, and list their own files. Everything else is refused with a named error.

**3. Data structures and algorithms**
Errors: 400 `invalid` (role), 401, 404 `no_artist`, 410, 413 `too_large`, 415 `wrong_type` and `model_not_single_file`, 503 `auth_not_configured` and `storage_unavailable`. Accept table and one-file rule in `docs/ARCHITECTURE.md`.

**4. Testing**
Each accepted type; a PNG named `.glb` and text named `.png` (bytes win); SVG; truncated GLB; `.gltf` and `.glb` with an outside address (rejected) and with `data:` only (accepted); role mismatch; one byte over the cap and exactly the cap; signed out (401, body not stored); storage put fails (no row); insert fails (object removed); another artist's files absent from the list.

**5. Criteria and pass test**
- No file is stored or recorded unless every check passed.
- The type recorded comes from the bytes.
- A `.gltf` that needs other files is refused, never accepted silently, and the error leads to the plain words asking for a `.glb`.
- The server starts and `GET /api/pieces` answers with no bucket and no `FILE_STORE_DIR`; the upload routes then answer 503.

**Pass test:** `npm test` and `npm run check` pass, with the cases above. **Result:** Open.

**Prompt S4-02.1 result (Dec 13, 2026):** Built the byte-based PNG, JPEG, GLB and self-contained glTF checks, single-file model rule, guarded raw upload route, owner-only live-file list and lazy storage wiring. The upload body parser is mounted before the shared JSON parser and after the signed-in guard, preserving the existing 1 MB JSON limit and ensuring unauthenticated uploads are not buffered. `npm test`: 65 passed, 0 failed, 0 skipped. `npm run check`: passed. `git diff --check`: passed. A local server started with `FILE_STORE_DIR` unset and the disposable database; keyless `GET /api/pieces` returned 200. Step 0 matched the specified origin and `origin/main` tip. Framing correction: none. Assumption: App Storage availability is discovered on the first storage operation; the SDK client remains lazy so its absence does not stop public routes from starting.

### Prompt S4-02.2: merge of `feat/upload-route`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/upload-route`

**1. Deliverables**
First commit: the verified merge of `feat/upload-route` into `main`, after owner sign-off. **Second commit:** flip S4-02's status in this file to **Closed**, record the merge hash and the proof, and record this prompt's result. Not complete until the documents match the built result.

**2. Functionalities**
Later work starts from a `main` that holds this issue. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0 passed with the specified origin and pinned tips. The diff contains exactly the eight files recorded in the S4-02 close-out above. Merged-result `npm test`: 65 passed, 0 failed, 0 skipped; `npm run check`: passed. Push succeeded and `git ls-remote` verified main at merge commit `a9205b0cdcab1bc28371d6d1fc3519f285814eb7`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and the status reads Closed. **Result:** Closed Dec 13, 2026. Merge commit `a9205b0cdcab1bc28371d6d1fc3519f285814eb7`; 65 tests passed with 0 failures and 0 skips; type check passed. Framing correction: none. The `feat/upload-route` branch remains in place.

---

## S4-03: File serving route and access rule

- **Depends on:** S4-02
- **Creates:** `src/server/fileToken.ts`, `src/core/fileAccess.ts`, `tests/fileAccess.test.ts`, `tests/fileRoutes.test.ts`
- **Changes:** `src/server/features/uploads/routes.ts`, `src/server/db/fileStore.ts`, `src/server/app.ts`, `src/server/index.ts`, `vite.config.ts` (proxy `/files`), `tests/fileStore.test.ts`, `tests/uploadRoutes.test.ts`, `docs/ISSUES.md`, `docs/ARCHITECTURE.md` (only if the built rule differs)
- **GitHub number:** 45
- **Status:** Closed
- **Close-out proof (Dec 13, 2026):** Step 0 passed: origin `https://github.com/cfornesa/augmentrart-app.git`; remote `feat/file-serving` `05a3e03c2eb87161835f275ea11adaa68a425031`; pre-merge remote `main` `882477ebf3f1dc493adb703eac071827e6a43fc9`. Merge commit: `8ae85e06591a475f48380093a47d24dcf07a93be`. The diff contained exactly `docs/ISSUES.md`, `src/core/fileAccess.ts`, `src/server/app.ts`, `src/server/db/fileStore.ts`, `src/server/features/uploads/routes.ts`, `src/server/fileToken.ts`, `tests/fileAccess.test.ts`, `tests/fileRoutes.test.ts`, `tests/fileStore.test.ts`, `tests/uploadRoutes.test.ts`, and `vite.config.ts`. Merged-result `npm test`: 68 passed, 0 failed, 0 skipped; `npm run check`: passed. The browser frame check remains not run and open for later slice 4 work.
- **Serves:** Curious Visitor (published pieces must work), Independent Interactive Artist (unpublished work stays private)
- **What changes for existing users and pieces:** A new public address `/files/<id>`. No existing piece or page changes.
- **Must not break:** the public read routes and the one public-piece predicate; the interface catch-all for every other address.
- **Acceptance criteria and pass test:** in Prompt S4-03.1, part 5.

### Prompt S4-03.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/file-serving`

**1. Deliverables**
- The files listed above.
*Ruled (Dec 13, 2026):* the access rule in `docs/ARCHITECTURE.md` ("Serving route and access rule"), with a one-file token.
*Steps*
1. Store query: the live file, and whether a public piece of the same artist has `/files/<id>` in its current version.
2. Token sign and check: HMAC-SHA-256 over one file id and its expiry, one hour, with a key derived one way from `CLERK_SECRET_KEY` by HMAC with a fixed label. `GET /api/uploads` returns each file's own `access`.
3. `GET /files/:id` with the response headers in `docs/ARCHITECTURE.md`, 304 on a matching `ETag` only after the access check, mounted before the catch-all, reading no session.
4. `fileAccess.ts`: add `?access=` to every `/files/<32 hex>` in a code text (used by S4-04 and S4-05).
5. In a real browser, check that a `srcdoc` frame with `sandbox="allow-scripts"` shows a served picture by relative address.
- **Documentation, in the same commit:** update this prompt's entry below with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**. Record the browser check's result.

**Stop line:** stop once the pass test passes. No screen, no insert, no delete, no signed storage link, no public bucket.

**2. Functionalities**
A published piece's files load for anyone. Unpublished work answers 404 to everyone but the owner. Unpublishing takes effect on the next request.

**3. Data structures and algorithms**
No new table or column. The access query over `files`, `artists`, `pieces`, `piece_versions`; the per-file token; the header set.

**4. Testing**
One case per row of the rule table: published by owner (200); draft, archived, deleted piece, unused (404 signed out, 200 with token); only another artist's published piece (404); deleted file and deleted artist (404 even with token); expired and altered token (404); a token for one file used on another file of the same artist (404); the secret never appears in an address; another derived key rejects an old token; an older version only (404); unknown and malformed id (404, JSON, not the interface page); 304 for a public file and 404, not 304, for a private one; headers exact.

**5. Criteria and pass test**
- A signed-out visitor can load every file a published piece names in its current version.
- A visitor who may not see the piece gets 404 `not_found`, identical to an unknown id.
- No cookie or bearer header is read by `/files`.
- A token authorises its one file id and no other.
- The files are streamed from storage when served.

**Pass test:** `npm test` and `npm run check` pass with the cases above, and the frame check is recorded. **Result:** Build checks pass; 68 tests passed, 0 failed, 0 skipped; `npm run check` passed. `git diff --check` passed. Store coverage exercises same-artist current-version publication and draft unpublishing; route coverage verifies private 404 before conditional handling, streaming response bytes and documented headers, public 200/304, malformed-id JSON, and per-file/expiry/key token rules. **Browser frame check: not run.** Playwright Chromium was unavailable and `npx playwright install chromium` did not complete; no substitute was counted as the browser proof. Framing correction: none. This run used the Codex session model, not the model label in the prompt header. Prompt S4-03.1 remains Open.

### Prompt S4-03.2: merge of `feat/file-serving`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/file-serving`

**1. Deliverables**
First commit: the verified merge of `feat/file-serving` into `main`, after owner sign-off. **Second commit:** flip S4-03's status in this file to **Closed**, record the merge hash and the proof, and record this prompt's result. Not complete until the documents match the built result.

**2. Functionalities**
Later work starts from a `main` that holds this issue. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as named; the diff file list holds only the files this issue lists; `npm test` and `npm run check` on the merged result; push; verify the remote tip with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and the status reads Closed. **Result:** Closed.

**Result (Dec 13, 2026):** Closed. Merge commit `8ae85e06591a475f48380093a47d24dcf07a93be` pushed to `main`; merged-result `npm test` passed (68 passed, 0 failed, 0 skipped), and `npm run check` passed. The eleven-file diff matched the specified list. Browser frame check remains not run. Framing correction: none. The `feat/file-serving` branch remains in place.

---

## S4-04: Uploads screen

- **Depends on:** S4-03
- **Creates:** `src/web/features/uploads/UploadsPage.tsx`, `uploadsApi.ts`
- **Changes:** `src/web/App.tsx` (the route `/workspace/uploads`), `src/web/features/workspace/WorkspacePage.tsx` (one link), `src/web/styles.css`, `docs/ISSUES.md`, `docs/DESIGN.md` (only if the built screen differs)
- **GitHub number:** 46
- **Status:** Closed (Dec 13, 2026; merge `3ab99fad183797c570abf305eceda7e4bc012239`)
- **Serves:** Tinkerer, Aspiring Creator, Independent Interactive Artist
- **What changes for existing users and pieces:** Signed-in artists see a **Your files** link in the workspace. A signed-out visitor sees nothing new.
- **Must not break:** the workspace list and its actions; the build with no Clerk key (no new address then).
- **Acceptance criteria and pass test:** in Prompt S4-04.1, part 5.
- **Merge close-out proof (Dec 13, 2026):** Merge `3ab99fad183797c570abf305eceda7e4bc012239`; origin `https://github.com/cfornesa/augmentrart-app.git`; pinned branch tip `5fe6621ba28104e1f63207b3f0adcd43af905117`; pre-merge `main` `d06236870e090f4b49a578bc641946f875068100`. The diff from pre-merge `main` contained exactly `docs/ISSUES.md`, `src/web/App.tsx`, `src/web/features/uploads/UploadsPage.tsx`, `src/web/features/uploads/uploadsApi.ts`, `src/web/features/workspace/WorkspacePage.tsx`, and `src/web/styles.css`. `npm test`: 68 passed, 0 failed, 0 skipped; `npm run check`: passed. The merged app opened `/workspace/uploads`; signed-out access redirected to `/sign-in` as expected.

### Prompt S4-04.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT-6
- **Mode:** implementation
- **Branch:** `feat/upload-screen`

**1. Deliverables**
- The files listed above.
*Steps*
1. The screen as in `docs/DESIGN.md` ("Uploads screen"): role picker, file control, Upload, the list, every state and word in its table.
2. The list shows picture thumbnails, each using that file's own access token. Its api file sends the bearer token, as the other features do.
3. Walk it live at 375 and 1280 pixels with `FILE_STORE_DIR` and a disposable database; take screenshots of the empty, filled and error states.
- **Documentation, in the same commit:** update this prompt's entry below with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**. Record the walk and the screenshot results.

**Stop line:** stop once the pass test passes. No delete button, no insert, no drag-and-drop, no model preview.

**2. Functionalities**
A signed-in artist uploads a file, names its role and sees their own files. Each refusal says why in plain words.

**3. Data structures and algorithms**
None new. Uses `GET` and `POST /api/uploads`.

**4. Testing**
Live walk: each role, a wrong type, an oversize file, a multi-file `.gltf`, signed-out redirect, both widths, keyboard only. `npm test` and `npm run check`. Browser coverage is added in S4-09.

**5. Criteria and pass test**
- A signed-out visitor is sent to sign in and sees no change elsewhere.
- Every state in the design table appears with its words.
- 44-pixel targets; keyboard reachable; no sideways scroll at 375.

**Pass test:** the live walk and the screenshot check at both widths pass, and `npm test` and `npm run check` pass. **Result:** Open. Built the uploads route, workspace link, role and file form, list, and per-picture access-token thumbnails. `npm test`: 68 passed, 0 failed, 0 skipped. `npm run check`: passed. `git diff --check`: clean. A keyless `npm run build` passed. The automated local browser walk passed at 375 and 1280: both roles uploaded and listed; wrong role, unsupported type, over 10 MB, and external-reference `.gltf` refusals showed the design wording; signed-out access redirected to `/sign-in`; no horizontal overflow. Keyboard-only role selection, file chooser activation, and upload submission passed at both widths. Supplemental checks passed for Loading, list failure and retry, Uploading…, storage unavailable, and other upload failure. Six visually checked screenshots (empty, filled, and error at both widths) are in `/private/tmp/augmentrart-s4-04-shots/`. The walk used a disposable local database and `FILE_STORE_DIR`. Framing correction: the pasted task header names Claude Code, while `AGENTS.md` assigns implementation to Codex; the written uploads design needed no correction. **Result:** Open.

### Prompt S4-04.2: merge of `feat/upload-screen`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/upload-screen`

**1. Deliverables**
First commit: the verified merge of `feat/upload-screen` into `main`, after owner sign-off. **Second commit:** flip S4-04's status in this file to **Closed**, record the merge hash and the proof, and record this prompt's result. Not complete until the documents match the built result.

**2. Functionalities**
Later work starts from a `main` that holds this issue. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as named; the diff file list holds only the files this issue lists; `npm test` and `npm run check` on the merged result, then open the screen once on the merged result; push; verify the remote tip with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and the status reads Closed. **Result:** Closed. (Dec 13, 2026) Origin: `https://github.com/cfornesa/augmentrart-app.git`; `feat/upload-screen` tip: `5fe6621ba28104e1f63207b3f0adcd43af905117`; pre-merge `main`: `d06236870e090f4b49a578bc641946f875068100`. Merge: `3ab99fad183797c570abf305eceda7e4bc012239`. Diff file list exactly: `docs/ISSUES.md`, `src/web/App.tsx`, `src/web/features/uploads/UploadsPage.tsx`, `src/web/features/uploads/uploadsApi.ts`, `src/web/features/workspace/WorkspacePage.tsx`, `src/web/styles.css`. `npm test`: 68 passed, 0 failed, 0 skipped; `npm run check`: passed. The merged app opened `/workspace/uploads` in the in-app browser; signed-out access redirected to `/sign-in` as expected. The `feat/upload-screen` branch remains in place.

---

## S4-05: Add a picture in the editor

- **Depends on:** S4-04
- **Creates:** `src/core/pieceInsert.ts`, `src/web/features/editor/FilePicker.tsx`, `tests/pieceInsert.test.ts`
- **Changes:** `src/web/features/editor/EditorPage.tsx`, `editorApi.ts`, `previewDocument.ts`, `src/web/App.tsx` (added by the build: one import and one prop), `src/web/styles.css`, `tests/editorParity.test.ts`, `docs/ISSUES.md`, `docs/ARCHITECTURE.md` and `docs/DESIGN.md` (only if the built result differs)
- **GitHub number:** 47
- **Status:** Closed (Dec 13, 2026; merge `8d7d3cae01fb6d045fc4b1d1bd0bc8bdb7697031`)
- **Serves:** Aspiring Creator, Tinkerer, Independent Interactive Artist
- **What changes for existing users and pieces:** The editor gains **Add a picture**. No existing piece changes unless its artist presses Add, which saves a new version.
- **Must not break:** Save, Undo, Restore, the stale check, the parity rule (with its one stated difference), the frame sandbox.
- **Acceptance criteria and pass test:** in Prompt S4-05.1, part 5.
- **Known gap:** If an artist hand-writes another site's address containing `/files/<their own file id>`, the editor preview adds that file's token to it. The app never writes such an address. The cause is in `fileAccess.ts` from S4-03. This is not fixed in slice 4 unless the owner rules otherwise.

### Prompt S4-05.1: build

- **Kind:** build
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `feat/insert-image`

**1. Deliverables**
- The files listed above.
*Steps*
1. `pieceInsert.ts`: the picture snippet from `docs/ARCHITECTURE.md`, with the name escaped, appended to `htmlCode`.
2. The picker in the editor; **Add** builds the new state and saves through the existing version save. Disabled while there are unsaved changes.
3. The preview adds each of the owner's files its own access token; the state and saved text never hold it. Fetch a fresh token when the old one is near its end.
4. Walk live at both widths: add to a blank piece and to a Three.js template piece, undo, publish, open signed out, open the render address.
- **Documentation, in the same commit:** update this prompt's entry below with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**. Record the walk and the screenshot results.

**Stop line:** stop once the pass test passes. No resizing, moving, cropping or layer control; no server route.

**2. Functionalities**
A signed-in artist places their picture in a piece with one press and gets a new version; Undo removes it.

**3. Data structures and algorithms**
No schema change. One insert function; the existing `POST /api/editor/pieces/:slug/versions`.

**4. Testing**
Unit: the snippet, escaping of a hostile file name, one `htmlCode` change and nothing else, preview differs from the saved document only by per-file tokens, and an address that is not the owner's file gets none. Live walk as in step 4 with screenshots.

**5. Criteria and pass test**
- Add saves exactly one new version; earlier versions are unchanged.
- The picture is visible in the editor, on the public piece page signed out, and at the render address.
- No saved code holds a token.

**Pass test:** the live walk and screenshot check pass at 375 and 1280, and `npm test` and `npm run check` pass. **Result:** Build pass test met (Dec 13, 2026); the issue stays Open until S4-05.2.

- **Built:** `insertPicture` appends one escaped `<img>` with a fixed, centred inline style to `htmlCode`. The editor has **Add a picture**, which opens the artist's pictures in place; **Add** saves through the existing version route and closes the list. The preview adds each owned file's token to all three code texts. The editor reads the files when it opens and when the list is opened, keeps a token that still has time left, and reads again five minutes before the earliest one ends (never more often than once a minute).
- **Commands and counts:** `npm ci`; `npm run db:setup` and `npm test` against a disposable local database: 73 passed, 0 failed, 0 skipped (with no `DATABASE_URL`: 62 passed, 11 skipped). `npm run check`: passed. `npm run build`: passed. `git diff --check`: clean.
- **Walk:** automated, headless Chromium, local production build, disposable database and `FILE_STORE_DIR`, the development Clerk instance's non-admin test user signed in by `@clerk/testing`; no manual step. At 375 and 1280, on a Blank and a Three.js piece: Add disabled with unsaved changes; exactly one new version, the earlier one unchanged; no `access=` in any saved version or in the code view; undo removes the picture; private file 404 signed out before publish; after adding again and publishing, the picture loads signed out on the piece page and at `/api/pieces/:slug/render`; no sideways scroll; 44-pixel buttons. At 1280, moving the page clock 56 minutes made the editor read the files again and the preview take a new token. Passed.
- **Screenshots:** 24 (six states, two pieces, two widths), looked at, in `/private/tmp/augmentrart-s4-05-shots/` (not committed). The walk script is not committed either; browser coverage belongs to S4-09.
- **Frame evidence:** **the picture did render inside the sandboxed preview frame** (`srcdoc`, `sandbox="allow-scripts"` only, no `src`) by its relative `/files/<id>` address, with its token, resolved against the app's own address: natural size 240 by 160 at both widths. The public piece page's frame showed it by the same relative address with no token. Headless Chromium against the local folder adapter only; other browsers and App Storage were not tried. This is evidence for the open S4-03 browser check; the S4-03 entry is not edited here.
- **Framing corrections:** (1) `src/web/App.tsx` was not in this issue's file list but had to change: the boundary test lets only composition roots import a feature module, even from within the same feature, so `FilePicker` is passed to `EditorPage` as `Preview` already is. (2) The uploads list returns `access` as one string, not `{ token, expiresAt }`; `docs/ARCHITECTURE.md` is corrected. `docs/DESIGN.md` needed no change.
- **Assumption:** of the two users in the development Clerk instance, the one that is not the admin is the test user (`E2E_CLERK_USER_EMAIL` is not in the main checkout `.env`).
- **Noted, not changed:** `addFileAccess` (S4-03) matches `/files/<id>` anywhere, so an address an artist writes by hand on another host, with one of their own file ids, would also get that file's token in the preview. The app itself writes no such address.

### Prompt S4-05.2: merge of `feat/insert-image`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/insert-image`

**1. Deliverables**
First commit: the verified merge of `feat/insert-image` into `main`, after owner sign-off. **Second commit:** flip S4-05's status in this file to **Closed**, record the merge hash and the proof, and record this prompt's result. Not complete until the documents match the built result.

**2. Functionalities**
Later work starts from a `main` that holds this issue. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as named; the diff file list holds only the files this issue lists; `npm test` and `npm run check` on the merged result, then add one picture on the merged result; push; verify the remote tip with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and the status reads Closed. **Result:** Closed (Dec 13, 2026). Step 0 passed: origin `https://github.com/cfornesa/augmentrart-app.git`; remote `feat/insert-image` tip `87fa4340ac6fc3de62a1c2326747ec6780957d88`; pre-merge remote `main` tip `1fec05fcb9ebe62100f8c0b419407b8b813b06d5`. Merge commit `8d7d3cae01fb6d045fc4b1d1bd0bc8bdb7697031`. The pre-merge-to-merge file list was exactly `docs/ARCHITECTURE.md`, `docs/ISSUES.md`, `src/core/pieceInsert.ts`, `src/web/App.tsx`, `src/web/features/editor/EditorPage.tsx`, `src/web/features/editor/FilePicker.tsx`, `src/web/features/editor/editorApi.ts`, `src/web/features/editor/previewDocument.ts`, `src/web/styles.css`, `tests/editorParity.test.ts`, and `tests/pieceInsert.test.ts`. Merged result: `npm run db:setup` passed; `npm test`: 73 passed, 0 failed, 0 skipped; `npm run check`: passed, 0 skipped (type check, no tests). Automated local Chromium walk with the Clerk testing user and disposable database/storage added one uploaded picture to a blank piece as version 2; the saved version advanced exactly once and the picture appeared in the editor preview from its `/files/` address. The merge was pushed; final remote tip is recorded in Prompt S4-05.2. `feat/insert-image` remains in place.

---

## S4-06: 3D element and add a model

- **Depends on:** S4-05
- **Creates:** nothing beyond tests if S4-05's files suffice; `tests/vendorRoute.test.ts`
- **Changes:** `package.json`, `package-lock.json`, `src/server/app.ts` (serve `/vendor/model-viewer.min.js`), `vite.config.ts` (proxy `/vendor`), `src/core/pieceInsert.ts`, `src/web/features/editor/FilePicker.tsx`, `EditorPage.tsx`, `src/web/styles.css`, `tests/pieceInsert.test.ts`, `tests/fixtures/uploadBytes.ts` (a small visible cube), `docs/ISSUES.md`, `docs/ARCHITECTURE.md`
- **GitHub number:** 48
- **Status:** Closed (Dec 13, 2026; merge `253c08ef93c26f7b8b50c870439168c785871848`)
- **Close-out proof (Dec 13, 2026):** Step 0 passed: origin `https://github.com/cfornesa/augmentrart-app.git`; remote `feat/model-viewer` `73f04196bfecd260b2d075f3cdbcf1364d5f12c0`; pre-merge remote `main` `f2119cec6448f50478e2f9bda4c8be167f71e9e6`. Merge commit: `253c08ef93c26f7b8b50c870439168c785871848`. The diff contained exactly `docs/ARCHITECTURE.md`, `docs/ISSUES.md`, `package-lock.json`, `package.json`, `src/core/pieceInsert.ts`, `src/server/app.ts`, `src/web/features/editor/EditorPage.tsx`, `src/web/features/editor/FilePicker.tsx`, `tests/fixtures/uploadBytes.ts`, `tests/pieceInsert.test.ts`, `tests/vendorRoute.test.ts`, and `vite.config.ts`. On the fresh disposable database, `npm run db:setup` passed; `npm test`: 76 passed, 0 failed, 0 skipped; `npm run check`: passed, 0 skipped; `npm run build`: passed, 0 skipped. Remote `main` after merge: `253c08ef93c26f7b8b50c870439168c785871848`.
- **What changes for existing users and pieces:** The editor gains **Add a 3D model**. No existing piece changes.
- **Must not break:** existing template pieces; the frame stays `sandbox="allow-scripts"` only; public routes.
- **Acceptance criteria and pass test:** in Prompt S4-06.1, part 5.

### Prompt S4-06.1: build

- **Kind:** build
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `feat/model-viewer`

**1. Deliverables**
- The files listed above, and one example piece.
*Steps*
1. **Prove first** (the load-bearing assumption): a throwaway page, not committed, with a `srcdoc` frame (`allow-scripts` only), the classic build and a small GLB served with `Access-Control-Allow-Origin: *`. If the model does not render, stop and report; change nothing else.
2. Add `@google/model-viewer` at an exact version with its `three` peer; serve the classic build.
3. The model snippet (script once, then the element) and the picker button.
4. **Example piece:** made through the real flow (upload the cube, add it, publish) by the artist, not seeded; screenshots of it in the editor and signed out. The same flow is repeated on the live site in S4-11, which is the proof on the live shape of the app.
5. Check a deleted or missing model file raises no "This piece could not run."
6. **Draco sample, made by the runner** (owner ruling, Dec 13, 2026): make a Draco-compressed `.glb` from the uncompressed cube `.glb` already used in this issue, with glTF-Transform's Draco encoder (`@gltf-transform/cli`, `draco` command), run through `npx` at an exact version and not added to `package.json`; record the tool and version used in this entry. gltfpack is not used for this sample: it compresses with meshopt and has no Draco encoder (LIKELY). Confirm the output declares `KHR_draco_mesh_compression`, load it, and record the address the decoder came from, plus any KTX2 or meshopt fetch seen. The sample is a local test file outside the repo and is never committed. The owner supplies a sample only if the runner reports that generation failed, and why.
- **Documentation, in the same commit:** update this prompt's entry below with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**. Set the grade of the sandbox assumption and record the file served and its size.

**Stop line:** stop once the pass test passes. No three.js loader code for the author, no other 3D controls, no AR, no seed change, no decoder hosting.

**2. Functionalities**
A signed-in artist adds a GLB or self-contained glTF; it shows in the piece and can be turned.

**3. Data structures and algorithms**
No schema change. The `/vendor` static route; the snippet.

**4. Testing**
Unit: the script is added once for two models; the vendor route answers the script with a JavaScript type. Live walk: GLB and self-contained `.gltf`, editor, public page signed out, render address, unpublished file 404 signed out, both widths, screenshots.

**5. Criteria and pass test**
- A model loads in the sandboxed frame from `/files` with the self-hosted element and no CDN request for the element itself.
- A signed-out visitor sees the model in a published piece.
- The decoder fetch for a compressed model is observed and recorded: a known external dependency to Google, accepted by the owner. The `<model-viewer>` element itself is served by this app.

**Pass test:** the live walk and screenshot check pass at both widths, the decoder fetch is recorded as observed, and `npm test`, `npm run check` and `npm run build` pass. **Result:** Build pass test met (Dec 13, 2026); the issue stays Open until S4-06.2.

- **Proof first:** **rendered.** A throwaway page (not committed): `srcdoc` frame, `sandbox="allow-scripts"` only, the 4.4.0 classic build, a small GLB served with `Access-Control-Allow-Origin: *` and the `/files` security headers. The model loaded (frame origin `null`, model request `Origin: null`), a mouse drag turned it, and the only requests were to the local server.
- **Sandbox assumption grade:** **CONFIRMED**, on that page and then in the app (editor preview, public piece page, render address), in headless Chromium with the local folder adapter. Other browsers, real phones and App Storage were not tried.
- **Built:** `@google/model-viewer` 4.4.0 and `three` 0.183.2, both exact. `GET /vendor/model-viewer.min.js` serves `dist/model-viewer-umd.min.js` (1,072,040 bytes); `vite.config.ts` proxies `/vendor`. `insertModel` appends the script (once per piece) and one `<model-viewer camera-controls auto-rotate>` that fills the piece, below an added picture. The editor has **Add a 3D model**, using the same picker and version save as a picture; a model's row has no small picture. `cubeGlbBytes` and `cubeGltfBytes` in the test fixtures make the visible cube.
- **Commands and counts:** `npm ci`; `npm install --save-exact @google/model-viewer@4.4.0 three@0.183.2`; `npm run db:setup` and `npm test` against a disposable local database: 76 passed, 0 failed, 0 skipped (with no `DATABASE_URL`: 65 passed, 11 skipped). `npm run check`: passed. `npm run build`: passed. `git diff --check`: clean.
- **Walk:** automated, headless Chromium, local production build, disposable database and `FILE_STORE_DIR`, the development Clerk instance's test user signed in by `@clerk/testing` (`E2E_CLERK_USER_EMAIL`); no manual step. At 375 (touch) and 1280: GLB, self-contained `.gltf` and Draco GLB uploaded through the uploads screen and added through the picker, one new version each, no token in the code; button disabled with unsaved changes; each model shown and turned by touch or mouse drag in the editor and on the signed-out public page, and shown at the render address; unpublished GLB and `.gltf` 404 signed out; no sideways scroll; `.gltf` on a Three.js template piece, the others on Blank pieces. Passed.
- **Example piece:** the GLB cube, uploaded, added and published through the screens at each width; screenshots in the editor, on the public page signed out and at the render address.
- **Deleted and missing files:** one file soft-deleted in the database (no delete route until S4-07), one file's bytes removed from the store. Both answer 404; neither editor nor public page showed "This piece could not run." The first public-page check of the missing file reused the browser's cached bytes (304), so it was repeated in a fresh browser: 404, model not loaded, no piece error, public page and render address, both widths.
- **Draco record:** made with `npx -y @gltf-transform/cli@4.5.1 draco cube.glb cube-draco.glb` (1,404 to 996 bytes), not added to `package.json`, kept outside the repo. `extensionsUsed` and `extensionsRequired` are `KHR_draco_mesh_compression`. It loaded. Decoder fetched: `https://www.gstatic.com/draco/versioned/decoders/1.5.6/draco_wasm_wrapper.js` and `draco_decoder.wasm`. **No KTX2 or meshopt fetch was seen.** No request for the element went anywhere but this app. The only other outside requests (Clerk's aside) were the Three.js template's own jsDelivr script.
- **Screenshots:** 30 (15 at each width), looked at, in `/private/tmp/augmentrart-s4-06-shots/` (not committed). The walk script is not committed either; browser coverage belongs to S4-09.
- **Framing corrections:** `src/web/styles.css` needed no change (the picture button's styles cover the second button), and `src/web/App.tsx` none. No new file besides `tests/vendorRoute.test.ts`. `docs/DESIGN.md` needed no change.
- **Noted, not changed:** each model fills the whole piece, so a second model in one piece covers the first (follows from the snippet; not walked). A model on an A-Frame template piece was not walked.

### Prompt S4-06.2: merge of `feat/model-viewer`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/model-viewer`

**1. Deliverables**
First commit: the verified merge of `feat/model-viewer` into `main`, after owner sign-off. **Second commit:** flip S4-06's status in this file to **Closed**, record the merge hash and the proof, and record this prompt's result. Not complete until the documents match the built result.

**2. Functionalities**
Later work starts from a `main` that holds this issue. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as named; the diff file list holds only the files this issue lists; `npm test` and `npm run check` on the merged result and `npm run build`; push; verify the remote tip with `git ls-remote`.

**5. Criteria and pass test**
Merge commit `253c08ef93c26f7b8b50c870439168c785871848` is on remote `main`; this documentation close-out commit was pushed to `main`, and the post-push tip was verified with `git ls-remote`. Step 0 pins matched; the exact twelve-file diff is recorded in S4-06 above. Merged-result checks: `npm run db:setup` passed, `npm test` 76 passed / 0 failed / 0 skipped, `npm run check` passed / 0 skipped, and `npm run build` passed / 0 skipped. The branch `feat/model-viewer` remains in place. **Result:** Closed Dec 13, 2026.

---

## S4-07: Delete a file: server

- **Depends on:** S4-03 (placed after S4-06 as a staging choice)
- **Creates:** none
- **Changes:** `src/server/features/uploads/routes.ts`, `src/server/db/fileStore.ts`, `tests/uploadRoutes.test.ts`, `tests/fileStore.test.ts`, `tests/fileRoutes.test.ts`, `docs/ISSUES.md`
- **GitHub number:** 49
- **Status:** Closed (merged Dec 13, 2026)
- **Serves:** Independent Interactive Artist, Aspiring Creator
- **What changes for existing users and pieces:** An artist can delete their own file. Pieces keep their code and show a gap.
- **Must not break:** version rows (never rewritten); piece and account deletion as built.
- **Acceptance criteria and pass test:** in Prompt S4-07.1, part 5.
- **Merge proof:** Step 0 matched origin `https://github.com/cfornesa/augmentrart-app.git`, feature tip `1b023931319567dca51b43e3b8b905974a68cb64`, and pre-merge main `413532c9e83047defd01f2f6627b8e5534ff3831`. Merge commit: `8db2dd3b378687c72f731061169813fd52410822`. The diff contains exactly `src/server/features/uploads/routes.ts`, `src/server/db/fileStore.ts`, `tests/uploadRoutes.test.ts`, `tests/fileStore.test.ts`, `tests/fileRoutes.test.ts`, and `docs/ISSUES.md`. Merged-result checks: `npm run db:setup` passed on a fresh disposable database reached over TCP at `127.0.0.1`; `npm test` passed 78, failed 0, skipped 0; `npm run check` passed, skipped 0. The initial socket-side database was dropped by its exact name and recreated over TCP; no other database was touched. The merge was pushed and its remote main tip verified before documentation close-out.

### Prompt S4-07.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/file-delete-server`

**1. Deliverables**
- The changes listed above.
*Steps*
1. `DELETE /api/uploads/:id`: set `deleted_at` on the owner's live row; otherwise 404.
2. `GET /api/uploads` adds `usedIn`: the artist's not-deleted pieces whose current version holds the file's address, with slug, title and status.
- **Documentation, in the same commit:** update this prompt's entry below with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**.

**Stop line:** stop once the pass test passes. No hard delete, no storage removal, no restore, no admin route, no change to any version.

**2. Functionalities**
A deleted file answers 404 at once. The list says which pieces use each file. Deleting an account hides all its files; an admin restore brings them back.

**3. Data structures and algorithms**
`files.deleted_at`; the reference query. No new column.

**4. Testing**
Delete own (204, then 404 at `/files` with and without token); another artist's (404, unchanged); twice (404); signed out (401); `usedIn` for published, draft, archived, deleted piece and none; deleted artist then restored; piece versions byte-identical before and after.

**5. Criteria and pass test**
- Only the owner can delete a file, and only softly.
- Piece rows and version rows are unchanged by a file delete.
- A deleted account's files are not served.

**Pass test:** `npm test` and `npm run check` pass with the cases above. **Result:** Open.
- **Build result (Dec 13, 2026):** Added owner-only soft deletion; stored bytes and piece versions remain unchanged. `GET /api/uploads` now reports `usedIn` from each live piece's current version, including draft and archived pieces and excluding deleted pieces. A deleted artist's files remain unavailable to `/files`, and restoring the artist makes undeleted files available again.
- **Commands and counts:** `npm ci`; `npm test` against a fresh disposable local Postgres database and temporary `FILE_STORE_DIR`: 78 passed, 0 failed, 0 skipped. `npm run check`: passed, 0 skipped. `git diff --check`: clean.
- **Framing correction:** None. No schema, architecture or design change was needed; the existing deletion and usage rules describe the implementation.

### Prompt S4-07.2: merge of `feat/file-delete-server`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/file-delete-server`

**1. Deliverables**
First commit: the verified merge of `feat/file-delete-server` into `main`, after owner sign-off. **Second commit:** flip S4-07's status in this file to **Closed**, record the merge hash and the proof, and record this prompt's result. Not complete until the documents match the built result.

**2. Functionalities**
Later work starts from a `main` that holds this issue. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as named; the diff file list holds only the files this issue lists; `npm test` and `npm run check` on the merged result; push; verify the remote tip with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and the status reads Closed. **Result:** Passed; merge and documentation close-out pushed to `main`, and the post-push remote tip verified.

---

## S4-08: Delete a file: screen

- **Depends on:** S4-04, S4-07
- **Creates:** none
- **Changes:** `src/web/features/uploads/UploadsPage.tsx`, `uploadsApi.ts`, `src/web/features/identity/AccountPage.tsx` (the delete-account words), `src/web/styles.css`, `docs/ISSUES.md`, `docs/DESIGN.md` (only if the built words differ)
- **GitHub number:** 50
- **Status:** Closed
- **Serves:** Independent Interactive Artist, Aspiring Creator
- **What changes for existing users and pieces:** Each file row shows where it is used and has **Delete**. The delete-account words name files.
- **Must not break:** the account panel save and account deletion; the upload form.
- **Acceptance criteria and pass test:** in Prompt S4-08.1, part 5.

### Prompt S4-08.1: build

- **Kind:** build
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `feat/file-delete-screen`

**1. Deliverables**
- The changes listed above.
*Steps*
1. "Used in" line, **Delete** and the confirm words exactly as in `docs/DESIGN.md` ("Deleting a file").
2. The delete-account words.
3. Walk live at both widths: delete an unused file and one used by a published piece, then view that piece signed out.
- **Documentation, in the same commit:** update this prompt's entry below with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**. Record the walk and the screenshot results.

**Stop line:** stop once the pass test passes. No bulk delete, restore or rename.

**2. Functionalities**
An artist sees their files, what uses them, and deletes one knowing the result.

**3. Data structures and algorithms**
None new.

**4. Testing**
Live walk as in step 3 with screenshots, including the warning for an unused and a used file, and "Keep it" leaving the file in place; keyboard only; check any e2e text that names the delete-account words and report it for S4-09.

**5. Criteria and pass test**
- Before the delete, the screen warns in plain words that pieces that use this file will show a gap and that the delete cannot be undone in slice 4. The delete does not proceed without that warning shown.
- The warning also names the pieces using the file now.
- After delete the row is gone and the published piece shows the gap without a piece error.

**Pass test:** the live walk and screenshot check pass at 375 and 1280, and `npm test` and `npm run check` pass. **Result:** Build pass test met (Dec 13, 2026); the issue stays Open until S4-08.2.

- **Built:** each file row on **Your files** says "Used in: <titles>" or "Not used in any piece." and has **Delete**. Pressing it opens the warning in the row with **Delete** and **Keep it**; the words are those of `docs/DESIGN.md`, with "Visitors will see the gap at once." added when a piece that uses the file is published. Only the confirm **Delete** sends `DELETE /api/uploads/:id`; the row then leaves the list and "File deleted." shows. A failure shows "We could not delete this. Try again." and leaves the question open. Focus moves to **Keep it** when the question opens, back to the row's **Delete** after "Keep it", and to "File deleted." after a delete. The account panel's delete words now name files.
- **Commands and counts:** base `a9b359db2bb75539de04fefd9901cfe6a647adef`; `npm ci`; `npm run db:setup` and `npm test` against a disposable local database reached over TCP at `127.0.0.1`, with a temporary `FILE_STORE_DIR`: 78 passed, 0 failed, 0 skipped. `npm run check`: passed, 0 skipped (type check, no tests). `npm run build`: passed. `git diff --check`: clean.
- **Walk:** automated, headless Chromium, local production build, a fresh disposable database and `FILE_STORE_DIR` for each width, the development Clerk instance's test user (`E2E_CLERK_USER_EMAIL`) signed in by `@clerk/testing`; no manual step. At 375 and 1280: three pictures uploaded through the form; one added to a published piece, one to a draft piece, one unused. The three "Used in" lines and the three warnings (unused, draft only, published) matched word for word. "Keep it" sent no delete and left all three rows. The delete flow was keyboard only (Tab, Shift+Tab, Enter; the setup and the account panel used clicks). A forced 500 showed the failure words and kept the row. The unused file and the published piece's file were deleted; both rows were gone, also after a reload. Signed out, the published piece showed the picture before (natural width 240) and a gap after (the file address answered 404; Chromium reports the frame's request as `ERR_BLOCKED_BY_ORB`), with no "This piece could not run." Buttons at least 44 pixels, no sideways scroll. Account save worked, "Keep my account" kept the account, and account deletion still worked in the disposable database. Passed at both widths.
- **Screenshots:** 22 (11 at each width), looked at, in `/private/tmp/augmentrart-s4-08-shots/` (not committed). The walk script is not committed either; browser coverage belongs to S4-09.
- **e2e text for S4-09:** no file under `tests/e2e/` (or elsewhere in `tests/`) names the delete-account words, old or new, or "Delete my account" or "Keep my account". No e2e file was changed.
- **Framing correction:** `src/web/App.tsx` is not in this issue's file list and was not changed. The boundary test lets only composition roots import a feature module and `App.tsx` passes the screen two calls, so the delete goes through `fetchUploads(token, deleteId)`, the same shape as the account panel's `fetchProfile(token, 'DELETE')`. `docs/DESIGN.md` needed no change.
- **Assumption:** the "Used in" line and the warning are as of when the list was loaded; a piece changed or a file deleted in another tab is not seen until a reload (a file already deleted elsewhere answers 404 and shows the failure words).
- **Noted, not changed:** the slice 3 "Directory" section of `docs/DESIGN.md` still quotes the delete-account words without files; "Deleting a file" states the current words.

### Prompt S4-08.2: merge of `feat/file-delete-screen`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/file-delete-screen`

**1. Deliverables**
First commit: the verified merge of `feat/file-delete-screen` into `main`, after owner sign-off. **Second commit:** flip S4-08's status in this file to **Closed**, record the merge hash and the proof, and record this prompt's result. Not complete until the documents match the built result.

**2. Functionalities**
Later work starts from a `main` that holds this issue. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as named; the diff file list holds only the files this issue lists; `npm test` and `npm run check` on the merged result, then open the list once on the merged result; push; verify the remote tip with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and the status reads Closed. **Result:** Passed; merge `c5063c3bfb2d8c0bd7119e862b85a14e99e34eaa` and this documentation close-out were pushed to `main`, and the post-push tip was verified.

- **Step 0:** origin fetch/push URL was `https://github.com/cfornesa/augmentrart-app.git`; remote `feat/file-delete-screen` tip was `1e24706063a835d0e43212af9862ba580d39cf68`; remote pre-merge `main` tip was `a9b359db2bb75539de04fefd9901cfe6a647adef`. All pins matched.
- **Diff check:** compared pre-merge `main` with merge `c5063c3bfb2d8c0bd7119e862b85a14e99e34eaa`; exactly `src/web/features/uploads/UploadsPage.tsx`, `src/web/features/uploads/uploadsApi.ts`, `src/web/features/identity/AccountPage.tsx`, `src/web/styles.css`, and `docs/ISSUES.md` changed.
- **Merged checks:** `npm run db:setup` passed against a fresh disposable local database over TCP at `127.0.0.1` with a temporary `FILE_STORE_DIR`; `npm test`: 78 passed, 0 failed, 0 skipped; `npm run check`: passed.
- **List open:** signed in with the automated Clerk test user in headless Chromium at 1280×800. After opening `/account` to initialize the artist in the fresh database, `/workspace/uploads` rendered **Your files** and **You have no files yet.**
- **This prompt's result:** merge and documentation close-out committed and pushed to `main`; remote tip verified. `feat/file-delete-screen` was left in place.

---

## S4-09: e2e for slice 4

- **Depends on:** S4-06, S4-08
- **Creates:** `tests/e2e/uploads.spec.ts`
- **Changes:** `playwright.config.ts` (the new spec in the signed-in projects; `FILE_STORE_DIR` for the local web server), `docs/ISSUES.md`
- **GitHub number:** 51
- **Status:** Closed (Dec 13, 2026; merge `e4372b5437f06e314e597963f940eeebc3c6c940`)
- **Serves:** all four profiles
- **What changes for existing users and pieces:** Tests only.
- **Must not break:** the existing specs and skip rules; `npm test` stays browser-free.
- **Acceptance criteria and pass test:** in Prompt S4-09.1, part 5.

### Prompt S4-09.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `test/e2e-slice4`

Routing ruled by the owner, Dec 13, 2026: Codex, GPT Luna 6.1, Medium, as in slice 3.

**1. Deliverables**
- The files listed above.
*Steps*
1. Signed in, phone and desktop: upload a picture and a model, add each, publish, view signed out, delete, and soft-delete the pieces and files made.
2. Negative cases: wrong type rejected; oversize rejected; another artist's file not manageable (a delete of an id that is not the user's answers 404); an unpublished piece's file answers 404 to a signed-out context.
3. Skip rules as in slices 2 and 3: a printed reason when keys or the test user are missing, never a silent pass, no signed-in run against a non-local `E2E_BASE_URL`.
- **Documentation, in the same commit:** update this prompt's entry below with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**. Record pass, fail and skip counts.

**Stop line:** stop once the pass test passes. No app code change; a defect found is reported, not fixed here.

**2. Functionalities**
The slice 4 walks are proven in a real browser at both widths.

**3. Data structures and algorithms**
Fixtures built in code by `tests/fixtures/uploadBytes.ts`.

**4. Testing**
The specs above, plus the whole existing suite. Where a second real artist is not available, the other-artist case uses a file row owned by a seed artist made in test setup, and says so.

- **Built:** `tests/e2e/uploads.spec.ts` uploads a PNG and a visible GLB from in-code fixtures, rejects an SVG and a file over 10 MiB, creates and attaches each asset to its own piece, proves private 404 and published signed-out visibility, checks a seed artist's file cannot be deleted by the test user, and soft-deletes the two pieces and files in cleanup. It also signs out and opens both published pieces. The seed artist row is Mira Sol and is soft-deleted during cleanup. `tests/fixtures/uploadBytes.ts` already existed at the pinned base, so its PNG, GLB and wrong-type builders were reused; it was not rewritten. `playwright.config.ts` includes the spec in phone and desktop projects and gives the local server a temporary disk-storage directory.
- **Commands and counts:** Step 0 passed: origin was `https://github.com/cfornesa/augmentrart-app.git`; remote `main` was `a01881790eab52acc8f15b7e6f1b44cfca1d9adb`; branch started at that commit. `npm run check`: PASS, 0 failed, 0 skipped. `npm test`: PASS, 78 passed, 0 failed, 0 skipped. `npm run build`: PASS, 0 failed, 0 skipped. `npm run test:e2e`: PASS, 46 passed, 0 failed, 2 skipped (phone and desktop). Initial browser launch failed before running tests with the host Chromium MachPort 1100 permission error; the elevated retry with a fresh temporary directory passed.
- **Skip reason:** the two existing directory photo-visibility checks skipped because the configured Clerk test user has no profile image (`hasImage` is false). The new upload spec and all other e2e checks ran.
- **Framing correction:** the planned fixture file did not need creation because it was already present at the pinned base. The local pass proves the local disk storage path only; App Storage remains for S4-11.

**5. Criteria and pass test**
- Every case in steps 1 and 2 passes in both projects, or skips with a printed reason.
- The local pass is recorded as proof of the local storage path only.

**Pass test:** `npm run check`, `npm test`, `npm run build` and `npm run test:e2e` pass on a freshly made disposable database. **Result:** Closed Dec 13, 2026. Step 0 passed: origin `https://github.com/cfornesa/augmentrart-app.git`; remote `test/e2e-slice4` tip `95e0c295b5e712123d0382b637ba09a4b6bf9986`; pre-merge `main` tip `a01881790eab52acc8f15b7e6f1b44cfca1d9adb`. The merge diff from that main tip contains exactly `docs/ISSUES.md`, `playwright.config.ts`, and `tests/e2e/uploads.spec.ts`. On the merged result, `npm run db:setup` passed against a fresh disposable database over TCP at `127.0.0.1` with a temporary `FILE_STORE_DIR`; `npm test`: 78 passed, 0 failed, 0 skipped; `npm run check`: passed; `npm run build`: passed. The first `npm run test:e2e` attempt stopped before tests ran because Chromium launch hit the sandbox MachPort permission error 1100 (2 auth setup failures, 46 tests not run). As explicitly authorized in the continuation, the elevated rerun passed: 46 passed, 0 failed, 2 skipped. The only skips were the phone and desktop profile photo visibility checks; each printed that the configured Clerk user has no profile image (`hasImage` is false). Merge commit `e4372b5437f06e314e597963f940eeebc3c6c940`; the merge commit was pushed to `main` and verified with `git ls-remote` before this close-out.

### Prompt S4-09.2: merge of `test/e2e-slice4`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `test/e2e-slice4`

**1. Deliverables**
First commit: the verified merge of `test/e2e-slice4` into `main`, after owner sign-off. **Second commit:** flip S4-09's status in this file to **Closed**, record the merge hash and the proof, and record this prompt's result. Not complete until the documents match the built result.

**2. Functionalities**
Later work starts from a `main` that holds this issue. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as named; the diff file list holds only the files this issue lists; `npm test` and `npm run check` on the merged result, `npm run build` and `npm run test:e2e`; push; verify the remote tip with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and the status reads Closed. **Result:** Closed Dec 13, 2026. Step 0 values matched: origin `https://github.com/cfornesa/augmentrart-app.git`, branch tip `95e0c295b5e712123d0382b637ba09a4b6bf9986`, and pre-merge `main` tip `a01881790eab52acc8f15b7e6f1b44cfca1d9adb`. The diff contains exactly `docs/ISSUES.md`, `playwright.config.ts`, and `tests/e2e/uploads.spec.ts`. Merged checks: `npm run db:setup` passed on a fresh disposable TCP database; `npm test` 78 passed, 0 failed, 0 skipped; `npm run check` passed; `npm run build` passed. The initial e2e run stopped as required after Chromium failed to launch with MachPort permission error 1100 before any test ran (2 setup failures, 46 not run). The authorized elevated rerun passed with 46 passed, 0 failed, 2 skipped; the phone and desktop profile photo visibility skips each printed that the configured Clerk user has no image (`hasImage` is false). Merge commit `e4372b5437f06e314e597963f940eeebc3c6c940` was pushed and verified as remote `main` before this docs-only close-out commit.

---

## S4-10: Slice 4 review

- **Depends on:** S4-09
- **Creates:** no files
- **Changes:** no files by the review itself; `docs/ISSUES.md` by its close-out
- **GitHub number:** 52
- **Status:** Closed (Dec 13, 2026; merge `66f9a4322817b44c1be20df83dd7f639f781713f`)
- **Serves:** all four profiles
- **What changes for existing users and pieces:** Nothing.
- **Must not break:** the tree: the review edits nothing.
- **Acceptance criteria and pass test:** in Prompt S4-10.1, part 5.

### Prompt S4-10.1: review run

- **Kind:** review
- **Tool:** OpenCode Go
- **Model:** Claude Haiku 5.5
- **Mode:** read and report; no edits
- **Branch:** none (reads `main`)

**1. Deliverables**
- A written report to the owner. No files.
*Steps*
1. Read `main` against `AGENTS.md`, the slice 4 sections of the three documents and the criteria of S4-01 to S4-09.
2. Check: no key or token value in repository, history or tests; no token saved in code; `/files` reads no session and every row of the access table holds; each token authorises one file id only; no delete proceeds without the gap-and-no-undo warning; the 404 answers are identical; upload guard runs before the body is read; type from bytes, SVG refused, one-file rule; the cap in one constant; no hard delete and no version update; migration safe to run twice; public routes keyless-safe; frame sandbox unchanged; object names never hold a user's file name; file names escaped; e2e skip rules honest.
3. Report each finding with file, line, what goes wrong and for whom, marked blocking or not, and say what was not checked.
**Stop line:** one report. No edits, commits, pushes or merges.

**2. Functionalities**
The owner learns what blocks deploy and what the token and reference limits look like in the code.

**3. Data structures and algorithms**
None.

**4. Testing**
No tests are written. Proof: the report and a clean `git status`.

**5. Criteria and pass test**
**Pass test:** the report answers every check in step 2 for all four profiles. **Result:** Review run Dec 13, 2026; the report answers all 16 checks. The record follows.

#### Review record

Review run Dec 13, 2026, by OpenCode Go, Claude Haiku 5.5, read and report only. It read `main` at `5ecdbbf1d17bdd17e6b4fcc625e6d3cc0c90849a` in a fresh clone, detached, clean; the owner's main checkout was not touched. It ran no npm command, no tests, no server, no Postgres and no Playwright. Findings come from reading the code, grepping the tree and history, and one timing run of a regex in plain Node from `/tmp`.

**Verdict summary:** 14 of 16 checks hold by code reading. Checks 11 and 12 hold by inspection, not executed. One blocking finding (F1). Findings F2 to F12 are non-blocking.

**Verdicts, check by check:**

1. No key or token value in repo, history or tests: Holds. Pattern scan of the working tree and all 140 commits found no provider keys, no secret values, no PEM blocks, no database URLs with passwords, and no `.env` file ever added. `.env.example` is empty; `.gitignore` covers `.env`. Tests use literal 'secret' and 'owner' strings only. Pattern scan, not an entropy scan.
2. No token saved in code; tokens computed: Holds. Computed per call (`fileToken.ts`, uploads routes). The client keeps tokens in React state only, and saved editor state holds no tokens.
3. `/files` reads no session; access table holds: Holds. The route reads no session and is mounted before Clerk. The store filters hold (same artist, status active, `deleted_at`). Browser behaviour for unpublish is not proven (F5).
4. Each token authorises one file id only: Holds. The signature covers the id and the expiry; a test checks that a different id is refused; the preview map is per id.
5. No delete without the warning shown first: Holds, UI only. The only path to the delete call is the Delete button inside the warning, and the warning text matches the design. The server cannot enforce a warning. Not covered by a test (F4).
6. 404 identical for missing, deleted, not visible: Holds. One `notFound()` answer for every case; deleted rows return null; tests cover the cases. Headers differ only by Content-Type.
7. Upload guard runs before body read: Holds. The guard precedes the raw body read; the artist check returns before any body is read; the upload router is mounted before the JSON parser. No test measures the read itself.
8. Type from bytes, SVG refused, one-file rule: Holds, with F1 in the same function. Magic bytes and the GLB/glTF parse decide the type; SVG falls through to `wrong_type`; the one-file rule is tested. Extension references inside glTF are not checked, as the design says.
9. Size cap in one constant: Holds. One constant, used by the routes and the screen. The size words in the screen text are hard-coded (F9).
10. No hard delete; no delete updates a piece version: Holds. No DELETE FROM and no piece version update in the slice 4 code; the file delete sets `deleted_at` only; stored bytes are removed only on a failed insert. The slice 3 version removal is outside this check (F7).
11. Migration 0009 safe to run twice: Holds by inspection, not executed. IF NOT EXISTS on the table and the index; the migration ledger skips recorded files.
12. Public routes keyless-safe: Holds by inspection, not executed. Clerk is mounted only when configured; the upload guard answers 503 when not configured; `/files` never touches Clerk; startup needs only `DATABASE_URL`. The keyless `/api/pieces` 200 stands recorded in S4-02, not re-run here.
13. Preview sandbox unchanged: Holds. Both frames are `allow-scripts` only; no `allow-same-origin` anywhere in `src/` or `tests/`.
14. Object names never hold the user's file name: Holds. Object names use the artist id, a random id and an enum extension; the original name goes only to the database; a traversal guard stands in the disk storage.
15. File names escaped where shown: Holds. React text on the screens; attribute escaping in the piece insert code, with a test.
16. e2e skip rules honest: Holds. The spec prints a reason and skips; the node tests use a printed skip reason. The database risk stands as F10.

**Findings:**

- **F1 (BLOCKING for S4-11): Quadratic regex in the upload parser.** `src/core/uploadRules.ts`, the trailing-space trim in the JSON parse path (the `.gltf` path and the GLB JSON chunk both reach it). Input of many spaces followed by one non-space character runs in quadratic time: measured in Node 24, 20,000 spaces 0.64 s, 40,000 spaces 2.6 s, 80,000 spaces 10.3 s. A body near the 10 MB cap would stall far longer. A signed-in artist can send it (the guard runs first, as designed), and the stall blocks the single Node process for every visitor and artist. Fix: a linear trim (`trimEnd`); JSON.parse already tolerates trailing spaces, and glTF pads chunks with spaces. Add a timing test. Owned by new issue S4-12, GitHub issue 54.
- **F2 (non-blocking): Wrong message for a role mismatch the client did not catch.** The upload route returns 415 `wrong_type` when the bytes are a PNG but the role is model; the screen then shows the generic "not a PNG, JPEG, GLB or glTF" text, while the design's "does not match your choice" text fires only on a file extension mismatch. A PNG named `.glb` gets a misleading sentence. Hits Tinkerer and Aspiring Creator.
- **F3 (non-blocking): Lone surrogate on name truncation.** The stored file name is cut with `.slice(0, 120)`, which can split a UTF-16 pair and store a lone surrogate. Minor.
- **F4 (non-blocking): Delete warning not covered by tests.** The warning and the Keep it path are only in the UI; the e2e spec deletes through the API directly. Check 5 holds by reading the UI code, but no test would catch a regression.
- **F5 (non-blocking): Missing browser and route proofs for the access rule.** No e2e step checks that a published picture returns 404 to a signed-out visitor after unpublish; the spec checks headings only at that point. The file route tests have no case for a valid token reading a private file. Both are required by the design's access table.
- **F6 (non-blocking): Migration not run twice in any test.** The SQL is idempotent and the ledger skips recorded files, but no test runs the 0009 SQL a second time.
- **F7 (non-blocking): Design text conflicts with slice 3 code.** `docs/ARCHITECTURE.md` says version rows are never rewritten; the slice 3 editor store soft-deletes a version row on Remove. The file delete does not touch versions, so check 10 holds. The design line needs a fix, in a later doc pass.
- **F8 (non-blocking): Upload request sends the browser's MIME type.** The client sends `file.type`; the design says `application/octet-stream`. The server ignores the header, so nothing breaks today.
- **F9 (non-blocking): Size words are hard-coded.** The cap value stands in one constant, but "10 MB" is typed in three places in the uploads screen. A future cap change would leave wrong words.
- **F10 (non-blocking): The e2e spec writes straight to whatever `DATABASE_URL` points at.** The uploads spec inserts a row for a seed artist and writes to `FILE_STORE_DIR`; its skip guard checks the base URL, not the database. Repo rules say database tests run only against a disposable database. The spec should be guarded. The deployed site is non-local, so the spec skips there.
- **F11 (non-blocking): Possible open-stream leak on client abort.** The file serving route pipes the stream to the response; if the client disconnects, the source stream is not destroyed. LIKELY, not tested.
- **F12 (non-blocking): Known gaps, already in the docs.** The preview token code matches any host's `/files/<id>`, so a hand-written foreign address gets a token in the preview; the piece's own script can read the preview tokens. Both stand recorded in the owner's rulings or the S4-05 entry.

**What was not checked:**

- No `npm ci`, `npm test`, `npm run check`, `npm run build`, server run, migration run, Postgres or Playwright run. Checks 11 and 12 are by inspection only.
- App Storage (`@replit/object-storage`) and the Replit deploy were not tested. S4-11 owns that.
- No browser was run. The frame and unpublish behaviour rests on the S4-05 and S4-06 records, not re-verified.
- The Draco decoder fetch and the walk screenshots recorded in `docs/ISSUES.md` were not re-checked.
- Slice 3 code was not read beyond the lines the checks touch; the public-piece route was not read.
- The boundaries import check was not run on the slice 4 folders.
- The other e2e specs, the vendor route test, the upload fixture builder in full, the editor parity test in full, and the CSS were not read.
- The secret check is a pattern scan of all refs, not a full secret scanner.
- The GitHub state of issue 52 and any Muse-side record were not checked.
- The parseJson timing used a standalone Node script in `/tmp`, not the app's code path.

**Owner's rulings (Dec 13, 2026, recorded with this record):** F1 is fixed before S4-11 starts, as new issue S4-12 (GitHub issue 54). Findings F2 to F12 are recorded with no fix in slice 4; F7 waits for a later doc pass. F12 was already recorded in earlier rulings and entries.

### Prompt S4-10.2: review record

- **Kind:** documentation
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `docs/slice-4-review`

**1. Deliverables**
One commit to `docs/ISSUES.md`: the review's date, the `main` hash it read, the findings and the owner's rulings, and this entry's result. S4-10 stays **Open** in this commit. Blocking findings become new entries here before S4-11 starts.

**2. Functionalities**
The record matches the review.

**3. Data structures and algorithms**
None.

**4. Testing**
The commit changes only `docs/ISSUES.md`; remote tip checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** the commit is pushed and every finding is recorded. **Result:** Recorded Dec 13, 2026, on `docs/slice-4-review` from `main` at `5ecdbbf1d17bdd17e6b4fcc625e6d3cc0c90849a`: F1 to F12, the verdicts, the not-checked list, the owner's rulings and the S4-12 entry. Only `docs/ISSUES.md` changed. The remote tip is verified with `git ls-remote` after the push. S4-10 stays **Open**.

### Prompt S4-10.3: merge of `docs/slice-4-review`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `docs/slice-4-review`

**1. Deliverables**
First commit: the verified merge of `docs/slice-4-review` into `main`, after owner sign-off. **Second commit:** flip S4-10 to **Closed** and record the merge hash and the proof.

**2. Functionalities**
S4-11 starts from a `main` that holds the review record.

**3. Data structures and algorithms**
None.

**4. Testing**
Step 0: origin and tips as named; the diff holds only `docs/ISSUES.md`; remote tip checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip. **Result:** Closed Dec 13, 2026. Step 0 passed: origin was `https://github.com/cfornesa/augmentrart-app.git`, `docs/slice-4-review` was `6646ab649a25098bfacbafdb409d82d958e70e07`, and pre-merge `main` was `5ecdbbf1d17bdd17e6b4fcc625e6d3cc0c90849a`. The branch diff and the merge-result diff from pre-merge `main` each contain exactly `docs/ISSUES.md`. Merge commit `66f9a4322817b44c1be20df83dd7f639f781713f` was pushed and verified as remote `main` before this documentation close-out commit.

---

## S4-11: Replit deploy and deployed walk

- **Depends on:** S4-10, with blocking findings settled
- **Creates:** none
- **Changes:** `docs/ARCHITECTURE.md` (run, deploy, keys and slice 4 grades), `docs/ISSUES.md`, `.replit` only if Replit itself writes the bucket entry
- **GitHub number:** 53
- **Status:** Closed
- **Serves:** all four profiles
- **What changes for existing users and pieces:** Slice 4 reaches the live site.
- **Must not break:** every live piece, account and address; production data.
- **Acceptance criteria and pass test:** in Prompt S4-11.1, part 5.
- **Close-out (Dec 13, 2026):** Closed after merge commit `62c3a9e4424c097d61cd6d547c1218f5927ff7c7` was pushed to and verified as remote `main`. Step 0 passed: origin was `https://github.com/cfornesa/augmentrart-app.git`, `feat/replit-deploy-slice4` was `f9b477afb86e845dde72daea3d6ab9ad02f3e338`, and pre-merge `main` was `a954708f5f4890f0096414ed2574e3dab7d8fc84`. The merged-result diff contains exactly `docs/ARCHITECTURE.md` and `docs/ISSUES.md`. On the merged result, `npm run db:setup` passed; `npm test` passed 79 tests, 0 failed and 0 skipped; `npm run check` passed. The branch remains in place.

### Prompt S4-11.1: deploy and deployed walk

- **Kind:** deploy
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/replit-deploy-slice4`

**1. Deliverables**
- The deploy record.
*Owner steps first:* create the App Storage bucket in Replit; leave `FILE_STORE_DIR` unset there.
*Steps*
1. Sync the workspace, then run `npm run db:setup` so the publish-time migration diff is empty. **Never approve a publish-time migration that drops data.** If ledger and schema disagree, check the schema read-only and report before any write.
2. Publish; run the signed-out smoke.
3. Walk on `augmentrart.com` with the owner: upload a picture and a model, add, see each unpublished file answer 404 signed out, publish, view signed out on a phone and a desktop, unpublish, confirm 404, publish again, delete a test file.
4. Record the network panel: caching of `/files`, any decoder request, file sizes and times.
- **Documentation, in the same commit:** update this prompt's entry below with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**. Amend ARCHITECTURE grades with what the live walk showed.

**Stop line:** stop on a failed publish, a migration that drops data, or a failed walk step; report and do not repair by guesswork.

**2. Functionalities**
Signed-in artists on the live site can bring in their own picture or model.

**3. Data structures and algorithms**
Production gains the `files` table. No data structure added by this prompt.

**4. Testing**
The deployed smoke counts and each walk step. This is the only proof of the App Storage and live serving path. A known brittle seed count in `tests/e2e/public.spec.ts` may still fail the smoke; record it if so.

**5. Criteria and pass test**
- Each walk step is recorded with its result.
- The published piece loads its files signed out; unpublished files answer 404.

**Pass test:** the publish succeeds with no dropped data and every walk step passes. **Result:** Open.

**Continuation result (Dec 14, 2026):** The bucket existed in the Replit workspace and `FILE_STORE_DIR` remained unset there. Workspace sync reached pinned `main` `a954708f5f4890f0096414ed2574e3dab7d8fc84`. Workspace `npm run db:setup` succeeded and applied `0009_files.sql`; it did not clear the production diff because the workspace and production databases are separate.

Publish history and owner rulings: attempt 1 was canceled on a non-empty production diff. Attempt 2 was canceled because the displayed diff had a third statement beyond the then-approved two. In this continuation, the owner approved the complete three-statement diff after confirming that all statements were migration 0009 and affected only the new, empty `files` table. The approved diff matched exactly in substance: (1) `CREATE TABLE files` with `id TEXT PRIMARY KEY`, `artist_id INTEGER NOT NULL REFERENCES artists(id)`, unique non-null `object_name`, `role` constrained to `image`/`model`, `content_type` constrained to PNG/JPEG/GLB/glTF, positive `size_bytes`, `original_name`, `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`, nullable `deleted_at`; (2) `CREATE INDEX files_artist_id_idx ON files (artist_id)`; and (3) Replit's separate rendering of the inline artist reference as `ALTER TABLE files ADD CONSTRAINT files_artist_id_fkey FOREIGN KEY (artist_id) REFERENCES artists(id)`. No drop, existing-table alteration, other new table, or data movement appeared. The third attempt approved this exact diff and published successfully.

Signed-out smoke command: `E2E_BASE_URL=https://augmentrart.com npx playwright test tests/e2e/public.spec.ts`. Result: 4 passed, 2 failed. Both failures are the brittle expected-6/received-7 `.piece-card` check at `tests/e2e/public.spec.ts:26`; the live extra piece makes this fixed-count assertion a test fault, not an app defect. An initial sandboxed Chromium launch was blocked by macOS permission; the run outside the sandbox produced these counts.

Picture walk: a valid 64×64 PNG uploaded and was added to a blank piece; signed-out GET `/files/<id>` returned 404 while unpublished. After publishing, the picture appeared inside the sandboxed frame at 375 px and 1280 px; both screenshots were visually checked. Unpublish restored 404; the piece was republished. **Picture network facts were not captured in the first run.**

Model walk: the first automated script looked for `<model-viewer>` at the top level and timed out; the element is inside the piece's sandboxed iframe. This was corrected by querying through the iframe frame locator. The model-only recheck command was `node --env-file=/Users/Fornesus/Code/augmentrart-app/.env ./node_modules/.bin/tsx /private/tmp/augmentrart-s4-11-model.ts`. It uploaded a 1,404-byte GLB, added it to a blank piece, and got signed-out 404 while unpublished. After publishing, the element inside the iframe reached `loaded=true`, `modelIsVisible=true`, and had `auto-rotate` at both widths. The cube was visibly rendered in both checked screenshots (`/private/tmp/s4-11-model-375.png` and `/private/tmp/s4-11-model-1280.png`). Unpublish again returned signed-out 404; the piece was republished before cleanup.

Model network record: each signed-out viewport visit fetched the model file with status 200, `Cache-Control: no-cache`, `Content-Length: 1404`, 1,404 received bytes; response times were 201 ms and 273 ms. Each visit fetched `/vendor/model-viewer.min.js` with status 200, `Cache-Control: private, max-age=0`, `Content-Length: 1072040`, 1,072,040 received bytes; response times were 435 ms and 405 ms. No gstatic/Draco, KTX2 or meshopt decoder request occurred for this uncompressed cube.

Cleanup: prior failure handlers attempted cleanup but had not independently verified it. Before the corrected model run, the account had 0 live uploads and 1 existing piece. The model test piece and file each returned 204 on deletion. Afterward, the account had 0 live uploads and the same 1 piece; the test piece was absent. Thus no walk file or piece from these runs remains live. The workspace bucket binding was written by Replit in the workspace, but the fresh record branch had no corresponding `.replit` change; `.replit` is not part of this commit. **Prompt result:** live picture and model App Storage paths passed; smoke's two fixed-count test failures are recorded; issue status remains **Open** pending the separate merge prompt.

### Prompt S4-11.2: merge of `feat/replit-deploy-slice4`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/replit-deploy-slice4`

**1. Deliverables**
First commit: the verified merge of `feat/replit-deploy-slice4` into `main`, after owner sign-off. **Second commit:** flip S4-11's status in this file to **Closed**, record the merge hash and the proof, and record this prompt's result. Not complete until the documents match the built result.

**2. Functionalities**
Later work starts from a `main` that holds this issue. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as named; the diff file list holds only the files this issue lists; `npm test` and `npm run check` on the merged result; push; verify the remote tip with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and the status reads Closed. **Result:** Closed Dec 13, 2026. Step 0 matched the required origin and both pinned tips; the merge-result diff contains exactly `docs/ARCHITECTURE.md` and `docs/ISSUES.md`; `npm run db:setup` passed, `npm test` passed 79 tests with 0 failures and 0 skips, and `npm run check` passed. Merge commit `62c3a9e4424c097d61cd6d547c1218f5927ff7c7` was pushed and verified as remote `main` before this documentation close-out commit.

---

## S4-12: Fix the upload parser stall (from the S4-10 review)

- **Depends on:** S4-10 (the finding), S4-09 (merged code)
- **Creates:** no files
- **Changes:** `src/core/uploadRules.ts`, `tests/uploadRules.test.ts`, `docs/ISSUES.md`
- **GitHub number:** 54
- **Status:** Closed
- **Serves:** all four profiles (the stall blocks the single Node process for every visitor and artist)
- **What changes for existing users and pieces:** Nothing visible. Uploads of valid PNG, JPEG, GLB and glTF files behave exactly as before.
- **Must not break:** the upload rules of S4-02 (type from bytes, SVG refused, one-file rule, the size cap), and the GLB JSON chunk parse.
- **Acceptance criteria and pass test:** in Prompt S4-12.1, part 5.
- **Close-out (Dec 13, 2026):** Closed after merge commit `97048d060a969045a2d3d93c1e99cb0b661a5f23` was pushed to and verified as remote `main`. Step 0 passed: origin was `https://github.com/cfornesa/augmentrart-app.git`, `fix/upload-parser-stall` was `58576f7580aca11b302a50959cbdb207c6b026f4`, and pre-merge `main` was `26bbea18fdfc2193ffef3e2127f1efe1026d925b`. The merge-result diff contains exactly `docs/ISSUES.md`, `src/core/uploadRules.ts`, and `tests/uploadRules.test.ts`. On the merged result, `npm run db:setup` passed; `npm test` passed 79 tests, 0 failed and 0 skipped, including the timing test; `npm run check` passed.

### Prompt S4-12.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/upload-parser-stall`

Routing: server code and its tests are Codex work under the owner's Option B ruling of Dec 13, 2026.

**1. Deliverables**
- The files listed above.
*Steps*
1. In `src/core/uploadRules.ts`, replace the trailing-space regex trim in the JSON parse path with a linear trim (`trimEnd`), so no input can make the parse run in quadratic time. Change nothing else in the file's behaviour: JSON.parse already tolerates trailing spaces, and glTF pads its chunks with spaces.
2. Add a test in `tests/uploadRules.test.ts`: a large body of spaces followed by one non-space character (at or near the size cap) is answered within a set time bound, and the valid glTF and GLB JSON parses from the existing tests still pass unchanged.
- **Documentation, in the same commit:** update this prompt's entry below with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**.

**Stop line:** stop once the pass test passes. No other file, no other fix from the review list.

**2. Functionalities**
A signed-in artist can no longer stall the process with a crafted upload body. Every visitor and artist on the process keeps service.

**3. Data structures and algorithms**
The trim goes from a backtracking regex (quadratic on space-then-letter input) to a linear scan. No data structure changes.

**4. Testing**
`npm test` and `npm run check` on a fresh disposable database; the new timing test; the existing upload rule tests unchanged and passing.

**5. Criteria and pass test**
- The timing test passes: the crafted body is answered inside its time bound.
- Every existing upload rule test passes unchanged.
- **Pass test:** `npm test` and `npm run check` pass. **Result:** Pass, Dec 13, 2026. Step 0 confirmed origin `https://github.com/cfornesa/augmentrart-app.git` and pinned `main` tip `26bbea18fdfc2193ffef3e2127f1efe1026d925b`. Replaced the JSON parser's trailing NUL/space regex trim with `trimEnd`; added a 10 MiB spaces-then-`x` rejection test with a 1,500 ms bound. Measured 18.9 ms. `npm test`: 79 passed, 0 failed, 0 skipped; `npm run check`: passed; `git diff --check`: clean. Tests ran on a fresh disposable PostgreSQL database over TCP. Assumption: this invalid near-cap body exercises the same JSON parse path reached by both glTF and GLB JSON chunks. No framing correction.

### Prompt S4-12.2: merge of `fix/upload-parser-stall`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/upload-parser-stall`

**1. Deliverables**
First commit: the verified merge of `fix/upload-parser-stall` into `main`, after owner sign-off. **Second commit:** flip S4-12's status in this file to **Closed**, record the merge hash and the proof, and record this prompt's result. Not complete until the documents match the built result.

**2. Functionalities**
S4-11 starts from a `main` with the stall fixed. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as named; the diff file list holds only the files this issue lists; `npm test` and `npm run check` on the merged result; push; verify the remote tip with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and the status reads Closed. **Result:** Closed Dec 13, 2026. The verified merge commit is `97048d060a969045a2d3d93c1e99cb0b661a5f23`; the exact three-file diff check passed; `npm run db:setup` passed, `npm test` passed 79 with 0 skipped, and `npm run check` passed. The merge commit was verified on remote `main` before close-out. This prompt's documentation-only close-out is recorded in the following commit; its remote tip is verified after push.

---

## S4-13: Slice 4 documentation pass

- **Depends on:** S4-11, S4-12
- **Creates:** no files
- **Changes:** `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, `docs/ISSUES.md`
- **GitHub number:** 55
- **Status:** Closed
- **Serves:** all four profiles
- **What changes for existing users and pieces:** Nothing, documents only.
- **Must not break:** the record of slices 1 to 4.
- **Acceptance criteria and pass test:** in Prompt S4-13.1, part 5.

**Merge close-out:** Closed Dec 13, 2026. Step 0 passed: origin was `https://github.com/cfornesa/augmentrart-app.git`; remote `docs/slice-4-doc-pass` was `f95cb38d60ce2c1d994e1b3bbb443aced40aae7a`; remote `main` before merge was `135752dc1576c47d1ac52976e07938603a6b0940`. The branch held two commits on top of main. The merge commit is `ae5481e85f1212ce5ea13ef51dbaa9e69d373c52`; the diff from the pre-merge main tip contains exactly `docs/ARCHITECTURE.md`, `docs/DESIGN.md` and `docs/ISSUES.md`. Close-out commit and final remote main tip are recorded after push.

### Prompt S4-13.1: documentation pass

- **Kind:** documentation
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `docs/slice-4-doc-pass`

Routing: documentation is Claude Code work under the owner's Option B ruling of Dec 13, 2026.

**1. Deliverables**
One commit with five corrections, found by Muse's documentation audit of Dec 13, 2026 against `main` `135752dc`, and this S4-13 entry.

**2. Functionalities**
The documents match the built slice 4. (1) The `docs/ARCHITECTURE.md` contents note says slice 4 is built and deployed. (2) The "Slice 4 amendments" header says the same and names keys S4-00 to S4-12. (3) The slice 4 opening in `docs/DESIGN.md` says slice 4 is built and deployed, ahead of the walk-feedback set. (4) The slice 4 order table gains the S4-12 row. (5) The version-row sentence in `docs/ARCHITECTURE.md` states the true rule (finding F7 of the S4-10 review). The delete-account words quoted in the slice 3 section of `docs/DESIGN.md` are not in this pass; the owner has not ruled on that section.

**3. Data structures and algorithms**
None. Documents only.

**4. Testing**
No tests run for a docs-only pass. The proof is the diff: only the three named documents change, each correction reads as specified, and `git diff --check` is clean.

**5. Criteria and pass test**
- The diff holds only the three named documents, and no other line changed in substance.
- All five corrections stand as specified, and the S4-13 status reads **Open**.
- **Pass test:** the commit is pushed on `docs/slice-4-doc-pass` and the remote tip is verified with `git ls-remote`. **Result:** Recorded Dec 13, 2026. Step 0 passed: origin was `https://github.com/cfornesa/augmentrart-app.git` and pinned `main` was `135752dc1576c47d1ac52976e07938603a6b0940`. The five corrections were made; the S4-12 order-table row sits between S4-10 and S4-11, the order in which the work was built and merged. `git diff --check` was clean. The commit cannot name its own hash; the remote tip is verified after the push. A second commit, on the owner's word the same day, corrected the slice 4 line in "Later slices" (it still read not built) and the file name in finding F7 of the S4-10 record (the sentence stood in `docs/ARCHITECTURE.md`, not `docs/DESIGN.md`).

### Prompt S4-13.2: merge of `docs/slice-4-doc-pass`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `docs/slice-4-doc-pass`

**1. Deliverables**
First commit: the verified merge of `docs/slice-4-doc-pass` into `main`, after owner sign-off. **Second commit:** flip S4-13 to **Closed** and record the merge hash and the proof.

**2. Functionalities**
`main` holds documents that match the built slice 4. No behaviour of its own.

**3. Data structures and algorithms**
None.

**4. Testing**
Step 0: origin and tips as named; the diff holds only `docs/ARCHITECTURE.md`, `docs/DESIGN.md` and `docs/ISSUES.md`; remote tip checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and the S4-13 status reads Closed.

**Result:** Closed Dec 13, 2026. The pinned branch and main tips passed Step 0, and the branch contained the two stated commits. The merge commit `ae5481e85f1212ce5ea13ef51dbaa9e69d373c52` passed the exact three-file diff check and was pushed to `main`. No tests were run because this merge changes documents only. The documentation close-out is this commit; remote `main` is verified with `git ls-remote` after push. The source branch remains in place.

---

# AugmentrART issues, slice 5 (simple AI creation)

**GitHub numbers.** S5-00 = 56, S5-01 = 57, S5-02 = 58, S5-03 = 59, S5-04 = 60, S5-05 = 61, S5-06 = 62, S5-07 = 63, S5-08 = 64, S5-09 = 65. The keys remain in dependency order. CONFIRMED (owner ruling, Dec 14, 2026).

Build in the order shown. Read `AGENTS.md`, `docs/ARCHITECTURE.md` ("Slice 5 amendments") and `docs/DESIGN.md` (the slice 5 section) first. This list is a plan. It is not a go to start any issue; each issue starts when the owner sends a prompt for it, and a planning or registry answer is a ruling to record, never an implementation go.

The "Rules for every issue" above apply, with these additions for slice 5:

- **One prompt, one model.** Routing is per prompt (owner Option B ruling, Dec 13, 2026). A prompt that starts on one model ends on that model, or stops and reports. Server build: Codex, GPT Luna 6.1, Medium. Visual build: Claude Code, Claude Sonnet 5.5, regular mode, Medium. Review: OpenCode Go, Claude Haiku 5.5, read and report. Merges, deploy and deployed walk: Codex, GPT Luna 6.1, Medium. Planning and documentation: Claude Code, Claude Sonnet 5.5. No slice 5 issue names a whole-view prototype, so no Antigravity prompt exists.
- **Documentation is part of every prompt.** Every implementation prompt updates its own entry here in the same commit; the status stays Open in that commit. Every merge carries a second, close-out commit that flips the status to Closed with the merge hash and proof. Where a build changes what `docs/ARCHITECTURE.md` or `docs/DESIGN.md` states, those files change in that same commit and are then part of the issue's files. A merge is not complete until the documents match the built result.
- **Read the code as it is.** The walk-feedback set comes first in the staged order and may change files named here. If it has changed what an issue relies on, the prompt stops and reports.
- **Visual work** passes only with a live walk and a screenshot check at 375 and 1280 pixels. Code that compiles is not a pass.
- **No key in the repo.** No key or token value appears in any file, report or commit. Automated tests use a fake or the stub, never a real key, and nothing saves a fixture on an origin that holds a real key.
- No real test users exist: testing is simulated, and no public claim rests on a simulation.

Grades: **CONFIRMED** (read in a named source), **LIKELY**, **ASSUMPTION**.

**Owner rulings on this plan, Dec 14, 2026** (rulings to record, not a go to implement). CONFIRMED:

1. One model, `claude-opus-5-5`, on one app key, for creation and edits. **Superseded by Prompt S5-00.3:** the path is provider-agnostic, with Mistral first and `mistral-small-latest` as default.
2. No refusal fallback and no second model. A refusal saves nothing. A fallback later needs its own ruling and a named model.
3. The owner pays. 10 runs per artist and 50 for the whole app in any 24 hours.
4. The edit targets stay the exact eight ids, with plain labels. A named element is named in the prompt; there is no whole-piece edit.
5. Numbering as stated above.

The rulings on the plan's assumptions, given later the same day, are in Prompt S5-00.1.

## Order

| Key | Issue | Depends on | Build tool and model | Needs the owner |
|---|---|---|---|---|
| S5-01 | AI call path, key and run limits | slices 1 to 4 on `main` | Codex, GPT Luna 6.1 | no |
| S5-02 | Creation server | S5-01 | Codex, GPT Luna 6.1 | no |
| S5-03 | Creation screen | S5-02 | Claude Code, Claude Sonnet 5.5 | test user keys for the walk |
| S5-10 | Timeout answer fix | S5-02 | Codex, GPT Luna 6.1 | no |
| S5-04 | Specific edit: server | S5-02 | Codex, GPT Luna 6.1 | no |
| S5-05 | Specific edit: screen | S5-03, S5-04 | Claude Code, Claude Sonnet 5.5 | test user keys for the walk |
| S5-06 | Example pieces and visual check | S5-05 | Claude Code, Claude Sonnet 5.5 | the AI key and spend limit |
| S5-13 | Edit matching fix | S5-06 | Codex, GPT Luna 6.1 | the AI key and spend limit |
| S5-07 | e2e for slice 5 | S5-05, S5-06, S5-13 | Codex, GPT Luna 6.1 | the existing test user |
| S5-11 | Piece download | S5-07 | Codex, GPT Luna 6.1 | test user keys for the walk |
| S5-12 | Piece embed | S5-07 | Claude Code, Claude Sonnet 5.5 | test user keys for the walk |
| S5-08 | Slice 5 review and platform check | S5-06, S5-07 | OpenCode Go, Claude Haiku 5.5 | no |
| S5-14 | Repeated append fix | S5-08 | Codex, GPT Luna 6.1 | no |
| S5-09 | Replit deploy and deployed walk | S5-08, S5-14, blocking findings settled | Codex, GPT Luna 6.1 | yes |

One ordering is a **staging choice, not a dependency**: S5-04 sits after S5-03 although it needs only S5-02. S5-07 follows S5-06 by ruling: S5-06's real edit walk is checked before S5-07 runs. No issue needs a later one in order to be built.

---

## Planning set (slice 5)

### Prompt S5-00: planning prompt (slice 5)

- **Kind:** planning
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** Plan Mode, Medium
- **Branch:** `docs/slice-5-planning`

**1. Deliverables**
The slice 5 amendments in `docs/ARCHITECTURE.md`, the slice 5 section of `docs/DESIGN.md`, and this section and the "Later slices" lines of `docs/ISSUES.md`.

**2. Functionalities**
Planning only, no code. Agents and the owner can start S5-01 to S5-09 from a stated plan.

**3. Data structures and algorithms**
None built. The AI call path, key handling, run ledger, limits, save shapes, smallest-change rule and error shapes are recorded as plans.

**4. Testing**
The acceptance criteria of the planning starter: every planned area maps to an issue in dependency order (1: S5-01; 2: S5-02; 3: S5-03; 4: S5-04 and S5-05; 5: S5-06; 6: S5-07; 7: S5-08 and S5-09); each prompt has five parts and a routing header; provider, key, cost and limit answers are stated and graded; only the three documents changed.

**5. Criteria and pass test**
**Pass test:** the three documents are committed and pushed on `docs/slice-5-planning`, the remote tip is verified with `git ls-remote`, and `git status` shows nothing else changed. **Result:** Closed by merge `95d7ccf57de60902b9302b5236266c40446fb7ea`; the merge diff is exactly `docs/ARCHITECTURE.md`, `docs/DESIGN.md` and `docs/ISSUES.md`, and `git diff --check` is clean.

### Prompt S5-00.1: slice 5 plan rulings

- **Kind:** continuation
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** Medium
- **Branch:** `docs/slice-5-planning`

**1. Deliverables**
The owner's rulings on the plan's assumptions (Dec 14, 2026), recorded here and in `docs/ARCHITECTURE.md` and `docs/DESIGN.md`; the merge entry renumbered to S5-00.2. Rulings to record, not a go to implement. CONFIRMED:

*Cost and limits* (all stay ASSUMPTION until S5-06 measures a real run)
1. Per-run ceilings stand: about $0.33 to create, $0.37 to edit, under $19 a day at the 50-run cap. **Superseded by Prompt S5-00.3:** use the Mistral prices and estimates recorded in `docs/ARCHITECTURE.md`; S5-06 measures actual tokens, time and cost.
2. The provider console spend limit is the owner's backstop step in S5-09, at deploy time. **Superseded by Prompt S5-00.3:** use the Mistral console.
   - **Amendment (owner, Dec 14, 2026):** the spend limit step stands in both S5-06 (set, in the same sitting as the key is created, so it exists before the first real spend) and S5-09 (check that it is still in place, and record the check).
3. One run in flight per artist, three app-wide, prompt at most 1,000 characters, no edit of a piece over 40,000 characters of code. Core constants, changeable by a normal issue.
4. At most 16,000 output tokens, 180 seconds, no automatic retry, effort medium to create and low to edit. **Superseded by Prompt S5-00.3:** effort was provider-specific and is dropped.
5. Failed runs that reached the provider count toward the daily limit.

*Behaviour*
6. An AI edit to a published piece is live at once; Undo takes it back; the plain warning stands.
7. Prompts, and a piece's title and code for edits, go to the configured AI service. The disclosure line stands; no extra consent step. CONFIRMED after Prompt S5-00.3.
8. Asking AI pieces to load nothing from outside is not enforced; the accepted slice 3 network risk stands.
9. A new piece that fails to run offers **Make another** instead of Undo.
10. The plain target labels and button names in `docs/DESIGN.md` are approved.

*Technical*
11. The Replit proxy point stays ASSUMPTION: 180 seconds, proven only by the S5-09 walk; the named fallback is a follow-up start-then-poll issue.
12. With the test stub on, run limits are raised. Two conditions stand beside it: the stub is never set on Replit, and AI routes answer 503 when a real key is also set, so raised limits can never spend real money.

*Found items:* no change. The walk-feedback set stays unrecorded in the repo and the slice 4 header number line stays a found note. The GitHub issue creation order is ruled later, before any issue is created.

**2. Functionalities**
Planning record only. Later prompts build from ruled values.

**3. Data structures and algorithms**
None built. To hold ruling 5, the planned `ai_runs.status` gains `not_sent` for a run that never reached the provider.

**4. Testing**
The diff holds only the three documents; `git diff --check` is clean; every reference to the merge entry reads S5-00.2.

**5. Criteria and pass test**
All twelve rulings are recorded. **Pass test:** committed and pushed on `docs/slice-5-planning`, the remote tip verified with `git ls-remote`. **Result:** Closed by merge `95d7ccf57de60902b9302b5236266c40446fb7ea`; the merge diff is exactly `docs/ARCHITECTURE.md`, `docs/DESIGN.md` and `docs/ISSUES.md`, and `git diff --check` is clean.

### Prompt S5-00.2: merge of `docs/slice-5-planning`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `docs/slice-5-planning`

**1. Deliverables**
First commit: the verified merge of `docs/slice-5-planning` into `main`, after owner sign-off. **Second commit:** flip S5-00, S5-00.1 and S5-00.2 to **Closed** and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only `docs/ARCHITECTURE.md`, `docs/DESIGN.md` and `docs/ISSUES.md`; on the merged result `npm test` and `npm run check` pass (not run for a documents-only diff); the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip. S5-00, S5-00.1 and S5-00.2 read Closed. **Result:** Closed. Merge commit: `95d7ccf57de60902b9302b5236266c40446fb7ea`; `git diff --check` passed; the merge diff contained exactly `docs/ARCHITECTURE.md`, `docs/DESIGN.md` and `docs/ISSUES.md`.

### Prompt S5-00.3: provider amendment

- **Kind:** continuation / planning ruling
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Regular mode, Medium reasoning
- **Status:** Closed (Dec 14, 2026; closed with S5-01)

**1. Deliverables**
Record the owner's Dec 14, 2026 ruling: one model- and service-agnostic AI call path, Mistral as the first wired provider, default model Mistral Small 4 (`mistral-small-latest`), and the provider-specific Anthropic effort split dropped. Amend the S5-01 plan, cost and secret steps, and the slice 5 architecture and design wording. This ruling is not a go for another issue.

**2. Functionalities**
One provider interface with a Mistral implementation. Run limits, the `not_sent` ledger rule, targets, routes and the existing edit workflow remain as ruled.

**3. Data structures and algorithms**
Provider configuration is `AI_PROVIDER` (default `mistral`), `AI_MODEL` (default `mistral-small-latest`) and `MISTRAL_API_KEY`. Mistral structured streaming uses 16,000 output tokens, a 180-second timeout and retries off; no effort setting.

**4. Testing**
The S5-01 build proves SDK capability, exact pin, provider boundary and fake-provider outcomes. The S5-06 owner step creates the Mistral key and sets the spend limit before real spend; S5-09 checks the Replit secret and the spend limit.

**5. Criteria and pass test**
The docs and build describe the same provider-neutral interface and first Mistral adapter. **Result:** Closed Dec 14, 2026, with S5-01 merge commit `fdd2c63c4ee593b0303c8b7bc09f92e058712566`.

### Prompt S5-00.4: timeout fix entry

- **Kind:** planning
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** Plan Mode for the entry shape, then regular mode, Medium
- **Branch:** `docs/slice-5-timeout-entry`
- **Status:** Closed (Dec 14, 2026; merge commit `520d46a6ec445e5cb551cd498a8be9d22eed5e0c`)

**1. Deliverables**
This entry, the S5-10 issue with Prompts S5-10.1 and S5-10.2, and the S5-10 row in the slice 5 order table. `docs/ISSUES.md` only. The owner's ruling (Dec 14, 2026): the timeout fix gets its entry before its build, because builds run from entries. CONFIRMED.

**2. Functionalities**
Planning only, no code. After this pass merges, Muse creates the GitHub issue for S5-10, and Codex builds the fix before S5-04, which changes the same routes file.

**3. Data structures and algorithms**
None built. The change S5-10 will make, in words: the timeout code in the run ledger maps to the timeout response in the API, as the error table names it.

**4. Testing**
Documents only: `git diff --check` is clean, the diff holds `docs/ISSUES.md` only, and no key-like string stands in it. `npm test` is not run, because no code, test or config file changes.

**5. Criteria and pass test**
S5-10.1 carries the five parts, its routing header, the named files and its stop line. **Pass test:** committed and pushed on `docs/slice-5-timeout-entry`, the remote tip verified with `git ls-remote`. **Result:** Closed Dec 14, 2026. Merge commit `520d46a6ec445e5cb551cd498a8be9d22eed5e0c`; merged-tree verification: S5-00.4 Closed, S5-10 Open, S5-10 order-table row between S5-03 and S5-04, and S5-02 unchanged. Merge diff: `docs/ISSUES.md` only; `git diff --check` clean. First push verified with `git ls-remote`: main at `520d46a6ec445e5cb551cd498a8be9d22eed5e0c`.

---

### Prompt S5-00.5: download and embed entries

- **Kind:** planning
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** Plan Mode for the entry shapes, then regular mode, Medium
- **Branch:** `docs/slice-5-download-embed-entries`
- **Status:** Closed (Dec 14, 2026; merge commit `ba44fe035605a2b4966cdc3be81069098e937966`)

**1. Deliverables**
This entry, the S5-11 issue with Prompts S5-11.1 and S5-11.2, the S5-12 issue with Prompts S5-12.1 and S5-12.2, the S5-11 and S5-12 rows in the slice 5 order table, and the slice 5 and slice 6 lines under "Later slices". `docs/ISSUES.md` only. The owner's ruling (Dec 14, 2026), which corrects his own earlier ruling of the same day: piece download and piece embed are slice 5 issues, not slice 6. He first ruled slice 6, then corrected himself: he had meant slice 5. Both build after S5-07 and before S5-08, so the S5-08 review and the S5-09 deployed walk cover them. Camera input for pieces stays parked as a named later item, after slice 6. CONFIRMED (owner ruling, Dec 14, 2026).

**2. Functionalities**
Planning only, no code. The entries make the two builds possible under the record rule, in the order the owner ruled.

**3. Data structures and algorithms**
None built. Each new issue states its feature's shape in words.

**4. Testing**
Documents only: `git diff --check` is clean, the diff holds `docs/ISSUES.md` only, and no key-like string stands in it. `npm test` is not run, because no code, test or config file changes.

**5. Criteria and pass test**
S5-11.1 and S5-12.1 each carry the five parts, a routing header, named files and a stop line, and the two "Later slices" lines state the corrected ruling. **Pass test:** committed and pushed on `docs/slice-5-download-embed-entries`, the remote tip verified with `git ls-remote`. **Result:** Closed Dec 14, 2026 by merge commit `ba44fe035605a2b4966cdc3be81069098e937966`; the merge diff contained only `docs/ISSUES.md` (+177/−2), and `git diff --check` was clean. The order rows, issue entries, and Later slices corrections were read back on merged `main`; the media ruling stands recorded in S5-11. The owner's starter text named Public, Community and Private visibility levels. They are not built; the owner corrected the scope on Dec 14, 2026 to today's public rule, and S5-12 is worded on that rule.

### Prompt S5-00.6: edit fix entry

- **Kind:** planning
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `docs/ai-edit-fix-plan`

**1. Deliverables**
This entry, the S5-13 issue with Prompts S5-13.1 and S5-13.2, its row in the slice 5 order table, and the S5-07 dependency on it. `docs/ISSUES.md` only. The owner's ruling (Dec 15, 2026) after S5-06 measured weak edits (1 of 7 real edit runs saved, recorded on `feat/ai-example-pieces`): plan an edit fix. CONFIRMED (owner ruling, Dec 15, 2026).

**2. Functionalities**
Planning only, no code. The ruling is not an implementation go.

**3. Data structures and algorithms**
None built. S5-13 states the rule in words.

**4. Testing**
The proposed rule was replayed outside the repository on the replies captured in S5-06 runs 5 to 8, against the saved code of that piece: runs 5, 6 and 7 applied and the JavaScript parsed; run 8 was refused. No new real run. Documents only: `git diff --check` is clean; `npm test` is not run, because no code, test or config file changes.

**5. Criteria and pass test**
S5-13.1 carries the five parts, a routing header, named files and a stop line. **Pass test:** committed and pushed on `docs/ai-edit-fix-plan`, the remote tip verified with `git ls-remote`. **Result:** Open.

---

## S5-01: AI call path, key and run limits

- **Depends on:** slices 1 to 4 on `main`
- **Creates:** `src/core/aiRules.ts`, `src/core/aiInstructions.ts`, `src/server/ai/generate.ts`, `src/server/ai/providers/mistral.ts`, `src/server/ai/stub.ts`, `src/server/db/aiStore.ts`, `src/server/db/migrations/0010_ai_runs.sql`, `tests/aiRules.test.ts`, `tests/aiGenerate.test.ts`, `tests/aiStore.test.ts`
- **Changes:** `package.json`, `package-lock.json`, `.env.example` (`MISTRAL_API_KEY`, `AI_PROVIDER`, `AI_MODEL`, `AI_STUB`, names only), `tests/boundaries.test.ts`, `tests/migrate.test.ts`, `docs/ISSUES.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md`
- **GitHub number:** 57
- **Status:** Closed (Dec 14, 2026; merge commit `fdd2c63c4ee593b0303c8b7bc09f92e058712566`)
- **Serves:** all four profiles, later
- **What changes for existing users and pieces:** Nothing visible. No route is added.
- **Must not break:** start-up with no key; every existing route and migration.
- **Platform goal (desktop and mobile):** no change to the API or the piece format. The AI call stays on the server, so a desktop or mobile app never holds the key.
- **Acceptance criteria and pass test:** in Prompt S5-01.1, part 5.

### Prompt S5-01.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/ai-call-path`

**1. Deliverables**
- A provider-neutral call path, the Mistral provider, fixture generator, run ledger with migration, and limit rules in core.
- `@mistralai/mistralai` pinned to an exact version; the boundary test rejects a provider SDK import outside `src/server/ai/`.
**Stop line:** stop if the installed Mistral SDK cannot do a structured, streamed, timed call with retries off; report what differs.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**. Amend `docs/ARCHITECTURE.md` or `docs/DESIGN.md` where the built result differs from what they state.

**2. Functionalities**
The server can ask the model for one piece or one set of edits, refuse to when a limit is reached, and record each run. Nobody can reach it yet.

**3. Data structures and algorithms**
Migration: `ai_runs` as in "Run limits", safe to run twice. Store: `reserve` (advisory lock, count, insert `running`), `finish` (status `done`, `failed` or `not_sent`, error code, token counts), `remaining`, which does not count `not_sent`. Core: the eight target ids, the limits, prompt and answer checks. Generator: `create(prompt)` and `edit(piece, target, prompt)` behind a provider interface; settings `AI_PROVIDER` and `AI_MODEL`; first provider Mistral, default `mistral-small-latest`; structured streamed answer, 16,000 output tokens, 180 seconds, retries off, no effort setting; refusal, cut-off, empty, bad shape and provider failure become the named codes. Unknown providers and missing configuration report `ai_not_configured`.

**4. Testing**
Unit: every limit and answer check, with a fake provider interface for each outcome. Store: on a disposable database, the per-artist, app-wide, in-flight and stale-row cases, two reservations at once, a failed run that reached the provider counted and a `not_sent` one not counted, and the migration run twice. No network call and no real key.

**5. Criteria and pass test**
- With no key the app starts and the generator reports not configured; with `AI_STUB` and a key both set, or an unknown `AI_PROVIDER`, it reports not configured.
- A prompt over 1,000 characters, a second run in flight and the 11th run in 24 hours are refused.
- The configured provider and model are selected (defaults Mistral and `mistral-small-latest`); no other provider SDK or fallback is present.
- The boundary test fails on a Mistral SDK import outside `src/server/ai/`.
- Platform check at 375 and 1280: nothing under `src/web/` changes, so neither width gains a browser-only step; the diff file list is the proof.

**Pass test:** `npm test` and `npm run check` pass with the cases above. **Result:** Open.

**Build result (Dec 14, 2026):** Pinned `@mistralai/mistralai` 4.1.0; verified its published API exposes structured JSON Schema streaming, request timeout, and disabled retries; added the provider-neutral dispatcher, Mistral adapter, fixture provider, run ledger and idempotent migration. The retained `aiRules.ts`, `aiInstructions.ts`, `aiStore.ts` and migration had no Anthropic-specific wording or shapes. Framing correction: replaced the Anthropic-only model/key and effort settings with `AI_PROVIDER`, `AI_MODEL`, `MISTRAL_API_KEY`, default Mistral Small 4, and no effort setting; provider failures carry `reachedProvider` so callers can distinguish known pre-send failures from failures that count. `npm uninstall @anthropic-ai/sdk` and `npm install --save-exact @mistralai/mistralai@4.1.0` completed. With `DATABASE_URL=postgresql://Fornesus@127.0.0.1:5432/augmentrart_s5_01_disposable`, `npm test` passed 94/94 (0 failed, 0 skipped), including a twice-run migration and store limits on TCP; `npm run check` passed. With AI settings and key unset, `npm start` started and `GET /api/pieces` returned 200. No real key or provider network call was used. `git diff --check` passed. S5-01 remains Open; no browser files changed.

### Prompt S5-01.2: merge of `feat/ai-call-path`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/ai-call-path`

**1. Deliverables**
First commit: the verified merge of `feat/ai-call-path` into `main`, after owner sign-off. **Second commit:** flip S5-01 to **Closed** and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0 passed: origin `https://github.com/cfornesa/augmentrart-app.git`; `origin/feat/ai-call-path` `4b4d2077214be7a5df0874fbe34d1c2ca2ddf563`; pre-merge `origin/main` `82b6b510f8edf2cfc50f1b4a90d66b83be652437`; one commit ahead. The diff contained exactly `.env.example`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, `docs/ISSUES.md`, `package.json`, `package-lock.json`, `src/core/aiInstructions.ts`, `src/core/aiRules.ts`, `src/server/ai/generate.ts`, `src/server/ai/providers/mistral.ts`, `src/server/ai/stub.ts`, `src/server/db/aiStore.ts`, `src/server/db/migrations/0010_ai_runs.sql`, `tests/aiGenerate.test.ts`, `tests/aiRules.test.ts`, `tests/aiStore.test.ts`, `tests/boundaries.test.ts` and `tests/migrate.test.ts` (+942/−46). On the merged result, `npm test` against disposable TCP database `augmentrart_s5_01_merge_disposable` passed 94/94 (0 failed, 0 skipped); `npm run check` passed. S5-01 was Open before close-out; GitHub numbers 56–65 were filled in; `package.json` and `src/` contain no Anthropic references. First push and `git ls-remote` verified main at merge commit `fdd2c63c4ee593b0303c8b7bc09f92e058712566`.

**5. Criteria and pass test**
Both commits are on verified remote `main`; S5-01 and S5-00.3 read Closed. **Result:** Closed Dec 14, 2026. Merge commit `fdd2c63c4ee593b0303c8b7bc09f92e058712566`; merge diff exactly the 18 files listed above; 94 tests passed with 0 failures and 0 skips; type check passed. First push tip: `fdd2c63c4ee593b0303c8b7bc09f92e058712566`; second push verifies the docs-only close-out commit as remote `main` tip. Framing correction: none.

---

## S5-02: Creation server

- **Depends on:** S5-01
- **Creates:** `src/server/features/ai/routes.ts`, `tests/aiRoutes.test.ts`
- **Changes:** `src/server/app.ts`, `src/server/index.ts`, `src/server/db/workspaceStore.ts`, `tests/workspaceStore.test.ts`, `docs/ISSUES.md`
- **GitHub number:** 58
- **Status:** Closed (Dec 14, 2026; merge commit `9db97c8c1aa71ece9b89a5a6a7250a0bc8adf08f`)
- **Serves:** Tinkerer, Aspiring Creator
- **What changes for existing users and pieces:** Signed-in artists gain an address that makes a draft. No screen yet; no existing piece changes.
- **Must not break:** the workspace's New piece, templates, every public route, start-up without keys.
- **Platform goal (desktop and mobile):** no change to the piece format; two new signed-in API routes with a token header, usable by any later shell.
- **Acceptance criteria and pass test:** in Prompt S5-02.1, part 5.

### Prompt S5-02.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/ai-create-server`

**1. Deliverables**
- `GET /api/ai/status` and `POST /api/ai/pieces`, mounted in `app.ts`, with `ai` in the `clerkMiddleware` pattern.
- `createDraft` gains optional code and provenance.
**Result:** Built on `feat/ai-create-server`. Draft code and `prompt`/`vendor`/`model` provenance are saved with version 1 in the existing transaction; no migration was needed. `docs/ARCHITECTURE.md` now identifies S5-01 and S5-02 as built while keeping the remaining slice 5 work planned.
**Stop line:** stop if the save needs a schema change beyond `0010`.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**. Amend `docs/ARCHITECTURE.md` or `docs/DESIGN.md` where the built result differs from what they state.

**2. Functionalities**
A signed-in artist's one prompt becomes one draft piece with a first version, or a plain named error and nothing saved.

**3. Data structures and algorithms**
Order: guard, input check, key check, reserve, generate, check the answer, save in one transaction (piece, version 1 with `prompt`, `vendor`, `model`, pointer), finish the run. Title through `normalizePieceTitle`. Errors as in "Error shapes".

**4. Testing**
Route tests with a fake generator and stores: success; 401, 404 `no_artist`, 410, 503 (no auth, no AI); bad prompt; each limit; refusal, cut-off, empty, bad shape, oversize field, provider failure, timeout. Store test: a draft from given code carries its provenance, and a slug clash still takes the next number.

**Result:** `createdb -h 127.0.0.1 -p 5432 augmentrart_s5_02_disposable` created a disposable TCP database; PostgreSQL 17 was already running. `npm ci` completed. The first `npm test` run reported 99/100 because the new store assertion omitted the initial slug-clash fixture from its expected set; after correcting that expectation, `DATABASE_URL=postgresql://Fornesus@127.0.0.1:5432/augmentrart_s5_02_disposable npm test` passed 100/100 (0 failed, 0 skipped), and `npm run check` passed. The test suite used a fake generator and no provider key or network call.

**5. Criteria and pass test**
- Success saves one draft and version 1 and answers its slug.
- Every failure saves no piece and no version, and a reserved run ends `failed`, or `not_sent` when it never reached the provider, with its code.
- The draft is not public until published.
- Platform check at 375 and 1280: nothing under `src/web/` changes, so neither width gains a browser-only step; the diff file list is the proof.

**Pass test:** `npm test` and `npm run check` pass with the cases above. **Result:** Open; final suite 100/100 and type check passed. No `src/web/` files changed. Framing correction: the architecture's slice 5 introduction previously said nothing in the section was built; it now records S5-01 and S5-02 as built and leaves subsequent work planned. Timeout framing follows the error table: the run ledger records `ai_timeout`, and the public response uses `ai_unavailable`. The API and piece format match the plan.

### Prompt S5-02.2: merge of `feat/ai-create-server`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/ai-create-server`

**1. Deliverables**
First commit: the verified merge of `feat/ai-create-server` into `main`, after owner sign-off. **Second commit:** flip S5-02 to **Closed** and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0 passed: origin `https://github.com/cfornesa/augmentrart-app.git`; `origin/feat/ai-create-server` `7e4366348c14d68d3a068626c52e7fd65e176b19`; pre-merge `origin/main` `8aaccfc5899f819d03de88bf8397fe631f574665`; one commit ahead. The diff contained exactly `docs/ARCHITECTURE.md`, `docs/ISSUES.md`, `src/server/app.ts`, `src/server/db/workspaceStore.ts`, `src/server/features/ai/routes.ts`, `src/server/index.ts`, `tests/aiRoutes.test.ts` and `tests/workspaceStore.test.ts` (+363/−10). On the merged tree, `npm test` against disposable TCP database `augmentrart_s5_02_merge_disposable` passed 100/100 (0 failed, 0 skipped), and `npm run check` passed. S5-02 was Open before close-out; its framing correction records S5-01 and S5-02 as built, with ledger `ai_timeout` and public response `ai_unavailable`; no `src/web/` files changed. First push verified with `git ls-remote`: main at merge commit `9db97c8c1aa71ece9b89a5a6a7250a0bc8adf08f`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S5-02 reads Closed. **Result:** Closed Dec 14, 2026. Merge commit `9db97c8c1aa71ece9b89a5a6a7250a0bc8adf08f`; merged-tree suite passed 100/100 (0 failed, 0 skipped), type check passed, and `git diff --check` passed. First push tip: `9db97c8c1aa71ece9b89a5a6a7250a0bc8adf08f`; second push verified the docs-only close-out commit as remote `main` tip. Exact merge diff: `docs/ARCHITECTURE.md`, `docs/ISSUES.md`, `src/server/app.ts`, `src/server/db/workspaceStore.ts`, `src/server/features/ai/routes.ts`, `src/server/index.ts`, `tests/aiRoutes.test.ts`, `tests/workspaceStore.test.ts`. Framing correction confirmed: S5-01 and S5-02 are recorded as built; timeout ledger code is `ai_timeout` and public response code is `ai_unavailable`; no `src/web/` file changed.

---

## S5-03: Creation screen

- **Depends on:** S5-02
- **Creates:** `src/web/features/create/CreatePage.tsx`, `src/web/features/create/createApi.ts`
- **Changes:** `src/web/App.tsx`, `src/web/features/workspace/WorkspacePage.tsx`, `src/web/features/editor/EditorPage.tsx`, `src/web/features/editor/EditorPreview.tsx`, `src/web/styles.css`, `docs/ISSUES.md`, `docs/DESIGN.md` if the screen differs
- **GitHub number:** 59
- **Status:** Closed (Dec 14, 2026; merge commit `602c1a902539a95a51499b0a417eafc676f5e579`)
- **Serves:** Tinkerer, Aspiring Creator
- **What changes for existing users and pieces:** The workspace gains **Make with a prompt**. The editor's failed-piece cover offers **Make another** when there is no earlier version.
- **Must not break:** New piece and the templates; the editor's Undo on pieces that have an earlier version; signed-out screens.
- **Platform goal (desktop and mobile):** no change to the API or piece format; a text box and a button, which any web view and any native front end can do.
- **Acceptance criteria and pass test:** in Prompt S5-03.1, part 5.

### Prompt S5-03.1: build

- **Kind:** build
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `feat/ai-create-screen`

**1. Deliverables**
- `/workspace/create` as in the design: prompt box, run, waiting and error states, then the editor.
- The workspace link, and the way out for a new piece that does not run.
**Stop line:** stop if a server change is needed; report it.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**. Amend `docs/ARCHITECTURE.md` or `docs/DESIGN.md` where the built result differs from what they state.

**2. Functionalities**
A signed-in artist describes a piece in plain words, waits, lands in the editor with it running, and can publish it.

**3. Data structures and algorithms**
Screen state only: words, running or not, error code, runs left. Each error code maps to its sentence in the design. Calls carry the token in a header.

**4. Testing**
Live walk on the local app with the stub: success, `[stub:fail]`, `[stub:empty]`, `[stub:broken]`, a limit message, the no-key state, leaving while it waits. Screenshots at 375 and 1280, looked at.

**5. Criteria and pass test**
- The walk and screenshots pass at both widths, with no sideways scroll and 44-pixel controls.
- A failed run keeps the words in the box. A broken new piece offers **Make another**.
- Platform check at 375 and 1280: no hover, drag, pop-up window, clipboard or other browser-only step is needed to create.

**Pass test:** the walk, the screenshots, `npm test` and `npm run check`. **Result:** Open (built and walked on the branch; not merged).

**Build result (Dec 14, 2026):** Built on `feat/ai-create-screen` from `main` at `36de0d19fe3eedd30eeb30e150be79e1e950f4f8`. `/workspace/create` (`CreatePage.tsx`, `createApi.ts`), the **Make with a prompt** link, and **Make another** on the editor's failed-piece cover when the current version has no parent. No server file changed.

*Commands and counts:* `npm ci`; `DATABASE_URL=postgresql://Fornesus@127.0.0.1:5432/augmentrart_s5_03_disposable npm test` passed 100/100 (0 failed, 0 skipped); `npm run check` passed; `npm run build` passed.

*Walk:* the built app (`npm run db:setup`, `npm start`) on port 4739 against the disposable database `augmentrart_s5_03_walk`, with the main checkout `.env`, `AI_STUB=1` and no provider key. A scripted Chromium walk, signed in through `@clerk/testing`, at 375 and 1280: 153 checks passed, 0 failed. The no-key state was walked in a second start without the stub. Screenshots at both widths were looked at; no sideways scroll, and the measured controls are 44 pixels or more. This proves the test sign-in path only, not hosted sign-in.

| Case | Outcome at both widths |
|---|---|
| Signed out; no artist page (375 only, first visit) | Sent to sign-in; "Set up your artist page first." |
| Success, by keyboard | Waiting words shown, editor opens with the piece running; published from there |
| `[stub:fail]` | "We could not reach the AI..."; words kept, nothing saved |
| `[stub:empty]`, `[stub:broken]` | "The AI did not send back a piece..."; words kept, nothing saved |
| `[stub:refuse]`, `[stub:cutoff]`, 1,001 characters | Their own sentences; words kept |
| Daily, app, in-flight and busy limits (seeded `ai_runs` rows) | Their own sentences; words kept |
| Dropped request | "We lost the connection..." |
| No key | "Making with AI is not available right now.", **Make it** disabled |
| Leaving while it waits | The run finishes, the artist is not moved, the piece is in the workspace |
| New piece that does not run | **Make another** and **Try again**, no **Undo**; unsaved code asks before leaving |
| Broken piece with an earlier version | **Undo** kept, returns to the good version |

*Found and fixed during the walk:* the error sentence showed while the button was still disabled and the waiting words were still up, until the runs-left count was re-read.

*Framing corrections:*
1. There is no `npm run dev` script; the walk used `npm run build` and `npm start`.
2. The main checkout `.env` holds no `DATABASE_URL`; the walk and tests set it inline to disposable local databases.
3. `[stub:broken]` makes a broken *answer*, not a piece that fails to run. The broken new piece was made by putting throwing code in the piece: unsaved in the editor, then in version 1 of the walk database.
4. The server answers a timeout as 502 `ai_unavailable` (S5-02), so the screen shows "We could not reach the AI..." and the "That took too long" sentence is mapped but never reached.
5. The planned raised limits with the stub are not in `src/server/index.ts`: the normal 10 and 50 apply. S5-07 needs to know this.

*Assumptions:* one run reads "You have 1 run left today."; the box has no hard length cut, so a long paste is kept and the server's answer says the limit; a gateway answer (502 and up) with no error code counts as a lost connection; with AI off the runs-left line is left out.

### Prompt S5-03.2: merge of `feat/ai-create-screen`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/ai-create-screen`

**1. Deliverables**
First commit: the verified merge of `feat/ai-create-screen` into `main`, after owner sign-off. **Second commit:** flip S5-03 to **Closed** and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0 passed: origin `https://github.com/cfornesa/augmentrart-app.git`; `origin/feat/ai-create-screen` `375b4688a00e1501825531582506ea9c5485c84c`; pre-merge `origin/main` `36de0d19fe3eedd30eeb30e150be79e1e950f4f8`; one commit ahead. The diff contained exactly `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, `docs/ISSUES.md`, `src/web/App.tsx`, `src/web/features/create/CreatePage.tsx`, `src/web/features/create/createApi.ts`, `src/web/features/editor/EditorPage.tsx`, `src/web/features/editor/EditorPreview.tsx`, `src/web/features/workspace/WorkspacePage.tsx`, and `src/web/styles.css` (+226/−11). PostgreSQL 17 was already running; fresh disposable TCP database `augmentrart_s5_03_merge` was created. On the merged tree, `npm test` passed 100/100 (0 failed, 0 skipped) and `npm run check` passed. S5-03 was Open before close-out; its walk record and framing corrections remain in this entry; no server file is in the merge diff. First push verified with `git ls-remote`: main at merge commit `602c1a902539a95a51499b0a417eafc676f5e579`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S5-03 reads Closed. **Result:** Closed Dec 14, 2026. Merge commit `602c1a902539a95a51499b0a417eafc676f5e579`; exact merge diff is the 10 files listed above (+226/−11); merged-tree suite passed 100/100 (0 failed, 0 skipped), and type check passed. First push tip: `602c1a902539a95a51499b0a417eafc676f5e579`; second push verified the docs-only close-out commit as remote `main` tip. Walk record and framing corrections confirmed; no server file changed. Framing correction for this merge: none.

---

## S5-04: Specific edit: server

- **Depends on:** S5-02 (sits after S5-03 as a staging choice)
- **Creates:** `src/core/aiEdit.ts`, `tests/aiEdit.test.ts`
- **Changes:** `src/server/features/ai/routes.ts`, `src/server/db/editorStore.ts`, `tests/aiRoutes.test.ts`, `tests/editorStore.test.ts`, `docs/ISSUES.md`
- **GitHub number:** 60
- **Status:** Closed (Dec 14, 2026; merge `778ab9249b4d82f2343ddc46217753e606b4a1b7`)
- **Serves:** Aspiring Creator, Independent Interactive Artist
- **What changes for existing users and pieces:** An artist's own piece can get a new version from an edit. No screen yet.
- **Must not break:** the editor's save, undo, restore and stale check; earlier versions are never changed.
- **Platform goal (desktop and mobile):** no change to the piece format; one more signed-in route.
- **Acceptance criteria and pass test:** in Prompt S5-04.1, part 5.

### Prompt S5-04.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/ai-edit-server`

**1. Deliverables**
- `POST /api/ai/pieces/:slug/edits`, the apply function in core, and optional provenance on `EditorStore.save`.
**Stop line:** stop if the smallest-change rule cannot be held by find-and-replace pairs; report, do not rewrite whole fields instead.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**. Amend `docs/ARCHITECTURE.md` or `docs/DESIGN.md` where the built result differs from what they state.

**2. Functionalities**
A change named by a target and plain words saves a new version in which only the replaced text differs. Undo takes it back.

**3. Data structures and algorithms**
Order: guard, input, ownership read, stale and size checks, reserve, generate, apply, check, save with `baseVersionId`, finish. Apply rules as in "The smallest-change rule".

**4. Testing**
Unit: one match, no match, two matches, empty `find`, a field not allowed for `html`, `css`, `js`, all-or-nothing, no change. Route: another artist's piece and a deleted piece 404; stale and too large refused before any provider call. Store: the parent pointer and provenance.

**5. Criteria and pass test**
- Fields and text outside the replaced spans are the same to the byte.
- A missing or repeated `find` saves nothing.
- Title, description, status and earlier versions are unchanged.
- `/files/<id>` addresses outside a replaced span are unchanged.
- Platform check at 375 and 1280: nothing under `src/web/` changes, so neither width gains a browser-only step; the diff file list is the proof.

**Pass test:** `DATABASE_URL=postgresql://127.0.0.1:5432/augmentrart_s5_04 npm test` passed (108 tests, 108 pass); `DATABASE_URL=postgresql://127.0.0.1:5432/augmentrart_s5_04 npm run check` passed. **Result:** Open. The starter's first version misstated the empty-`find` rule; the architecture rule governed. `src/server/app.ts` also wires the existing editor store into the AI router so the new route can read and save versions; this was missing from the starter file list. No other framing correction.

### Prompt S5-04.2: merge of `feat/ai-edit-server`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/ai-edit-server`

**1. Deliverables**
First commit: the verified merge of `feat/ai-edit-server` into `main`, after owner sign-off. **Second commit:** flip S5-04 to **Closed** and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0 passed: origin was `https://github.com/cfornesa/augmentrart-app.git`; `origin/feat/ai-edit-server` was `ba3413748548907cf9ab711084d21bfa978cf63d`, one commit on `origin/main`; `origin/main` was `a248390467a668ed1ff9279426c09b5bfbec94df`; the branch diff was exactly `docs/ISSUES.md`, `src/core/aiEdit.ts`, `src/server/app.ts`, `src/server/db/editorStore.ts`, `src/server/features/ai/routes.ts`, `tests/aiEdit.test.ts`, `tests/aiRoutes.test.ts`, and `tests/editorStore.test.ts` (+231/−12). On the merged tree, with the disposable local database, `npm test` passed 108/108 and `npm run check` passed. No `src/web/` file was in the merge diff. `git ls-remote` verified the remote tip after each push.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S5-04 reads Closed. **Result:** Merge commit `778ab9249b4d82f2343ddc46217753e606b4a1b7` pushed; first remote `main` tip verified as the same hash. The docs-only close-out commit was pushed and its remote `main` tip verified; S5-04 was read back as Closed on pushed `main`. Framing correction: the supplied routing header names GPT Luna 6.1; the runtime model is GPT-6.

---

## S5-05: Specific edit: screen

- **Depends on:** S5-03, S5-04
- **Creates:** no files
- **Changes:** `src/web/features/editor/EditorPage.tsx`, `src/web/features/editor/editorApi.ts`, `src/web/styles.css`, `tests/editorParity.test.ts`, `docs/ISSUES.md`, `docs/DESIGN.md` if the screen differs
- **GitHub number:** 61
- **Status:** Closed
- **Serves:** Aspiring Creator, Independent Interactive Artist
- **What changes for existing users and pieces:** The disabled prompt box and picker become live, with plain labels over the eight targets. "AI editing arrives in a later release." goes.
- **Must not break:** manual editing, Save, Undo, Restore, adding a picture or model, the unsaved-changes warning.
- **Platform goal (desktop and mobile):** no change to the API or piece format; a text box, a list and a button.
- **Acceptance criteria and pass test:** in Prompt S5-05.1, part 5.

### Prompt S5-05.1: build

- **Kind:** build
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `feat/ai-edit-screen`

**1. Deliverables**
- The live prompt box, the labelled picker, **Change it**, its waiting, done and error states.
**Stop line:** stop if a server change is needed; report it.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**. Amend `docs/ARCHITECTURE.md` or `docs/DESIGN.md` where the built result differs from what they state.

**2. Functionalities**
The artist names a part and a change, sees the piece update, and can undo it.

**3. Data structures and algorithms**
Labels map to the eight ids. The edit sends the current `baseVersionId`; the response replaces the editor's one state, as Restore does. Disabled with unsaved changes; code tabs read-only while waiting.

**4. Testing**
A test that the preview after an edit equals `buildPieceDocument` of the saved version (parity). Live walk with the stub: each error, stale from a second window, a published piece's warning line, Undo. Screenshots at 375 and 1280, looked at.

**5. Criteria and pass test**
- The walk and screenshots pass at both widths.
- After an edit the preview, the code tabs and the saved version agree.
- Platform check at 375 and 1280: no hover, drag, pop-up window, clipboard or other browser-only step is needed to edit.

**Pass test:** the walk, the screenshots, `npm test` and `npm run check`. **Result:** Open. Built on `feat/ai-edit-screen`; no server change. The pass test is recorded below.

**Build result (Dec 14, 2026):** The editor prompt and target picker are live in `EditorPage.tsx`, and `editorApi.ts` posts the plain prompt, target id and current `baseVersionId` to `POST /api/ai/pieces/:slug/edits`. The successful response replaces the saved editor view as Restore does. The eight approved labels map to the exact target ids. Waiting locks the prompt, target picker, code tabs and editor actions; an edit success clears the prompt and reports the saved version. Published and unsaved-change lines match the design. Error codes map to the design's sentences, including stale with **Load the latest**, the timeout sentence and connection loss. No API, piece format or server file changed. The screen matches `docs/DESIGN.md`, so no design amendment was needed.

*Commands and counts:* `npm ci` passed. With `DATABASE_URL=postgresql://127.0.0.1:5432/augmentrart_s5_05_walk`, `npm test` passed 109/109 (0 failed, 0 skipped); the one-test increase from pinned main's 108 is the new editor parity case. `npm run check` and `npm run build` passed. `git diff --check` passed.

*Local walk:* the built app ran at port 4773 on the fresh disposable TCP database above, with `AI_STUB=1` and no provider key. Sign-in used the test account through the local Clerk development sign-in form; this is a local test walk and does not prove hosted sign-in. The walk covered successful edits for **Background**, **Picture or shape** with a named shape, and **Layout (HTML)**; Undo; manual Save, Undo and Restore; a real stale response after a newer save in a second Chrome tab; the published warning; and the disabled panel with unsaved code. Six stub provider outcomes were checked: `[stub:fail]`, `[stub:empty]`, `[stub:refuse]`, `[stub:cutoff]`, `[stub:broken]` and `[stub:before-send]`. The remaining route error codes were checked at the browser response boundary, including timeout and connection loss; these response simulations verified the screen's sentence mapping and did not alter the server. The temporary test piece was soft-deleted from the disposable database afterward.

*Screenshots:* eight browser screenshots (ready, waiting, done and error at 375 and 1280 pixels) were captured and visually reviewed. The phone and desktop layouts kept the prompt, target picker and button usable; no horizontal overflow appeared in the checked states.

*Framing corrections:*
1. The local fixture has no timeout trigger. The timeout sentence was checked with a simulated 504 `ai_timeout` response at the browser boundary; the existing server route's timeout mapping is covered by the route suite. No server change was needed.
2. The routing header in this entry names Claude Code and Sonnet 5.5; this build ran in Codex on GPT-6, as required by the repository's implementation routing. The screen and server scope stayed as listed.

### Prompt S5-05.2: merge of `feat/ai-edit-screen`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/ai-edit-screen`

**1. Deliverables**
First commit: the verified merge of `feat/ai-edit-screen` into `main`, after owner sign-off. **Second commit:** flip S5-05 to **Closed** and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0 passed: origin was `https://github.com/cfornesa/augmentrart-app.git`; `origin/feat/ai-edit-screen` was `6c78d1198c6b938b52f2de01aa152b6528718845`, one commit on `origin/main`; `origin/main` was `b2df216e5f9eaee13f271967a08a89812d375297`; the branch diff was exactly `docs/ISSUES.md`, `src/web/features/editor/EditorPage.tsx`, `src/web/features/editor/editorApi.ts`, `src/web/styles.css` and `tests/editorParity.test.ts` (+102/−11). S5-05 stood Open with the build and local walk record, and no server file was in the merge diff. On the merged tree, using the fresh disposable local database `augmentrart_s5_05_merge`, `npm test` passed 109/109 (0 failed, 0 skipped) and `npm run check` passed. `git ls-remote` verified `main` after each push.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S5-05 reads Closed. **Result:** Merge commit `f9a7e1737c16111df96ffa82bcd189db46d8595b` was pushed to `main`; the first remote tip verified by `git ls-remote` was the same hash. The docs-only close-out commit was pushed, its remote `main` tip was verified, and the S5-05 status was read back as Closed on pushed `main`. Framing correction: this prompt's routing header names GPT Luna 6.1; the runtime model is GPT-6.

---

## S5-06: Example pieces and visual check

- **Depends on:** S5-05
- **Creates:** no files
- **Changes:** `src/core/aiInstructions.ts`, `src/web/styles.css` if the walk shows a fault, `docs/ISSUES.md`, `docs/ARCHITECTURE.md` (cost and setting grades)
- **GitHub number:** 62
- **Status:** Closed
- **Serves:** Tinkerer, Aspiring Creator
- **What changes for existing users and pieces:** Better instructions to the model. No seed data changes.
- **Must not break:** the seed set and its tests; the limits.
- **Platform goal (desktop and mobile):** no change. The pieces made are ordinary HTML, CSS and JavaScript, so they run in any web view.
- **Acceptance criteria and pass test:** in Prompt S5-06.1, part 5.

### Prompt S5-06.1: build

- **Kind:** build
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `feat/ai-example-pieces`

**1. Deliverables**
- At least one piece made by the real flow and one real edit of it, on the local app with the owner's key in `.env`.
- Tuned instructions, and the record of time, token counts and cost per run.
*Owner steps first, in one sitting:* create the Mistral key and set a spend limit in the Mistral console before the first real run; put `MISTRAL_API_KEY` in the local `.env`.
**Stop line:** stop after 15 real runs, or if a limit or time setting must change; report.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**. Amend `docs/ARCHITECTURE.md` or `docs/DESIGN.md` where the built result differs from what they state.

**2. Functionalities**
First creations are wide and imaginative; edits stay small. The owner can see what a run costs.

**3. Data structures and algorithms**
No structure added. The instructions are plain text in core; token counts come from `ai_runs`.

**4. Testing**
Walk at 375 and 1280: create, look, edit one named part, look, undo, publish, view signed out. Screenshots looked at and their paths reported, not committed. For the edit, compare the two versions and record what changed outside the named part.

**5. Criteria and pass test**
- The made piece runs, fills the frame at both widths and responds to touch or says plainly that it does not.
- The edit changes the named part and nothing else visible.
- Time, tokens and cost are recorded; the cost and setting grades are updated.
- Actual Mistral model performance is judged; if edits are weak, the prompt reports it for a new ruling before S5-07 runs.
- Platform check at 375 and 1280: the made pieces need no hover or keyboard to show.

**Pass test:** the walk and screenshots pass, and `npm test` and `npm run check`. **Result:** Built on `feat/ai-example-pieces`, not merged. **The edit result is weak and needs an owner ruling before S5-07 runs.**

**Build record (Dec 15, 2026).**

*Built.* Real creation and edit runs on the local app with the owner's key, model `mistral-small-latest`, through the built screens. Two pieces were made with the tuned instructions and published locally: "Night Ocean Rings" and "Floating Paper Lanterns". One real edit of the lantern piece succeeded and was undone. The owner confirmed the spend limit before the first run.

*Changed.* `src/core/aiInstructions.ts`, `src/web/styles.css` (one rule), `docs/ARCHITECTURE.md`, `docs/ISSUES.md`. No seed data, limit or time setting changed.

*Commands.* `npm ci`; `createdb augmentrart_s5_06`; `npm run db:setup`; `npm test` (109 passed, 0 failed, on the pinned main; 109 passed on the branch using a second fresh database, `augmentrart_s5_06_gate`, because the walk's two published pieces make the seed-count test fail on the walk database); `npm run check` (passed); `npm run build`; `npm start` on port 3917. PostgreSQL 17 was already running.

*Measured runs.* Times and token counts are from the `ai_runs` ledger. Cost is those counts at Mistral's list price of $0.15 per million input tokens and $0.60 per million output tokens (owner price check, Dec 14, 2026, as recorded in `docs/ARCHITECTURE.md`; not re-checked here).

| Run | Kind | Request | Seconds | Input | Output | Cost (USD) | Result |
|---|---|---|---|---|---|---|---|
| 1 | create | night ocean | 11.6 | 66 | 2,270 | 0.001372 | saved, but the piece could not run |
| 2 | create | night ocean | 4.2 | 146 | 727 | 0.000458 | works |
| 3 | edit | rings to gold | 1.3 | 680 | 146 | 0.000190 | refused, `ai_no_change` |
| 4 | edit | rings to gold | 2.3 | 726 | 366 | 0.000329 | refused, `ai_no_change` |
| 5 | edit | rings to gold | 1.2 | 726 | 145 | 0.000196 | refused, `ai_no_change` |
| 6 | edit | rings to gold | 1.1 | 770 | 145 | 0.000203 | refused, `ai_no_change` |
| 7 | edit | thicker ring lines | 1.5 | 710 | 205 | 0.000230 | refused, `ai_no_change` |
| 8 | edit | thicker ring lines | 1.1 | 720 | 116 | 0.000178 | refused, `ai_no_change` |
| 9 | create | paper lanterns | 4.7 | 172 | 899 | 0.000565 | works |
| 10 | edit | sky to deep purple | 1.0 | 892 | 70 | 0.000176 | saved, one line changed |

Total: 10 real runs, 5,608 input tokens, 5,089 output tokens, $0.003895. An eleventh request was refused by the app's limit of 10 runs per artist per 24 hours before it reached Mistral. The limit was not changed, so the walk stopped making runs there.

*Faults seen and what was tuned.*
- Run 1 put a whole HTML document into both the HTML and the JavaScript fields (script error), and drew its tap ripple at zero size. The creation instructions now say what each field holds and that a tap effect must be visible.
- Run 2 worked but was a near-black frame until touched. The creation instructions now ask for an imaginative, visibly moving scene before any touch. Run 9 is the one creation made with this wording.
- The edit instructions were reworded between runs 3 and 10. The final wording asks for few edits and short, unique `find` text. Only run 10 used the final wording.
- On the signed-out piece page at 375, the fixed "Artists" link covered "Back to the universe". The phone-width top padding of the piece page was raised from 20px to 56px and the page was viewed again.

*Creation quality.* Fair. With tuned instructions both creations ran, filled the frame at 375 and 1280 and matched the request. Both are simple. The ocean piece (made before the last wording) is black until tapped; a tap draws rings at both widths. The lanterns start below the frame, so only a few edges show at first and the scene fills over several seconds; a tap on a lantern lights it at both widths. Neither needs hover or a keyboard.

*Edit accuracy.* **Weak.** 1 of 7 edit runs saved. The one that saved changed exactly the named part: one CSS line, nothing outside it. The six others saved nothing, but each used one of the artist's 10 daily runs. Captured replies (runs 5 to 8) show why: the same `find` text sent twice for a line that occurs twice (runs 5 and 6, identical despite a wording change), indentation copied wrongly (run 7), and an unneeded second edit on a repeated line beside a correct one (run 8). Replies for runs 3 and 4 were not captured. One success with the final wording is not evidence that edits are now reliable. No limit was raised and no model switched.

*Walk, and what it did not cover.* Creation, look, publish and signed-out view were done at 375 and 1280 across the two pieces. The successful edit and its Undo were clicked at 375 only, and the undone result was viewed at 1280; no edit succeeded from the 1280 screen. Undo restored version 1. Screenshots were looked at and are not committed. Sign-in used the `@clerk/testing` path, so hosted sign-in is not proven.

*Framing corrections.* The walk was driven by a throwaway Playwright script outside the repository that signs in the same way as `tests/e2e/auth.setup.ts`. From run 5 the local server also recorded Mistral reply bodies (no request headers, no key) to a file outside the repository.

### Prompt S5-06.2: merge of `feat/ai-example-pieces`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/ai-example-pieces`

**1. Deliverables**
First commit: the verified merge of `feat/ai-example-pieces` into `main`, after owner sign-off. **Second commit:** flip S5-06 to **Closed** and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; on the merged result `npm test` and `npm run check` pass (not run for a documents-only diff); the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Close-out (Dec 15, 2026).** Merge commit `c23a1795a7c286a60d769546ade8b1a05636f966` merged `feat/ai-example-pieces` into `main`. On the merged tree, `npm test` passed 109/109 and `npm run check` passed, using the fresh disposable database `augmentrart_s5_06_merge`. The merge diff contains exactly `docs/ARCHITECTURE.md`, `docs/ISSUES.md`, `src/core/aiInstructions.ts`, and `src/web/styles.css` (+55/-9). Merge push verified by `git ls-remote` at `c23a1795a7c286a60d769546ade8b1a05636f966`. **Result:** Closed.

---

## S5-07: e2e for slice 5

- **Depends on:** S5-05, and S5-06's edit result: if the real edit walk shows weak edits, a new ruling comes first (owner ruling, Dec 14, 2026). It did, and the owner ruled a fix (Dec 15, 2026): S5-13 builds first. That S5-07 waits for it is an ASSUMPTION from that ruling.
- **Creates:** `tests/e2e/ai.spec.ts`
- **Changes:** `playwright.config.ts`, `tests/e2e/public.spec.ts`, `docs/ISSUES.md`
- **GitHub number:** 63
- **Status:** Closed
- **Serves:** all four profiles
- **What changes for existing users and pieces:** Nothing; tests only.
- **Must not break:** the slice 2 to 4 specs and their skip rules.
- **Platform goal (desktop and mobile):** no change. The specs run at phone and desktop width.
- **Acceptance criteria and pass test:** in Prompt S5-07.1, part 5.

### Prompt S5-07.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `test/e2e-slice5`

**1. Deliverables**
- `ai.spec.ts` in both viewport projects. The local web server starts with `AI_STUB=1` and an empty `MISTRAL_API_KEY`.
- `public.spec.ts` no longer expects exactly 6 piece cards; it finds each seed piece, using **More worlds** if needed.
- **Source line:** the count-independent fix for the fixed count of 6 in `tests/e2e/public.spec.ts` comes from the nine-point walk-feedback set, where it was first planned. S5-07 takes it because the slice 5 deployed walk needs a smoke test that does not fail on the owner's piece count. The walk-feedback plan does not plan it a second time. CONFIRMED (owner, Dec 14, 2026).
**Stop line:** stop on a product defect; record it and do not fix it here.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**. Amend `docs/ARCHITECTURE.md` or `docs/DESIGN.md` where the built result differs from what they state.

**2. Functionalities**
The slice 5 flows are checked in a browser without a real key or a provider call.

**3. Data structures and algorithms**
None. The stub's prompt markers drive the failure cases.

**4. Testing**
Signed in: create, edit, save, undo, publish, then view signed out. Negative: no key (status answer replaced in the browser with not configured; the server case is a route test), failed run, empty output, and a seed artist's piece that the test user cannot edit (404). Signed out: `/workspace/create` goes to sign-in. Same skip rules as slices 2 to 4; the spec creates nothing unless `GET /api/ai/status` says `stub`, and never runs signed in against a non-local address. Each spec deletes what it made.

**5. Criteria and pass test**
- Passes at 375 and 1280 with the counts and every skip reason printed.
- No real key is read and no provider call is made.
- Platform check at 375 and 1280: each flow is done with taps or clicks and typing only.

**Pass test:** `npm run test:e2e`, `npm test` and `npm run check`. **Result:** Built on `test/e2e-slice5`, not merged. The pass test passes; see the build record below. S5-07 stays Open.

**Build record (Dec 15, 2026).** Claude Code, Claude Sonnet 5.5, Regular mode, Medium, on a fresh clone at `7ed4924`, by the owner's ruling for this run: the Codex process on this Mac cannot launch the browser the suite needs. The merge stays with Codex.

*Built.*
- `tests/e2e/ai.spec.ts`, 7 tests in each viewport project. Signed in: create with the stub, save, edit one part, undo, publish and view signed out; the creation screen's failed, empty, refused and timeout answers, with no piece made; the editor's wrong-field, refused, timeout and no-change answers, with the piece unchanged; the daily limit on both screens; AI not configured; another artist's piece (404). Signed out: `/workspace/create` goes to sign-in. Signed-in tests skip, with a printed reason, without the test keys, without a local `DATABASE_URL`, against a non-local address, or unless `GET /api/ai/status` says `stub`. Each test deletes the pieces and run-ledger rows it made.
- `tests/e2e/public.spec.ts` takes its titles from the active seed pieces, has no fixed card count, and uses **More worlds** when a seed piece is not on the first page.
- `playwright.config.ts`: the new spec in both projects; the local web server starts with `AI_STUB=1` and an empty `MISTRAL_API_KEY`; `E2E_PORT` moves it off port 3000.

*Commands.* `npm ci`; `createdb augmentrart_s5_07`; then, with the main checkout `.env` sourced and `DATABASE_URL` set inline: `npm run db:setup`, `npm test` (111 passed, 0 failed), `npm run check` (passed), and `E2E_PORT=3931 npm run test:e2e` with `FILE_STORE_DIR` set to a temporary folder: 11 spec files and the sign-in setup, 62 tests, 60 passed, 0 failed, 2 skipped. Skipped, phone and desktop: "profile photo consent controls public visibility when the test user has an image", because the test user has no Clerk profile image. No real key was used and no provider was called. For the seed-piece fix, `public.spec.ts` also passed (8 of 8, with the sign-in setup) on a copy of the database with 30 extra published pieces, which puts the seed pieces past the first page.

*Framing corrections.*
1. In this first build the stub gave one fixed edit, an append to the HTML, so no browser test drove an edit whose `find` appears more than once. The continuation below adds it.
2. No stub marker gives a timeout or a no-change answer. The spec gives the 504 `ai_timeout` and 422 `ai_no_change` answers in the browser; the server's side is covered by route tests.
3. With the stub, an edit aimed at CSS or JS answers 502 `ai_bad_output`, because the fixed edit names the HTML. The spec checks that answer.
4. The stub does not raise the run limits. The limit test writes 10 ledger rows for the test artist and reads the server's own `daily_limit` answer.
5. The run used port 3931 because a server from another session's clone held 3000; a default run would have reused it.
6. `uploads.spec.ts` needs `FILE_STORE_DIR` in the shell that runs the suite; without it that spec fails.

**Continuation record (Dec 15, 2026): the repeated-text edit.** Same tool, model, mode and clone, after `82872c5`. By the owner's ruling this case gets browser coverage before the merge, and `src/server/ai/stub.ts` joins the files this issue changes.

*Built.*
- Marker `[stub:repeat]` in `src/server/ai/stub.ts`: on an edit, the stub answers one pair, `find` `o`, `replace` `0`, in `htmlCode`. The piece the stub creates reads `<main>Made from a thought</main>`, which holds `o` twice. The stub's other answers are unchanged; no production path uses the stub.
- One more test in `tests/e2e/ai.spec.ts`, now 8 in each viewport project: create with the stub, run the marker edit on the edit screen, reload, and assert the saved HTML is `<main>Made fr0m a th0ught</main>`, the preview shows it, and the CSS and JS are unchanged.

*Commands.* `createdb augmentrart_s5_07_repeat`; then, set up as above: `npm run db:setup`, `npm test` (111 passed, 0 failed), `npm run check` (passed), and `E2E_PORT=3931 npm run test:e2e`: 64 tests, 62 passed, 0 failed, 2 skipped (the same two profile photo tests, for the same reason). No real key was used and no provider was called.

### Prompt S5-07.2: merge of `test/e2e-slice5`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `test/e2e-slice5`

**1. Deliverables**
First commit: the verified merge of `test/e2e-slice5` into `main`, after owner sign-off. **Second commit:** flip S5-07 to **Closed** and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; on the merged result `npm test` and `npm run check` pass (not run for a documents-only diff); the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S5-07 reads Closed. **Result:** Closed. Merge commit `af1266a6d4142b539d7b115b07216922cc9cd929`; on the merged tree, `npm test` passed 111/111 (0 failed, 0 skipped) and `npm run check` passed. The e2e evidence is the build lane's run (62 passed, 2 skipped) because the suite's browser does not launch in the Codex process. First push verified with `git ls-remote`: `main` at `af1266a6d4142b539d7b115b07216922cc9cd929`. Framing correction: none.

---

## S5-08: Slice 5 review and platform check

- **Depends on:** S5-06, S5-07
- **Review scope:** covers S5-11 (piece download) and S5-12 (piece embed) with the rest of slice 5.
- **Creates:** no files
- **Changes:** `docs/ISSUES.md`
- **GitHub number:** 64
- **Status:** Closed
- **Serves:** all four profiles
- **What changes for existing users and pieces:** Nothing.
- **Must not break:** nothing is edited but the record.
- **Platform goal (desktop and mobile):** this issue is the platform check for the slice.
- **Acceptance criteria and pass test:** in Prompt S5-08.1, part 5.

### Prompt S5-08.1: review run

- **Kind:** review
- **Tool:** OpenCode Go
- **Model:** Claude Haiku 5.5
- **Mode:** read and report, no edits
- **Branch:** none (reads `main`)

**1. Deliverables**
A findings report: each finding with file and line, a plain failure case, blocking or not.
**Stop line:** report only; no file is edited.

**2. Functionalities**
A second reading of slice 5 before it is deployed.

**3. Data structures and algorithms**
None built. Reads the call path, limits, apply function, routes and screens.

**4. Testing**
Checks: the key cannot reach the web bundle; no fallback or second model; nothing saved on any failure; limits under concurrent requests; another artist's piece; AI output only in the sandboxed frame; documents match code. **Platform check:** read the slice 5 code and list each place that would block a web view wrapper.

**5. Criteria and pass test**
- Every check above has an answer. A clean platform list is the pass; a blocked place is a finding with a named fix issue.
- Platform check at 375 and 1280 is part of the list.

**Pass test:** the report is returned and `git status` is clean. **Result:** Report returned (recorded Dec 15, 2026). OpenCode Go, Claude Haiku 5.5, read a `git archive` export of `main` `43f014b95e0b3775b8323d5e5cab0ef7b6997571`. Verdict: no blocking findings; all nine checks answered; four non-blocking findings. The report's `git status` was not given to the record run. CONFIRMED that this is what was reported (owner's task for S5-08.2).

*Passed, as reported; not re-checked by the record run.*
- Check 1: the key is server-only.
- Check 2: one model, SDK retry off, 180-second timeout, no client retry. Finding D is a label fault under this check.
- Check 4: limits are under the advisory lock; `not_sent` does not count and unsure cases count.
- Check 5: owner scoping across create, edit, download and workspace.
- Check 6: AI output appears only in the sandboxed frame.
- Check 9, platform: no blocked place; the 13 browser-dependent places each carry a named native alternative; no web storage and no client-side provider call. The record run's own search of `src/web` and `src/core` also found no web storage or provider name. The list is below. **Gap:** no separate 375 or 1280 result was given.

*Platform list (check 9), from the review report. Each file and line was checked against the clone at `43f014b9`.*
1. `src/web/components/PieceFrame.tsx`, lines 41 and 42: iframe with `srcDoc` and `sandbox`. Native shell: a webview with scripts only, no shared origin, no app bridge (WKWebView, Android WebView, desktop webview).
2. `src/web/components/PieceFrame.tsx`, lines 18, 25 and 26: window message listener with an `event.source` check. Native shell: the webview message handler in place of `postMessage`.
3. `src/core/pieceDocument.ts`, lines 24 and 27: `window.parent.postMessage` inside the piece document the app emits. Native shell: the same webview message channel; the piece format stays HTML and JS.
4. `src/web/features/editor/EditorPreview.tsx`, lines 14 to 17 and 22: the same listener and iframe sandbox as places 1 and 2. Native shell: the same answer.
5. `src/web/features/editor/EditorPage.tsx`, lines 117, 118, 184 and 192: `window.confirm` and the `beforeunload` guard (the editor screen; not authored by slice 5, named by the review). Native shell: a native dialog and an app lifecycle hook.
6. `src/web/features/download/DownloadButton.tsx`, lines 15, 20 and 23: `URL.createObjectURL`, an anchor click and a timed revoke. Native shell: a native save or share sheet fed with the fetched bytes.
7. `src/web/features/embed/EmbedCode.tsx`, line 7: `window.location.origin`. Native shell: a configured public origin.
8. `src/web/features/embed/EmbedCode.tsx`, lines 12 and 15: `navigator.clipboard`, with a select fallback. Native shell: the platform clipboard.
9. `src/web/features/embed/EmbedCode.tsx`, line 8: the snippet itself is browser iframe HTML for third-party sites. Browser-only by purpose; a native shell copies it as text.
10. Clerk browser SDK (`useAuth`, `getToken`): `src/web/features/create/CreatePage.tsx` (lines 31, 57 and 80), `src/web/features/download/DownloadButton.tsx` (lines 5 and 13) and `src/web/features/download/OwnerDownload.tsx` (lines 6 and 13). Native shell: the Clerk native SDK, or any shell that sends the same bearer token; the server reads the `Authorization` header.
11. Relative `/api` addresses: `src/web/features/create/createApi.ts` (line 13), `src/web/features/editor/editorApi.ts` (lines 16, 29 and 40), `src/web/features/download/downloadApi.ts` (lines 2 and 9) and `src/web/api.ts` (lines 31, 37 and 45). Native shell: a configurable API base address.
12. `src/server/routes.ts`, line 34: the `Content-Security-Policy` sandbox header on the render route. Native shell: the webview enforces the sandbox itself; the header is not used there.
13. `src/web/features/embed/EmbedPage.tsx`, line 41: a `target="_blank"` link. Native shell: the system browser.

The review's two negative results: no `localStorage`, `sessionStorage`, IndexedDB or cookie use in slice 5 code, and no client-side provider call (all AI calls go through the server).

*Ruled:* the owner ruled on Dec 15, 2026 that finding B is fixed before the deploy, as S5-14, GitHub issue 70.

*Findings, each checked against the code at `43f014b9`. Line numbers are the clone's.*
- **A (check 3, non-blocking): an edit can save and still answer 500.** `src/server/features/ai/routes.ts`: the save is at line 151, the `done` finish at line 161; if that call throws, the catch (lines 163 to 170) tries to mark the run `failed` and answers 500 although the piece changed. CONFIRMED by reading. **Correction to the failure case:** an immediate retry from the same screen does not make a second version. The screen keeps the old version id after an error (`src/web/features/editor/EditorPage.tsx`, lines 154 to 159), so the retry answers 409 `stale` (route line 120). A second version needs a reload and the same request again. The create path has the same shape (lines 81 to 98): there the piece is saved, the answer is 500, and a retry makes a second piece; this is the record run's reading, not a review finding. Fix shape from the review: mark the run done before the response, and make the catch not report failure once the save has succeeded.
- **B (check 7, non-blocking): a repeated append is refused.** `src/core/aiEdit.ts`, lines 14 to 24: identical pairs are grouped, and an empty-`find` group of more than one returns a refusal, so the whole edit fails (422 `ai_no_change`) and the run is spent. `docs/ARCHITECTURE.md`, "The smallest-change rule", item 2, and S5-13 say identical pairs count as one. CONFIRMED by reading; no test sends an append twice. Fix shape: identical empty-`find` pairs append once.
- **C (check 8, non-blocking): a missing model script answers 500.** `src/server/features/download/routes.ts`, line 42: the `readFile` of the model-viewer script falls to the outer catch (line 48), while an unreadable media file answers 503 `storage_unavailable` (lines 33 and 39). CONFIRMED by reading. Fix shape: wrap that read and answer 503.
- **D (check 2, non-blocking, label only): a provider fault reads as a refusal.** `src/server/ai/providers/mistral.ts`, line 34, maps finish `error` to `refusal`, which `src/server/ai/generate.ts`, line 42, answers as `ai_refused`, so the artist is told the request was refused. CONFIRMED by reading. Line 33 maps only `length` to the length answer, not `model_length`; that the provider sends `model_length` is LIKELY, because the SDK values were not verified.

*Limits of the review.* It read an export without `node_modules`, so the Mistral SDK's error names and finish-reason values are unverified. The timeout answer depends on the SDK error name matching `/timeout/i` (`src/server/ai/generate.ts`, line 17); a name that does not match answers `ai_unavailable`, and nothing is saved either way.

### Prompt S5-08.2: continuation: review record

- **Kind:** documentation
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `docs/slice-5-review`

**1. Deliverables**
The findings and the platform list recorded here, and one named fix issue (slice-local key from S5-10) for each blocking finding or blocked place.
- **Documentation, in the same commit:** this entry and S5-08.1's result. The issue status stays **Open**.

**2. Functionalities**
The owner can see what stands between slice 5 and deploy.

**3. Data structures and algorithms**
None.

**4. Testing**
Each finding is checked against the code before it is recorded. `git diff --check` clean.

**5. Criteria and pass test**
- Only `docs/ISSUES.md` changes.

**Pass test:** pushed on `docs/slice-5-review` and verified with `git ls-remote`. **Result:** Recorded Dec 15, 2026, Claude Code, Claude Sonnet 5.5, in a fresh clone at `43f014b9`; not merged. The four findings were checked against the code and are in S5-08.1's result, with one correction to finding A. No fix issue is created: there is no blocking finding and no blocked place. Whether finding B is fixed before the deploy was an owner ruling outside this record; the owner then ruled it is (Dec 15, 2026), and it is S5-14. `git diff --check` clean; only `docs/ISSUES.md` changes. No tests were run (documents only). S5-08 stays **Open** until S5-08.3.

### Prompt S5-08.3: merge of `docs/slice-5-review`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `docs/slice-5-review`

**1. Deliverables**
First commit: the verified merge of `docs/slice-5-review` into `main`, after owner sign-off. **Second commit:** flip S5-08 to **Closed** and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only `docs/ISSUES.md`; on the merged result `npm test` and `npm run check` pass (not run for a documents-only diff); the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S5-08 reads Closed. **Result:** Closed. Merge commit `28d3c329b3bdba105a7a60eb51ce017a8dd7992e` merged `origin/docs/slice-5-review` into `main`; `git diff --check` was clean and the merge diff contained only `docs/ISSUES.md` (110 additions, 5 deletions). No tests were run because the diff was documents only. The merge push verified at `28d3c329b3bdba105a7a60eb51ce017a8dd7992e`; the close-out push and final status readback are verified on main.

---

## S5-09: Replit deploy and deployed walk

- **Depends on:** S5-08, with blocking findings settled; S5-14 merged (owner ruling, Dec 15, 2026)
- **Creates:** none
- **Changes:** `docs/ARCHITECTURE.md` (run, deploy, keys and slice 5 grades), `docs/ISSUES.md`
- **GitHub number:** 65
- **Status:** Closed
- **Serves:** all four profiles
- **What changes for existing users and pieces:** Slice 5 reaches the live site.
- **Must not break:** every live piece, account and address; production data.
- **Platform goal (desktop and mobile):** no change to the API or piece format; the live walk is at phone and desktop width.
- **Acceptance criteria and pass test:** in Prompt S5-09.1, part 5.

### Prompt S5-09.1: deploy and deployed walk

- **Kind:** deploy
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/replit-deploy-slice5`

**1. Deliverables**
- The deploy record.
*Owner steps first:* add `MISTRAL_API_KEY` as a Replit secret; check that the spend limit set at S5-06 is still in place in the Mistral console, and record that check in this entry; leave `AI_STUB` unset.
*Steps*
1. Sync the workspace, run `npm run db:setup` so the publish-time migration diff is empty. **Never approve a publish-time migration that drops data.** Production may show the additive `ai_runs` table; read and classify the whole diff first. If ledger and schema disagree, check read-only and report before any write.
2. Publish; run the signed-out smoke.
3. Walk on `augmentrart.com` with the owner: create from a prompt, edit one part, undo, publish, view signed out on a phone and a desktop, unpublish.
4. Record the duration of each run, the token counts, and that no key text appears in the served web files.
5. Check a piece download (the file opens and runs on its own, media inside) and a piece embed (the embed page plays on another origin) with the rest of the slice.
**Stop line:** stop on a failed publish, a migration that drops data, or a failed walk step; report and do not repair by guesswork.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**. Amend `docs/ARCHITECTURE.md` or `docs/DESIGN.md` where the built result differs from what they state.

**2. Functionalities**
Signed-in artists on the live site can make a piece from a prompt and change it.

**3. Data structures and algorithms**
Production gains the `ai_runs` table. No other structure.

**4. Testing**
The deployed smoke counts and each walk step. This is the only proof of the live AI path and of the hosted sign-in in front of it (the deployed-walk proof for this issue).

**5. Criteria and pass test**
- Each walk step is recorded with its result.
- A real run completes on the live site; if a connection is cut before the answer, that is recorded and the follow-up start-then-poll issue is named.
- Platform check at 375 and 1280: the walk is done with taps or clicks and typing only.

**Pass test:** the publish succeeds with no dropped data and every walk step passes. **Result:** Open.

**S5-09.1 deploy record (Dec 16, 2026; record branch from `d200b0e`)**

- **Owner checks:** owner-confirmed `MISTRAL_API_KEY` is set as a Replit secret; the Mistral spend limit set at S5-06 still stands; `AI_STUB` is unset. No key value or spend-limit amount is recorded.
- **Sync and revision evidence:** Replit Git showed branch `main` with no incoming or outgoing changes after sync. In the workspace `docs/ISSUES.md`, S5-14 read GitHub number 70 and Status Closed. Per the approved evidence form, this verified the workspace at `e70ea91a1e9b28a019e300e7767bb5f8157d5e95`. The workspace editor contained `src/server/db/migrations/0010_ai_runs.sql`, first line `CREATE TABLE IF NOT EXISTS ai_runs (`.
- **Fresh record clone and later main tip:** `/private/tmp/augmentrart-s5-09-record` was a fresh clone with origin `https://github.com/cfornesa/augmentrart-app.git`. `git ls-remote origin refs/heads/main` verified `d200b0e45293bf65f76018380201ae02c42e3672`, which descends from `e70ea91a`. The full history shows `673f44b` (“Published your App”) between `e70ea91a` and `d200b0e`. `673f44b` added the `.replit` object-storage bucket block. `d200b0e` (“Update replit configuration”, authored by Replit Agent) has direct parent `673f44b` and changes exactly one line in `.replit`: `modules = ["nodejs-22", "web"]` became `modules = ["nodejs-22", "web", "postgresql-16"]` (one insertion and one deletion). The record branch `feat/replit-deploy-slice5` is based on `d200b0e`.
- **Setup and publish:** `npm run db:setup` completed after sync. The production ledger reads `0001` through `0010`; `0010_ai_runs.sql` was the only pending migration. The publish succeeded and Replit showed the app Live; its UI said “published 2 minutes ago” at verification, but did not expose an exact timestamp. The migration was additive only: table `ai_runs`, its primary key, artist foreign key, `kind` and `status` checks, and indexes `ai_runs_artist_started_idx` and `ai_runs_status_started_idx`; no data was dropped.
- **Signed-out smoke:** home `/` passed; gallery `/` passed; published piece `/piece/blue-hour-choir` passed; embed `/embed/blue-hour-choir` passed. The home and gallery are both served from `/`.
- **Owner walk, desktop first:** created **Blue Hour Garden** from a plain-language prompt; passed. Edited the pond's HTML to add a moon reflection; passed and saved as version 2. Undo returned the piece to its created state; passed. Published without a description; passed. Signed-out gallery and piece page showed the published piece at desktop width; passed.
- **Run metrics limit:** the UI showed no duration or token counts. A read-only `ai_runs` query in the Replit Shell used `psql "$DATABASE_URL"` and returned no rows. The database targeted by that shell connection is unknown (workspace development or production); therefore neither run's duration nor token counts are recorded. No connection cut occurred, so no start-then-poll follow-up is indicated.
- **Phone, download, and embed:** at 375 px, the signed-out gallery and piece page loaded and showed Blue Hour Garden; both passed. The gallery screenshot showed a horizontal scrollbar, recorded as a finding and not fixed here. Downloaded `blue-hour-garden.html` from the workspace and opened it from disk; the self-contained garden rendered. This piece used no external media. The live embed rendered the garden and its minimal footer while published. A separate external-origin iframe test was not run because the browser blocked the test-page URL; local-origin framing remains proven by S5-12.1. After unpublish, a fresh embed load returned “We could not find that.”
- **Served-file key check:** scanned the live public HTML and its three referenced JavaScript/CSS assets; HTTP 200. Neither the `MISTRAL_API_KEY` name nor the configured key value was present. The key value was compared in-process and never printed.

**Result:** deploy succeeded and the functional walk steps above passed, with the metrics limitation, mobile gallery scrollbar, and unavailable live external-origin iframe test recorded. No follow-up was attempted by guesswork. S5-09 remains **Open**; its status changes only in S5-09.2.

### Prompt S5-09.2: merge of `feat/replit-deploy-slice5`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/replit-deploy-slice5`

**1. Deliverables**
First commit: the verified merge of `feat/replit-deploy-slice5` into `main`, after owner sign-off. **Second commit:** flip S5-09 to **Closed** and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only `docs/ARCHITECTURE.md` and `docs/ISSUES.md`; on the merged result `npm test` and `npm run check` pass (not run for a documents-only diff); the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S5-09 reads Closed. **Result:** Closed. Merge commit `5a475e6423a6dd0768ca4930901e163abba8f10d`; merge diff files exactly `docs/ARCHITECTURE.md` and `docs/ISSUES.md` (+24/−4); `git diff --check` passed. No tests were run, as recorded for this documents-only diff. First push verified by `git ls-remote`: `main` at `5a475e6423a6dd0768ca4930901e163abba8f10d`. Close-out commit and its push verification recorded below.

---

## S5-10: Timeout answer fix

- **Depends on:** S5-02. Built before S5-04, which changes the same routes file.
- **Creates:** none
- **Changes:** `src/server/features/ai/routes.ts`, `tests/aiRoutes.test.ts`, `docs/ISSUES.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md`
- **GitHub number:** 66
- **Status:** Closed (Dec 14, 2026; merge `d7d39681f37ec257e3745a58d458334a2ff3edda`)
- **Serves:** Tinkerer and Aspiring Creator (the artists who create pieces)
- **What changes for existing users and pieces:** A timed-out run now shows the timeout sentence. Nothing else changes.
- **Must not break:** every other error answer on the creation route.
- **Platform goal (desktop and mobile):** no change to the API shape beyond the corrected error code, and no change to the piece format.
- **The fault:** the run ledger stores a timeout as `ai_timeout` (S5-01, S5-02), but the creation route answers it as a provider failure, 502 `ai_unavailable`, so the design's "That took too long" sentence never appears. Found in the S5-03 walk, Dec 14, 2026, and left there because S5-03 changed screens only. CONFIRMED.
- **Correction to the S5-02 record:** its statement that answering `ai_unavailable` "follows the error table" was wrong. The table names 504 `ai_timeout`. The S5-02 text stays as the historic record. CONFIRMED (owner ruling, Dec 14, 2026).
- **Acceptance criteria and pass test:** in Prompt S5-10.1, part 5.

### Prompt S5-10.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT-6
- **Mode:** Medium
- **Branch:** `feat/ai-timeout-fix`

**1. Deliverables**
- In `src/server/features/ai/routes.ts`, a run that ends with the timeout code answers 504 `{ "error": "ai_timeout" }`.
- The matching case in `tests/aiRoutes.test.ts`.
- If present, remove the two "as built" timeout notes from S5-03: the "As built (S5-02)" line under the error table in `docs/ARCHITECTURE.md`, and the parenthetical in the "Took too long" row of `docs/DESIGN.md`.
**Stop line:** stop if the fix needs a schema change or a change outside the error mapping in that one routes file. The stop line governs code; the test and document changes named above are part of this prompt.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction. The issue status stays **Open**.

**2. Functionalities**
On the creation screen, a timed-out run shows "That took too long, so nothing was saved. Try something simpler."

**3. Data structures and algorithms**
The ledger code `ai_timeout` maps to the response `ai_timeout` with status 504, as in "Error shapes". Every other error mapping stays as it is. No schema change.

**4. Testing**
In `tests/aiRoutes.test.ts`, the timeout case expects 504 `ai_timeout` instead of 502 `ai_unavailable`; its ledger status and every other case stay as they are. `npm test` and `npm run check`.

**5. Criteria and pass test**
- A timeout answers 504 `ai_timeout` and saves nothing.
- Every other error answer on the creation route is unchanged.
- Platform check at 375 and 1280: nothing under `src/web/` changes, so neither width gains a browser-only step; the diff file list is the proof.

**Pass test:** `npm test` and `npm run check` pass with the case above. **Result:** Open.

**Build result (Dec 14, 2026):** Added the `ai_timeout` response mapping as 504 and flipped only the timeout expectation; its ledger status remains `not_sent`. Removed the two S5-03 timeout notes. `npm ci` passed; with `DATABASE_URL=postgresql://127.0.0.1:5432/augmentrart_s5_10`, `npm test` passed 100/100 (0 failed, 0 skipped), including the PostgreSQL store tests; `npm run check` passed. `git diff --check` passed. No schema or web files changed. Framing correction: the supplied routing header names GPT Luna 6.1, while this run's runtime model is GPT-6.

### Prompt S5-10.2: merge of `feat/ai-timeout-fix`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/ai-timeout-fix`

**1. Deliverables**
First commit: the verified merge of `feat/ai-timeout-fix` into `main`, after owner sign-off. **Second commit:** flip S5-10 to **Closed** and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; on the merged result `npm test` and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S5-10 reads Closed. **Result:** Closed Dec 14, 2026. Merge commit `d7d39681f37ec257e3745a58d458334a2ff3edda`; exact merge diff: `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, `docs/ISSUES.md`, `src/server/features/ai/routes.ts`, and `tests/aiRoutes.test.ts` (+7/−6). On the merged tree, `npm test` passed 100/100 (0 failed, 0 skipped), including the 504 `ai_timeout` case, and `npm run check` passed. S5-10 was Open with GitHub number 66 before close-out; the two S5-03 timeout notes were removed, and no `src/web/` file changed. First push verified by `git ls-remote`: `main` at merge commit `d7d39681f37ec257e3745a58d458334a2ff3edda`. Framing correction: none.

---

## S5-11: Piece download

- **Depends on:** S5-07. Built before S5-08, so the review and the deployed walk cover it.
- **Creates** (inferred): `src/server/features/download/routes.ts`, `src/web/features/download/`, `tests/downloadRoutes.test.ts`
- **Changes** (inferred): `src/server/app.ts`, `src/server/index.ts`, a read in `src/server/db/`, `src/web/App.tsx`, `src/web/features/workspace/WorkspacePage.tsx`, `src/web/screens/PiecePage.tsx`, `src/web/styles.css`, `docs/ISSUES.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md`
- **GitHub number:** 67
- **Status:** Closed
- **Serves:** Aspiring Creator and Independent Interactive Artist (the export step of the core loop)
- **What changes for existing users and pieces:** An owner can download their own piece as one HTML file. No piece changes.
- **Must not break:** piece serving, the files route and visibility. A download is the owner's own action on their own piece; no new public surface.
- **Platform goal (desktop and mobile):** the downloaded file is the standalone form of the piece; the piece format does not change. Saving a file from inside a web view may need the later wrapper's help. LIKELY.
- **Media ruling:** the downloaded file carries the owner's referenced uploads and the 3D element's script inside it. CONFIRMED (owner ruling, Dec 14, 2026).
- **Acceptance criteria and pass test:** in Prompt S5-11.1, part 5.

### Prompt S5-11.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/piece-download`

**1. Deliverables**
- A signed-in, owner-only download of one piece as one self-contained HTML file, offered on the workspace card and, to the signed-in owner only, on the piece page (`/piece/:slug`).
- Uploaded pictures and models the piece uses, and the 3D element's script, are put inside the file.
- **Files** (all inferred from the record, not ruled): a plain function in `src/core/` that replaces the addresses in the code, `src/server/features/download/routes.ts` (new), its mount and sign-in path pattern in `src/server/app.ts` and `src/server/index.ts`, an owner read in `src/server/db/`, `src/web/features/download/` (new: button and api file), passed into `src/web/features/workspace/WorkspacePage.tsx` and `src/web/screens/PiecePage.tsx` through `src/web/App.tsx` because features never import each other, `src/web/styles.css`, `tests/downloadRoutes.test.ts` (new).
- **Stop line:** stop and report if the work needs a schema change, a new public route, or a change to the files route or the piece format, or if a model or picture put inside the file does not show when the file is opened from disk.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction, and amend `docs/ARCHITECTURE.md` and `docs/DESIGN.md` where the build changes what they state. The issue status stays **Open**.

**2. Functionalities**
The owner presses Download on their own piece and gets an HTML file that opens and runs by itself. A draft or archived piece downloads from the workspace the same way.

**3. Data structures and algorithms**
The route takes the piece's current saved version and builds the page with `buildPieceDocument` (`src/core/pieceDocument.ts`), the same function the frame and the render route use, then answers it as an `.html` attachment. A piece that does not exist, belongs to someone else or is deleted answers 404 `{ "error": "not_found" }`; no session answers 401. In the downloaded copy only, each `/files/<id>` that is one of the owner's live files becomes a `data:` address holding that file's bytes, read from the existing file storage, and the `/vendor/model-viewer.min.js` script tag becomes the script itself. An address that is deleted or not the owner's is left as written and shows the usual gap. The saved piece does not change. No schema change. That a model loads from a `data:` address in a file opened from disk is not yet proven. ASSUMPTION.

**4. Testing**
`tests/downloadRoutes.test.ts`: the owner gets an attachment holding the piece's three code fields, for draft, published and archived; signed out gets 401; another artist and a deleted piece get 404; a piece with a picture and a model downloads with both and the script inside, and another artist's file address is not filled in. `npm test` with a disposable `DATABASE_URL`, and `npm run check`. A local walk opens a downloaded file from disk, with the network off for a piece that uses no template library, and checks that the piece, its picture and its model show.

**5. Criteria and pass test**
- Serves Aspiring Creator and Independent Interactive Artist: the file of their own piece opens and runs outside AugmentrART.
- The owner's uploaded pictures and models are inside the file and show without AugmentrART.
- Nobody else can download it. Piece serving, the files route and visibility behave as before.
- The button is checked by screenshot at 375 and 1280 pixels.
- It touches sign-in, so the S5-09 deployed walk proves it on the live site.
- A piece made from a library template still loads its library from an outside address, so its file needs the network. This is a stated limit; the media ruling does not cover libraries. CONFIRMED (read in `src/core/templates/`: the libraries load from `cdn.jsdelivr.net`).
- **Owner ruling, media:** put the owner's own referenced files and the 3D element's script inside the file. The record did not settle this before the ruling: piece code holds uploads as app-relative `/files/<id>` addresses, and a model also loads `/vendor/model-viewer.min.js`, neither of which works in a file opened from disk. CONFIRMED (owner ruling, Dec 14, 2026).

**Pass test:** `npm test` and `npm run check` pass with the cases above, and a downloaded file runs from disk. **Result:** Built on `feat/piece-download`, not merged. S5-11 stays Open.

**Build record (Dec 15, 2026).** Claude Code, Claude Sonnet 5.5, Regular mode, Medium, on a fresh clone at `3158b10a`, by the owner's ruling for this run: the Codex session for this build could write to no clone location. The merge stays with Codex.

*GitHub numbers.* This entry and S5-12 read "none yet" until this commit: GitHub issues 67 (S5-11) and 68 (S5-12) had been created by Muse on Dec 14, 2026 and re-read on Dec 15, but the numbers were never written here. CONFIRMED (owner's task for this run; GitHub itself was not read in it).

*Built.*
- `src/core/pieceDownload.ts`: the swap, a plain function. It fills only the files it is given, and only app-relative `/files/<id>` addresses, so `https://elsewhere/files/<id>` stays as written.
- `src/server/features/download/routes.ts`: `GET /api/download/pieces/:slug`, mounted in `src/server/app.ts`, with `download` added to the sign-in path pattern. It answers `<slug>.html` as an attachment, `Cache-Control: private, no-store`.
- `src/web/features/download/`: the button, its owner-only wrapper for the piece page, and the two requests; wired in `src/web/App.tsx` into the workspace row and `/piece/:slug`. Styles in `src/web/styles.css`.
- `tests/downloadRoutes.test.ts`, 3 tests. The route test uses the real Postgres stores and disk storage: draft, published and archived; signed out 401; another artist, a deleted piece and an unknown slug 404; picture, model and script inside; another artist's file and a deleted file left as written, their bytes absent.

*Commands.* `npm ci`; `createdb -h 127.0.0.1 augmentrart_s5_11_cc`; with `DATABASE_URL` set inline: `npm test` (114 passed, 0 failed, 0 skipped; 111 before) and `npm run check` (passed).

*From disk.* Passed, in headless Chromium only. Files produced by the real route (test database, stand-in sign-in) were opened as `file://` with the network off, one with a GLB model and one with a glTF JSON model: the code ran, the picture showed, the model loaded and drew, with no outside request and no page error. So a model given as a `data:` address loads in a file opened from disk in Chromium. CONFIRMED for Chromium. Safari and Firefox are not checked (their Playwright builds are not installed). ASSUMPTION.

*Screenshots.* At 375 and 1280, with the real `App.tsx` and pages but a stand-in for Clerk and made-up API answers: **Download** on all three workspace rows and, for the owner only, on the piece page; the press saves `<slug>.html`; the failure words show; no sideways overflow. **Not done: a walk with a real sign-in.** The run's permission check refused reading the test keys from the main checkout. The S5-09 deployed walk proves sign-in on the live site.

*Framing corrections.*
1. No new database read and no change to `src/server/index.ts`: the route uses the editor store's owner read and the file store's live-file list.
2. As on every signed-in route, a deleted account answers 410, a signed-in person with no artist page 404 `no_artist`, and sign-in not configured 503.
3. A file the piece uses that is live but cannot be read from storage answers 503 `storage_unavailable`, not a file with a gap.
4. An address the piece's script builds at run time cannot be filled. A compressed model may still fetch its decoder from the network.

### Prompt S5-11.2: merge of `feat/piece-download`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/piece-download`

**1. Deliverables**
First commit: the verified merge of `feat/piece-download` into `main`, after owner sign-off. **Second commit:** flip S5-11 to **Closed** and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; on the merged result `npm test` and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S5-11 reads Closed. **Result:** Closed. Merge commit `92661148c71a290e6982a9904b52fefaa516c62a`; `npm test` passed (114/114, 0 failed) and `npm run check` passed on the merged tree. First push remote main tip: `92661148c71a290e6982a9904b52fefaa516c62a`; after this close-out push, the verified tip is recorded below.

---

## S5-12: Piece embed

- **Depends on:** S5-07. Built before S5-08, so the review and the deployed walk cover it.
- **Creates** (inferred): `src/web/features/embed/`, `tests/e2e/embed.spec.ts`
- **Changes** (inferred): `src/web/App.tsx`, `src/web/screens/PiecePage.tsx`, `src/web/styles.css`, `playwright.config.ts`, `docs/ISSUES.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md`
- **GitHub number:** 68
- **Status:** Closed
- **Serves:** Curious Visitor (the audience the embed reaches) and Aspiring Creator (the artist who shares)
- **What changes for existing users and pieces:** A published piece gains a bare embed page, and its owner gains a code block to copy on the public piece page. No piece changes.
- **Must not break:** the piece sandbox rules, today's public rule, and the public piece page.
- **Platform goal (desktop and mobile):** the embed page is a plain web page any site can frame; no new piece format.
- **Visibility:** only a piece that today's public rule serves (status Published, not deleted, artist not deleted) has an embed page. Draft and archived pieces gain none. If Community and Private visibility levels are added later, only the Public level embeds; those levels are not in the record yet and this issue does not build them. CONFIRMED (owner ruling, Dec 14, 2026).
- **Acceptance criteria and pass test:** in Prompt S5-12.1, part 5.

### Prompt S5-12.1: build

- **Kind:** build
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** Medium (a new public visual surface)
- **Branch:** `feat/piece-embed`

**1. Deliverables**
- A bare embed page that plays one public piece alone, with the piece title, the artist name and a link back to the piece on AugmentrART.
- An embed code block on the public piece page that the signed-in owner can copy.
- **Files** (all inferred from the record, not ruled): `src/web/features/embed/` (new: the page, the code block and its owner check), `src/web/App.tsx` (the `/embed/:slug` route, without the site's corner links), `src/web/screens/PiecePage.tsx` (the block, passed in through `App.tsx`), `src/web/styles.css`, `tests/e2e/embed.spec.ts` (new), `playwright.config.ts`.
- **Stop line:** stop and report if the work needs a new public data route, a schema change, a change to the piece document or the frame's sandbox attribute, or a change to the public rule.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction, and amend `docs/ARCHITECTURE.md` and `docs/DESIGN.md` where the build changes what they state. The issue status stays **Open**.

**2. Functionalities**
An artist copies the code from their piece page into their own site. Visitors there see the piece play, its title and artist, and a link to it on AugmentrART.

**3. Data structures and algorithms**
The embed page reads the existing public `GET /api/pieces/:slug`, so today's public rule decides what it can show, and plays the piece in the existing `PieceFrame`, with `sandbox="allow-scripts"` only. A piece that rule does not serve shows "We could not find that." and no piece. The code block is one `<iframe>` whose address is the piece's `/embed/:slug` page on the site's own origin. The owner check reuses an existing owner-only read, such as `GET /api/editor/pieces/:slug`. No server, schema or format change. The app sets no header that forbids framing (CONFIRMED, `src/server/app.ts`); the host's own headers are not checked. ASSUMPTION.

**4. Testing**
`tests/e2e/embed.spec.ts`: a signed-out visit to a published piece's embed page shows the piece, title, artist and link; a draft or unknown piece shows the not-found words and no frame. A local walk frames the embed page from a page on another origin. `npm test` and `npm run check`.

**5. Criteria and pass test**
- Serves Curious Visitor: the piece plays on another site, signed out, with its title, artist and a way back.
- Serves Aspiring Creator: the owner copies the code without writing any.
- Unpublishing removes the piece from the embed page on the next load.
- The piece sandbox rules, today's public rule and the public piece page are unchanged.
- A live walk with screenshots at 375 and 1280 pixels.
- The owner-only block touches sign-in, so the S5-09 deployed walk proves it and the embed page on the live site.

**Pass test:** the spec, `npm test` and `npm run check` pass, and the framed page plays the piece from another origin. **Result:** Built on `feat/piece-embed`, not merged. S5-12 stays Open.

**Build record (Dec 15, 2026).** Claude Code, Claude Sonnet 5.5, Regular mode, Medium, on a fresh clone at `38856bac`, in `/private/tmp/augmentrart-s5-12-2`: the named folder `/private/tmp/augmentrart-s5-12` already held a clone, so the owner ruled the second folder.

*Built.*
- `src/web/features/embed/EmbedPage.tsx`: `/embed/:slug`, the piece in the existing `PieceFrame` over one caption bar with the title, the artist name and **View on AugmentrART** (opens the piece page in a new tab). Loading, not-found and load-failure words in the same bare page.
- `src/web/features/embed/EmbedCode.tsx`: the code block (one `<iframe>`, full width, 480 high) with **Copy code**.
- `src/web/App.tsx`: the route, no corner links on `/embed/:slug`, and the block beside **Download** for the owner. Styles in `src/web/styles.css`.
- `tests/e2e/embed.spec.ts`, 5 tests in each of the phone and desktop projects, added to `playwright.config.ts`: signed-out published piece; draft and unknown; a failed piece; framed from a page on another origin; owner only, copy, and unpublish.

*Commands.* `npm ci`; `createdb -h 127.0.0.1 augmentrart_s5_12`; with `DATABASE_URL` set inline: `npm test` (114 passed, 0 failed, 0 skipped; 114 before) and `npm run check` (passed); `npx playwright test` with `E2E_PORT=3112` and `FILE_STORE_DIR` set (72 passed, 0 failed, 2 skipped: the profile photo test, which needs a Clerk profile image). The first full run, without `FILE_STORE_DIR` in the shell, failed `uploads.spec.ts` at both widths for that reason alone.

*Walk.* At 375 and 1280, real sign-in through the automated test user, screenshots read: the embed page has no header, navigation or footer and no sideways or downward overflow; the framed page plays from another origin (`127.0.0.1` framing `localhost`); the owner sees the block on their piece page, and a signed-out visitor and a signed-in non-owner do not. A real outside site over HTTPS and browsers other than Chromium are not checked. ASSUMPTION. The S5-09 deployed walk proves sign-in and the host's headers on the live site.

*Framing corrections.*
1. No second owner check: the block sits inside the S5-11 owner gate (`OwnerDownload`, the existing owner-only editor read), composed in `App.tsx`. One request serves **Download** and the block.
2. `src/web/screens/PiecePage.tsx` did not change: its owner slot already took the block.
3. A piece that fails inside the embed hides the frame's **Back to the universe** link, which would load the gallery inside the other site. **Try again** and the caption link remain. `PieceFrame` did not change.

### Prompt S5-12.2: merge of `feat/piece-embed`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/piece-embed`

**1. Deliverables**
First commit: the verified merge of `feat/piece-embed` into `main`, after owner sign-off. **Second commit:** flip S5-12 to **Closed** and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; on the merged result `npm test` and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S5-12 reads Closed. **Result:** Closed Dec 15, 2026. Merge commit `291490f71455e38318e6844b433058c18a4008ff`; `npm test` passed (114/114, 0 skipped), `npm run check` passed. Merge diff: the nine files listed in the Step 0 record, +260/−8. First push remote tip: `291490f71455e38318e6844b433058c18a4008ff`; close-out push remote tip recorded after commit below.

---

## S5-13: Edit matching fix

- **Depends on:** S5-06 merged. Built before S5-07.
- **Creates:** no files
- **Changes:** `src/core/aiEdit.ts`, `tests/aiEdit.test.ts`, `docs/ISSUES.md`, `docs/ARCHITECTURE.md` (the edit rule and the `ai_no_change` row)
- **GitHub number:** 69
- **Status:** Closed
- **Serves:** Tinkerer, Aspiring Creator
- **What changes for existing users and pieces:** Some edits that were refused now save. No piece changes on its own.
- **Must not break:** an edit saves whole or not at all; a `find` that could mean more than one place is refused; the target field rule; the limits.
- **Platform goal (desktop and mobile):** no change; a plain core function.
- **Why:** in S5-06, 6 of 7 real edit runs saved nothing and each still used a daily run. Rewording the instructions did not fix it. The captured replies showed the same change sent twice for a repeated line, wrong indentation, and an unneeded second edit.
- **Acceptance criteria and pass test:** in Prompt S5-13.1, part 5.

### Prompt S5-13.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/ai-edit-matching`

**1. Deliverables**
- The two matching rules in part 3, in `src/core/aiEdit.ts`, with tests.
- **Files:** `src/core/aiEdit.ts`, `tests/aiEdit.test.ts`, `src/core/aiInstructions.ts`, `docs/ISSUES.md`, `docs/ARCHITECTURE.md`.
- **Stop line:** stop and report if the work needs a change to the answer schema, the instructions, the server route, a screen, a limit or the model. Stop after 5 real runs.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction, and amend `docs/ARCHITECTURE.md` where it states the edit rule. The issue status stays **Open**.

**2. Functionalities**
An artist asks for a change to something that appears in more than one place, or the model copies a line with the wrong indentation, and the change saves instead of being refused.

**3. Data structures and algorithms**
No structure added. `applyAiEdit` keeps its signature and its all-or-nothing result.
- **Repeated change.** Identical `field`, `find` and `replace` pairs count as one pair. A pair applies to every place its find text appears. A pair that matches nowhere refuses the edit.
- **Indentation.** Only when `find` has no exact match: compare whole lines, ignoring leading and trailing whitespace. The pair applies to every matching line. The matched lines are replaced by `replace` as sent. A part of a line never matches this way.
- Named risk, accepted unless the owner rules otherwise: `replace` as sent can change indentation, which matters only where whitespace is content, such as `<pre>` text or a multi-line template string. ASSUMPTION.

**4. Testing**
`tests/aiEdit.test.ts` covers repeated exact text changed at every place with both one pair and the pair sent once per place; repeated indentation-tolerant whole-line matches; nowhere-match refusal; atomic failure; unchanged output; and preservation of outside text. `npm test` and `npm run check`, on a fresh disposable database. Then at most 5 real edit runs through the screen on the local app with the owner's key, the spend limit still in place, on parts that repeat and parts that do not; record each request, result, token count and what changed outside the named part.

**5. Criteria and pass test**
- The captured shapes of S5-06 runs 5 to 7 apply. The shape of run 8 stays refused.
- No edit saves in part, and no ambiguous `find` picks a place.
- The real-run record says plainly how many saved. The owner judges whether that is enough; this issue sets no pass rate and changes no model or limit.
- Platform check: no screen changes; one saved edit is looked at at 375 and 1280.

**Pass test:** the tests and `npm run check` pass and the real-run record stands in this entry. **Result:** Open. The Dec 15 owner ruling changes the matching rule: identical `field`, `find` and `replace` pairs count as one; each pair applies to every exact occurrence, or, if none is exact, to every indentation-tolerant whole-line match. A pair matching nowhere refuses the whole edit. The apply step, tests, instruction text and architecture rule implement that ruling. Tests cover one pair and repeated pairs against repeated exact text, repeated loose indentation matches, nowhere-match refusal, atomic failure and unchanged output. The old count-refusal expectation is removed. `npm test` and `npm run check` are run on fresh disposable database `augmentrart_s5_13_rule`; results are recorded below. The earlier build, indentation framing correction, proof records and real-run limitation remain as recorded above. The real-run proof of this rule follows in a Claude Code prompt before the merge.

**Proof part (Dec 15, 2026): real-run record.** Claude Code, Claude Sonnet 5.5, Regular mode, Medium, on a fresh clone at `2314642`. No code changed. The `.env` names `AI_PROVIDER` and `AI_MODEL` are absent; the run stopped, and the owner ruled to use the code defaults, `mistral` and `mistral-small-latest` (the model in every ledger row).

*Commands.* `npm ci`; `createdb augmentrart_s5_13_proof` and `augmentrart_s5_13_proof_gates`; `npm run db:setup`; `npm run build`; `npm start` on port 3917 (3000 was in use). Sign-in ran `tests/e2e/auth.setup.ts` through a throwaway Playwright config, not committed, which also drove the edit screen. Gates on the gates database: `npm test` 111 passed, 0 failed; `npm run check` passed.

*Target.* A Blank template copy, with code typed into the editor and saved (no real run): a canvas with four ripple rings and a moon. `ctx.strokeStyle = 'white';` and `ctx.lineWidth = 2;` each occur twice, inside multi-line function blocks.

| Run | Target | Request | Input | Output | Cost (USD) | Result | Changed |
|---|---|---|---|---|---|---|---|
| 1 | js | all ring lines gold, not white (repeated line) | 540 | 38 | 0.000104 | refused, 422 `ai_no_change` | nothing |
| 2 | js | all ring lines thicker (repeated line) | 537 | 38 | 0.000103 | refused, 422 `ai_no_change` | nothing |
| 3 | js | moon drawing only: bigger, with a soft glow (block) | 547 | 86 | 0.000134 | saved, 201 | moon radius 40 to 60; no glow added; nothing outside the moon |
| 4 | js | ripples loop: each ripple fades as it grows (block) | 545 | 64 | 0.000120 | refused, 422 `ai_no_change` | nothing |
| 5 | css | moon label: bigger text, wider spacing (block) | 545 | 49 | 0.000111 | saved, 201 | font 18px to 24px and `letter-spacing: 2px` on one line; nothing else |

Total: 5 real runs, 2 saved, 2,714 input and 275 output tokens, $0.000572 at the list price recorded in `docs/ARCHITECTURE.md` (not re-checked).

*What the record shows.* Neither repeated-line change saved. The model's replies were not captured, so why runs 1, 2 and 4 were refused is not known. That runs 1 and 2 each sent one edit for the two-place line, which the rule refuses, is LIKELY from their 38 output tokens; ASSUMPTION beyond that. So these runs do not show the repeat rule or the indentation rule applying to a real reply. Run 3 saved only part of what was asked. No pass rate is set; the owner judges.

*Platform check.* The editor after the saved edits was looked at at 1280 and 375; the preview ran and showed the changes. Screenshots are not committed. Sign-in used the `@clerk/testing` path, so hosted sign-in is not proven.

**Follow-up part (Dec 15, 2026): instruction for repeated lines, with captured replies.** Claude Code, Claude Sonnet 5.5, Regular mode, Medium, on a fresh clone at `3c406cee`. It carries its own routing and scope, which part 1's stop line on the instructions does not cover: the task changes the instructions. The clone is `augmentrart-s5-13-followup-2`, by owner ruling, because `augmentrart-s5-13-followup` already existed.

**1. Deliverables**
One sentence in `editSystemInstructions` (`src/core/aiInstructions.ts`) and this record. No code logic changed. No test pins the instruction text, so no test changed.

**2. Functionalities**
An artist's change to a line that appears more than once is meant to save, because the model is now told the rule the matching code applies.

**3. Data structures and algorithms**
None added. The sentence, placed after "Each find must occur only once in its field", reads: "But when a line or text the artist wants changed appears more than once in the piece, send the same find-and-replace pair once for each place it appears."

**4. Testing**
*Commands.* `npm ci`; `createdb augmentrart_s5_13_followup` and `augmentrart_s5_13_followup_gates`; `npm run db:setup`; `npm run build`; the server on port 3917 (3000 was in use). Sign-in ran `tests/e2e/auth.setup.ts` through a throwaway Playwright config, which also drove the edit screen; an uncommitted preload logged the reply text and blocked a sixth provider call. The first walk stalled at sign-in because the build had run without `.env`, so the bundle held no sign-in key; it was stopped before any provider call, then rebuilt and rerun. Provider settings were the code defaults, `mistral` and `mistral-small-latest`.

*Target.* A Blank template copy, with code typed into the editor and saved (no real run): two ring functions sharing `ctx.strokeStyle = 'white';` and `ctx.lineWidth = 2;`, two CSS rules sharing `color: white;` and `font-size: 18px;`, and two identical star spans.

| Run | Target | Request | Sent | Input | Output | Cost (USD) | Result | Changed |
|---|---|---|---|---|---|---|---|---|
| 1 | js | ring lines gold, not white | one pair | 629 | 42 | 0.000120 | refused, 422 `ai_no_change` | nothing |
| 2 | js | ring lines thicker | one pair | 626 | 38 | 0.000117 | refused, 422 `ai_no_change` | nothing |
| 3 | css | white text light blue | one pair | 626 | 37 | 0.000116 | refused, 422 `ai_no_change` | nothing |
| 4 | html | both stars from `*` to `✦` | pair repeated, twice for two places | 631 | 47 | 0.000123 | saved, 201 | the two star spans only |
| 5 | css | 18px text to 24px | one pair | 639 | 40 | 0.000120 | refused, 422 `ai_no_change` | nothing |

Total: 5 real runs, 1 saved, 3,151 input and 204 output tokens, $0.000595 at the list price recorded in `docs/ARCHITECTURE.md` (not re-checked).

**5. Criteria and pass test**
*What the replies show.* CONFIRMED from the captured text: in runs 1, 2, 3 and 5 the model sent one pair for a line that appears twice, which the matching rule refuses. It repeated the pair only in run 4, where the `find` was a single character. So the added sentence did not get the model to repeat the pair for whole lines in these runs. This confirms the cause of one-pair refusals here; it does not prove what the uncaptured replies of the first proof held. No pass rate is set; the owner judges. Hosted sign-in is not proven.

**Proof part 2 (Dec 15, 2026): real-run record of the rule change.** Claude Code, Claude Sonnet 5.5, Regular mode, Medium, on a fresh clone (`augmentrart-s5-13-proof2`) at `367fb71`. No code changed. Provider settings were the code defaults, `mistral` and `mistral-small-latest`.

*Commands.* `npm ci`; `createdb augmentrart_s5_13_proof2` and `augmentrart_s5_13_proof2_gates`; `npm run db:setup`; `npm run build` with `.env` sourced; `npm start` on port 3917 (3000 was in use). Sign-in ran `tests/e2e/auth.setup.ts` through a throwaway Playwright config, not committed, which also drove the edit screen; an uncommitted preload logged the reply text to a scratch file and blocked a sixth provider call. Gates on the gates database: `npm test` 111 passed, 0 failed; `npm run check` passed.

*Target.* The follow-up's target: its saved pre-run code, read from the local `augmentrart_s5_13_followup` database (no real run) and typed into a new Blank template copy, then saved. The typed code is identical to the follow-up's. The five requests follow the follow-up's in order and target; run 4's prompt is the follow-up's stored prompt, the other four are worded from its request column.

| Run | Target | Prompt | Sent | Input | Output | Cost (USD) | Result | Changed |
|---|---|---|---|---|---|---|---|---|
| 1 | js | Make the ring lines gold instead of white. | one pair | 595 | 42 | 0.000114 | saved, 201 | `strokeStyle` `'white'` to `'#ffd76a'` in both ring functions; nothing else |
| 2 | js | Make the ring lines thicker. | one pair | 600 | 38 | 0.000113 | saved, 201 | `lineWidth` 2 to 4 in both ring functions; nothing else |
| 3 | css | Change the white text to light blue. | one pair | 602 | 37 | 0.000113 | saved, 201 | `color: white` to `#a0d0ff` in `.title` and `.caption`; nothing else |
| 4 | html | Change both little stars from * to a ✦ symbol. | one pair | 616 | 42 | 0.000118 | saved, 201 | the two star spans only |
| 5 | css | Change the 18px text to 24px. | one pair | 623 | 40 | 0.000117 | saved, 201 | `font-size` 18px to 24px in `.title` and `.caption`; nothing else |

Total: 5 real runs, 5 saved, 3,036 input and 199 output tokens, $0.000575 at the list price recorded in `docs/ARCHITECTURE.md` (not re-checked).

*What the record shows.* CONFIRMED from the captured replies: in all five runs the model sent one pair whose `find` is in the piece twice, and the rule applied it to both places. Comparing the saved versions, nothing outside the named part changed. The instruction text still says "Each find must occur only once in its field", which the rule no longer requires; no reply in these runs followed it. The requests here all meant every occurrence. A request that means only one of two repeated places was not run: with a `find` that matches both, the rule changes both. No indentation-tolerant match was exercised, since every `find` matched exactly. No pass rate is set; the owner judges.

*Platform check.* The editor after the saved edits was looked at at 1280 and 375; the preview ran and showed the changes. At 375 the right ring is cut off by the test piece's own fixed 400px canvas. Screenshots are not committed. Sign-in used the `@clerk/testing` path, so hosted sign-in is not proven.

### Prompt S5-13.1: cleanup of stale instruction

**1. Deliverables**
Remove the stale sentence “Each find must occur only once in its field” from `src/core/aiInstructions.ts` and record this cleanup here. The sentence contradicted the ruled matching rule; no run in proof part 2 obeyed it.

**2. Functionalities**
Edit instructions no longer tell the model that each find must occur only once.

**3. Data structures and algorithms**
None changed. The matching rule remains unchanged.

**4. Testing**
No test pins the instruction text. `npm test` and `npm run check` are run on a fresh disposable database before commit.

**5. Criteria and pass test**
The stale sentence is removed, the rule tests and type check pass, and this prompt record is committed with the code change. **Result:** Complete.

### Prompt S5-13.2: merge of `fix/ai-edit-matching`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/ai-edit-matching`

**1. Deliverables**
First commit: the verified merge of `fix/ai-edit-matching` into `main`, after owner sign-off. **Second commit:** flip S5-13 to **Closed** and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; on the merged result `npm test` and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Merge commit `80a5cad03537a633d3552270c3c659c4a5900c29` was pushed to `main`; the first remote tip verified by `git ls-remote` was that hash. The merged tree passed `npm test` (111/111) and `npm run check`; S5-13 was Open before close-out and S5-06 was Closed. **Result:** S5-13 closed by merge `80a5cad03537a633d3552270c3c659c4a5900c29`; both gates passed and the first pushed `main` tip was verified.

**5. Criteria and pass test**
The plan merge commit `3727190a8ab0f5f2b3059aae19680ad09512d154` is on the verified remote `main` tip. The merged tree passed `npm test` (109/109) and `npm run check`; no conflict occurred. **Result:** Closed by merge `3727190a8ab0f5f2b3059aae19680ad09512d154`; `npm test` passed 109/109, `npm run check` passed, no conflict occurred, and the first pushed main tip was verified as that merge hash.

---

## S5-14: Repeated append fix

- **Depends on:** S5-08 merged (S5-08.3). Built before S5-09.
- **Creates:** no files
- **Changes:** `src/core/aiEdit.ts`, `tests/aiEdit.test.ts`, `docs/ISSUES.md`, `docs/ARCHITECTURE.md` (the edit rule)
- **GitHub number:** 70
- **Status:** Closed
- **Serves:** Tinkerer, Aspiring Creator
- **What changes for existing users and pieces:** An edit that sends the same append twice now saves. No piece changes on its own.
- **Must not break:** an edit saves whole or not at all; an unchanged result is refused; the target field rule; the limits.
- **Platform goal (desktop and mobile):** no change; a plain core function.
- **Why:** S5-08 review finding B. Identical empty-`find` pairs refuse the whole edit and spend the run, although identical pairs are ruled to count as one. The owner ruled on Dec 15, 2026 that this is fixed before the deploy. CONFIRMED (owner ruling).
- **Acceptance criteria and pass test:** in Prompt S5-14.1, part 5.

### Prompt S5-14.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/ai-edit-repeated-append`, from `main`

**1. Deliverables**
- Identical empty-`find` pairs append once, in `src/core/aiEdit.ts`, with tests.
- **Files:** `src/core/aiEdit.ts`, `tests/aiEdit.test.ts`, `docs/ISSUES.md`, `docs/ARCHITECTURE.md`.
- **Stop line:** stop and report if the work needs a change to the answer schema, the instructions, the server route, a screen, a limit or the model. No real AI run.
- **Documentation, in the same commit:** this entry gains what was built, the commands run, their counts and any framing correction; `docs/ARCHITECTURE.md`, "The smallest-change rule", says that identical append pairs append once. The issue status stays **Open**.

**2. Functionalities**
An artist asks for something to be added, the model sends the same addition twice, and it is added once and saved.

**3. Data structures and algorithms**
No structure added. `applyAiEdit` keeps its signature and its all-or-nothing result. A group of identical pairs with an empty `find` appends its `replace` once; the refusal for a group larger than one is removed. Pairs that differ in `field` or `replace` are separate groups and each appends, in the order first sent.

**4. Testing**
`tests/aiEdit.test.ts` covers: the same append sent twice appends once; two different appends both apply in order; a repeated append with an empty `replace` is still refused as unchanged; a repeated append beside a pair that matches nowhere saves nothing; a repeated append to a field outside the target is refused. `npm test` and `npm run check`, on a fresh disposable database.

**5. Criteria and pass test**
- The finding B case saves, with the addition present once.
- No edit saves in part.
- Platform check: none; no screen changes.

**Pass test:** the new tests, `npm test` and `npm run check` pass, pushed on `fix/ai-edit-repeated-append` and verified with `git ls-remote`. **Result:** Open. The identical empty-`find` group appends once; different append groups still apply in first-seen order. The five named regression cases pass. On the fresh disposable database `augmentrart_s5_14`, `npm test` passed 119/119 (108 existing plus 5 new, with the prior base of 114); `npm run check` passed. No framing correction or stop-line change was needed. Commit: recorded below after push verification.

### Prompt S5-14.2: merge of `fix/ai-edit-repeated-append`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/ai-edit-repeated-append`

**1. Deliverables**
First commit: the verified merge of `fix/ai-edit-repeated-append` into `main`, after owner sign-off. **Second commit:** flip S5-14 to **Closed** and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; on the merged result `npm test` and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S5-14 reads Closed. **Result:** Merge `08292652b0ba23048eafe2fca6a7864ff64c6609` pushed and verified at remote main tip `08292652b0ba23048eafe2fca6a7864ff64c6609`; `npm test` passed 119/119 and `npm run check` passed on the merged tree; diff files exactly `docs/ARCHITECTURE.md`, `docs/ISSUES.md`, `src/core/aiEdit.ts`, `tests/aiEdit.test.ts`. Closed by documentation commit, pending push verification.

---

# AugmentrART issues, slice 6 (click parity, blogging, feed, reactions)

**Numbering rule** (owner ruling, Dec 15, 2026). Slice 6 takes GitHub numbers from 71. The keys S6-01 to S6-13 are local to this slice, in dependency order; this plan assigns no GitHub number. Muse assigns the numbers from 71 when he creates the GitHub issues, after the owner approves this plan. CONFIRMED.

**Walk-feedback order** (same ruling). The nine-point walk-feedback set takes its GitHub numbers after slice 6. This replaces the earlier order lines in the slice 4 and slice 5 sections, which stay as history. CONFIRMED.

Build in the order shown. Read `AGENTS.md`, `docs/ARCHITECTURE.md` ("Slice 6 amendments") and `docs/DESIGN.md` (the slice 6 section) first. This list is a plan. It is not a go to start any issue; a planning or registry answer is a ruling to record, never an implementation go.

The slice 5 rules for every issue apply, with these additions:

- **Routing is per prompt** (owner Option B ruling, Dec 13, 2026). Server build and all merges: Codex, GPT Luna 6.1, Medium. Visual build: Claude Code, Claude Sonnet 5.5, regular mode, Medium. Review: OpenCode Go, Claude Haiku 5.5. Deploy and deployed walk: Claude Code driving the owner's Chrome (owner ruling, Dec 15, 2026). No prompt changes model mid-prompt. No Antigravity prompt.
- **Documentation is part of every prompt**, and every merge carries the close-out commit that flips the status to Closed with the merge hash and proof.
- **Platform goal:** every issue states its check at 375 and 1280 and what changes for a desktop or mobile app.
- **Test databases** are fresh and disposable; if the chosen name exists, use the `_2` name and never drop or reuse it. `DATABASE_URL` is set inline on each gate command and stands in no `.env`. Local Homebrew `postgresql@17` may be started; its LaunchAgent is not re-enabled.
- **No key in the repo.** `AI_PROVIDER` and `AI_MODEL` have defaults (`mistral`, `mistral-small-latest`) and are not required names.
- No real test users exist: testing is simulated, and no public claim rests on a simulation.

Grades: **CONFIRMED** (read in a named source), **LIKELY**, **ASSUMPTION**.

**Rulings this plan records** (CONFIRMED, owner, Dec 15, 2026): slice 6 opens with click placement and AI and manual parity; clicks land exactly where the artist clicks by default, a named area only when asked; the repair is labelled **Make clicks land where I click**; the registry starts with one entry, click placement.

**Profile sync:** deferred, no issue; reasons in `docs/ARCHITECTURE.md`, "Profile sync".

## Owner rulings on the open questions

All sixteen ruled Dec 15, 2026: the proposed choices stand, with one change to 15. CONFIRMED. Rulings to record, not a go to implement.

1. **Settings part:** one reserved, hidden element in the HTML field.
2. **Named click areas:** top, middle and bottom thirds.
3. **"Click test in the review step":** a Playwright spec run at the slice review, not an app screen.
4. **AI door:** registry values are set only with the Settings target chosen.
5. **Post shape:** title and plain text to 5,000 characters; optional link to one own Published piece.
6. **Who posts:** any signed-in artist; no daily post limit.
7. **Post flow:** draft and published; a saved change to a published post is live; versions kept, no history screen.
8. **Feed:** pieces and posts, readable signed out.
9. **Filter and sort:** Everything, Pieces, Posts; Newest first, Oldest first, Most loved; "newest" means last changed.
10. **Reactions:** one kind, Love, on pieces and posts.
11. **Who reacts:** signed-in only; it can be removed.
12. **Counts:** public number, no names.
13. **Moderation:** admin deletes and restores posts; no report button, no reaction screen.
14. **Edges table:** not added; this replaces the Dec 11 expectation.
15. **Event log and fork feature (changed):** neither is built in slice 6. Both stay on the record as named later items, parked like camera input for pieces. Neither is dropped and neither has an issue in this plan.
16. **Delete-account words** gain "and every post".

## Order

| Key | Issue | Depends on | Build tool and model | Needs the owner |
|---|---|---|---|---|
| S6-01 | Click helper and parity registry (GitHub 72) | slices 1 to 5 | Codex, GPT Luna 6.1 | no |
| S6-02 | AI click repair and the AI door (GitHub 73) | S6-01 | Codex, GPT Luna 6.1 | downloaded Blue Hour Garden file; AI key |
| S6-03 | Editor: click control and repair button (GitHub 74) | S6-02 | Claude Code, Claude Sonnet 5.5 | test user keys |
| S6-04 | Click test and parity test (GitHub 75) | S6-03 | Codex, GPT Luna 6.1 | no |
| S6-05 | Posts: store and routes (GitHub 76) | S6-04 | Codex, GPT Luna 6.1 | no |
| S6-06 | Posts: screens (GitHub 77) | S6-05 | Claude Code, Claude Sonnet 5.5 | test user keys |
| S6-07 | Reactions: store and routes (GitHub 78) | S6-05 | Codex, GPT Luna 6.1 | no |
| S6-08 | Reactions: love button (GitHub 79) | S6-06, S6-07 | Claude Code, Claude Sonnet 5.5 | test user keys |
| S6-09 | Feed: rules, store and route (GitHub 80) | S6-07 | Codex, GPT Luna 6.1 | no |
| S6-10 | Feed screen (GitHub 81) | S6-08, S6-09 | Claude Code, Claude Sonnet 5.5 | test user keys |
| S6-11 | End-to-end tests for slice 6 (GitHub 82) | S6-04, S6-10 | Codex, GPT Luna 6.1 | the existing test user |
| S6-12 | Slice 6 review and platform check (GitHub 83) | S6-11 | OpenCode Go, Claude Haiku 5.5 (review) | no |
| S6-14 | Settings integrity in the AI door (GitHub 85) | S6-12 | Codex, GPT Luna 6.1 | no |
| S6-13 | Replit deploy and deployed walk (GitHub 84) | S6-12, S6-14 | Claude Code in Chrome, Claude Sonnet 5.5 | yes |

The order click work then posts is a **staging choice, not a dependency**, as is S6-03 waiting for S6-02 for its manual control. Reactions come before the feed by dependency.

---

## Planning set (slice 6)

### Prompt S6-00: planning prompt (slice 6)

- **Kind:** planning
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** Plan Mode, Medium
- **Branch:** `docs/slice-6-planning`
- **Status:** Closed

**1. Deliverables**
The three amended documents: `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, `docs/ISSUES.md`.

**2. Functionalities**
Planning only, no code.

**3. Data structures and algorithms**
None built. The post, feed, reaction and registry designs are recorded.

**4. Testing**
The acceptance criteria of the planning starter: click parity is S6-01 to S6-04; blogging S6-05 and S6-06; reactions S6-07 and S6-08; feed S6-09 and S6-10; profile sync answered with no issue; e2e S6-11; review and deploy S6-12 and S6-13; only the three documents changed.

**5. Criteria and pass test**
**Pass test:** committed and pushed on `docs/slice-6-planning`, the remote tip verified with `git ls-remote`, and `git status` shows nothing else changed. **Result:** Closed Dec 15, 2026. Merge commit `fd6361b00fbc736fe7568c7c3149b3294b5fb810`; owner sign-off was recorded Dec 15, 2026. Step 0 passed: origin `https://github.com/cfornesa/augmentrart-app.git`; `origin/main` `209b157f1096e36cc8966d06e5860ec54bd9430f`; `origin/docs/slice-6-planning` `b773ace4e0e56fcaf239aebb9d58c82870fedac9`. The merge diff contains exactly `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, and `docs/ISSUES.md` (+1218/−2, matching plan +1183/−2 and rulings +63/−28). Merged slice 6 section matches the branch version except these close-out edits. `git diff --check` passed. No `npm test` or `npm run check` run; documents only. Push and remote verification recorded below.

### Prompt S6-00.1: slice 6 plan rulings

- **Kind:** continuation
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** Medium
- **Branch:** `docs/slice-6-planning`
- **Status:** Closed

**1. Deliverables**
The owner's sixteen rulings of Dec 15, 2026, recorded in the list above and in `docs/ARCHITECTURE.md`, `docs/DESIGN.md` and the "Later slices" lines; the merge entry renumbered to S6-00.2.

**2. Functionalities**
Planning record only. Later prompts build from ruled shapes.

**3. Data structures and algorithms**
None built.

**4. Testing**
The diff holds only the three documents; `git diff --check` is clean; every reference to the merge entry reads S6-00.2.

**5. Criteria and pass test**
All sixteen rulings are recorded; the event log and a fork feature are named later items. **Pass test:** committed and pushed on `docs/slice-6-planning`, the remote tip verified with `git ls-remote`. **Result:** Closed Dec 15, 2026 with merge commit `fd6361b00fbc736fe7568c7c3149b3294b5fb810`; all sixteen owner rulings are recorded, including the changed ruling 15. No tests were run; documents only.

### Prompt S6-00.2: merge of `docs/slice-6-planning`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `docs/slice-6-planning`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge of `docs/slice-6-planning` into `main`, after owner sign-off. **Second commit:** flip S6-00, S6-00.1 and S6-00.2 to **Closed** in `docs/ISSUES.md` and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; on the merged result `npm test` and `npm run check` pass (not run for a documents-only diff); the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S6-00, S6-00.1 and S6-00.2 read Closed. **Result:** Closed Dec 15, 2026. Merge commit `fd6361b00fbc736fe7568c7c3149b3294b5fb810`; the close-out commit was pushed and verified on remote `main` with `git ls-remote`. `git diff --check` passed on the merge result and close-out commit. Exact merge diff: `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, `docs/ISSUES.md`; exact close-out diff: `docs/ISSUES.md`. No tests were run; documents only.

---

## S6-01: Click helper and parity registry

- **Depends on:** slices 1 to 5 on `main`
- **Creates:** `src/core/pieceRegistry.ts`, `src/core/clickHelper.ts`, `tests/pieceRegistry.test.ts`, `tests/clickHelper.test.ts`
- **Changes:** `src/core/pieceDocument.ts`, `src/core/aiInstructions.ts`, `tests/pieceDocument.test.ts`, the documents as needed
- **GitHub number:** 72
- **Status:** Closed
- **Serves:** Tinkerer, Aspiring Creator, Independent Interactive Artist
- **What changes for existing users and pieces:** Existing pieces gain an unused platform function and behave as before. New AI pieces use it for click positions.
- **Must not break:** every existing piece; download, embed and render; the eight targets, limits and provider shape
- **Platform goal (desktop and mobile):** Checked at 375 and 1280 pixels: the helper gives the click point in a frame of either width. No change for a future desktop or mobile app: the API and the piece format are the same.
- **Acceptance criteria and pass test:** in Prompt S6-01.1, part 5.

### Prompt S6-01.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/click-helper-registry`

**1. Deliverables**
- The registry with one entry, click placement (plain name, part, allowed values, default), `readSetting` and `writeSetting`.
- The click helper script, added by `buildPieceDocument` before the piece's script.
- A creation instruction: use `window.augmentrartPoint(event, element)` for click positions; set a named area in the settings element only when the person asks for it in plain words.
**Stop line:** stop and report if the work needs a new column, a new file type, a sandbox change or a provider change.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction, and amend `docs/ARCHITECTURE.md` and `docs/DESIGN.md` where the built result differs from what they state. The issue status stays **Open**.

**2. Functionalities**
New pieces no longer invent the click math.

**3. Data structures and algorithms**
The settings element and registry of `docs/ARCHITECTURE.md`, "The settings part and the registry". Helper: point minus the area's box; `top`, `middle`, `bottom` map the height into that third; `exact` leaves it.

**4. Testing**
Unit tests: default when absent or unknown; write then read for each value; writing twice keeps one element; the helper answers right for each value at three heights (run with a fake document); the document holds the helper before the piece script, and apart from it is unchanged for a piece without settings.

**5. Criteria and pass test**
- Exact is the default and matches Rule A.
- Stored code of no piece changes.

**Result:** implemented the registry, settings helpers, click position script, document integration and creation instruction. `npm install` completed. `npm test` passed 124/124 (0 failed, 0 skipped) against fresh disposable database `augmentrart_s6_01`; `npm run check` passed. An earlier document assertion failed because its expected string accidentally included the helper script; corrected the fixture to remove the helper and preserve the original error reporter and piece script. Final gates passed. Framing correction: none. Architecture and design remain accurate; no amendments needed.

**Pass test:** the named tests, `npm test` and `npm run check` pass, pushed on `feat/click-helper-registry` and verified with `git ls-remote`. **Result:** Open.

### Prompt S6-01.2: merge of `feat/click-helper-registry`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/click-helper-registry`

**1. Deliverables**
First commit: the verified merge of `feat/click-helper-registry` into `main`, after owner sign-off. **Second commit:** flip S6-01 to **Closed** in `docs/ISSUES.md` and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0 confirmed origin `https://github.com/cfornesa/augmentrart-app.git`, `origin/main` `95b4da7463123b1191339ae41588ae44cad7f2e9`, and `origin/feat/click-helper-registry` `61652182cf9546aff678a0c2ddfa29371d83011e`; the branch diff held only the eight named files. On the merged result, `npm test` passed 124 tests (0 failed, 0 skipped) using fresh disposable database `augmentrart_s6_01_merge`; `npm run check` passed. The remote main tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S6-01 reads Closed. **Result:** merged in `83e68f8f91f492586ff0e2a06c9e62fe7ab1b1b5`; `npm test` passed 124/124 (0 failed, 0 skipped), `npm run check` passed; close-out recorded in this commit. Remote verification follows the push.

---

## S6-02: AI click repair and the AI door

- **Depends on:** S6-01
- **Creates:** `tests/clickRepair.test.ts`, `tests/fixtures/blueHourGarden.ts`
- **Changes:** `src/core/aiInstructions.ts`, `src/core/pieceRegistry.ts`, `src/server/features/ai/routes.ts`, `src/server/ai/stub.ts`, `tests/aiRoutes.test.ts`, the documents as needed
- **GitHub number:** 73
- **Status:** Closed
- **Serves:** Tinkerer, Aspiring Creator, Independent Interactive Artist
- **What changes for existing users and pieces:** A piece changes only when its artist asks; the change is a new version.
- **Must not break:** run limits, ledger, refusal rule, the eight targets, existing edits, other artists' pieces
- **Platform goal (desktop and mobile):** Checked at 375 and 1280 pixels: no screen changes; the route is width-independent. No change for a future desktop or mobile app: the API and the piece format are the same.
- **Acceptance criteria and pass test:** in Prompt S6-02.1, part 5.

### Prompt S6-02.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/click-repair-server`

**1. Deliverables**
- CONFIRMED: implemented the repair and settings routes, registry validation, stub and fixture tests.
- The first real run replaced coordinate extraction only, passed a rect to the helper, and retained the click range and raw ripple coordinates. Strengthened the fixed instructions to require a complete handler and helper use.
- The next attempt was rejected before reaching the provider because the fixed instructions exceeded 1,000 characters. The repair now sends its full internal instructions through the system message. Artist prompts retain the 1,000-character limit.
- Three subsequent real runs exposed a unit mismatch. Run 1 passed percentages to a pixel function. Runs 2 and 3 converted through window dimensions. The final instructions require each placement to use its existing units and forbid conversions.
- `POST /api/ai/pieces/:slug/repairs/click-placement` with fixed words from core, target `js`, one run.
- The `settings` target sets registry values through the settings element only, as in "The two doors and the repair".
- A fixture of the diagnosed Blue Hour Garden code, taken from the owner's downloaded file, and stub markers for a good repair and a setting change.
**Stop line:** stop and report if the owner's downloaded file is not supplied, if three real runs do not all land the fireflies and ripples at the click point, or if the work needs a new run kind or provider shape.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction, and amend `docs/ARCHITECTURE.md` and `docs/DESIGN.md` where the built result differs from what they state. The issue status stays **Open**.

**2. Functionalities**
The server can repair a piece's click placement and can set the value from plain words.

**3. Data structures and algorithms**
No new table. The repair reuses the edit path, stale check, limits and save; it adds the settings element with `exact`; a result with no helper call saves nothing.

**4. Testing**
- CONFIRMED: three final real runs on disposable augmentrart_s6_02_3 returned 201. Each saved code matched grep for `39: const point = window.augmentrartPoint(event, interactionArea);`, `43: firefly.style.left = \`${point.xPercent}%\`;`, `44: firefly.style.top = \`${point.yPercent}%\`;` and `50: createRipple(point.x, point.y);`. The only `* 40 + 10` match was the unchanged initial placement at line 9. Each had exact settings, unchanged initial placement and CSS, and HTML changed only by the settings element. No handler conversion or range mapping remained.
- Placement units in all three runs were percent for firefly left and top, pixels for createRipple x and y.
- `npm test` passed 132 of 132. `npm run check` passed with zero TypeScript errors. Both ran against augmentrart_s6_02_3. An initial check exposed Express parameter typing, corrected before the final gates.
Route tests with the stub: repair saves one new version and counts one run; stale, not owner, over size, daily limit and no-change save nothing; a settings change that touches other code is refused; `needs_click_repair` for a piece with no helper call. Three real runs on the fixture with the owner's key, results recorded (no key value). Fresh disposable database.

**5. Criteria and pass test**
- One press, one run, one new version; Undo takes it back.
- The first fireflies stay in the sky.

**Pass test:** the named tests, `npm test` and `npm run check` pass, pushed on `feat/click-repair-server` and verified with `git ls-remote`. **Result:** Passed on the build branch. Issue remains Open pending merge.

### Prompt S6-02.2: merge of `feat/click-repair-server`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/click-repair-server`

**1. Deliverables**
First commit: the verified merge of `feat/click-repair-server` into `main`, after owner sign-off. **Second commit:** flip S6-02 to **Closed** in `docs/ISSUES.md` and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
CONFIRMED: origin and both pinned tips matched, and the diff contained the nine named files. On merge `c4da0d2887366c2f572ee63b741b64d52623c134`, `npm test` passed 132, failed 0, skipped 0 against fresh local database `augmentrart_s6_02_merge`. `npm run check` passed. The close-out passed `git diff --check`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S6-02 reads Closed. **Result:** Passed.

---

## S6-03: Editor: click control and repair button

- **Depends on:** S6-02 (the manual control alone needs only S6-01; together is a **staging choice**)
- **Creates:** `tests/e2e/clickControl.spec.ts`
- **Changes:** `src/web/features/editor/EditorPage.tsx`, `editorApi.ts`, `src/web/styles.css`, `playwright.config.ts`, the documents as needed
- **GitHub number:** 74
- **Status:** Closed
- **Serves:** Aspiring Creator, Independent Interactive Artist, Tinkerer
- **What changes for existing users and pieces:** The editor gains a Clicks group.
- **Must not break:** save, undo, publish, AI edit and unsaved-change warnings
- **Platform goal (desktop and mobile):** Checked at 375 and 1280 pixels: the control and button work by tap and keyboard with no sideways scroll. No change for a future desktop or mobile app: the API and the piece format are the same.
- **Acceptance criteria and pass test:** in Prompt S6-03.1, part 5.

### Prompt S6-03.1: build

- **Kind:** build
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `feat/click-control-screen`

**1. Deliverables**
- The **Clicks** group of `docs/DESIGN.md`: the list when the script uses the helper, otherwise **Make clicks land where I click**, with its states and words.
**Stop line:** stop and report if the screen would need its own rule about values; rules stay in core.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction, and amend `docs/ARCHITECTURE.md` and `docs/DESIGN.md` where the built result differs from what they state. The issue status stays **Open**.

**2. Functionalities**
An artist chooses where clicks land, or repairs a piece, without code.

**3. Data structures and algorithms**
The list reads and writes the editor's one state through `readSetting` and `writeSetting`.

**4. Testing**
The spec (stub, local database, same skip rules as slice 5): repair, then choose a value, save, reload, read it back, undo. A live walk with screenshots at 375 and 1280.

**5. Criteria and pass test**
- Both doors end in one new version with the same undo and publish.
- Code that compiles is not a pass; the screenshots are read.

**Pass test:** the named tests, `npm test` and `npm run check` pass, pushed on `feat/click-control-screen` and verified with `git ls-remote`. **Result:** Passed on the branch, Dec 16, 2026; merged with owner sign-off in S6-03.2.

**Built** (Claude Code, Claude Sonnet 5.5, from `main` `e0546216`): the **Clicks** group in `EditorPage.tsx` (list, or repair button with its states and words), the `needs_click_repair` sentence, `aiStatus` and `repairClicks` in `editorApi.ts`, styles, the read-only **Platform code** panel, `tests/e2e/clickControl.spec.ts`, and `clickControl` added to the two `playwright.config.ts` project patterns. No table, migration, format, core or server change.

**Commands and counts** (disposable database `augmentrart_s6_03`, `DATABASE_URL` set inline):
- `npm test`: 132 tests, 132 pass, 0 fail, 0 skipped.
- `npm run check`: passed.
- `npx playwright test clickControl.spec.ts auth.setup.ts` (AI stub): 4 passed (the spec at 375 and 1280, plus the two sign-in setups).
- `npx playwright test editor.spec.ts ai.spec.ts publishing.spec.ts auth.setup.ts` (regression): 22 passed.

**Walk** (local, stub server, screenshots read at 375 and 1280): the helper-less piece shows the button and its one-run line; the helper piece shows the list at **Exactly where I click**; the open panel shows the helper script (scrolling inside its own box) and the settings line with `middle`, matching the chosen value. No sideways scroll at either width. The preview area is blank in these captures (the walk piece was white text), so the frame's value is proven by the spec, not the screenshots.

**Framing corrections:** the platform code panel was added to this build by the owner's decision in the build starter, and is now in `docs/DESIGN.md`. The published-piece warning is the existing line directly above the group. The settings line is found with `DOMParser` in the screen, for display only. The walk and spec are local proofs; no deployed walk was run.

### Prompt S6-03.2: merge of `feat/click-control-screen`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/click-control-screen`

**1. Deliverables**
First commit: the verified merge of `feat/click-control-screen` into `main`, after owner sign-off. **Second commit:** flip S6-03 to **Closed** in `docs/ISSUES.md` and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; on the merged result `npm test` and `npm run check` pass (not run for a documents-only diff); the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S6-03 reads Closed. **Result:** Open.

**Result:** Passed, Dec 16, 2026. Merge `3d61cc04efa3ee23daa9812fac645c47166d292e`. On the merged result, `npm test` passed 132, failed 0, skipped 0 using fresh disposable database `augmentrart_s6_03_merge` with `DATABASE_URL` set inline. `npm run check` passed. The build’s end-to-end and walk proofs stand.

---


## S6-04: Click test and parity test

- **Depends on:** S6-03
- **Creates:** `tests/e2e/clicks.spec.ts`, `tests/clickParity.test.ts`
- **Changes:** `playwright.config.ts`, the documents as needed
- **GitHub number:** 75
- **Status:** Closed
- **Serves:** all four profiles
- **What changes for existing users and pieces:** Nothing.
- **Must not break:** no product code changes
- **Platform goal (desktop and mobile):** Checked at 375 and 1280 pixels: the click test runs at both widths. No change for a future desktop or mobile app: the API and the piece format are the same.
- **Acceptance criteria and pass test:** in Prompt S6-04.1, part 5.

### Prompt S6-04.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `test/click-parity`

**1. Deliverables**
- The click test (25, 50, 75 percent height) on the fixture before and after repair, in the preview document and in the downloaded file.
- The parity test in both directions, with the behaviour test after each.
**Stop line:** stop and report a gap as a named finding; do not change product code in this issue.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction, and amend `docs/ARCHITECTURE.md` and `docs/DESIGN.md` where the built result differs from what they state. The issue status stays **Open**.

**2. Functionalities**
The slice can show that clicks land where clicked and that both doors agree.

**3. Data structures and algorithms**
New elements found by watching the frame's document; the anchor (the corner the placement sets) compared with the click point, 8 pixels (owner ruling, Dec 16, 2026; this replaces the earlier centre comparison). Canvas-only pieces report not measured.

**4. Testing**
Parity: set by hand, read back through the AI door, run the behaviour test; set by the AI door (stub), read what the manual control reads, run it again. Negative case: a value set by one door and read wrong by the other fails the test.

**5. Criteria and pass test**
- Before repair the fixture fails; after repair all three heights pass, ripples stay at the click and first fireflies do not move.
- Download holds the same code as the live piece.

**Result:** LIKELY implementation complete, browser proof blocked. Added the click spec, parity tests and the standing Playwright pattern entry. CONFIRMED `npm test` passed 135 tests, 0 failed, 0 skipped, and `npm run check` passed. The unit commands unset the global AI stub and provider key to preserve injected test providers. The browser server enforced the stub with no provider key.

CONFIRMED `npx playwright test clicks.spec.ts` stopped at auth setup with 2 failed and 2 did not run. Chromium reported `bootstrap_check_in org.chromium.Chromium.MachPortRendezvousServer.85490: Permission denied (1100)`. No retry or workaround was attempted. Before and after distances at 25%, 50% and 75% remain unmeasured in both preview and download. The spec records distances for new fireflies and ripples, compares the initial fireflies, checks the downloaded document and exercises a canvas-only case. The crossed parity test asserts that mismatched reads throw. Browser behavior and the pass test remain unproven. S6-04 stays Open.

Framing correction — the unit suite requires its injected providers, so the global stub is unset for that command. The Playwright server uses the stub. No product code changed.

**Spec run (Claude Code, Claude Sonnet 5.5, 2026-12-16), at `5dbe64c`:** CONFIRMED `npx playwright test clicks.spec.ts` ran to completion with the AI stub and a fresh local database (`augmentrart_s6_04_2`). Both auth setups passed with no MachPort error. Result: 2 passed (the setups), 2 failed (the click spec at 375 and at 1280 pixels). The browser proof that was blocked above has now run.

Distance in pixels from the click point to the centre of the new element (tolerance 8):

| Width | Surface | Element | 25% | 50% | 75% |
| --- | --- | --- | --- | --- | --- |
| phone (375) | preview, before repair | firefly | 17.19 | 82.92 | 149.43 |
| phone (375) | preview, after repair | firefly | 8.49 | 8.49 | 8.49 |
| phone (375) | download, after repair | firefly | 8.49 | 8.49 | 8.49 |
| desktop (1280) | preview, before repair | firefly | 18.60 | 89.81 | 161.11 |
| desktop (1280) | preview, after repair | firefly | 8.49 | 8.49 | 8.49 |
| desktop (1280) | download, after repair | firefly | 8.49 | 8.49 | 8.49 |

CONFIRMED the ripple was 2.83 pixels from the click at every height, width and surface above, before and after repair. CONFIRMED the first five fireflies did not move on any click, the downloaded file matched the code of the repaired live piece, and the canvas-only case reported not measured. The fixture failed before repair, as required. The spec measured the download only after repair; there is no before-repair download measurement.

**Named finding:** after repair, the new firefly misses the 8 pixel tolerance by 0.49 pixels (8.49) at all three heights, in both surfaces, at both widths, so the pass test in part 5 is not met. LIKELY cause: 8.49 pixels is a 6 by 6 offset, half of the 12 pixel firefly; the stub repair places the element's top-left corner at the click point and does not centre it. This run used the stub repair only, so it says nothing about what a real provider's repair would produce. The spec, the fixture and the product code were not changed. The finding goes to the owner with the merge decision.

CONFIRMED gates re-run on the same commit: `npm test` 135 passed, 0 failed, 0 skipped; `npm run check` passed. S6-04 stays Open.

**Owner ruling, Dec 16, 2026: fix the test.** The click test measures the anchor point, not the centre, and the 8 pixel tolerance stays. The code places an element by its corner, so a perfectly placed 12 pixel firefly has its centre 8.49 pixels from the click and could not pass the centre test. The growing misses before repair are the real parallax and must still fail. This settles the named finding above.

**Spec change:** `tests/e2e/clicks.spec.ts` now measures from the click point to the box's top-left corner for a firefly and to its bottom-left corner for the ripple. Heights, surfaces, before and after runs, the first-firefly check, the canvas-only rule and the tolerance are unchanged. The fixture and product code are unchanged.

**Re-run (Claude Code, Claude Sonnet 5.5, 2026-12-16):** CONFIRMED `npx playwright test clicks.spec.ts`, AI stub, database `augmentrart_s6_04_2`: 4 passed, 0 failed (two auth setups, and the click spec at 375 and at 1280 pixels).

Distance in pixels from the click point to the anchor:

| Width | Surface | Element | 25% | 50% | 75% |
| --- | --- | --- | --- | --- | --- |
| phone (375) | preview, before repair | firefly | 22.11 | 88.70 | 155.31 |
| phone (375) | preview, after repair | firefly | 0 | 0 | 0 |
| phone (375) | download, after repair | firefly | 0 | 0 | 0 |
| desktop (1280) | preview, before repair | firefly | 23.61 | 95.61 | 167.00 |
| desktop (1280) | preview, after repair | firefly | 0 | 0 | 0 |
| desktop (1280) | download, after repair | firefly | 0 | 0 | 0 |

CONFIRMED the ripple was 0 pixels from the click at every height, width and surface above, before and after repair. The first fireflies did not move, the download matched the repaired live piece, and canvas-only reported not measured. The repair was the stub's, so this does not show what a real provider's repair produces.

CONFIRMED gates: `npm test` 135 passed, 0 failed, 0 skipped. CONFIRMED `npm run check` passed. S6-04 stays Open.

### Prompt S6-04.2: merge of `test/click-parity`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `test/click-parity`

**1. Deliverables**
First commit: the verified merge of `test/click-parity` into `main`, after owner sign-off. **Second commit:** flip S6-04 to **Closed** in `docs/ISSUES.md` and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; on the merged result `npm test` and `npm run check` pass (not run for a documents-only diff); the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S6-04 reads Closed. **Result:** Open.

---

### Prompt S6-04.2: merge of `test/click-parity`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium

**1. Deliverables**
- CONFIRMED merge commit `2ee6075096aaa662c91d5e7c16b8c6d59dcf46e6`. S6-04 closed in this record.

**2. Functionalities**
- Main includes the click and parity tests and their documentation. No product code changed.

**3. Data structures and algorithms**
- None added by the merge.

**4. Testing**
- CONFIRMED on the merged result, `npm test` passed 135, failed 0, skipped 0 using a fresh disposable database. `npm run check` passed.
- The branch's Claude Code click-spec run remains the browser proof, 4 passed and 0 failed. The spec was not rerun in this merge lane.

**5. Criteria and pass test**
- CONFIRMED the merged gates passed with the expected count. The branch records the anchor ruling and the measured click results.


## S6-05: Posts: store and routes

- **Depends on:** S6-04 (**staging choice**: click work goes first; posts need only slices 1 to 3)
- **Creates:** `src/core/postRules.ts`, `src/server/db/postStore.ts`, `src/server/db/migrations/0011_posts.sql`, `src/server/features/posts/routes.ts`, `tests/postRules.test.ts`, `tests/postStore.test.ts`, `tests/postRoutes.test.ts`
- **Changes:** `src/server/app.ts`, `src/server/index.ts`, `src/server/db/adminStore.ts`, `src/server/features/admin/routes.ts`, `tests/adminRoutes.test.ts`, `tests/migrate.test.ts`, the documents as needed
- **GitHub number:** 76
- **Status:** Closed
- **Serves:** Independent Interactive Artist, Aspiring Creator, Curious Visitor
- **What changes for existing users and pieces:** Two new tables. No existing row changes.
- **Must not break:** pieces, accounts, admin lists, public routes
- **Platform goal (desktop and mobile):** Checked at 375 and 1280 pixels: no screen changes. No change for a future desktop or mobile app: the API and the piece format are the same.
- **Acceptance criteria and pass test:** in Prompt S6-05.1, part 5.

### Prompt S6-05.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/posts-server`

**1. Deliverables**
- Migration, rules, store, owner routes, the public post read, and admin list, delete and restore for posts.
**Stop line:** stop and report if the migration would rewrite or drop existing data.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction, and amend `docs/ARCHITECTURE.md` and `docs/DESIGN.md` where the built result differs from what they state. The issue status stays **Open**.

**2. Functionalities**
An artist can create, change, publish, unpublish and delete a post; visitors can read a published one; the admin can hide it.

**3. Data structures and algorithms**
`posts` and `post_versions` as in `docs/ARCHITECTURE.md`, "Posts". Every change is a new version under a row lock with a stale check; delete is `deleted_at`.

**4. Testing**
Rule, store and route tests: limits; own Published piece only as a link; stale save; draft, deleted and deleted-artist posts 404 in public; **another artist's post cannot be read for editing or changed** (404); admin 401, 403 and restore. Migration run twice. Fresh disposable database.

**5. Criteria and pass test**
- Versions are never edited in place; nothing is hard-deleted.

**Pass test:** the named tests, `npm test` and `npm run check` pass, pushed on `feat/posts-server` and verified with `git ls-remote`. **Result:** Built on `feat/posts-server`. CONFIRMED in the disposable local database: immutable versions, locked stale checks, owner and public visibility, and admin soft deletion and restoration. The API stores plain text verbatim for text rendering. No framing correction was needed. `DATABASE_URL=postgresql:///augmentrart_s6_05 npm test` passed 139 tests, 0 failed, 0 skipped. `DATABASE_URL=postgresql:///augmentrart_s6_05 npm run check` passed TypeScript with 0 errors. The issue remains Open pending owner sign-off.

### Prompt S6-05.2: merge of `feat/posts-server`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/posts-server`

**1. Deliverables**
First commit: the verified merge of `feat/posts-server` into `main`, after owner sign-off. **Second commit:** flip S6-05 to **Closed** in `docs/ISSUES.md` and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; on the merged result `npm test` and `npm run check` pass (not run for a documents-only diff); the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S6-05 reads Closed. **Result:** Merged as `347206f2f1847b8c3d9f6393968d82c45962255c`. CONFIRMED on the merged result with a fresh disposable local database: `npm test` passed 139, failed 0, skipped 0. `npm run check` passed with 0 TypeScript errors.

---

## S6-06: Posts: screens

- **Depends on:** S6-05
- **Creates:** `src/web/features/posts/` (list, writing, post page, api)
- **Changes:** `src/web/App.tsx`, `src/web/features/workspace/WorkspacePage.tsx`, `src/web/features/admin/AdminPage.tsx`, `adminApi.ts`, `src/web/features/identity/AccountPage.tsx` (delete words), `src/web/styles.css`, the documents as needed
- **GitHub number:** 77
- **Status:** Closed
- **Serves:** all four profiles
- **What changes for existing users and pieces:** New screens, a workspace link, an admin list and new delete-account words.
- **Must not break:** workspace, admin, account and public pages
- **Platform goal (desktop and mobile):** Checked at 375 and 1280 pixels: writing and reading work by tap and keyboard. No change for a future desktop or mobile app: the API and the piece format are the same.
- **Acceptance criteria and pass test:** in Prompt S6-06.1, part 5.

### Prompt S6-06.1: build

- **Kind:** build
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `feat/posts-screens`

**1. Deliverables**
- **Your posts**, the writing screen, `/post/:slug`, the admin **Posts** list and the delete-account words, as in `docs/DESIGN.md`.
**Stop line:** stop and report if a screen needs a rule that is not in core or a route that S6-05 did not build.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction, and amend `docs/ARCHITECTURE.md` and `docs/DESIGN.md` where the built result differs from what they state. The issue status stays **Open**.

**2. Functionalities**
An artist writes and publishes a post; anyone reads it.

**3. Data structures and algorithms**
Post text is shown as text, never as HTML.

**4. Testing**
A live walk: create, save, publish, read signed out, unpublish, delete; a body holding `<script>` shows as words. Screenshots at 375 and 1280. Automated browser cover is S6-11.

**5. Criteria and pass test**
- No browser-only step.
- A visitor never sees a draft.

**Pass test:** the named tests, `npm test` and `npm run check` pass, pushed on `feat/posts-screens` and verified with `git ls-remote`. **Result:** Built on `feat/posts-screens` from `83fb4094`, Dec 16, 2026. CONFIRMED locally; the issue stays Open pending owner sign-off and S6-06.2.

- **Built:** `src/web/features/posts/` (`PostsPage.tsx`, `PostWritePage.tsx`, `PostPage.tsx`, `postsApi.ts`), the four routes in `App.tsx`, the **Your posts** link, the admin **Posts** list, the delete-account words and the styles.
- **Commands run:** `DATABASE_URL=postgresql:///augmentrart_s6_06 npm test`: 139 passed, 0 failed, 0 skipped. `DATABASE_URL=postgresql:///augmentrart_s6_06 npm run check`: TypeScript, 0 errors. `npm run build`, `npm run db:setup` and `npm start` with the AI stub on.
- **Walk:** a local script with the automated Clerk test sign-in, all steps passed: create and save; unsaved changes ask; save by keyboard; a draft is not public; publish; read signed out with `<script>alert(1)</script>` shown as words and not run; piece card by tap; unpublish; admin delete and restore; delete-account words (account kept); delete. Screenshots at 375 and 1280 read: no sideways scroll.
- **Love button:** not built here. It is S6-08, on the routes of S6-07. This is the planned state.
- **Framing correction, the date (owner decision in the build run):** the S6-05 post response carried no date. `src/server/db/postStore.ts` now returns `updatedAt` (the last change, from `posts.updated_at`), with a store test assertion and the route test fixture updated. These three files are beyond the list above. No migration.
- **Framing correction, New post:** a post needs a title and words, so no empty draft can be made. **New post** opens `/workspace/posts/new`; the first **Save** or **Publish** creates it.
- **Framing correction, feature files:** the boundary test forbids a feature file importing another, so each page declares its own types and takes the API as a prop.
- **Added:** a published post's writing screen links to its public page ("Read it as visitors do").
- **Known limits:** unsaved changes ask on links, reload and close, not on the browser's Back button. A linked piece that is no longer public reads as "None", and the next **Save** drops the link.

### Prompt S6-06.2: merge of `feat/posts-screens`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/posts-screens`

**1. Deliverables**
First commit: the verified merge of `feat/posts-screens` into `main`, after owner sign-off. **Second commit:** flip S6-06 to **Closed** in `docs/ISSUES.md` and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
CONFIRMED on the merged result, Dec 16, 2026. Origin and both pinned tips matched. The branch diff contained the 16 named files, including the three date files. Merge commit: `2c04f62c401af6f720c0d75b164c58894dc64a35`. `DATABASE_URL=postgres://Fornesus@localhost:5432/augmentrart_s6_06_merge npm test`: 139 passed, 0 failed, 0 skipped. `npm run check`: passed, 0 TypeScript errors. The executed browser walk and screenshots recorded in S6-06.1 stand.

**5. Criteria and pass test**
S6-06 reads Closed. **Result:** Merge and close-out gates passed; remote `main` is verified with `git ls-remote` after pushing.

---

## S6-07: Reactions: store and routes

- **Depends on:** S6-05
- **Creates:** `src/core/reactionRules.ts`, `src/server/db/reactionStore.ts`, `src/server/db/migrations/0012_reactions.sql`, `src/server/features/reactions/routes.ts`, `tests/reactionStore.test.ts`, `tests/reactionRoutes.test.ts`
- **Changes:** `src/server/app.ts`, `src/server/index.ts`, `tests/migrate.test.ts`, the documents as needed
- **GitHub number:** 78
- **Status:** Closed
- **Serves:** Aspiring Creator, Independent Interactive Artist, Curious Visitor
- **What changes for existing users and pieces:** One new table.
- **Must not break:** pieces, posts, public reads without sign-in
- **Platform goal (desktop and mobile):** Checked at 375 and 1280 pixels: no screen changes. No change for a future desktop or mobile app: the API and the piece format are the same.
- **Acceptance criteria and pass test:** in Prompt S6-07.1, part 5.

### Prompt S6-07.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/reactions-server`

**1. Deliverables**
- Built the additive reactions migration, rules, store, love routes, public counts and tests. CONFIRMED (S6-07 build).
**Stop line:** stop and report if the work needs an edges table or a second reaction kind. Neither was needed. The architecture route table originally used separate reaction endpoints. The build uses POST and DELETE on piece and post love routes, with counts on existing public reads. CONFIRMED (S6-07 build).
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction, and amend `docs/ARCHITECTURE.md` and `docs/DESIGN.md` where the built result differs from what they state. The issue status stays **Open**.

**2. Functionalities**
A signed-in artist can love a public piece or post and take it back; anyone can read the count. CONFIRMED (route and store tests).

**3. Data structures and algorithms**
`reactions` as in `docs/ARCHITECTURE.md`; un-react sets `deleted_at`, re-react clears it. No edges table. CONFIRMED (migration and store tests).

**4. Testing**
Store and route tests cover repeated actions, visibility, deleted artists and public counts. On disposable `augmentrart_s6_07`, `npm test` passed 144 of 144 with 0 failed and 0 skipped. The first run had 142 passed and 2 failed. The public middleware pattern and migration expectation were corrected before the passing run. `npm run check` passed with 0 TypeScript errors. CONFIRMED (local gates).

**5. Criteria and pass test**
- One per artist per target; counts are right after every action.

**Pass test:** the named tests, `npm test` and `npm run check` pass, pushed on `feat/reactions-server` and verified with `git ls-remote`. **Result:** Local gates passed. CONFIRMED (S6-07 build).

### Prompt S6-07.2: merge of `feat/reactions-server`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/reactions-server`

**1. Deliverables**
First commit: the verified merge of `feat/reactions-server` into `main`, after owner sign-off. **Second commit:** flip S6-07 to **Closed** in `docs/ISSUES.md` and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0 confirmed the origin, both pinned tips, the 14-file diff and issue 78 with status Open. On merge `38e856abd736c95bce304bb7e9bbf9608bc0c8ce`, `npm test` passed 144 with 0 failed and 0 skipped on disposable `augmentrart_s6_07_merge`. `npm run check` passed. CONFIRMED (local gates). The remote tip is checked with `git ls-remote` after push.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S6-07 reads Closed. **Result:** Closed in the close-out; remote verification follows the push.

---

## S6-08: Reactions: love button on piece and post pages

- **Depends on:** S6-06, S6-07
- **Creates:** `src/web/features/reactions/` (button, api)
- **Changes:** `src/web/App.tsx`, `src/web/screens/PiecePage.tsx`, `src/web/features/posts/` post page, `src/web/styles.css`, the documents as needed
- **GitHub number:** 79
- **Status:** Closed
- **Serves:** all four profiles
- **What changes for existing users and pieces:** Piece and post pages show a love button and count.
- **Must not break:** piece page, frame, embed (no button), pages with sign-in not configured
- **Platform goal (desktop and mobile):** Checked at 375 and 1280 pixels: the button is at least 44 pixels and works by tap and keyboard. No change for a future desktop or mobile app: the API and the piece format are the same.
- **Acceptance criteria and pass test:** in Prompt S6-08.1, part 5.

### Prompt S6-08.1: build

- **Kind:** build
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `feat/reactions-screen`

**1. Deliverables**
- The button and count of `docs/DESIGN.md`, "Loves", passed into the pages from `App.tsx`.
**Stop line:** stop and report if a feature would need to import another feature.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction, and amend `docs/ARCHITECTURE.md` and `docs/DESIGN.md` where the built result differs from what they state. The issue status stays **Open**.

**2. Functionalities**
People love a piece or a post and see the count.

**3. Data structures and algorithms**
One component; counts from the public route, own state from the signed-in route.

**4. Testing**
A live walk signed in and signed out: add, reload, remove. Screenshots at 375 and 1280.

**5. Criteria and pass test**
- Signed out shows the count and no way to add one.

**Pass test:** the named tests, `npm test` and `npm run check` pass, pushed on `feat/reactions-screen` and verified with `git ls-remote`. **Result:** Built on `feat/reactions-screen`, Dec 16, 2026; not merged. CONFIRMED (this build).

**Built:** `src/web/features/reactions/` (`LoveButton.tsx`, `loveApi.ts`), passed with its API from `App.tsx` into `PiecePage.tsx` and `PostPage.tsx`; styles in `styles.css`; `GET /api/pieces/:slug/love` and `GET /api/posts/:slug/love` with `readLove` in `reactionStore.ts` and one new test in each of the two reaction test files.

**Framing correction:** part 3 names "own state from the signed-in route", but S6-07 built only POST and DELETE, so a reload could not know whether this viewer had loved the target. This build adds the two signed-in GET routes. The API is passed in from `App.tsx` because the boundary test also bars a feature file from importing its own sibling.

**Commands and counts:** `npm test` 146 passed, 0 failed, 0 skipped; `npm run check` passed; `npm run build`, `npm run db:setup`, `npm start` on the disposable database `augmentrart_s6_08` with the AI stub on.

**Walk (local, `@clerk/testing` sign-in, so it proves the test path only):** no artist page shows the message and keeps the count; on a piece and on a post: love, reload keeps **Loved**, keyboard Enter takes it back, removal survives reload, a forced failed press restores the count; signed out shows the count and a sign-in link only; embed and universe show no button; a build with sign-in not configured renders both pages. Buttons measured 44 pixels high at 375 and 1280 with no sideways scroll; screenshots read.

### Prompt S6-08.2: merge of `feat/reactions-screen`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/reactions-screen`

**1. Deliverables**
First commit: the verified merge of `feat/reactions-screen` into `main`, after owner sign-off. **Second commit:** flip S6-08 to **Closed** in `docs/ISSUES.md` and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; on the merged result `npm test` and `npm run check` pass (not run for a documents-only diff); the remote tip is checked with `git ls-remote`. **CONFIRMED:** merge `e82b2122618d834275fb85f7a31efb2d0b3bdd4e` passed `npm test` with 146 passed, 0 failed, 0 skipped against a fresh disposable local database, then `npm run check` passed. The branch’s executed browser walk and screenshots stand as proof; the walk was not repeated during merge.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S6-08 reads Closed. **Result:** Merged and gates passed. S6-08 closed.

---

## S6-09: Feed: rules, store and route

- **Depends on:** S6-07 (moved ahead of the feed because **Most loved** and card counts need reactions)
- **Creates:** `src/core/feedRules.ts`, `src/server/db/feedStore.ts`, `src/server/features/feed/routes.ts`, `tests/feedRules.test.ts`, `tests/feedStore.test.ts`
- **Changes:** `src/server/app.ts`, `src/server/index.ts`, the documents as needed
- **GitHub number:** 80
- **Status:** Closed
- **Serves:** Curious Visitor, all artists
- **What changes for existing users and pieces:** A new public read.
- **Must not break:** the universe, grid and artist pages
- **Platform goal (desktop and mobile):** Checked at 375 and 1280 pixels: no screen changes. No change for a future desktop or mobile app: the API and the piece format are the same.
- **Acceptance criteria and pass test:** in Prompt S6-09.1, part 5.

### Prompt S6-09.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/feed-server`

**1. Deliverables**
- The choices and order in core, the query, and `GET /api/feed`.
**Stop line:** stop and report if the feed needs a column that changes an existing table.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction, and amend `docs/ARCHITECTURE.md` and `docs/DESIGN.md` where the built result differs from what they state. The issue status stays **Open**.

**2. Functionalities**
Pieces and posts are listed together, filtered and sorted.

**3. Data structures and algorithms**
Union of public pieces and published posts with love counts; order as in `docs/ARCHITECTURE.md`, "Feed rules"; 24 a page.

**4. Testing**
Each filter and sort, ties, paging, unknown values fall back to the default, drafts and deleted items never appear, SQL order equals the core order. Fresh disposable database.

**5. Criteria and pass test**
- Signed-out reads work; no code, Clerk id or email in the answer.

**Pass test:** the named tests, `npm test` and `npm run check` pass, pushed on `feat/feed-server` and verified with `git ls-remote`.

**Result:** Built the public feed route, core choices and order, and a single union query with existing visibility and love counts. CONFIRMED by the named tests and gates. `DATABASE_URL` was set inline to the fresh local `augmentrart_s6_09` database.

- `npx tsx --test tests/feedRules.test.ts tests/feedStore.test.ts` passed 5, failed 0, skipped 0.
- `npm test` passed 151, failed 0, skipped 0.
- `npm run check` passed with 0 TypeScript errors.
- Framing clarified from the architecture's short excerpt and tie rule. Only posts carry an excerpt, limited to 20 words. Equal love counts use newest time first, then kind and slug. CONFIRMED by SQL and core ordering tests.

### Prompt S6-09.2: merge of `feat/feed-server`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/feed-server`

**1. Deliverables**
First commit: the verified merge of `feat/feed-server` into `main`, after owner sign-off. **Second commit:** flip S6-09 to **Closed** in `docs/ISSUES.md` and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; on the merged result `npm test` and `npm run check` pass (not run for a documents-only diff); the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S6-09 reads Closed.

**Result:** Merge commit `223a262d2549937f2a6b231ebe46ffc2fef6bc9c`. On the merged result, `npm test` passed 151, failed 0, skipped 0 using the fresh local `augmentrart_s6_09_merge` database. `npm run check` passed with 0 TypeScript errors. CONFIRMED by the gates.

---

## S6-10: Feed screen

- **Depends on:** S6-08, S6-09
- **Creates:** `src/web/features/feed/`
- **Changes:** `src/web/App.tsx` (route and corner link), `src/web/styles.css`, `tests/e2e/auth.spec.ts` (corner links), the documents as needed
- **GitHub number:** 81
- **Status:** Closed
- **Serves:** all four profiles
- **What changes for existing users and pieces:** The corner gains **Feed**.
- **Must not break:** corner links, home, sign-in
- **Platform goal (desktop and mobile):** Checked at 375 and 1280 pixels: the lists and cards fit with no sideways scroll. No change for a future desktop or mobile app: the API and the piece format are the same.
- **Acceptance criteria and pass test:** in Prompt S6-10.1, part 5.

### Prompt S6-10.1: build

- **Kind:** build
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `feat/feed-screen`

**1. Deliverables**
- `/feed` as in `docs/DESIGN.md`, the love button passed in from `App.tsx`.
**Stop line:** stop and report if the screen would need to filter or sort by itself.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction, and amend `docs/ARCHITECTURE.md` and `docs/DESIGN.md` where the built result differs from what they state. The issue status stays **Open**.

**2. Functionalities**
Anyone browses new pieces and posts.

**3. Data structures and algorithms**
The choice is in the address; the server orders.

**4. Testing**
A live walk of each filter and sort, More, and the empty state. Screenshots at 375 and 1280.

**5. Criteria and pass test**
- Signed out works; reload keeps the choice.

**Pass test:** the named tests, `npm test` and `npm run check` pass, pushed on `feat/feed-screen` and verified with `git ls-remote`.

**Result:** Built `/feed` (`src/web/features/feed/FeedPage.tsx`, `feedApi.ts`): **Show** and **Sort** lists held in the address, cards, **More**, the empty line, the love button passed in from `App.tsx`, and **Feed** in the corner beside **Artists**. The screen sends the choice to `GET /api/feed` and renders the answer in the order received. The issue status stays **Open**. CONFIRMED by the gates and the walk below.

- `npm test`, second run: passed 151, failed 0, skipped 0. The first run had a failure in `tests/identityRoutes.test.ts` (404 where 200 was expected) that did not recur; its cause is not known.
- `npm run check`: 0 TypeScript errors.
- `npx playwright test auth.spec.ts public.spec.ts`: passed 14, failed 4. `auth.spec.ts` passed. All 4 failures are the two assertions in `tests/e2e/public.spec.ts` (lines 26 and 57, at both widths) that expect the corner to hold only **Artists**. That file is outside this prompt's named files and is not changed. CONFIRMED (run output).
- Live walk on the built app, AI stub on, Clerk test sign-in, fresh local database `augmentrart_s6_10_2`: opened from the corner signed out; empty **Posts** reads "Nothing here yet."; 22 published posts, 1 draft post and 1 unpublished piece made through the app's routes; all nine **Show** and **Sort** pairs matched the route's order with no draft; **More** went from 24 to 28; reload and browser back kept the choice; a card's love button pressed, survived reload, was taken back, and restored the count on a failed request; no sideways scroll at 375 and 1280. The signed-in person with no artist page was not walked.
- Framing correction: the route sends text for posts only (S6-09), so post cards show two lines of text and piece cards show none. CONFIRMED (`src/server/db/feedStore.ts`).
- Follow-up fix, owner ruling Dec 16, 2026: `tests/e2e/public.spec.ts` joins the named files for this fix only. Its two corner-link assertions (lines 26 and 57) now expect **Artists**, **Feed**. `npx playwright test tests/e2e/public.spec.ts`: passed 6, failed 2. `npx playwright test tests/e2e/auth.spec.ts`: passed 12, failed 0 (auth setup included). Both on `augmentrart_s6_10_2` with the AI stub on.
- Still failing: `public.spec.ts`, "the Artists directory is public, empty by default, and fits phone and desktop widths", at both widths. Line 65 measures the height of "the link" in the corner, and the locator now resolves to two links (Playwright strict mode violation). It was hidden before by the line 57 failure. Not changed: the ruling covered the two corner-link assertions only. CONFIRMED (run output).
- Gates after the fix: `npm test` passed 151, failed 0, skipped 0; `npm run check` passed with 0 TypeScript errors.
- Second follow-up fix, owner ruling Dec 16, 2026: the height check in the Artists directory test of `tests/e2e/public.spec.ts` now measures **Artists** and **Feed** each, at least 44 pixels tall. This resolves the failure recorded above. `npx playwright test tests/e2e/public.spec.ts`: passed 8, failed 0 (auth setup included), on `augmentrart_s6_10_2` with the AI stub on. Gates after this fix: `npm test` passed 151, failed 0, skipped 0; `npm run check` passed with 0 TypeScript errors. CONFIRMED (run output).



### Prompt S6-10.2: merge of `feat/feed-screen`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/feed-screen`

**1. Deliverables**
First commit: the verified merge of `feat/feed-screen` into `main`, after owner sign-off. **Second commit:** flip S6-10 to **Closed** in `docs/ISSUES.md` and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; on the merged result `npm test` and `npm run check` pass (not run for a documents-only diff); the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S6-10 reads Closed. **Result:** Closed. Merge commit `e856ab89d6e43a64764c8577a18e17919674bd43`. CONFIRMED on the merged result with fresh local database `augmentrart_s6_10_merge`: `npm test` passed 151, failed 0, skipped 0, and `npm run check` passed with 0 TypeScript errors. Branch proof: `tests/e2e/public.spec.ts` passed 8, failed 0 at both widths on the branch tip. `tests/e2e/auth.spec.ts` passed 12, failed 0 on the previous commit, with nothing it covers changed since. The recorded walk passed filters, sorts, More from 24 to 28, reload and back retaining the choice, the empty state and no drafts. Screenshots fit at 375 and 1280 pixels.

---

## S6-11: End-to-end tests for slice 6

- **Depends on:** S6-04, S6-10
- **Creates:** `tests/e2e/posts.spec.ts`, `reactions.spec.ts`, `feed.spec.ts`
- **Changes:** `playwright.config.ts`, `tests/e2e/clickControl.spec.ts` as needed, the documents as needed
- **GitHub number:** 82
- **Status:** Closed
- **Serves:** all four profiles
- **What changes for existing users and pieces:** Nothing.
- **Must not break:** the existing specs and skip rules
- **Platform goal (desktop and mobile):** Checked at 375 and 1280 pixels: both Playwright projects run. No change for a future desktop or mobile app: the API and the piece format are the same.
- **Acceptance criteria and pass test:** in Prompt S6-11.1, part 5.

### Prompt S6-11.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `test/e2e-slice6`

**1. Deliverables**
- Post create and publish, feed filter and sort, react and un-react, signed-out views, and the negatives: another artist's post not editable, a visitor reaction refused, a registry value set by one door read back by the other.
**Stop line:** stop and report a product fault as a finding; fix it under its own issue.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction, and amend `docs/ARCHITECTURE.md` and `docs/DESIGN.md` where the built result differs from what they state. The issue status stays **Open**.

**2. Functionalities**
The slice is covered in a real browser.

**3. Data structures and algorithms**
Same shape as slices 2 to 5: phone and desktop, Chromium, signed-in flows only locally, a printed reason when skipped; specs remove what they make.

**4. Testing**
`npx playwright test` with counts recorded; fresh disposable database.

**5. Criteria and pass test**
- All pass, with each skip named.

**Pass test:** the named tests, `npm test` and `npm run check` pass, pushed on `test/e2e-slice6` and verified with `git ls-remote`. **Result:** Open.

**Build result, Dec 16, 2026.** CONFIRMED by the local gates and browser launch output below.

**1. Deliverables** — Added post, reaction and feed specs and extended the click-control spec for editor-to-AI and AI-to-editor settings. Extended both Playwright project matchers to include the three new specs. No product code changed. Framing correction — the existing cross-artist test uses a seeded piece, and the setup names only one Clerk test user. The foreign-post test creates its own post with `E2E_CLERK_SECOND_USER_EMAIL` and prints a skip reason if that second user is unavailable. The stub reads an exact placement and returns top, which the editor reads after reload.

**2. Functionalities** — The specs cover post creation and publication, public and draft access, foreign ownership, love and removal with reload, visitor refusal, feed choices and ordering, More, empty posts, and draft exclusion. The executed browser proof remains for the Claude Code lane.

**3. Data structures and algorithms** — The specs use the phone and desktop Chromium projects, local-only signed-in flows, printed skip reasons and app routes or screens for seeding and cleanup. Feed order is checked against the core comparator and the displayed route results. CONFIRMED by inspection; browser execution is pending.

**4. Testing** — `npm install` succeeded. Initial `npm test` reported 151 total, 126 passed, 0 failed, 25 skipped because DATABASE_URL was unset. On fresh disposable `augmentrart_s6_11_unit`, `DATABASE_URL=postgresql://localhost/augmentrart_s6_11_unit npm test` passed 151, failed 0, skipped 0. `npm run check` passed with 0 TypeScript errors after each run. `npx playwright test` was attempted once with the main checkout's environment sourced in the same invocation and fresh disposable `augmentrart_s6_11`. It discovered 94 tests, failed both auth setups and left 92 unrun. Chromium reported `FATAL:base/apple/mach_port_rendezvous_mac.cc:159] Check failed: kr == KERN_SUCCESS. bootstrap_check_in org.chromium.Chromium.MachPortRendezvousServer.25956: Permission denied (1100)`. No retry. CONFIRMED by launch output. The Claude Code lane must execute the suite and record its counts and skips.

**5. Criteria and pass test** — Unit and type gates passed. Browser execution is blocked in this lane as expected. No product fault was observed; no browser assertions executed. The issue stays Open for the executed proof and later owner sign-off.

**Executed run, Dec 16, 2026 (Claude Code lane).** The pass test is **not met**: 6 tests failed. CONFIRMED by the run log: `npx playwright test`, run once on a fresh clone at `fec3082` with the fresh disposable database `augmentrart_s6_11_e2e`, the main checkout's environment sourced in the same invocation and the AI stub on. 94 tests in 5.0 minutes: **83 passed, 6 failed, 5 skipped**. No retry. No spec or product code changed.

Counts are both viewport projects together.

| Spec file | Passed | Failed | Skipped |
|---|---|---|---|
| `accent.spec.ts` | 2 | 0 | 0 |
| `admin.spec.ts` | 6 | 0 | 0 |
| `ai.spec.ts` | 14 | 2 | 0 |
| `auth.setup.ts` | 2 | 0 | 0 |
| `auth.spec.ts` | 10 | 0 | 0 |
| `clickControl.spec.ts` | 4 | 0 | 0 |
| `clicks.spec.ts` | 2 | 0 | 0 |
| `directory.spec.ts` | 2 | 0 | 2 |
| `editor.spec.ts` | 2 | 0 | 0 |
| `embed.spec.ts` | 10 | 0 | 0 |
| `feed.spec.ts` | 5 | 0 | 1 |
| `posts.spec.ts` | 0 | 2 | 2 |
| `public.spec.ts` | 6 | 0 | 0 |
| `publishing.spec.ts` | 2 | 0 | 0 |
| `reactions.spec.ts` | 4 | 0 | 0 |
| `templates.spec.ts` | 10 | 0 | 0 |
| `uploads.spec.ts` | 0 | 2 | 0 |
| `workspace.spec.ts` | 2 | 0 | 0 |
| **Total** | **83** | **6** | **5** |

Skips, with the printed reason:

- `posts.spec.ts`, "another artist's post cannot be edited", phone and desktop: "E2E_CLERK_SECOND_USER_EMAIL is missing; a second test artist is needed to create a real foreign post." Designed. The foreign-post negative is therefore not proven.
- `directory.spec.ts`, "profile photo consent controls public visibility when the test user has an image", phone and desktop: "Photo visibility assertions skipped: the test user has no Clerk profile image; hasImage is false."
- `feed.spec.ts`, "empty posts view on a fresh database", desktop only (phone passed): "The posts feed already contains published posts; empty state needs a fresh disposable database." A consequence of finding S6-11-F1: the phone posts test left its published post behind.

**Finding S6-11-F1: the post create and publish test fails (phone and desktop).** `posts.spec.ts:25`, assertion at line 50: `expect((await page.request.delete('/api/writing/posts/' + slug, { headers })).ok()).toBeTruthy()`, received `false`. CONFIRMED: after the run, both posts this test made (ids 27 and 55) were `published` with `deleted_at` null, and the page snapshot read "Published." LIKELY cause, a spec fault: the URL wait `/\/workspace\/posts\/[^/]+$/` also matches `/workspace/posts/new`, so `slug` is read as `new` before the screen moves to the saved post; an earlier assertion on `/post/new` then fails, and the cleanup failure in `finally` replaces its message. The signed-out read of the published post is not proven.

**Finding S6-11-F2: the uploads test fails (phone and desktop).** `uploads.spec.ts:103`, `TypeError: The "paths[0]" argument must be of type string. Received undefined`, at `path.resolve(process.env.FILE_STORE_DIR!, otherObjectName)`. CONFIRMED by inspection, a spec or config fault: `playwright.config.ts` sets `FILE_STORE_DIR` for the web server only, not for the test process, and it was not set in this run's environment. The spec is from slice 4; this branch did not change it. The assertions after line 103 did not run.

**Finding S6-11-F3: two AI tests fail on desktop only.** `ai.spec.ts:89` (line 93) expected "You have 10 runs left today.", the page showed "You have 9 runs left today." `ai.spec.ts:152` (line 167) expected "You have 7 runs left today.", the page showed "You have 6 runs left today." CONFIRMED: after the run `ai_runs` still held two `edit` rows (ids 23 and 44), one from each viewport pass; the phone row counts against the desktop tests' daily limit. LIKELY source, a spec fault: `clicks.spec.ts` runs the stub repair and, unlike `ai.spec.ts` and `clickControl.spec.ts`, never removes its ledger row. This branch did not change `clicks.spec.ts`.

No product fault is established by this run. Each finding is to be fixed under its own ruling.

**Fix result, Dec 16, 2026 (Codex, GPT Luna 6.1, Medium).** The owner ruled all three findings in scope for S6-11.1. Status remains **Open**.

**1. Deliverables** — F1 now waits for navigation away from `/workspace/posts/new` before reading the saved slug, so the signed-out read and cleanup use the created post. F2 sets `FILE_STORE_DIR` in the Playwright process and shares it with the web server. F3 adds ledger cleanup to `clicks.spec.ts` using the same before/after ID pattern as the other AI specs. No product files changed.

**2. Functionalities** — The upload spec can read the server's file directory, and the click repair's run no longer carries into the next viewport's AI count. These are the intended fixes pending the executed browser proof.

**3. Data structures and algorithms** — F3 removes the run rows created after the spec's initial ledger ID, following `ai.spec.ts` and `clickControl.spec.ts`. This keeps the existing absolute count assertions and removes the source of the extra run. No schema changes.

**4. Testing** — CONFIRMED: `npm install` succeeded. `DATABASE_URL=postgresql://localhost/augmentrart_s6_11_fix_unit_20261216 npm test` against a fresh disposable database passed 151, failed 0, skipped 0. `npm run check` passed with 0 TypeScript errors. No browser run was attempted in this Codex lane.

**5. Criteria and pass test** — The Claude Code lane must execute the browser rerun and record its counts and skips. The issue stays Open pending that proof and owner sign-off.

**Executed re-run, Dec 16, 2026 (Claude Code lane, Claude Sonnet 5.5, Medium).** The browser suite passed with no failures. CONFIRMED by the run log: `npx playwright test`, run once on a fresh clone at `af0573ac` with the fresh disposable database `augmentrart_s6_11_e2e_2`, the main checkout's environment sourced in the same invocation and the AI stub on. 94 tests in 4.7 minutes: **90 passed, 0 failed, 4 skipped**. No retry. No spec or product code changed. `npm test` and `npm run check` were not repeated in this run; their passes at this fix are the Codex lane's, recorded above.

Counts are both viewport projects together; `auth.setup.ts` is the two sign-in setup tests.

| Spec file | Passed | Failed | Skipped |
|---|---|---|---|
| `accent.spec.ts` | 2 | 0 | 0 |
| `admin.spec.ts` | 6 | 0 | 0 |
| `ai.spec.ts` | 16 | 0 | 0 |
| `auth.setup.ts` | 2 | 0 | 0 |
| `auth.spec.ts` | 10 | 0 | 0 |
| `clickControl.spec.ts` | 4 | 0 | 0 |
| `clicks.spec.ts` | 2 | 0 | 0 |
| `directory.spec.ts` | 2 | 0 | 2 |
| `editor.spec.ts` | 2 | 0 | 0 |
| `embed.spec.ts` | 10 | 0 | 0 |
| `feed.spec.ts` | 6 | 0 | 0 |
| `posts.spec.ts` | 2 | 0 | 2 |
| `public.spec.ts` | 6 | 0 | 0 |
| `publishing.spec.ts` | 2 | 0 | 0 |
| `reactions.spec.ts` | 4 | 0 | 0 |
| `templates.spec.ts` | 10 | 0 | 0 |
| `uploads.spec.ts` | 2 | 0 | 0 |
| `workspace.spec.ts` | 2 | 0 | 0 |
| **Total** | **90** | **0** | **4** |

Skips, with the printed reason (both designed):

- `posts.spec.ts`, "another artist's post cannot be edited", phone and desktop: "E2E_CLERK_SECOND_USER_EMAIL is missing; a second test artist is needed to create a real foreign post." The foreign-post negative is therefore still not proven in a browser.
- `directory.spec.ts`, "profile photo consent controls public visibility when the test user has an image", phone and desktop: "Photo visibility assertions skipped: the test user has no Clerk profile image; hasImage is false."

The first run's third skip, the desktop empty-feed view, did not recur; that test passed on both viewports.

- **F1 held.** CONFIRMED: the post create and publish test passed on phone and desktop, including the signed-out read, and after the run no `posts` row was left with `deleted_at` null.
- **F2 held.** CONFIRMED: the uploads test passed on phone and desktop.
- **F3 held.** CONFIRMED: `ai.spec.ts` passed 16 of 16, and `ai_runs` held no rows after the run.

No new finding. As printed by `admin.spec.ts`: the configured test user is an admin, so the browser's non-admin view uses a simulated 403. The issue status stays **Open** pending owner sign-off.

### Prompt S6-11.2: merge of `test/e2e-slice6`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `test/e2e-slice6`

**1. Deliverables**
First commit: the verified merge of `test/e2e-slice6` into `main`, after owner sign-off. **Second commit:** flip S6-11 to **Closed** in `docs/ISSUES.md` and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
CONFIRMED: origin/main was `ac72f5d22a8c7fc40f9b667997cd627ca5478370` and the branch was `4a79613a4c9999b746a61b522bf99cfac6b7f1f5`. The diff contained the seven listed files. On merge `5b671be9f7831872ddc3fa66b36ef9301ec0e7c0`, `npm test` on a fresh disposable database passed 151, failed 0, skipped 0. `npm run check` passed with 0 TypeScript errors. The branch's executed browser re-run recorded 90 passed, 0 failed, 4 skipped of 94, with F1, F2 and F3 held. The cross-artist post test lacked a second test email and the profile-photo consent test lacked a Clerk profile image, each at both widths. The browser suite was not rerun for the merge.

**5. Criteria and pass test**
The merge and this close-out put S6-11 in Closed status. Verify the pushed `main` tip with `git ls-remote`. **Result:** Passed for the merged gates and recorded browser proof.

---

## S6-12: Slice 6 review and platform check

- **Depends on:** S6-11
- **Creates:** no files
- **Changes:** `docs/ISSUES.md`
- **GitHub number:** 83
- **Status:** Closed
- **Serves:** all four profiles
- **What changes for existing users and pieces:** Nothing.
- **Must not break:** nothing is edited but the record
- **Platform goal (desktop and mobile):** Checked at 375 and 1280 pixels: this issue is the platform check for the slice; a blocked place is a finding with a named fix issue.
- **Acceptance criteria and pass test:** in Prompt S6-12.1, part 5.

### Prompt S6-12.1: review run

- **Kind:** review
- **Tool:** OpenCode Go
- **Model:** Claude Haiku 5.5
- **Mode:** read and report mode, no edits
- **Branch:** none (reads `main`)

**1. Deliverables**
A findings report: each finding with file and line, a plain failure case, blocking or not.
**Stop line:** report only; no file is edited.

**2. Functionalities**
A second reading of slice 6 before deploy.

**3. Data structures and algorithms**
None built.

**4. Testing**
Owner checks on posts and reactions; post text never shown as HTML; counts; feed leaks; repair saves nothing on failure; registry parity; the click test run and its findings; no edges table; documents match code. **Platform check:** read the slice 6 code and list each place that would block a web view wrapper.

**5. Criteria and pass test**
Every check has an answer, at 375 and 1280. A clean platform list is the pass.

**Pass test:** the report is returned and `git status` is clean. **Result:** Passed. The review ran read-only in OpenCode Go and read `main` at `587c4dda766ff384a448538bf8bcb3519e2f5a80`. All ten checks passed and no finding blocks the slice 6 deploy. Tests were not run (read-only review).

**Review findings**

- **Note (check 5, non-blocking):** after the version save commits, `aiStore.finish(..., 'done')` at `src/server/features/ai/routes.ts:181` can throw. The catch then marks the run failed and returns 500 while a new version is saved, so the artist sees an error and a saved version. Recorded; no fix issue at this time.
- **Note (check 6, non-blocking):** the manual door does not check the registry value server-side. Unknown values read as `exact` in both `readSetting` and the helper, so behaviour is the same through both doors. Recorded; no fix issue at this time.
- **Note (check 7, non-blocking):** `tests/clickParity.test.ts:13` feeds the result of `readSetting` to the helper as the DOM attribute, so it does not test the attribute name the helper reads from the page; the end-to-end spec covers that path. Also, the click spec's 0 pixel re-run used the stub repair only; the real-provider repair at the anchor standard stands as recorded in S6-04 (the real-provider proof was S6-02's; the review marks the `docs/ARCHITECTURE.md` wording at line 1178 ASSUMPTION).
- **M1 (documents, non-blocking):** the wording at `docs/ARCHITECTURE.md:1178` ("runs one fixed edit ... with words held in core") does not match the code: the model returns find-and-replace edits under fixed instructions (`src/server/features/ai/routes.ts:143`, `src/core/aiInstructions.ts:25-27`). The correction is assigned to the documentation step of S6-14.
- **M2 (code, fixed by S6-14):** `docs/ARCHITECTURE.md:1178` says the repair adds the settings element with `exact`; the code overwrites any existing value (`src/server/features/ai/routes.ts:164`). Failure case: a piece holding `top` whose helper call was removed by a later JS edit is reset to `exact` by the repair.
- **M3 (code, fixed by S6-14; the review's owner decision item):** `docs/ARCHITECTURE.md` (line 1177) and `docs/DESIGN.md` (line 492) state, as a CONFIRMED ruling, that the AI door sets registry values only with the Settings target chosen. This is not enforced: `src/server/features/ai/routes.ts:155-170` guards only target `settings`, and `src/core/aiEdit.ts:5-9` restricts only `html`, `css` and `js`, so `html`, `background`, `visual-object`, `audio` and `overlay` edits can change `data-click-placement`. Failure case: target `html`, prompt "set the click placement to top"; the edit saves and the placement changes. It is visible and can be undone. **Owner ruling, Dec 16, 2026:** fix before the slice 6 deploy, as S6-14.

**Platform list (check 10).** The list is not empty; no item blocks a web view wrapper.

1. `src/web/features/posts/PostWritePage.tsx:74-79`: the unsaved-changes guard uses `beforeunload`, a capture-phase click listener and `window.confirm`; a native shell needs its own guard.
2. `src/core/clickHelper.ts:3-15`, used at `src/core/pieceDocument.ts:46`, reads DOM geometry. A web view runs it; a renderer with no DOM cannot. Browser code in a core string is not caught by `tests/boundaries.test.ts`, which checks imports only (the same pattern as `src/core/templates/`).
3. `postsApi.ts:10`, `loveApi.ts:9` and `feedApi.ts:5` use relative `/api` paths with no base-address setting; a shell not served from our origin cannot call them. This is named in `docs/ARCHITECTURE.md` (lines 1124 and 1253) as a future need, not built.
4. `PostWritePage.tsx:32`, `PostsPage.tsx:17` and `LoveButton.tsx:14` take tokens from Clerk's web SDK. The server accepts a bearer token (`src/server/index.ts:22`), so a shell needs its own Clerk token source.
5. `src/web/features/feed/FeedPage.tsx:62-64,72,77` keeps the Show and Sort choices in the page address (`useSearchParams`); a shell without an address bar must reproduce that state.

Server routes are plain JSON over HTTP with a bearer token and can be called from a shell; the render route sends `Content-Security-Policy: sandbox allow-scripts` (`src/server/routes.ts:34`).

### Prompt S6-12.2: review record

- **Kind:** documentation
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `docs/slice-6-review`

**1. Deliverables**
The findings and platform list recorded here, and a named fix issue (next free S6 key) for each blocking finding or blocked place.
- **Documentation, in the same commit:** this entry and S6-12.1's result. Status stays **Open**.

**2. Functionalities**
The owner sees what stands between slice 6 and deploy.

**3. Data structures and algorithms**
None.

**4. Testing**
Each finding checked against the code; `git diff --check` clean.

**5. Criteria and pass test**
Only `docs/ISSUES.md` changes.

**Pass test:** pushed on `docs/slice-6-review` and verified with `git ls-remote`. **Result:** Recorded on `docs/slice-6-review`, pending merge (S6-12.3). The findings and platform list stand in S6-12.1's result, each checked against the code on `main` at `587c4dda`; no code was changed. S6-14 (Settings integrity in the AI door, GitHub 85) is added after S6-13, carrying M2 and M3 and the M1 correction. **Owner ruling, Dec 16, 2026:** M3 is fixed before the slice 6 deploy, and M2 rides in the same issue. No blocked place needs a fix issue. S6-12 stays **Open**.

**Added, Dec 16, 2026 (owner ruling: both edits before the merge):** the slice 6 Order table gains the S6-14 row, and S6-13's Depends on line now names S6-14. A third edit, by a further owner ruling the same day to make the table match: the S6-13 row's Depends on cell now reads `S6-12, S6-14`.

### Prompt S6-12.3: merge of `docs/slice-6-review`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `docs/slice-6-review`

**1. Deliverables**
First commit: the verified merge of `docs/slice-6-review` into `main`, after owner sign-off. **Second commit:** flip S6-12 to **Closed** in `docs/ISSUES.md` and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; on the merged result `npm test` and `npm run check` pass (not run for a documents-only diff); the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S6-12 reads Closed. **Result:** Passed. Merge commit `0b69967` brings in only `docs/ISSUES.md` from the pinned review branch. Step 0 matched origin, both tips, the file list and issue 83 Open. The merge and close-out pass `git diff --check`; the close-out records this proof. Tests and check were not run for this documentation only change. Remote `main` is verified with `git ls-remote` after push.

---

## S6-13: Replit deploy and deployed walk

- **Depends on:** S6-12, with blocking findings settled; and S6-14 closed
- **Creates:** none
- **Changes:** `docs/ARCHITECTURE.md`, `docs/ISSUES.md`
- **GitHub number:** 84
- **Status:** Closed
- **Serves:** all four profiles
- **What changes for existing users and pieces:** Slice 6 reaches the live site.
- **Must not break:** every live piece, account and address; production data
- **Platform goal (desktop and mobile):** Checked at 375 and 1280 pixels: the walk is done at both widths with taps or clicks and typing only. No change for a future desktop or mobile app: the API and the piece format are the same.
- **Acceptance criteria and pass test:** in Prompt S6-13.1, part 5.

### Prompt S6-13.1: deploy and deployed walk

- **Kind:** deploy
- **Tool:** Claude Code, driving the owner's Chrome (Claude in Chrome)
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `feat/replit-deploy-slice6`

**1. Deliverables**
The deploy record.
1. Sync the workspace and run `npm run db:setup` so the publish-time migration diff is empty. **Never approve a publish-time migration that drops data.** Expected: additive `posts`, `post_versions`, `reactions` only.
2. Publish; signed-out smoke.
3. On `augmentrart.com`: repair Blue Hour Garden (one AI run), publish it (it answered not found on Dec 15, 2026), click test at 25, 50 and 75 percent on the live piece and on a fresh download; write and publish a post; browse the feed with a filter and a sort; love and un-love; view signed out at phone width.
4. The owner signs in by hand only where the flow needs it.
**Stop line:** stop on a failed publish, a migration that drops data, or a failed walk step; report and do not repair by guesswork.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built, the commands run, their counts and any framing correction, and amend `docs/ARCHITECTURE.md` and `docs/DESIGN.md` where the built result differs from what they state. The issue status stays **Open**.

**2. Functionalities**
Slice 6 works on the live site.

**3. Data structures and algorithms**
Production gains three tables.

**4. Testing**
Each walk step recorded with its result; this is the deployed-walk proof for hosted sign-in.

**5. Criteria and pass test**
Every walk step passes; no key value in any record.

**Pass test:** publish succeeds with no dropped data and every step passes. **Result:** Passed on Dec 16, 2026, on the second publish, after an owner-approved ledger repair. The issue stays **Open** until S6-13.2.

#### Deploy record (Dec 16, 2026)

Claude Code, Claude Sonnet 5.5, in the owner's Chrome, with the exceptions named under "Framing corrections". No key value was read or recorded. No code changed.

**Sync.** The workspace stood at `6fa9a26`, a local "Published your App" commit with no file changes, on `d200b0e`, 55 commits behind `main`. The Git pane's Pull brought it to `72df145`: that commit replayed on `8d493591`, with no file differences from `8d493591`. The Pull also pushed `72df145` to GitHub `main` (10:36 UTC). The push was not intended and was left in place.

**Setup.** `npm run db:setup` in the workspace exited 0. `posts`, `post_versions` and `reactions` then existed in the workspace database.

**First publish: failed at Promote** (`b9cd4a82`). The reviewed and approved migration was additive only: tables `post_versions`, `posts`, `reactions`, their checks and unique keys, indexes `reactions_piece_artist_kind_idx` and `reactions_post_artist_kind_idx`, and their foreign keys. No drop. Start-up then failed: `error: relation "posts" already exists` (42P07, from `migrateDatabase`), crash looping. Cause: Replit created the tables in production, and the ledger did not list `0011` or `0012`, so start-up ran `0011_posts.sql` again. The previous deployment stayed live.

**Ledger repair (owner approved, Dec 16, 2026).** Read first: the three new tables existed with 0 rows, and `schema_migrations` held 10 rows. Production editing was turned on for one statement and off again:

```sql
INSERT INTO schema_migrations (version) VALUES ('0011_posts.sql'), ('0012_reactions.sql');
```

Read back: `0011_posts.sql` (14 characters) and `0012_reactions.sql` (18), both exact matches.

**Second publish: succeeded**, with no migration review. Replit showed the app Live.

| Step | Result |
|---|---|
| Signed-out smoke: home and gallery load, corner shows Feed | Pass |
| Repair Blue Hour Garden (one AI run, "Make clicks land where I click") | Pass: "Fixed. Saved as version 3"; setting reads "Exactly where I click" |
| Publish Blue Hour Garden (without a description) | Pass |
| Click test, live piece, 25/50/75% height | Pass: each firefly's top-left corner within about 1.5 px of the click, read from zoomed screenshots |
| Click test, fresh download, 25/50/75% height | Pass: 0 px at all three, read from the page at 1280×800 |
| Write and publish a post, "Slice 6 is live" (`/post/7e8575a5-30f0-4baa-b060-ade52d755957`) | Pass |
| Feed: Pieces with Oldest first, then Everything with Oldest first | Pass: order matched `/api/feed`; the piece and the post both appeared |
| Love and un-love, Blue Hour Garden and the post | Pass: counts 0 to 1 to 0 on screen and in `/api/feed` |
| Signed out at 375: feed, post page, piece page | Pass: page width 375, no sideways scroll |

**Framing corrections.**
1. The publish-time diff was not empty after `db:setup`: the workspace and production databases are separate, so production showed its own first-time additive migration.
2. `main` for this branch is `72df145`, not `8d493591` (see Sync).
3. Signed-out checks and the downloaded-file test ran in the desktop app's built-in browser, a separate signed-out context; the download was served from `127.0.0.1`.
4. `0011_posts.sql` and `0012_reactions.sql` are not safe to run twice, against the rule in `docs/ARCHITECTURE.md`. Not fixed here; a later change should fix them.
5. Seen at 375: the moon in Blue Hour Garden is cut off at the frame's right edge. It is the piece's own layout; the page does not scroll sideways.

### Prompt S6-13.2: merge of `feat/replit-deploy-slice6`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/replit-deploy-slice6`

**1. Deliverables**
First commit: the verified merge of `feat/replit-deploy-slice6` into `main`, after owner sign-off. **Second commit:** flip S6-13 to **Closed** in `docs/ISSUES.md` and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; on the merged result `npm test` and `npm run check` pass (not run for a documents-only diff); the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S6-13 reads Closed. **Result:** Passed. Merge `70d779ed6009cae25943557aa314fc0f47970b21` joins the deploy record to main. The second publish went live after the owner approved the ledger repair; no data was dropped. Signed-out smoke, Blue Hour Garden repair and publication, live and downloaded click checks, post publication, feed filtering and sorting, love and un-love, and the 375-pixel walk all passed (see S6-13.1).

---

## S6-14: Settings integrity in the AI door

- **Depends on:** S6-12
- **Creates:** none expected (tests may add a file)
- **Changes:** the AI routes and repair path in `src/server/features/ai/`, `src/core/pieceRegistry.ts` only if the comparison needs it, their tests, `docs/ISSUES.md`, `docs/ARCHITECTURE.md`
- **GitHub number:** 85
- **Status:** Closed
- **Serves:** the Aspiring Creator and Independent Interactive Artist profiles, whose pieces carry the setting
- **What changes for existing users and pieces:** An AI edit under a target other than Settings can no longer change the click placement, and the click repair keeps a placement the artist already chose. No stored piece changes.
- **Must not break:** the Settings target door; the click repair for pieces with no settings element; all existing AI edit behaviour for the eight targets
- **Platform goal (desktop and mobile):** Server-side only; no change for a future desktop or mobile app.
- **Acceptance criteria and pass test:** in Prompt S6-14.1, part 5.

### Prompt S6-14.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/settings-integrity`

**1. Deliverables**
- (a) An AI edit under any target other than Settings whose result would change the settings element's registry values is refused with the existing no-change answer shape and saves nothing. The Settings target keeps its current behaviour in full.
- (b) The click repair keeps an existing valid registry value in the settings element; `exact` is written only when the element is absent or its value is not a registry value.
- **Documentation, in the same commit:** update this prompt's entry in `docs/ISSUES.md` with what was built and the counts, and correct the `docs/ARCHITECTURE.md` line 1178 area for M1 and M2 so the text matches the fixed code. The issue status stays **Open**.

**2. Functionalities**
Placement changes pass through one named door; a repair never loses an artist's chosen placement.

**3. Data structures and algorithms**
The comparison reads the base version's settings element and the result's settings element through the registry code (`readSetting`, `isSettingOnlyChange` and their neighbours in `src/core/pieceRegistry.ts`). No new table, no new field.

**4. Testing**
New unit tests proving: (i) a non-settings edit that changes `data-click-placement` is refused and saves nothing, for at least the `html` target and one visual target; (ii) a non-settings edit that leaves the settings element unchanged still saves; (iii) the Settings target still sets the value; (iv) the repair preserves `top` on a piece whose helper call is absent, and writes `exact` when no element exists. Gates: `npm test` and `npm run check`, run as separate commands; the test count is above 151 by the new tests, 0 failed.

**5. Criteria and pass test**
All named tests and both gates pass, and only the named files change.

**Pass test:** pushed on `fix/settings-integrity` and verified with `git ls-remote`. **Result:** Built. Non Settings edits that change stored settings values return 422 `ai_no_change` before save. Repair retains valid placement and defaults missing or invalid values to `exact`. Added four route tests. `DATABASE_URL=postgresql://localhost/augmentrart_s6_14 npm test`: 155 passed, 0 failed. `npm run check`: passed (0 TypeScript errors). Corrected the architecture description of model edits and repair placement. Issue remains Open pending owner sign-off and merge.

### Prompt S6-14.2: merge of `fix/settings-integrity`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/settings-integrity`

**1. Deliverables**
First commit: the verified merge of `fix/settings-integrity` into `main`, after owner sign-off. **Second commit:** flip S6-14 to **Closed** in `docs/ISSUES.md` and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; on the merged result `npm test` and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
Both commits are on the verified remote `main` tip and S6-14 reads Closed. **Result:** Passed. Merge `c7455ec26edf17ba57a4790b08baa4a10cfcaf57`. On the merged result, `DATABASE_URL=postgresql:///augmentrart_s6_14_merge npm test`: 155 passed, 0 failed, 0 skipped. `npm run check`: passed. Remote tip verified after push.

---

# AugmentrART issues, slice 7 (hardening and maintainability)

**Purpose:** make what is built safe, exact, fast enough and easy to change. Scope and order follow "Future slices", "Slice 7". The standing rules in `docs/ARCHITECTURE.md`, "Future work standing rules", bind every issue here: maintainability is the goal, the smallest space test, safe removal, layer guards. Code removal, code counts and vector-space size are evidence only, never a target or a pass line.

This list is a plan. It is not a go to start any issue; a planning or registry answer is a ruling to record, never an implementation go.

**GitHub issues:** Muse creates the slice 7 GitHub issues from `main` after this plan merges, before any build starts. They take numbers from 86; if a number shifts at creation, the created number governs and Muse records the mapping.

Grades: **CONFIRMED** (read in a named source), **LIKELY**, **ASSUMPTION**. "Read at `8b759738`" means read in the code for this plan; no code was run.

## Rules for every slice 7 issue

The slice 5 and slice 6 rules for every issue apply, with these additions:

- **Routing is per prompt** (owner Option B ruling, Dec 13, 2026). Documents and audit: Claude Code, Claude Sonnet 5.5. Server build and all merges: Codex, GPT Luna 6.1, Medium. Review: OpenCode Go, Claude Haiku 5.5. Deploy and deployed walk: Claude Code driving the owner's Chrome.
- **Record rule:** each implementation prompt updates its entry here in the same commit, and each merge carries a close-out commit that flips the status to **Closed**.
- **Documents:** `docs/ARCHITECTURE.md` and `docs/DESIGN.md` are amended in the same pass when the work changes what they state.
- **Safe removal:** four-part use proof (code search, route list, tests, live log window where relevant); character tests before an inner change; removal in one complete step; no dual path across the end of slice 7 without an owner ruling; nothing deleted until all checks pass; data is soft delete only.
- **Layer guards:** core imports no web or server code; web calls core rules and server routes only; routes stay thin; AI calls go through `src/server/ai/` only; each algorithm has one home and a stated bound, with timing tests for upload parsing, AI edit matching and feed reads. The sandbox stays `allow-scripts` only.
- **Screens:** an issue that touches a screen checks it at 375 and 1280 pixels.
- **No new table is planned.** An entry that needs one, or any new field, state, setting or dependency, states why nothing current can hold the case, or stops and reports.

## Order

| Key | Issue | Depends on | Build tool and model | Needs the owner |
|---|---|---|---|---|
| S7-01 | Baseline and code map | this plan merged; GitHub issues created | Claude Code, Claude Sonnet 5.5 | production read for `ai_runs`; live log window |
| S7-02 | Migration safety | S7-01 | Codex, GPT Luna 6.1 | no |
| S7-03 | Atomicity and exact counting | S7-02 | Codex, GPT Luna 6.1 | no |
| S7-04 | Security hardening | S7-03 | Codex, GPT Luna 6.1 | Clerk key identity step |
| S7-05 | Efficiency | S7-04 | Codex, GPT Luna 6.1 | no |
| S7-06 | Removal and consolidation lane | S7-05 | Codex, GPT Luna 6.1 | no |
| S7-07 | Slice 7 review | S7-06 | OpenCode Go, Claude Haiku 5.5 (review) | no |
| S7-08 | Replit deploy and deployed walk | S7-07, with blocking findings settled | Claude Code in Chrome, Claude Sonnet 5.5 | yes |

The hard dependencies are: S7-01 before S7-06 (its evidence feeds the lane), and S7-01 before the `ai_runs` part of S7-03. The rest of the straight line is a **staging choice**, kept so that no two issues edit the same files at once.

---

## Planning set (slice 7)

### Prompt S7-00: planning prompt (slice 7)

- **Kind:** planning
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** Plan Mode, documents only
- **Branch:** `docs/slice-7-planning`
- **Status:** Closed

**1. Deliverables**
This slice 7 section (S7-00 to S7-08) in `docs/ISSUES.md`, one commit, and two record corrections: the GitHub numbering record in "Future slices" now gives the numbers from 86 to slice 7, and the walk-feedback set stays unnumbered inside slice 11; the slice 7 roadmap entry points here. Muse creates the GitHub issues for slice 7 from `main` after this plan merges, before any build starts.

**2. Functionalities**
A reader can tell what slice 7 builds, in what order, what each issue proves, and which lines every issue carries. No code.

**3. Data structures and algorithms**
None built.

**4. Testing**
Documents only; no gates run. `git diff --check` is clean. The diff holds only `docs/ISSUES.md`.

**5. Criteria and pass test**
The section and both corrections are on the pushed branch with no claim against the roadmap or the Dec 16, 2026 rulings. **Pass test:** pushed on `docs/slice-7-planning` and verified with `git ls-remote`. **Result:** Closed. The plan was written on docs/slice-7-planning at 12d31286 and merged to main at ce7bc2eee673f937750b4be510a15c182064d865; GitHub issue #86 is closed with evidence comment 7792973173.

### Prompt S7-00.1: merge of `docs/slice-7-planning`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `docs/slice-7-planning`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** flip S7-00 to **Closed** in this file and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only `docs/ISSUES.md`; `git diff --check` is clean; on a documents-only diff `npm test` and `npm run check` are not run; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S7-00 reads Closed. **Result:** Closed. Both commits stand on main: the merge at ce7bc2eee673f937750b4be510a15c182064d865 and this record commit.

---

## S7-01: Baseline and code map

- **Depends on:** this plan merged; the slice 7 GitHub issues created
- **Creates:** no code files
- **Changes:** `docs/ARCHITECTURE.md` (the reserved "Code map" section and the inventories), `docs/ISSUES.md`
- **GitHub number:** #87
- **Status:** Closed
- **Target user profiles:** Curious Visitor, Tinkerer, Aspiring Creator, Independent Interactive Artist (all four), indirectly: later changes get safer
- **Platform effect:** None on the app. The code map is what a later desktop or mobile shell reads first. No screen is touched, so no width check.
- **What changes for existing users and pieces:** Nothing.
- **What must not break:** no code, data or configuration is changed by this issue; the live site and production data are only read
- **Maintainability criteria:** a new reader finds each file's one job, layer and callers in one place; every later removal can cite this evidence
- **Smallest space:** no new field, state, setting or dependency; the inventories live in `docs/ARCHITECTURE.md`, with no new document
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S7-01.1, part 5.

### Prompt S7-01.1: documentation: baseline audit

- **Kind:** documentation
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, documents and read-only checks
- **Branch:** `docs/slice-7-baseline`
- **Status:** Closed

**1. Deliverables**
- **Code map:** one line per file in `src/` and `tests/`, giving its one job, its layer and who calls it.
- **Field audit** of the seven tables `artists`, `pieces`, `piece_versions`, `files`, `ai_runs`, `posts` and `reactions`: for each column, who writes it and who reads it; `post_versions` is recorded with `posts`. For `ai_runs`, whether rows from real runs hold `input_tokens`, `output_tokens`, `started_at` and `finished_at`.
- **Settings inventory:** every setting, with its default, owner and required or optional.
- **Package audit:** one job per package, with where it is used.
- **Error table inventory:** every error code, its status, where it is raised and what the screen says.
- **Candidate list for S7-06**, each with the part of the use proof already in hand.
**Stop line:** documents and read-only checks only. A fault found is recorded and assigned to a later issue, not fixed.

**2. Functionalities**
The owner and later prompts see what is built, what is used and what is unproven, before anything changes.

**3. Data structures and algorithms**
No data change.
What is known about `ai_runs` going in: the four columns exist [`0010_ai_runs.sql`, CONFIRMED]. S5-06 read times and token counts from `ai_runs` on ten real runs in its build (its record in this file). The S5-09.1 walk read found no rows, so **the live site's runs are unproven**: that gap is missing evidence, not missing schema. The audit reads production read-only and records counts and null or zero counts only, never a prompt, a name or a key. If production holds no real run, the entry says unproven; it does not spend a run to find out without the owner's word.

**4. Testing**
Read-only checks: code search, route list, a live log window where relevant, and one read-only production query for `ai_runs` (owner present; production editing stays off). `git diff --check` is clean. No unit gates and no browser walk run, because no code changes; the pass evidence for the merge is the diff file list and the recorded query result.

**5. Criteria and pass test**
- Every file in `src/` and `tests/` has a code map line; all seven tables, every setting, every package and every error code are listed.
- The `ai_runs` question has a graded answer: recorded, not recorded, or unproven with the reason.
**Pass test:** pushed on `docs/slice-7-baseline` and verified with `git ls-remote`; only the two documents changed. **Result:** Audit delivered in this commit; the push and its remote tip are verified after the commit and reported in the run report.

**Audit result (Dec 16, 2026, read at `91ce6fc2`)**
- `docs/ARCHITECTURE.md` now holds the code map (193 files), the route list, the field audit, the settings, package and error inventories, and the S7-06 candidate list.
- **`ai_runs`: recorded** (CONFIRMED for successful runs). The owner's read-only production query (editing off) returned one group: `done`, 3 rows, with 0 null and 0 zero `input_tokens` and `output_tokens`, and 0 null `started_at` and `finished_at`. No failed run exists in production. This replaces "the live site's runs are unproven" in part 3 above.
- **S7-06 candidates:** 13 listed; 12 open and 1 (`three`) fails its use proof because it is a required peer of `@google/model-viewer`. This replaces the planning note that called it a removal candidate.
- No live log window was read: no candidate removes a route. No tests or gates were run.

**Faults recorded, none fixed here**

| Fault | Grade | Assigned to |
|---|---|---|
| A failure after the provider answered records null tokens (`catch` in both AI routes) | CONFIRMED by reading | S7-03 |
| A saved AI change can answer 500 if closing the run fails (finding A) | CONFIRMED by reading | S7-03, already listed |
| A malformed JSON body gets Express's default 400 page, not an error code; it may show a stack trace when `NODE_ENV` is not `production` | code CONFIRMED; trace ASSUMPTION | S7-04 |
| Unbounded reads: artist pieces, workspace, posts, files, and every version's full code on each editor read | CONFIRMED by reading | S7-05 |
| A provider `error` finish reads as a refusal (finding D); a missing model script answers 500 (finding C) | CONFIRMED by reading | S7-06, already listed |
| `no_artist` shows "We could not find that." on the editor and publish screens | CONFIRMED by reading | S7-06 |
| A save over the per-field code limit says only "We could not save this. Try again." | CONFIRMED by reading | S7-06 |
| An empty `AI_PROVIDER` or `AI_MODEL` replaces the default | CONFIRMED by reading | S7-06 |

### Prompt S7-01.2: merge of `docs/slice-7-baseline`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `docs/slice-7-baseline`
- **Status:** Passed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** flip S7-01 to **Closed** in this file and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only `docs/ARCHITECTURE.md` and `docs/ISSUES.md`; `git diff --check` is clean; on a documents-only diff `npm test` and `npm run check` are not run; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S7-01 reads Closed. **Result:** Passed. Merge `d189271ffd47d1a44a3a8cfbcb624fd219b71405` pushed and verified with `git ls-remote`. Origin was `https://github.com/cfornesa/augmentrart-app.git`; main was `91ce6fc23954c07a73e4507badac168fe96337a1` and branch tip was `dff9cb3812dc542d6006355b71661befc82151e9`. The diff and merge changed only `docs/ARCHITECTURE.md` and `docs/ISSUES.md`; `git diff --check` passed. The close-out changes only `docs/ISSUES.md`. No app tests were run for this documents-only merge.

---

## S7-02: Migration safety

- **Depends on:** S7-01
- **Creates:** none expected
- **Changes:** files in `src/server/db/migrations/`, `src/server/db/migrate.ts` only if a test proves a gap, `tests/migrate.test.ts`, `docs/ARCHITECTURE.md`, `docs/ISSUES.md`
- **GitHub number:** #88
- **Status:** Closed
- **Target user profiles:** Curious Visitor, Tinkerer, Aspiring Creator, Independent Interactive Artist (all four): a publish that cannot crash on start keeps the site up
- **Platform effect:** Server only. No screen, no width check, no change for a desktop or mobile app.
- **What changes for existing users and pieces:** Nothing visible. The schema on every database stays as it is.
- **What must not break:** the live schema and data; the ledger rows already recorded; the order of the files; `npm run db:setup` on an existing database
- **Maintainability criteria:** one stated rule, "every migration is safe to run twice", held by one test that covers every file, so a new migration cannot skip it
- **Smallest space:** no new table, field, setting or dependency; the existing runner and ledger hold the case
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S7-02.1, part 5.

### Prompt S7-02.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/migration-safety`
- **Status:** Closed

**1. Deliverables**
- Every migration is safe to run twice, by guards in the file.
- A test that runs each file's SQL a second time without the ledger's skip, and runs `db:setup` twice.
- A test that a failed run leaves the ledger true: earlier files recorded, the failed one absent, its SQL rolled back, and a second run finishes.
**Stop line:** stop and report if a guard would change the schema a fresh database gets, or needs a new migration that alters data.

**2. Functionalities**
A start-up that reruns a migration, as after a Replit publish that created the tables first, succeeds instead of crash looping.

**3. Data structures and algorithms**
Read at `8b759738`: `0001`, `0009` and `0010` use `IF NOT EXISTS` or a guard. The known case is `0011_posts.sql` and `0012_reactions.sql` (S6-13.1). **`0002` to `0008` are bare `ALTER TABLE ... ADD COLUMN` and are not safe to run twice either**; they are in scope. The unnamed foreign key added in `0011` needs a guard that does not depend on the constraint name production got. The runner already applies one transaction per file and records the file inside it [`migrate.ts`, CONFIRMED], so that part is proven by test, not rebuilt. Editing an applied file changes nothing on a database whose ledger lists it. Data change: none. The only changes are to migration files and their test.

**4. Testing**
**Gates:** `npm test` against a fresh disposable database (`DATABASE_URL` set inline; if the name exists use `_2`, never drop or reuse) and `npm run check`, run as separate commands. **Sign-in walk:** `tests/e2e/auth.setup.ts` with the automated Clerk test sign-in, `E2E_BASE_URL` unset. Cases: each file run twice on a fresh schema; `db:setup` twice with seed counts unchanged; an old schema with rows keeps its shape and counts; a broken second file leaves the first recorded. No screen is touched, so no width check. Merge evidence: test counts, and the column, index and constraint lists of a fresh database matching those from `main` before the change.

**5. Criteria and pass test**
- Every file passes the run-twice test; fresh-database shape is unchanged.
**Pass test:** named tests and both gates pass, pushed on `fix/migration-safety` and verified with `git ls-remote`. **Result:** Closed.

**Build result (Codex, Dec 17, 2026):** Guarded columns in 0002–0008 and tables and indexes in 0011–0012. The 0011 foreign key is checked by source and referenced columns, independent of its name. 0001, 0009 and 0010 passed replay unchanged. The runner was unchanged because the failed-second-file test confirmed rollback, accurate ledger entries and successful retry. CONFIRMED by local PostgreSQL tests.

The file replay test also renamed the 0011 key before replay. The setup test ran `db:setup` twice with unchanged counts, and the existing old-schema test preserved seeded rows. `npm test` passed 157/157 with zero skipped. `npm run check` passed with zero TypeScript errors. CONFIRMED.

Fresh databases built from main and the guarded files produced identical ordered lists of 77 columns, 23 indexes and 38 constraints, including defaults, nullability and definitions. CONFIRMED by a zero-difference comparison. No data migration was added.

The Clerk sign-in walk remains unproven in this run. The three required test credential variables were absent, so Playwright did not discover the auth setup project with `E2E_BASE_URL` unset. No production access or provider calls were made. S7-02 was closed by the merge and this close-out.


### Prompt S7-02.2: merge of `fix/migration-safety`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/migration-safety`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** flip S7-02 to **Closed** in this file and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S7-02 reads Closed. **Result:** Closed.


**Merge result (Codex, Dec 17, 2026):** CONFIRMED. Origin main was `f2d42d974153da74fe46ec2cf74b7b45d96224c3` and the branch tip was `5ef46fd2ca35833934216a195b5ae80948b04485`. The merge commit was `0318da40ba72706ec00d65fd7f651c4abd0f5f27`, pushed and verified with `git ls-remote`.

The diff contained only `docs/ARCHITECTURE.md`, `docs/ISSUES.md`, `tests/migrate.test.ts`, and migrations `0002_identity_clerk_link.sql`, `0003_soft_delete.sql`, `0004_version_graph.sql`, `0005_directory_consent.sql`, `0006_artist_photo.sql`, `0007_piece_library.sql`, `0008_artist_accent.sql`, `0011_posts.sql` and `0012_reactions.sql` under `src/server/db/migrations/`. `git diff --check` was clean. On the merged result, `npm test` passed 157, failed 0 and skipped 0 against the fresh disposable local database. `npm run check` passed. The Clerk walk was not run in this merge.

---

## S7-03: Atomicity and exact counting

- **Depends on:** S7-02; the S7-01 `ai_runs` audit
- **Creates:** none expected (tests may add a file)
- **Changes:** the publishing route and its store, `src/server/db/editorStore.ts` only to share the version write, `src/server/features/ai/routes.ts`, `src/server/db/aiStore.ts` and the provider adapter only as the audit and tests require, their tests, `docs/ARCHITECTURE.md`, `docs/ISSUES.md`
- **GitHub number:** #89
- **Status:** Closed
- **Target user profiles:** Aspiring Creator, Independent Interactive Artist, Tinkerer
- **Platform effect:** Server only. The new operation is a plain `/api` call a desktop or mobile app can use. No screen changes, so no width check beyond the sign-in walk.
- **What changes for existing users and pieces:** No visible change. A run is counted and recorded as before, and no longer answers 500 after its change was saved.
- **What must not break:** the separate save and publish routes and their screens; the publish rules; the 10 and 50 run limits; only runs that reach the provider are counted
- **Maintainability criteria:** the save rule and the publish rule each keep one home and are composed, not copied; the composed operation is testable without a screen
- **Smallest space:** no new table or state. **No new `ai_runs` field is planned:** tokens and duration fit `input_tokens`, `output_tokens`, `started_at` and `finished_at`. A field enters only if the audit proves a needed value has no column, and then this line must be rewritten with that proof
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S7-03.1, part 5.

### Prompt S7-03.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/atomic-save-and-counting`
- **Status:** Closed (merged and closed, merge `041cda9918b8734683acdb4e11099a942ace947b`)

**1. Deliverables**
- **Save and publish as one server operation**, all or nothing: a draft is saved and published; an already published piece is saved (which is already live); an archived piece is refused and nothing is saved.
- **Version creation all-or-nothing**, proven by test for create, save, restore and post save.
- **Reaction add and remove safe to repeat**, proven by test, including two requests at once.
- **`ai_runs` recording proven or repaired**, as the S7-01 audit decides. An AI change that saved is answered as a success even if closing the run row fails (slice 5 finding A), and a failure after the provider answered keeps its token counts.
**Stop line:** the editor button where publish implies save is slice 11 walk-feedback work. It is cross-named here and **not built**. Stop and report if a new column or a change to the run limits seems needed.

**2. Functionalities**
The server can save and publish in one step that cannot half happen. It has no screen caller until slice 11; until then it is proven by tests. This is not a second path for an old one: save and publish stay in use on their own.

**3. Data structures and algorithms**
Data change: none planned. The `ai_runs` writer changes only if the S7-01 audit proves values are not recorded. The reading below already shows one such path, a `catch` after the provider answered; the audit confirms it or drops it. The finding A fix is in the route's answer, not in what is recorded.
Read at `8b759738` (CONFIRMED by reading): create, save, restore and post save already run in one transaction each; `setLove` already uses an upsert and a conditional update, so tests are expected to pass without a change. In `aiStore.finish` the token arguments default to null, and both route `catch` blocks call it without them, so a failure after the provider answered records no tokens. The Mistral adapter writes 0 when the provider sends no usage, so 0 can mean "not reported". Counting stays `status <> 'not_sent'`.

**4. Testing**
**Gates:** `npm test` against a fresh disposable database (`DATABASE_URL` set inline; if the name exists use `_2`, never drop or reuse) and `npm run check`, run as separate commands. **Sign-in walk:** `tests/e2e/auth.setup.ts` with the automated Clerk test sign-in, `E2E_BASE_URL` unset. Cases: a failure injected between save and publish leaves neither; a stale base version changes nothing; another artist's piece answers not found; repeated and concurrent love and un-love give one row and a true count; a `finish` that throws after a saved edit or create still answers success and does not count twice; a run that never reached the provider is `not_sent`; a run that did records its tokens. No screen is touched. Merge evidence: test counts and the diff file list.

**5. Criteria and pass test**
- All cases pass; the limits and the public routes are unchanged.
**Pass test:** named tests and both gates pass, pushed on `fix/atomic-save-and-counting` and verified with `git ls-remote`. **Result:** Passed locally. CONFIRMED by tests against a fresh disposable
local database. `npm test` passed 164 tests with no skips and `npm run check`
passed. The composed endpoint and shared version write were added. AI routes
retain usage on failure and preserve successful saves when finalization fails.
Create, save, restore and post save rollback, plus repeated and concurrent
reactions, passed without changes to their existing transaction or reaction
implementations. The run limits and counting query remain unchanged.

The Playwright sign-in walk was not run. This clone has no .env, the Codex
process has a known Chromium launch fault for Playwright auth, and no screen
changed. The walk is outside this build's gates. No width check was needed.
The runtime was Codex in medium mode. The requested model label could not be
verified. The branch is ready for the separate merge prompt.

### Prompt S7-03.2: merge of `fix/atomic-save-and-counting`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1 (planned); runtime model label unverified
- **Mode:** Medium
- **Branch:** `fix/atomic-save-and-counting`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** flip S7-03 to **Closed** in this file and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S7-03 reads Closed. **Result:** Passed. CONFIRMED by local gates and remote verification. Merge commit `041cda9918b8734683acdb4e11099a942ace947b` was pushed and verified with `git ls-remote`.

CONFIRMED Step 0. Origin was `https://github.com/cfornesa/augmentrart-app.git`. Main was `4afaf84c4fa39face6d8cc6c49234ffb8bdc96d7` and the branch was `8a1de66835231d18e410f5507947f10cb548240f`. The diff contained only the following files, and `git diff --check` passed.

- `docs/ARCHITECTURE.md`
- `docs/ISSUES.md`
- `src/server/db/editorStore.ts`
- `src/server/db/publishingStore.ts`
- `src/server/features/ai/routes.ts`
- `src/server/features/publishing/routes.ts`
- `tests/aiRoutes.test.ts`
- `tests/atomicity.test.ts`
- `tests/publishingRoutes.test.ts`

CONFIRMED on the merged result. `npm test` passed 164, failed 0, skipped 0 against a fresh local disposable database. `npm run check` passed. Both commands used inline `DATABASE_URL`. The Playwright sign-in walk was outside this merge gate and was not run.

---

## S7-04: Security hardening

- **Depends on:** S7-03
- **Creates:** none expected (tests may add files)
- **Changes:** `src/core/fileAccess.ts`, response headers in `src/server/app.ts` or the routes, post handling only if a gap is proven, their tests, `docs/ARCHITECTURE.md`, `docs/ISSUES.md`
- **GitHub number:** #90
- **Status:** Closed
- **Target user profiles:** Curious Visitor, Tinkerer, Aspiring Creator, Independent Interactive Artist (all four)
- **Platform effect:** Server and core. Headers are served by our server, so a shell that loads pages from it gets them. The editor preview is checked at 375 and 1280.
- **What changes for existing users and pieces:** A hand-written foreign `/files/<id>` address in the editor preview no longer gets a token. Nothing else visible.
- **What must not break:** pieces that load libraries from a CDN (the p5, c2, A-Frame and three.js templates); inline piece scripts; `/embed` framing by other sites; download; own files in the editor preview; sign-in on the live site
- **Maintainability criteria:** one rule, "what counts as an app file address", has one home used by both the download and the preview
- **Smallest space:** no new table, field or setting. No sanitiser package unless the injection check proves a gap that plain text rendering cannot close
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S7-04.1, part 5.

### Prompt S7-04.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/security-hardening`
- **Status:** Closed

**1. Deliverables**
- **Post content injection check** across the post page, the feed excerpt, the writing screens and the admin list; sanitising only where the check proves a gap.
- **Download inlining recheck:** a foreign file never inlines, by another artist's id, another host, or a protocol-relative address.
- **File token gap (S4-05; tied to S4-10 finding F12, grade LIKELY), ruled:**
  - **Fix:** the preview adds a token only to an app-relative `/files/<id>` address, never to another host's.
  - **Accept:** the piece's own script can read the preview's tokens. Reason: each token opens one file of the signed-in owner for one hour, and closing it would need a different preview design. ASSUMPTION; the owner can overrule it by saying so before the merge.
- **Response header and CSP review** against the sandbox rule, with each header added or left out and why.
- **Clerk key identity for the live site, an owner step:** the owner confirms in the Clerk and Replit dashboards that augmentrart.com runs on the intended Clerk instance with its matching pair of keys. The record holds yes or no and the instance kind, never a key value.
**Stop line:** stop and report if a header would break a piece, an embed or sign-in, or if closing a gap needs a sandbox change.

**2. Functionalities**
The known gaps are closed or accepted with a reason.

**3. Data structures and algorithms**
Data change: none.
Read at `8b759738` (CONFIRMED by reading): no `dangerouslySetInnerHTML` in `src/`, and post words render as React text, so the injection check is expected to prove no gap. The download's address pattern refuses a host before `/files/` and inlines only the owner's live files (`pieceDownload.ts`); `addFileAccess` has no such guard (`fileAccess.ts`). The render and file routes set a CSP; the app pages set none. **A CSP on the app pages is inherited by the `srcdoc` piece frames** (LIKELY, browser behaviour, not tested here), so any policy is checked against a CDN template before it is kept.

**4. Testing**
**Gates:** `npm test` against a fresh disposable database (`DATABASE_URL` set inline; if the name exists use `_2`, never drop or reuse) and `npm run check`, run as separate commands. **Sign-in walk:** `tests/e2e/auth.setup.ts` with the automated Clerk test sign-in, `E2E_BASE_URL` unset. Cases: a post holding markup shows as text in all four places; foreign addresses are neither inlined nor tokened; an own file still shows in the preview; the header assertions; a CDN template piece still runs on the piece page, in the editor and embedded, at 375 and 1280. **Deployed-walk proof for sign-in:** S7-08. Merge evidence: test counts, the header list, and the owner's Clerk answer.

**5. Criteria and pass test**
- Each of the six items has a recorded result; F12 is ruled as above.
**Pass test:** named tests, both gates and the sign-in walk pass, pushed on `fix/security-hardening` and verified with `git ls-remote`. **Result:** Passed.


**Build results**

1. **CONFIRMED** Post page, feed excerpt, writing screens and admin list render strings through React text or textarea values. Browser tests show markup as text on the post page, feed and writing screen at 375 and 1280. Admin list confirmed by source reading. No sanitiser was added.
2. **CONFIRMED** Download tests cover another artist's file, another host and protocol-relative addresses. Only listed owner files inline. An own file still downloads.
3. **CONFIRMED** Preview and download share the app-relative address matcher. Foreign addresses receive no token. The own-file preview passed at both widths. **ASSUMPTION** Accept the piece's own script reading its preview token, which opens one owner file for one hour. A different preview design would be needed to close this exposure. Owner may overrule before merge.
4. **CONFIRMED** Global nosniff added and X-Powered-By disabled. Existing route CSPs retained. App-wide CSP and framing restrictions left out to preserve pieces and embeds. Header decisions and remaining policy choices are recorded in ARCHITECTURE.md.
5. **Owner answer: yes, development.** Muse, Dec 16, 2026, confirmed the intended Clerk instance and matching Replit pair. No key value recorded.
6. **CONFIRMED** Malformed API JSON returns 400 with the JSON error code `invalid_json` in every environment. Tests verify the content type and absence of stack traces. The S7-01 audit assigned this sixth item to S7-04.

**Verification** 166 unit/integration tests passed and TypeScript check passed. Automated local Clerk sign-in passed at 375 and 1280. CDN templates passed in preview, piece page and embed at both widths. External framing, own-file preview, uploads and post markup walks passed. Chromium required an outside-sandbox run after Mach port permission denial. The second-user post test was skipped because its email was unavailable. Live sign-in proof remains assigned to S7-08.

### Prompt S7-04.2: merge of `fix/security-hardening`

- **Kind:** merge
- **Tool:** Codex
- **Model:** Codex runtime, exact model label unavailable
- **Mode:** Medium requested
- **Branch:** `fix/security-hardening`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** flip S7-04 to **Closed** in this file and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Origin was `https://github.com/cfornesa/augmentrart-app.git`. Main was `e1eb8f16ee160c1731521237d19f856842fcba72` and the branch was `dce3b2833c6cedd8888e3fbb4bb0b55c29aa745a`. The diff and merge changed only `docs/ARCHITECTURE.md`, `docs/ISSUES.md`, `src/core/fileAccess.ts`, `src/core/pieceDownload.ts`, `src/server/app.ts`, `tests/e2e/posts.spec.ts`, `tests/e2e/templates.spec.ts`, `tests/e2e/uploads.spec.ts`, and `tests/securityHardening.test.ts`. The diff and merge passed `git diff --check`. On the merged result, `npm test` passed 166 of 166 tests with a fresh disposable local database and `npm run check` passed. The browser walk evidence stands in S7-04.1.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S7-04 reads Closed. **Result:** Passed. Merge `2d3ab0e3d8b8d7b292eb0a51a3f212882b06d562` was pushed and verified with `git ls-remote`. This close-out changes only `docs/ISSUES.md`; its diff check is clean. The owner accepted the recorded preview-token exposure by signing off on the merge.

---

## S7-05: Efficiency

- **Depends on:** S7-04
- **Creates:** timing tests; a numbered index migration only behind a measured query
- **Changes:** stores and routes for paging, the file routes' cache headers, the artist page only if it is paged, their tests, `docs/ARCHITECTURE.md`, `docs/ISSUES.md`
- **GitHub number:** #91
- **Status:** Closed
- **Target user profiles:** Curious Visitor first; all four
- **Platform effect:** Lighter reads help a phone and any later shell. Any touched screen is checked at 375 and 1280.
- **What changes for existing users and pieces:** Lists stay the same in content and order. A long artist page may show a "More" button.
- **What must not break:** sort and filter order; love counts; the unpublish rule (a file that stops being public must not be served from a cache); embeds; download
- **Maintainability criteria:** each list read states its bound in one place; each stall-class path has a timing test that can run alone
- **Smallest space:** no new table, field, setting or dependency; paging reuses the gallery's `limit` and `offset` shape; an index needs a measured query
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S7-05.1, part 5.

### Prompt S7-05.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/efficiency`
- **Status:** Closed (merged and closed, merge `a3bf134adac427857a6ab7b3804bf7e2bb124d31`)

**1. Deliverables**
- **Feed and gallery paging** proven; the artist page's piece list paged the same way; every other list given a stated bound.
- **Reaction count and feed sort query check** on a seeded disposable database, with the plan and time recorded; an index only where that measurement proves need.
- **File serving cache headers** checked and set.
- **model-viewer lazy load check:** a piece without a model never fetches the script.
- **Timing tests** for upload parsing, AI edit matching and feed reads, each with a stated bound.
**Stop line:** no cache for a file that can be unpublished without revalidation; no index without a measurement; stop if a new dependency seems needed.

**2. Functionalities**
Pages stay quick as the gallery grows.

**3. Data structures and algorithms**
Data change: none, or an index only, in a new migration that is safe to run twice.
Read at `8b759738` (CONFIRMED by reading): the gallery API already pages (default 24, at most 100) and the feed already pages by offset. An artist page reads all of that artist's public pieces with no limit: it gets the gallery's paging shape (ASSUMPTION). The directory and admin lists have fixed caps (200 and 500); the owner's workspace and post lists are unpaged, and their bound is recorded from the S7-01 evidence. Feed cards each call the love route although the feed item already carries the count: measure it, and change it only if the measurement shows harm. The model script is added to a piece only when a model is inserted (`pieceInsert.ts`).

**4. Testing**
**Gates:** `npm test` against a fresh disposable database (`DATABASE_URL` set inline; if the name exists use `_2`, never drop or reuse) and `npm run check`, run as separate commands. **Sign-in walk:** `tests/e2e/auth.setup.ts` with the automated Clerk test sign-in, `E2E_BASE_URL` unset. Cases: page edges with no repeat and no gap on an unchanged list; the three feed sorts; cache headers for public, private and vendor files, and 404 after unpublish; a piece with and without a model; the three timing tests, with bounds loose enough not to fail on a slow machine and tight enough to catch a quadratic path. Touched screens at 375 and 1280. Merge evidence: test counts and the query measurements.

**5. Criteria and pass test**
- Every public list has a stated bound; every index has its before and after measurement; the three timing tests pass.
**Pass test:** named tests and both gates pass, pushed on `fix/efficiency` and verified with `git ls-remote`. **Result:** Local gates and walk passed; push verification reported with the build.

**Build evidence**

- **CONFIRMED** Gallery and feed page edges and all three feed sorts passed. Artist pieces now use 24/100 limit and offset with a More button. Directory 200, admin 500, workspace 500, own posts 500, files 500.
- **CONFIRMED** Seeded measurement used 3,000 pieces, 1,000 posts, 100 artists and 27,272 reactions. EXPLAIN ANALYZE with buffers: reaction count used pieces_slug_key and reactions_piece_artist_kind_idx, with an artists sequential scan, 0.041 ms. Feed newest 46.192 ms, oldest 28.007 ms, loved 15.219 ms. Each plan used Limit → top-N heapsort → Append over 4,006 rows, with sequential scans of pieces, posts, versions and artists and indexed reaction lookups. The sort keys were UTC update time descending for newest, ascending for oldest, and count descending then time descending for loved, followed by kind and slug. Existing indexes suffice for this measurement; no migration added.
- **CONFIRMED** Twenty-four sequential love reads took 38.16 ms and 48 SQL statements. Local signed-out walk observed six extra count requests at each width, with feed visible and counts checked in approximately 941 ms phone and 929 ms desktop including navigation and authentication initialization. No feed change made in this bounded build.
- **CONFIRMED** Public file no-cache, private file private no-store, vendor public max-age=0 must-revalidate. Unpublish returns 404 for the public conditional request. Model-free frame requested no script; model frame requested the local script successfully.
- **CONFIRMED** A 101-version editor read previously fetched 413,696 code bytes. The new response was 13,641 bytes including 4,096 current code bytes and metadata only for history.
- **CONFIRMED** Timing bounds were 2,000 ms for 10,000 upload entries, 2,000 ms for 10,000 AI matching lines and 5,000 ms for three feed sorts over 1,000 pieces. Standalone test run reported 2.74, 3.26 and 170.30 ms respectively, including fixture setup for the feed.
- **CONFIRMED** `npm test` passed 171 tests with zero skips and `npm run check` passed. Local Clerk setup and targeted Chromium walk passed eight tests at 375 and 1280 after retrying outside the sandbox. The additional gallery and feed walk passed 16 tests including setup. Artist UI paging used a controlled response; database paging was verified separately.
- **CONFIRMED** Runtime was Codex with GPT-6 as identified by the session; the requested Luna variant and mode could not be independently verified.

### Prompt S7-05.2: merge of `fix/efficiency`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/efficiency`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** flip S7-05 to **Closed** in this file and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Origin was https://github.com/cfornesa/augmentrart-app.git. Main was `184fd741626a3bf0ddd284d0aede0fb2be5bd5ff` and fix/efficiency was `ccb0884b66d6b065a0b1a0732605d9bfefee27bd`. Merge `a3bf134adac427857a6ab7b3804bf7e2bb124d31` was pushed and verified with `git ls-remote`.
The diff contained 16 files, +212/-24, and `git diff --check` passed. Files were `docs/ARCHITECTURE.md`, `docs/ISSUES.md`, `src/server/app.ts`, `src/server/db/editorStore.ts`, `src/server/db/fileStore.ts`, `src/server/db/postStore.ts`, `src/server/db/store.ts`, `src/server/db/workspaceStore.ts`, `src/server/routes.ts`, `src/web/api.ts`, `src/web/screens/ArtistPage.tsx`, `tests/aiRoutes.test.ts`, `tests/e2e/public.spec.ts`, `tests/efficiency.test.ts`, `tests/fileRoutes.test.ts` and `tests/vendorRoute.test.ts`.
On the merged result, `npm test` passed 171 of 171 with zero skipped and `npm run check` passed. Both ran with the fresh local disposable database. Runtime reported by this session was GPT-6, Codex, implementation mode. The requested Luna model label and Medium effort could not be independently verified. The browser walk evidence remains in S7-05.1.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S7-05 reads Closed. **Result:** Closed.

---

## S7-06: Removal and consolidation lane

- **Depends on:** S7-01 to S7-05
- **Creates:** none expected (character tests may add files)
- **Changes:** the files each named removal or merge lists, their tests, `package.json` and the lock file for a removed package, `docs/ARCHITECTURE.md`, `docs/DESIGN.md` where its words change, `docs/ISSUES.md`
- **GitHub number:** #92
- **Status:** Closed
- **Target user profiles:** all four, indirectly; Tinkerer and Aspiring Creator for F2
- **Platform effect:** No new browser-only feature. Any touched screen is checked at 375 and 1280.
- **What changes for existing users and pieces:** Better upload messages (F2); otherwise behaviour is unchanged.
- **What must not break:** every route, screen and public address; the piece format; production data
- **Maintainability criteria:** each named change leaves one home for one rule, with its test, and no old path beside it
- **Smallest space:** net-zero or smaller by intent; any added field, state, setting or dependency is reported with its reason
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S7-06.1, part 5.

### Prompt S7-06.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `chore/removal-consolidation`
- **Status:** Closed (merged and closed, merge `3a039fb72bc0fe775c4bf45084d3ed6b4a3ee4ea`)

**1. Deliverables**
- **Named removals and merges** from the S7-01 evidence, listed in this entry before the first removal, each with its four-part use proof and character tests written first, each removed in one complete step.
- **Candidates seen while planning** (LIKELY until S7-01 proves them): the `three` package, which no source or test file imports (templates load three.js from a CDN); one database pool per store; the reader wiring repeated for each route group in `app.ts`.
- **Earlier findings, ruled.** Proposed by this plan; the owner can overrule before the merge. Each was checked by reading at `8b759738` unless marked.

| Finding | What it is | Ruling |
|---|---|---|
| S4 F2 | wrong words for a role mismatch | **Fix** |
| S4 F3 | name cut can split a character | **Fix** |
| S4 F4 | delete warning has no test | **Fix:** add the test |
| S4 F5 | access-rule proofs missing | **Fix:** add the missing tests (LIKELY partly covered since) |
| S4 F6 | migration never run twice in a test | **Fixed by S7-02** |
| S4 F7 | design text against slice 3 code | **Closed** already by the slice 4 doc pass |
| S4 F8 | upload sends the browser's file type | **Fix:** send what the design says |
| S4 F9 | "10 MB" typed three times | **Fix:** one home |
| S4 F10 | uploads spec writes to any database | **Fix:** guard it as the other specs are guarded |
| S4 F11 | file stream left open on client abort | **Fix** |
| S4 F12 | preview token gaps | **Ruled in S7-04** |
| S5 A | edit saved, answer 500 | **Fixed by S7-03** |
| S5 C | missing model script answers 500 | **Fix:** answer 503 `storage_unavailable` |
| S5 D | provider fault reads as a refusal | **Fix:** answer `ai_unavailable`; check the SDK's finish values |

(S5 B was fixed by S5-14.)

- **Brittle test repairs:** tests count by rule, not by fixed totals (LIKELY cases: the migration file list and count in `tests/migrate.test.ts`; the fixed "runs left today" numbers in `tests/e2e/ai.spec.ts`).
**Stop line:** no removal without its four-part proof; a candidate that fails the proof stays and is recorded. Slice 1 files are not moved.


**Working list (CONFIRMED from S7-01 baseline; recheck before changes)**

| # | Candidate | Code | Routes | Tests | Log | Standing |
|---|---|---|---|---|---|---|
| C1 | Remove the `three` package | no import | not a route; `model-viewer` is served | `vendorRoute.test.ts` covers the served script | not read | **Fails: stays.** It is a required peer of `@google/model-viewer`, pinned on purpose |
| C2 | One database pool for all stores | `index.ts` builds 13 pools | all routes | store tests build their own pool; the wiring has none | not read | open |
| C3 | One reader object for route groups in `app.ts` | `readUserId` wired 9 times, `configured` 8 | all signed-in routes keep their paths | route tests cover each group | not needed | open |
| C4 | One "artist id or refuse" helper | repeated in AI, editor, posts, publishing, workspace and upload routes | same | guard answers tested per group | not needed | open |
| C5 | One home for the AI output limit and timeout | `AI_LIMITS.outputTokens` and `timeoutMs` unused; adapter types both numbers | AI routes | no test of the adapter's numbers | not needed | open |
| C6 | Remove `isPublicPiece`, `PIECE_STATUSES` and unused parts of `core/piece.ts` | `isPublicPiece` only from a test; `PIECE_STATUSES` used only for the type beside it | none | one test in `pieceDocument.test.ts` moves or goes | not needed | open |
| C7 | Drop the pre-0005 `to_jsonb` read in `adminStore` | two queries; the column always exists after `db:setup` | admin lists | `adminStore.test.ts`, `adminRoutes.test.ts` | not needed | open |
| C8 | Make `listPosts` and `setPostDeleted` required on `AdminStore` | optional in the type, called with `!` | admin post routes | admin route and post store tests | not needed | open |
| C9 | One HTML-escape function | the same body in `pieceDocument.ts` and `pieceInsert.ts` | none | both files tested | not needed | open |
| C10 | One setting-value pattern in `pieceRegistry.ts` | written three times | AI edit | registry and parity tests | not needed | open |
| C11 | One home for "a piece is public" in SQL | repeated in `store`, `feedStore`, `reactionStore`, `fileStore`, `postStore` with small differences | public reads | store tests for each | not needed | open; prove the differences first |
| C12 | One web request helper | nine feature API files repeat fetch, headers and an error class | all | browser specs; few unit tests | not needed | open; shared home must not be a feature |
| C13 | One home for the AI error sentences | `CreatePage` and `EditorPage` repeat them | AI routes | `e2e/ai.spec.ts` | not needed | open |


| Finding | Code / route / test proof to check | Log |
|---|---|---|
| S4 F2 | uploads UI / upload routes / uploads.spec | Not needed unless route or address removed |
| S4 F3 | upload name rules / upload routes / uploadRules tests | Not needed unless route or address removed |
| S4 F4 | uploads UI / delete route / uploads.spec | Not needed unless route or address removed |
| S4 F5 | file access rules / download routes / access tests | Not needed unless route or address removed |
| S4 F6 | migration runner / no route / migrate.test | Not needed unless route or address removed |
| S4 F7 | design docs / no route / slice 4 doc pass | Not needed unless route or address removed |
| S4 F8 | uploads API / upload route / uploads.spec | Not needed unless route or address removed |
| S4 F9 | upload rules and UI / upload route / upload tests | Not needed unless route or address removed |
| S4 F10 | uploads spec / upload routes / database guards | Not needed unless route or address removed |
| S4 F11 | download stream / download route / download tests | Not needed unless route or address removed |
| S4 F12 | preview rules / preview route / S7-04 tests | Not needed unless route or address removed |
| S5 A | AI routes / AI edit / aiRoutes.test | Not needed unless route or address removed |
| S5 B | AI UI / AI routes / ai.spec | Not needed unless route or address removed |
| S5 C | vendor route / model script / vendorRoute.test | Not needed unless route or address removed |
| S5 D | Mistral adapter / AI routes / aiGenerate.test | Not needed unless route or address removed |
| no_artist | editor and publish screens / editor and publish routes / screen specs | Not needed unless route or address removed |
| code limit | editor save / editor routes / editorRoutes.test | Not needed unless route or address removed |
| empty defaults | AI configuration / startup / AI tests | Not needed unless route or address removed |

**2. Functionalities**
The same app, easier to change, with the small known faults closed.

**3. Data structures and algorithms**
Data change: none. Nothing is dropped from any database; data stays soft delete only. Each merge of repeated code gives one algorithm one home.

**4. Testing**
**Gates:** `npm test` against a fresh disposable database (`DATABASE_URL` set inline; if the name exists use `_2`, never drop or reuse) and `npm run check`, run as separate commands. **Sign-in walk:** `tests/e2e/auth.setup.ts` with the automated Clerk test sign-in, `E2E_BASE_URL` unset. Character tests pass before and after each change. Each removal records its code search, route list, test and, where relevant, live log evidence. Touched screens at 375 and 1280. Merge evidence: test counts, the proofs, and the paths, fields and dependencies added and removed with reasons.

**5. Criteria and pass test**
- Every finding in the table ends as fixed, removed or accepted with its reason; every removal has its four parts; no dual path remains.
- The pass line is maintainability, never an amount removed.
**Pass test:** both gates and the sign-in walk pass, pushed on `chore/removal-consolidation` and verified with `git ls-remote`.

**Result:** Gates passed. CONFIRMED. `npm test` passed 175 tests with no skips against the disposable local database. `npm run check` passed. The local Clerk walk passed 26 cases at 375 and 1280, including AI creation and editing with the stub. The final upload rerun passed 4 cases including unpublish and private access. The first sandbox Chromium launch was denied by macOS and the outside-sandbox retry succeeded. Runtime was Codex, GPT-6, implementation mode. The requested GPT Luna 6.1 label could not be verified.

**Candidate outcomes and use proof**

CONFIRMED by source search, the unchanged route list above, and the named tests below. No route or public address was removed. Live logs were not needed. The baseline table above records the pre-change proof.

| Item | Outcome and proof |
|---|---|
| C1 | Kept. The required model-viewer peer remains pinned as established by S7-01. Vendor route and its test remain. |
| C2 | Merged. `index.ts` creates one pool via `db/pool.ts`; all store factories accept it. All store tests pass. |
| C3 | Merged. `app.ts` caches readers by lookup; distinct test lookups remain supported. Route tests pass. |
| C4 | Merged. `artistIdOrRespond` supplies the repeated response guard in AI, editor, publishing, workspace and posts. Existing `requireArtist` remains the upload and download guard. Route guard tests pass. |
| C5 | Merged. Mistral reads `AI_LIMITS` for tokens and timeouts. AI tests pass. |
| C6 | Removed unused status list and `isPublicPiece`. Piece types remain in use by stores and document generation. Public store tests cover visibility. |
| C7 | Removed both pre-0005 reads in admin. Admin store and route tests pass after migrations. |
| C8 | Required both admin post methods and removed non-null assertions. Admin route tests pass. |
| C9 | Merged escaping in `pieceDocument.ts`; insertion imports the same function. Document and download tests pass. |
| C10 | Merged setting-value extraction in `pieceRegistry.ts`. Registry and parity tests pass. |
| C11 | Merged the piece status and soft-delete condition in `db/publicPiece.ts`. Store and feed join versions, reactions also handle posts, files constrain artist and referenced code, and posts have their own ownership checks. These differences remain at the call sites. All five store test groups pass. |
| C12 | Merged request headers and JSON handling in `src/web/request.ts`. Feature response validation and binary upload and download handling remain local. Both browser widths pass. |
| C13 | Merged shared creation and edit sentences in `src/web/aiSentences.ts`; editor-only sentences remain in the editor. AI browser tests pass. |

**Finding outcomes**

| Finding | Result |
|---|---|
| S4 F2 | Fixed. Byte-detected role mismatch answers `role_mismatch` and shows the design sentence. Upload route and browser tests pass. |
| S4 F3 | Fixed. Name truncation retains complete Unicode code points. Upload rules test passes. |
| S4 F4 | Fixed by tests of the delete warning for unused, draft and public pieces. |
| S4 F5 | Fixed by a valid private-file token test and the browser unpublish-to-404 check. Existing ownership tests cover the remaining cases. |
| S4 F6 | Already fixed by S7-02. Migration tests run each migration twice. |
| S4 F7 | Already closed by the slice 4 documentation pass. No version data changes here. |
| S4 F8 | Fixed. Uploads send `application/octet-stream`. |
| S4 F9 | Fixed. Upload size wording derives from `MAX_UPLOAD_BYTES`. |
| S4 F10 | Fixed. Upload browser tests skip non-local or missing database URLs. |
| S4 F11 | Fixed. Response close destroys the stream; a client-disconnect test passes. |
| S4 F12 | Accepted as ruled in S7-04. Preview token limitations remain recorded. |
| S5 A | Already fixed by S7-03. Saved changes remain successful if run finalization fails. |
| S5 B | Already fixed by S5-14. Browser ledger cleanup remains in place. |
| S5 C | Fixed. Missing model script answers 503 `storage_unavailable`. Download route test passes. |
| S5 D | Fixed. SDK 4.1.0 defines `error` as a finish value. The adapter maps it to `ai_unavailable`; generator test passes. |
| no_artist | Fixed. Editor and publish show the artist setup sentence and account link. Browser tests pass. |
| Code limit | Fixed. Editor names the per-field character limit before saving. |
| Empty defaults | Fixed. Empty provider and model values use the ruled defaults. |

**Test repairs.** Migration expectations derive from the sorted migration files. AI browser counts derive from `AI_LIMITS`. The migration and browser gates pass.

**Paths, fields and dependencies.** Added `src/server/db/pool.ts` for pool ownership, `src/server/db/publicPiece.ts` for the SQL condition, `src/web/request.ts` for shared requests, and `src/web/aiSentences.ts` for shared wording. No tracked paths or database fields were removed. No database fields, settings or package dependencies were added or removed. The `role_mismatch` response code distinguishes valid files of the wrong kind. The shared request error retains status, code and optional field for existing callers. Removed duplicate helpers and obsolete reads as listed above. `docs/DESIGN.md` needed no wording changes because the upload and artist messages already match it.

### Prompt S7-06.2: merge of `chore/removal-consolidation`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `chore/removal-consolidation`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** flip S7-06 to **Closed** in this file and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files this issue names; `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S7-06 reads Closed. **Result:** Passed.

**Merge proof — CONFIRMED.** Origin was `https://github.com/cfornesa/augmentrart-app.git`. Main was `fd2ca2454b97787011535f9515459539afae60ef` and the branch tip was `17ab13e3fbd00d693e9c9f61897597a0ec25a87c`. Merge commit `3a039fb72bc0fe775c4bf45084d3ed6b4a3ee4ea` was pushed and verified with `git ls-remote`. The diff contained 62 files, +463/−391, all within the recorded candidates, findings, test repairs and documents. The full file list is available from `git diff --name-only 3a039fb72bc0fe775c4bf45084d3ed6b4a3ee4ea^1 3a039fb72bc0fe775c4bf45084d3ed6b4a3ee4ea`. The merge diff passed `git diff --check`. Against a fresh local disposable database, `npm test` passed 175 tests with zero skips and `npm run check` passed. The browser evidence remains in S7-06.1. Runtime was Codex, GPT-6, implementation mode. The requested GPT Luna 6.1 label could not be verified.

---

## S7-07: Slice 7 review

- **Depends on:** S7-06
- **Creates:** no files
- **Changes:** `docs/ISSUES.md`
- **GitHub number:** #93
- **Status:** Closed
- **Target user profiles:** Curious Visitor, Tinkerer, Aspiring Creator, Independent Interactive Artist (all four)
- **Platform effect:** This is the platform check for the slice: list any new place that would block a web view, at 375 and 1280.
- **What changes for existing users and pieces:** Nothing.
- **What must not break:** nothing is edited but the record
- **Maintainability criteria:** the report shows, for each change, where the rule is found, that it changes in one place, can be tested alone, and left no old path
- **Smallest space:** the report lists every field, state, setting and dependency added, with why no current one could hold it
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S7-07.1, part 5.

### Prompt S7-07.1: review

- **Kind:** review
- **Tool:** OpenCode Go
- **Model:** Claude Haiku 5.5
- **Mode:** read and report, no edits
- **Branch:** none (reads `main`)
- **Status:** Review complete

**1. Deliverables**
A findings report: each finding with file and line, a plain failure case, blocking or not. It includes the **maintainability evidence report**: paths, fields and states, and dependencies added and removed, with a reason for any net growth.
**Stop line:** report only; no file is edited.

**2. Functionalities**
A second reading of slice 7 before deploy.

**3. Data structures and algorithms**
None built.

**4. Testing**
Checks: the standing rules and layer guards; each removal's four-part proof; no dual path; migrations safe to run twice; save and publish all-or-nothing; headers, sandbox and token rule; bounds and timing tests; documents match code; touched screens at 375 and 1280. Read-only, so it says plainly which gates and walks it did not run.

**5. Criteria and pass test**
Every check has an answer.
**Pass test:** the report is returned and `git status` is clean. **Result:** Passed. Report returned with one blocking and twelve non-blocking findings.

**Review record (S7-07.1), recorded by S7-07.2**

- **Run as reported:** OpenCode Go; model `claude-haiku-5-5` as stated by the runner's environment, unverified from tools; read and report, no edits.
- **Commit read:** `92de48dccf9aab0c0013b91720634f6e856e5b30`.
- **Reading copy:** fresh clone, detached; `git status` clean at the end; owner checkout untouched.
- **Not run:** `npm test`, `npm run check`, every browser walk (375 and 1280), the Clerk sign-in walk, the deployed walk and all database tests. No server was started and no database was touched. The Mistral SDK was not read because the clone had no `node_modules`.
- **Outcome:** one blocking finding (B1) and twelve non-blocking findings (N1 to N12).

S7-07.2 checked each finding by reading the code at the same commit. For B1 it also ran the matcher expression from `src/core/fileAccess.ts` against sample strings in Node. No other test, server or browser was run. Grades below are for the claims as checked.

**Findings**

- **B1, BLOCKING.** `src/core/fileAccess.ts:2` (matcher) and `:4-8` (`addFileAccess`). The lookbehind `(?<![A-Za-z0-9._~:\/-])` does not exclude `=`, `?`, `#` or `&`. A piece containing `<img src="https://elsewhere.test/?x=/files/<id>">`, where `<id>` is one of the owner's private files, gets the preview token appended inside the foreign URL, so the foreign host receives the owner's one-hour token in its request query. The download also rewrites that id to a data URI inside the foreign URL (`src/core/pieceDownload.ts:20-23`). Not tested: `tests/securityHardening.test.ts:10-20` covers the `https://`, `//host` and `//files/` forms and another owner's id; `tests/fileAccess.test.ts` has no foreign URL case. Matching and appending: CONFIRMED (reading, and the expression run on the query, fragment and `&` forms; it also matches after `=` in a foreign path, such as `https://elsewhere.test/a=/files/<id>`). The outbound leak: LIKELY (no browser run). It breaks the S7-04 ruling that a token goes only to app-relative addresses, never to another host's; the accepted S7-04 exposure covers only the piece's own script reading tokens. **Fix path:** GitHub issue #95 and the S7-09 entry below. The owner may overrule. **S7-08 deploy waits for S7-09.**
- **N1, not blocking.** `src/server/db/fileStore.ts:65-67` (`usedIn`) and `:90-103` (`findForServing`, pattern at `:99`). A second file-address rule, in SQL: `'/files/' || id || '([^0-9a-fA-F]|$)'`, with no lookbehind, so a trailing `/` is accepted. A public piece containing `https://elsewhere.test/files/<id>`, where `<id>` is the same artist's private file, makes that file servable with no token (`is_public` true, `Cache-Control: no-cache`) and lists the file as used in that piece. CONFIRMED by reading. Not blocking: the owner's own file and a random id. It breaks the "one home" claim, and `docs/ARCHITECTURE.md:1858` does not mention this rule.
- **N2, not blocking.** `src/server/db/fileStore.ts:69` (`ORDER BY created_at, id LIMIT 500`), used by `src/server/features/download/routes.ts:35` and `src/server/features/uploads/routes.ts:56`. Over 500 live files, only the oldest 500 return: a piece using a newer file downloads at 200 with an unresolved `/files/<id>`, and the newest uploads are missing from the list and picker. CONFIRMED by reading. The bound is recorded; its consequence was not.
- **N3, not blocking.** `src/server/ai/generate.ts:52`. A provider throw with no `reachedProvider` property defaults to `true`, so a failure before the request left is recorded as `failed` and counted toward the 10 and 50 daily limits, against "only runs that reach the provider count". The default: CONFIRMED. That the Mistral SDK throws such errors before sending: ASSUMPTION (SDK not read). It over-counts, the safe direction for cost.
- **N4, not blocking.** `src/server/db/editorStore.ts:38-40`. The editor read returns metadata for every live version with no `LIMIT`; `tests/efficiency.test.ts:78-86` asserts `versions.length === 101`, which locks in the unbounded list. The S7-05 deliverable "every other list given a stated bound" is not met here. CONFIRMED by reading.
- **N5, not blocking.** `src/server/features/ai/routes.ts:33-35` with `src/server/db/aiStore.ts:22-25`. If `finish` throws after a saved change, the run stays `running`; the stale sweep later marks it `failed` with `ai_timeout`, a wrong label for a saved change. It is still counted once. CONFIRMED by reading. Rare: it needs a database error.
- **N6, not blocking.** `src/web/api.ts:32`, `:38`, `:46`. The public gallery, piece and artist reads call `fetch` directly, not through `src/web/request.ts`, and throw plain `Error`: a second request path, so C12 is partial. CONFIRMED by reading.
- **N7, not blocking.** `src/server/db/fileStore.ts:27`, `:82`. `findLiveForLiveArtist` has no production caller; only `tests/fileStore.test.ts:36-51` and `tests/uploadRoutes.test.ts:37` name it. Dead code, on no candidate list. CONFIRMED by search.
- **N8, not blocking.** `src/server/app.ts:123-126` (the `invalid_json` handler covers `/api` only) and `:83` (`express.json` is global). Malformed JSON on a non-`/api` path reaches Express's default handler. The scope: CONFIRMED. That a stack trace shows depends on `NODE_ENV`: ASSUMPTION. No non-`/api` route reads a body.
- **N9, not blocking.** `src/server/ai/providers/mistral.ts:30-40`. A stream that throws midway loses the token counts read so far; usage returns only on success, so the failure path records null tokens. LIKELY by reading.
- **N10, not blocking.** `docs/ARCHITECTURE.md:1820-1831`. The candidate table still reads "open" for C2 to C13; the text above it says it is a baseline and points to this file for outcomes. CONFIRMED. Drift.
- **N11, not blocking.** `docs/ARCHITECTURE.md:762` says file routes answer 503 `storage_unavailable`, but the serving route `GET /files/:id` answers 404 when the store or storage is missing (`src/server/features/uploads/routes.ts:77`, `:89`). The upload routes do answer 503. CONFIRMED. Predates slice 7.
- **N12, not blocking.** The status lines of Prompts S7-03.1, S7-05.1 and S7-06.1 still read as built and unmerged. CONFIRMED; corrected by S7-07.2 from the merge hashes recorded in S7-03.2, S7-05.2 and S7-06.2. **Correction to the report:** it says the parent entries had closed. S7-03 and S7-06 read Closed, but the S7-05 entry header still reads "Built on `fix/efficiency`, awaiting owner sign-off and merge", although S7-05.2 reads Closed with merge `a3bf134a`. That header is not changed here (outside this prompt's scope).

**Maintainability evidence report** (scope `91ce6fc2..92de48dc`)

- **Paths added (code):** `src/server/db/pool.ts`, `src/server/db/publicPiece.ts`, `src/web/request.ts`, `src/web/aiSentences.ts` (the four shared homes, matching the S7-06 record). **Test files added:** `tests/atomicity.test.ts`, `tests/efficiency.test.ts`, `tests/securityHardening.test.ts` (carried by the S7-03, S7-05 and S7-04 records, not the S7-06 record).
- **Paths removed:** none. **Migrations:** no file added; `0002` to `0008`, `0011` and `0012` edited for guards only; no column or table added. **Database fields:** none added or removed; `ai_runs` columns unchanged.
- **Response codes and states:** new `invalid_json` (400, `src/server/app.ts:125`); new `role_mismatch` (415, `src/server/features/uploads/routes.ts:33`); new route `POST /api/publishing/pieces/:slug/save-and-publish` (`src/server/features/publishing/routes.ts:38`), with no screen caller until slice 11.
- **Headers:** global `nosniff` added (`src/server/app.ts:62-65`); `X-Powered-By` disabled (`:61`); file cache headers changed (`src/server/features/uploads/routes.ts:83`).
- **Symbols removed (S7-06):** `PIECE_STATUSES`, `isPublicPiece`, the local `escapeAttribute`, the local `deleteWarning`, the pre-0005 `to_jsonb` reads.
- **Settings:** none added; `AI_PROVIDER` and `AI_MODEL` fall back on empty values through `||` (`src/server/ai/generate.ts:28-29`, `src/server/index.ts:37-38`). **Dependencies:** none added or removed; `package.json` and the lock file unchanged in the slice; `three` kept (C1).
- **Net growth:** `src` and `tests` 84 files, +950/-467; docs 2 files, +780/-39. Reasons: three new test files carrying the timing, atomicity and header proofs; the composed save-and-publish route; artist paging with a More button; migration guards. S7-06 alone: 62 files, +463/-391, net +72.
- **Cross-check with the S7-06 record:** agrees on the four shared-home paths, on no database field, setting or dependency added or removed, and on no tracked path removed. Disagrees on "one home" for file addresses: B1 and N1 show two rules.

**Check answers** (short form; the full report stands in the S7-07.1 runner's answer)

1. Layer guards: CONFIRMED (boundaries tests; AI only under `src/server/ai`; piece format unchanged).
2. Removals and merges: C1 kept, CONFIRMED. C2 CONFIRMED with a residual (store factories can still build their own pool from a connection string, `src/server/db/pool.ts:8-9`; no production caller). C3 CONFIRMED. C4 partial (uploads and download keep an inline guard; two response shapes remain; S7-07.2 also found reaction routes calling `requireArtist` directly). C5 to C10 CONFIRMED. C11 partial (post conditions and the SQL address rule remain elsewhere, N1). C12 partial (N6). C13 CONFIRMED. The four-part proofs stand as outcome lines; the test-first claim is ASSUMPTION (one commit, so history cannot show the order). Dual paths remain only in C12 (`api.ts`), N1, N7 and C4's inline guards. Findings: N1, N6, N7.
3. Migrations safe to run twice: CONFIRMED (guards in `0002` to `0008`, the `0011` DO block and `0012`; `0001` already guarded; `migrate.ts` unchanged; the twice-run test stands, not run). No finding.
4. Save and publish all-or-nothing: CONFIRMED with caveat N5 (one transaction in the publishing store; archived refused before any write; reaction writes are single statements; a finalization failure still answers success).
5. Security: FAILS on the matcher point (B1). The rest CONFIRMED: post markup shows as text; foreign files never inline in a download, apart from the B1 case (the public file route serves any artist's public file inline by design, with limited content types and a sandbox CSP); `nosniff` and `X-Powered-By`; malformed JSON for `/api` (N8 noted for other paths); sandbox is `allow-scripts` only.
6. Bounds and timing: CONFIRMED except the editor version list (N4). Cache headers match; the editor read carries no historical code.
7. AI counting: CONFIRMED with gaps N3 and N9; empty provider and model values fall back, CONFIRMED.
8. Documents match code: agree except the silence on the SQL address rule at `docs/ARCHITECTURE.md:1858` (N1), the candidate table (N10) and the file-route status line (N11).
9. Platform: no new place found by reading that would block a web view at 375 or 1280; `styles.css` unchanged in the slice; no browser was run. No finding.
10. The record agrees except four claims: the S7-04 token claim (B1), the S7-06 one-home claim for file addresses (N1), the S7-05 every-list-bound claim (N4) and the S7-06 C12 one-helper claim (N6). Test counts, browser walks, the `no_artist` sentence and the test-first claim were not verified.

**Reading corrections.** N7 points to the interface at `src/server/db/fileStore.ts:22` and implementation at 82. The source and test diff has 84 changed paths, +950/−467; two additional documentation paths bring the total to 86. Runtime for S7-07.2 is Codex in this session. The exact model and effort could not be independently verified.

### Prompt S7-07.2: documentation: review record

- **Kind:** documentation
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `docs/slice-7-review`
- **Status:** Closed

**1. Deliverables**
The findings and evidence report recorded here, and a named fix issue for each blocking finding.

**2. Functionalities**
The owner sees what stands between slice 7 and deploy.

**3. Data structures and algorithms**
None.

**4. Testing**
Each finding is checked against the code; `git diff --check` clean.

**5. Criteria and pass test**
Only `docs/ISSUES.md` changes.
**Pass test:** pushed on `docs/slice-7-review` and verified with `git ls-remote`. **Result:** Open.

### Prompt S7-07.3: merge of `docs/slice-7-review`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `docs/slice-7-review`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** flip S7-07 to **Closed** in this file and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only `docs/ISSUES.md`; `git diff --check` is clean; on a documents-only diff `npm test` and `npm run check` are not run; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S7-07 reads Closed. **Result:** Merge `fff224301abaca0dd4284ffcfe6482337ebc7eb0` pushed and verified with `git ls-remote`. Origin main was `92de48dccf9aab0c0013b91720634f6e856e5b30`; branch tip was `c8673d203326e856eb283910d16f488fb4b548bc`. The diff was solely `docs/ISSUES.md` (+130/-6), and `git diff --check` passed. Runtime: Codex; exact model label unavailable. Close-out verification follows the push.

---

## S7-09: File token matcher fix

- **Depends on:** S7-07
- **Creates:** none expected
- **Changes:** `src/core/fileAccess.ts`, its callers in preview and download only where the fix requires, their tests, `docs/ISSUES.md`
- **GitHub number:** #95
- **Status:** Closed
- **Target user profiles:** Curious Visitor, Tinkerer, Aspiring Creator, Independent Interactive Artist (all four): the token protects every artist's private files
- **Platform effect:** None. A core matcher change, read at 375 and 1280 in its walk.
- **What changes for existing users and pieces:** Nothing visible.
- **What must not break:** every legitimate app-relative file address keeps working in preview and download
- **Maintainability criteria:** the matcher stays the one home for the address rule
- **Smallest space:** no new table, field, setting or dependency
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S7-09.1, part 5.
- **Source:** finding B1 of the S7-07.1 review, recorded in S7-07. S7-08 deploy waits for this entry.

### Prompt S7-09.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/file-token-matcher`
- **Status:** Closed

**1. Deliverables**
- The matcher never matches an address inside a foreign URL, including its query and fragment.
- A character test, written first in `tests/securityHardening.test.ts`, for the query-embedded and fragment cases: it fails before the fix and passes after.
- This entry updated in the same commit as the build. **CONFIRMED file list** `src/core/fileAccess.ts`, `tests/securityHardening.test.ts`, `tests/e2e/uploads.spec.ts`, `docs/ISSUES.md`.

**Scope:** `src/core/fileAccess.ts`, its callers in preview and download only where the fix requires, and tests (`tests/securityHardening.test.ts` first).

**2. Functionalities**
No token is appended and no data URI is inlined inside a foreign URL. Every legitimate app-relative form keeps working: quoted and unquoted attributes, CSS `url()`, script strings, and addresses with their own query.

**3. Data structures and algorithms**
Data change: none. One matching rule changes, in its one home. An unquoted attribute puts `=` directly before a legitimate address, so excluding `=` alone would break a required form.

**4. Testing**
**Gates:** `npm test` on a fresh disposable database (`DATABASE_URL` set inline, `augmentrart_s7_09_test`, `_2` as fallback; never drop or reuse; starting `postgresql@17` is allowed, start only) and `npm run check`. **Sign-in walk:** the automated Clerk test sign-in at 375 and 1280 with the proven recipe: the three test variables sourced from the main checkout `.env` inside the same single invocation; `E2E_PORT` if the port is held; rerun outside the sandbox if Chromium cannot launch. A walk that still cannot run is a stop.

**Results:** CONFIRMED the focused character test failed on the original matcher (foreign path with `=`) and passed after the fix, including query, fragment, and legitimate forms. `npm test` passed 177/177 and `npm run check` passed. Local Clerk walk passed 4/4 at 375 and 1280, covering editor preview tokens, published page addresses, download inlining, and the unchanged foreign query URL. Chromium required an approved outside-sandbox rerun after a Mach port permission failure. Runtime was Codex; exact model and effort could not be independently verified.

**5. Criteria and pass test**
- Foreign addresses, with the id in the path, query or fragment, are neither tokened nor inlined; every legitimate form still is.
**Pass test:** both gates and the walk pass, pushed on `fix/file-token-matcher` and verified with `git ls-remote`. **Result:** Passed locally; branch push and remote verification follow the build.

### Prompt S7-09.2: merge of `fix/file-token-matcher`

- **Kind:** merge
- **Tool:** Codex
- **Model:** Exact model and effort unverified in the Codex runtime
- **Mode:** Medium
- **Branch:** `fix/file-token-matcher`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** flip S7-09 to **Closed** in this file and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds exactly the files in the S7-09.1 record; `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S7-09 reads Closed.

**Result:** CONFIRMED merge `0a521aa09d865b1271a9740432174fb9910d0779` pushed and verified with `git ls-remote`. Origin main was `8466a4093140261d3e7256d00407d8024f3b499c` and branch tip was `dfdd4a5876350f10ab28b7db11255602c2f7093b`. The four changed files were `src/core/fileAccess.ts`, `tests/securityHardening.test.ts`, `tests/e2e/uploads.spec.ts`, and `docs/ISSUES.md`. Branch and merge diff checks were clean. On a fresh local disposable database, `npm test` passed 177/177 and `npm run check` passed. Runtime was Codex, with exact model and effort unverified. The browser walk evidence remains in S7-09.1.

---

## S7-08: Replit deploy and deployed walk

- **Depends on:** S7-07, with blocking findings settled
- **Creates:** none
- **Changes:** `docs/ARCHITECTURE.md`, `docs/ISSUES.md`
- **GitHub number:** #94
- **Status:** Closed
- **Target user profiles:** Curious Visitor, Tinkerer, Aspiring Creator, Independent Interactive Artist (all four)
- **Platform effect:** The walk is done at 375 and 1280 with taps or clicks and typing only.
- **What changes for existing users and pieces:** Slice 7 reaches the live site.
- **What must not break:** every live piece, account and address; production data
- **Maintainability criteria:** the deploy record states what was published and how the ledger and schema were checked, so the next publish follows it
- **Smallest space:** no new setting or dependency at deploy time
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S7-08.1, part 5.

### Prompt S7-08.1: deploy and deployed walk

- **Kind:** deploy and deployed walk
- **Tool:** Claude Code, driving the owner's Chrome
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `feat/replit-deploy-slice7`
- **Status:** Closed

**1. Deliverables**
The deploy record.
1. Sync the workspace and run `npm run db:setup`.
2. **Migration rule:** additive only, and the production ledger and schema agree before publish. Read and classify the whole publish diff; never approve one that drops or rewrites data. If ledger and schema disagree, check read-only and report before any write.
3. Publish; signed-out smoke.
4. **Full walk of the preserved core** on augmentrart.com: gallery, universe, piece create, edit and publish, download, embed, post, feed, reactions, click placement.
5. The owner signs in by hand only where the flow needs it.
**Stop line:** stop on a failed publish, a diff that is not additive, or a failed walk step; report and do not repair by guesswork.

**2. Functionalities**
Slice 7 works on the live site.

**3. Data structures and algorithms**
Data change: none expected. S7-02 edits migration files without changing the schema; an index from S7-05, if any, is the only additive item.

**4. Testing**
Each walk step recorded with its result at 375 and 1280. This is the deployed-walk proof for hosted sign-in; the local Clerk test walk does not replace it. Also recorded: whether the walk's AI run, if one is made with the owner's word, left token and time values in `ai_runs` on production.

**5. Criteria and pass test**
Every walk step passes; no key value is in any record.
**Pass test:** publish succeeds with no dropped data and every step passes. **Result:** Passed on Dec 16, 2026 (local; Dec 17 UTC), on the first publish, with the method limits named in the record below. The issue stays **Open** until S7-08.2.

#### Deploy record (Dec 16, 2026)

Claude Code (desktop app), Claude Sonnet 5.5, auto permission mode, in the owner's Chrome. The effort setting was not read. No key value was read or recorded. No code changed. CONFIRMED unless marked.

**Sync.** Step 0: origin correct, `origin/main` at `b33620dff51b75867ea0a7f672c0611018cc0cb0`. The workspace stood at `80cc2e7`, a local "Published your App" commit with no file changes, on `72df145`. A shell fetch could not authenticate (the repo is private); the Replit prompt to pass GitHub credentials to the shell was denied, and the owner directed the Git pane instead. Refreshing the Git pane replayed the publish commit on `b33620df` as `29b693c5b8cb742d5bfe9dbd1f64a66e502481b0` **and pushed it to GitHub `main`**. Push and Sync were not clicked. The push was not intended and was left in place; `git diff b33620df 29b693c` is empty.

**Setup.** `npm ci`, then `npm run db:setup` in the workspace, exit 0.

**Ledger and schema, checked before publish, read-only.** Production `schema_migrations` listed `0001` to `0012` (12 rows); so did the workspace. One summary query ran in both databases (production editing off) and gave identical results: 77 columns (md5 `88ebe588dfd24e6ba575b1ea7eb1fa72` over table, name, type, nullability, default), 23 indexes (`f8941c3616b62f38830bf233c7a41362`), 38 primary key, unique, foreign key and check constraints (`d5b8d4edaa2cb35e19e920ff2175b09d`). No ledger repair.

**Publish: succeeded** (published tip `29b693c`, the same files as `b33620df`). Replit showed no migration review, so the publish carried no schema change; no data was dropped. Provision, Security checks, Build, Bundle, Promote; Replit showed the app Live.

**Signed-out smoke** (requests with no cookies): `/`, `/feed`, `/artists`, `/workspace`, `/piece/blue-hour-garden`, `/api/pieces` and `/api/feed` answered 200.

**Walk method.** Chrome would not size its window to 375, so the site ran in a same-origin frame exactly 375 or 1280 pixels wide inside the signed-in tab. Clicks and typing drove the steps, with two exceptions: the test picture was handed to the file input by script (the native picker cannot be driven), and scripts scrolled the frame and read page state. The owner did not need to sign in by hand: the live session was already signed in, so no fresh sign-in flow was exercised.

| Walk step | 375 | 1280 |
|---|---|---|
| Gallery: grid view | Pass | Pass |
| Universe view; open a piece | Pass | Pass |
| Upload an own picture | Pass | Not repeated (same file reused) |
| Create a blank piece, set title, add the picture, edit, save | Pass | Pass |
| Publish with a description / without | Pass (with) | Pass (without) |
| Public piece page | Pass | Pass |
| Download | Pass: own picture inlined, no token, foreign address unchanged | Pass: the same |
| Embed page | Pass | Pass |
| Write and publish a post with markup in title and body | Pass: shown as text in the writing screen, feed and post page; nothing ran | Pass: the same |
| Feed with a filter and a sort | Pass (Pieces, Oldest first) | Pass (Posts, Oldest first) |
| Love and un-love, a piece and a post | Pass | Pass |
| Click placement, Blue Hour Garden, 25/50/75% height | Pass: within 1 px | Pass: within 1 px |
| Foreign address form `https://elsewhere.test/?x=/files/<id>` with an own private file | Pass: no token in the preview, served render or download; the own file's app-relative address previewed with its token | Pass: the same |
| Editor on a piece with several versions | Pass: 3 versions; history carried `id`, `versionNumber`, `parentVersionId`, `createdAt` only (808-byte response) | Pass: the same fields (Blue Hour Garden, 3 versions, 5,005 bytes) |

**Paging bounds** (live, by request): `/api/pieces?limit=1000` answered with limit 100; gallery and artist page edges at `limit=2` showed no repeat and no gap over two pages. The feed page size is fixed at 24 (`src/core/feedRules.ts`) and the live feed held 13 items, so **a second feed page was not exercised live**. No live piece had more than 3 versions at the time of its editor check.

**Also seen live:** a published own file answered 200 signed out with `Cache-Control: no-cache` and `nosniff`.

**`ai_runs` line: not exercised.** No AI run was made.

**Test content left published**, for the owner to keep or unpublish: pieces `S7 walk piece` (`/piece/blank-piece-5`) and `S7 walk piece wide` (`/piece/blank-piece-6`), posts `S7 walk post <i>375</i>` and `S7 walk post <i>1280</i>`, and the file `s7-walk.png`, which those pieces use.

**Observed, not fixed (no step failed):**
1. At both widths, the first click on "Add a picture" just after typing a new title did nothing; the second opened the list. Cause not investigated.
2. When scrolled, the corner links (Artists, Feed, Workspace, Account) lie over page content with no background. No CSS file changed since the slice 6 deploy.



### Prompt S7-08.2: merge of `feat/replit-deploy-slice7`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT-6 (runtime identity; more specific label unverified)
- **Mode:** Medium
- **Branch:** `feat/replit-deploy-slice7`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** flip S7-08 to **Closed** in this file and record the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only `docs/ARCHITECTURE.md` and `docs/ISSUES.md`; `git diff --check` is clean; on a documents-only diff `npm test` and `npm run check` are not run; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S7-08 reads Closed.

**Result:** CONFIRMED merge `7f3c704cbb14902fb1353e075de4eebd9a3a7a89` pushed and verified with `git ls-remote`. Origin was `https://github.com/cfornesa/augmentrart-app.git`, main was `29b693c5b8cb742d5bfe9dbd1f64a66e502481b0` and the record branch was `4126afd199ded753ca93aa20f4a9f66609c9b96f`. Main's “Published your App” commit was empty, with parent `b33620dff51b75867ea0a7f672c0611018cc0cb0`. The branch diff contained only `docs/ARCHITECTURE.md` and `docs/ISSUES.md`; branch and merge `git diff --check` passed. The close-out changes only `docs/ISSUES.md`. No test suite, database, provider or production access was used in this merge run.

---

# AugmentrART issues, slice 8 (piece experience parity)

**Purpose:** give each piece the pictures, controls, download and instruments that make it feel complete. Scope follows "Future slices", "Slice 8", with one amendment. The PHP Augment Humankind piece stage is the reference for piece controls (graded reference study, Dec 16, 2026): parity means the same functions in the regular view, the standalone view, the immersive forms and the downloaded piece. Design adapts to AugmentrART; function does not drop.

**Amendment (owner ruling, Dec 16, 2026, after the roadmap merged):** the immersive forms split by piece kind. A 2D piece opens in an immersive gallery view; a 3D piece opens in an immersive world view. It is built in S8-07.

This list is a plan. It is not a go to start any issue; a planning or registry answer is a ruling to record, never an implementation go.

**GitHub issues:** Muse creates the slice 8 GitHub issues from `main` after this plan merges, before any build starts. Slice 8 takes the GitHub numbers from 96; if a number shifts at creation, the created number governs and Muse records the mapping.

Grades: **CONFIRMED** (read in a named source, or an owner ruling), **LIKELY**, **ASSUMPTION**. "Read at `ad675a83`" means read in the code for this plan; no code was run. The PHP source was not re-read; facts about it come from the Dec 16, 2026 study and rulings.

## Rules for every slice 8 issue

The slice 5, 6 and 7 rules for every issue apply, with these:

- **Routing is per prompt** (owner Option B ruling, Dec 13, 2026). Documents: Claude Code, Claude Sonnet 5.5. Builds and all merges: Codex, GPT Luna 6.1, Medium. Review: OpenCode Go, Claude Haiku 5.5. Deploy and deployed walk: Claude Code driving the owner's Chrome.
- **Record rule:** each implementation prompt updates its entry here in the same commit, and each merge carries a close-out commit that flips the status to **Closed**.
- **Documents:** `docs/ARCHITECTURE.md` and `docs/DESIGN.md` are amended in the same pass when the work changes what they state. Design notes for slice 8 are in `docs/DESIGN.md`, "AugmentrART design, slice 8".
- **Sandbox:** every piece frame in every view, the immersive forms included, is `sandbox="allow-scripts"` and nothing more. The sources' `allow-same-origin` is not copied. CONFIRMED (owner ruling).
- **Instruments and tracking:** Tone.js is self-hosted, with no CDN fallback, ever. The sound and tracking engine loads only when a piece declares a binding. Hand tracking runs on the device only. Shared runtime assets are served once online and never copied per piece. CONFIRMED (owner ruling).
- **Settings:** per-piece control settings live in the current settings registry (the one hidden settings element in the HTML field), and the manual door and the AI door set the same value (slice 6 parity rule). No new settings store. CONFIRMED (owner ruling).
- **Layer guards, safe removal and the smallest space test** bind as in `docs/ARCHITECTURE.md`, "Future work standing rules". Counts and code size are evidence only, never a pass line. No new table is planned.
- **Gates:** `npm test` against a fresh disposable database (`DATABASE_URL` set inline, `augmentrart_s8_NN_test`, `_2` as fallback; never drop or reuse) and `npm run check`, as separate commands. **Sign-in walk:** `tests/e2e/auth.setup.ts` with the automated Clerk test sign-in, `E2E_BASE_URL` unset. A walk that cannot run is a stop.
- **Screens:** an issue that touches a screen checks it at 375 and 1280 pixels.
- **Walk method notes** (from the S7-08 walk): width checks in deployed walks run in exact-size frames, and editor checks name the version count of the piece used.

## Order

| Key | Issue | Depends on | Build tool and model | Needs the owner |
|---|---|---|---|---|
| S8-01 | Link spacing fix | this plan merged; GitHub issues created | Codex, GPT Luna 6.1 | no |
| S8-02 | Automated thumbnails | S8-01 | Codex, GPT Luna 6.1 | no |
| S8-03 | Thumbnail presentation | S8-02 | Codex, GPT Luna 6.1 | no |
| S8-04 | Per-piece control settings | S8-03 | Codex, GPT Luna 6.1 | AI runs, if a real run is needed |
| S8-05 | Piece control bar, regular view | S8-04 | Codex, GPT Luna 6.1 | no |
| S8-06 | Standalone view parity and VR entry | S8-05 | Codex, GPT Luna 6.1 | no |
| S8-07 | Immersive forms by piece kind | S8-06 | Codex, GPT Luna 6.1 | no |
| S8-08 | Downloaded piece parity | S8-07 | Codex, GPT Luna 6.1 | no |
| S8-09 | Instruments and camera | S8-08 | Codex, GPT Luna 6.1 | camera and hand check |
| S8-10 | Slice 8 review | S8-09 | OpenCode Go, Claude Haiku 5.5 (review) | no |
| S8-11 | Replit deploy and deployed walk | S8-10, with blocking findings settled | Claude Code in Chrome, Claude Sonnet 5.5 | yes |

Hard dependencies: S8-02 before S8-03; S8-04 before S8-05; S8-05 before S8-06, S8-07 and S8-08; S8-08 before the download part of S8-09. The rest of the straight line is a **staging choice**, so that no two issues edit the same files at once. **One move against the roadmap order of work:** the rule that a download may carry the sound and tracking engine is built in S8-09, not S8-08, because the engine does not exist until S8-09.

---

## Planning set (slice 8)

### Prompt S8-00: planning prompt (slice 8)

- **Kind:** planning
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** Plan Mode, documents only
- **Branch:** `docs/slice-8-planning`
- **Status:** Closed

**1. Deliverables**
This slice 8 section (S8-00 to S8-11), one pointer line in "Future slices", "Slice 8", and the slice 8 design notes in `docs/DESIGN.md`, in one commit. By continuation ruling (Dec 16, 2026), the same commit sets five stale slice 7 status lines to Closed: S7-05, and Prompts S7-01.1, S7-07.2, S7-08.1 and S7-09.1. Muse creates the slice 8 GitHub issues (numbers from 96) from `main` after this plan merges, before any build starts.

**2. Functionalities**
A reader can tell what slice 8 builds, in what order, what each issue proves, and which lines every issue carries. No code.

**3. Data structures and algorithms**
None built.

**4. Testing**
Documents only; no gates run. `git diff --check` is clean. The diff holds only `docs/ISSUES.md` and `docs/DESIGN.md`. Each implementation prompt updates its entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed**.

**5. Criteria and pass test**
No claim contradicts the roadmap or the Dec 16, 2026 rulings. **Pass test:** pushed on `docs/slice-8-planning` and verified with `git ls-remote`. **Result:** The plan was written at 94a43f3f, amended at e843bae07e529118b73cd6f400b61ca180a73193, and merged at 27509fa7bc34e4b80c62b3b5867673b6d6799f02. GitHub issue #96 is closed with evidence comment 7797078710.

### Prompt S8-00.1: merge of `docs/slice-8-planning`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `docs/slice-8-planning`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S8-00 to **Closed** in this file and records the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only `docs/ISSUES.md` and `docs/DESIGN.md`; `git diff --check` is clean; on a documents-only diff `npm test` and `npm run check` are not run; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S8-00 reads Closed. **Result:** This record commit and the merge are on the verified remote `main` tip, and S8-00 reads Closed.

---

## S8-01: Link spacing fix

- **Depends on:** this plan merged; the slice 8 GitHub issues created
- **Creates:** none
- **Changes:** `src/web/styles.css`, a browser spec, `docs/ISSUES.md`
- **GitHub number:** 97
- **Status:** Closed
- **Target user profiles:** Curious Visitor, Tinkerer, Aspiring Creator, Independent Interactive Artist (all four)
- **Platform effect:** Layout only. Checked at 375 and 1280; the same in a web view.
- **What changes for existing users and pieces:** The two links sit lower, clear of the corner links.
- **What must not break:** the corner links' place and targets (44 pixels); every other page's layout; the embed page
- **Maintainability criteria:** one spacing rule covers both pages, in the one stylesheet
- **Smallest space:** no new field, state, setting or dependency
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S8-01.1, part 5.
- **Related observed finding, out of scope:** when a page is scrolled, the corner links (Artists, Feed, Workspace, Account) lie over page content with no background (S7-08 walk). S8-01 does not change this; it needs a later owner ruling.

### Prompt S8-01.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/link-spacing`
- **Status:** Closed

**1. Deliverables**
"Back to the universe" and "Open on its own" on the piece page, and "Back to the universe" on the artist page, gain clear space from the corner nav. Evidence of the fault: the owner's screenshots of Dec 16, 2026. This entry is updated in the same commit.

**2. Functionalities**
A visitor can read and tap each link without it crowding the nav.

**3. Data structures and algorithms**
No data change.

**4. Testing**
Gates and sign-in walk as in the slice rules. Walk cases, each at 375 and 1280, signed out and signed in: **piece page** top links; **artist page** back link, loaded and failed states. A browser check measures that no link box meets the corner nav box and that at least 16 pixels separate them (the 16 is ASSUMPTION). Merge evidence: the measured gaps and before and after screenshots.

**5. Criteria and pass test**
Every case shows the gap; nothing else moved sideways or overflows.
**Pass test:** gates and walk pass, pushed on `fix/link-spacing`, verified with `git ls-remote`.

**Build result:** CONFIRMED on the local walk, signed out and signed in with the Clerk test user at 375 and 1280 pixels. One shared top padding rule covers the piece and artist navigation, including the artist error view. The piece error view has no top links. No horizontal overflow was measured. The corner link positions, targets and 44px minimum height were checked. Status remains Open for merge close-out.

**Measured gaps:** before at 375px, piece back 6px, standalone 8px, artist back 0px in both loaded and error states. Before at 1280px all four were 0px. After at both widths and in both sign-in states, piece back 18px and artist back 18px in both loaded and error states. Standalone measured 20px on phone and 18–20px on desktop across runs. The 16px threshold remains ASSUMPTION.

**Gates:** CONFIRMED `npm test` passed 177 tests with no skips against `augmentrart_s8_01_test`; `npm run check` passed. The final public and embed browser run passed 28 tests, including both Clerk setup projects and the spacing walk.

**Screenshots:** `/var/folders/27/hv6xxv915g7bd2pg98vnwdx40000gq/T/augmentrart-s8-01-evidence/`, named `{before,after}-{signed-in,signed-out}-{phone,desktop}-{piece,artist,artist-error,piece-error}.png`. Local evidence for merge review.

**Dec 17, 2026 — test correction:** CONFIRMED the link-spacing test was updated to the S8-06 layout, with Open on its own in the control bar (this commit).

### Prompt S8-01.2: merge of `fix/link-spacing`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/link-spacing`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S8-01 to **Closed** in this file and records the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only `src/web/styles.css`, its browser spec and `docs/ISSUES.md`; `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S8-01 reads Closed.

**Result:** CONFIRMED merged at `b9249f4412b55f7030693b5bac2da8ce2fe3cdff`. Origin and both pinned tips matched; the diff contained the three named files, with 79 additions and 4 deletions. On the merge, `npm test` passed 177/177 with no skips against a fresh disposable database, `npm run check` passed, and `git diff --check` was clean. The build record measured 18px for piece and artist back links and 18–20px for the standalone link at 375px and 1280px, signed out and signed in, including loaded and failed artist states.

---

## S8-02: Automated thumbnails

- **Depends on:** S8-01
- **Creates:** one migration (`0013`), a thumbnail capture script in core, `src/server/features/thumbnails/`, `src/web/features/thumbnails/`
- **Changes:** `src/core/pieceDocument.ts`, `src/server/db/` (editor, file, public read), editor and admin screens through `App.tsx`, `docs/ARCHITECTURE.md`, `docs/ISSUES.md`
- **GitHub number:** 98
- **Status:** Closed
- **Target user profiles:** Curious Visitor (sees pictures); Aspiring Creator and Independent Interactive Artist (get them with no extra work)
- **Platform effect:** Capture uses the canvas in the web view itself; no browser extension, no server renderer. Editor checked at 375 and 1280.
- **What changes for existing users and pieces:** Published pieces gain a picture after the backfill. No piece code or version changes.
- **What must not break:** save, undo, restore and publish, even when capture fails; the piece format and stored code; the Uploads list and picker; private files stay private; the 10 MiB upload rule
- **Maintainability criteria:** one capture rule in core and one server route; the neutral tile has one home
- **Smallest space:** one nullable column, `piece_versions.thumbnail_file_id`; no current field can tie a picture to a version, and code fields must not hold platform data. No new table, setting or dependency
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S8-02.1, part 5.

### Prompt S8-02.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/thumbnails`
- **Status:** Closed

**1. Deliverables**
- After each save in the editor (Save, AI change, repair, added file, Restore, Undo), a picture of the current version is captured in the browser and stored as a file under the current file rules. A version that already has one is not captured again.
- The plain neutral tile when there is no picture.
- A backfill for published pieces that already exist: an admin-run action that goes through them one at a time and captures each that has none. It writes only the thumbnail reference.
- **Proving step first:** capture from a `sandbox="allow-scripts"` frame for each starter (blank, three.js, A-Frame, SVG, p5.js, c2.js) and one piece with an owner's picture. Record what captures and what falls to the tile. Stop and report if canvas pieces cannot be captured.
**Stop line:** no `allow-same-origin`, no capture library, no server rendering and no background job.

**2. Functionalities**
Saving gives the piece a picture by itself. A failed capture never blocks or slows the save; it leaves the tile.

**3. Data structures and algorithms**
Data change: migration `0013` adds `piece_versions.thumbnail_file_id TEXT NULL REFERENCES files(id)`, additive and safe to run twice. **On the version, not the piece:** undo then shows the matching picture with no new capture; a restored version copies the reference. It passes the smallest space test: one column.
The file is a JPEG or PNG of at most 640 pixels on the long side (ASSUMPTION), in the `files` table with role `image`. Three rules in the file store change: thumbnails are left out of the artist's upload list and picker; a thumbnail of a public piece's current version is served publicly (the current public rule looks for the address in the code, read at `ad675a83`); any other thumbnail is served only with the owner's token. Old files are kept.
**Capture:** the app cannot read a sandboxed frame's pixels, so a platform script inside the piece document draws the picture from the piece's canvas, SVG or image and posts it to the parent. The parent accepts it only from that frame, checks type and size, and uploads it to an owner-only route. LIKELY for canvas and SVG; ASSUMPTION for pieces that are only styled HTML, which may stay on the tile. The script adds nothing to stored code.

**4. Testing**
Gates and sign-in walk as in the slice rules. Unit: the reference rule across save, undo and restore; public and private serving; the upload list leaves thumbnails out; another artist's piece and a non-image body are refused; `0013` runs twice. Walk at 375 and 1280: **editor** save gives a picture; undo and restore show the right one; a broken piece saves with the tile; **admin** backfill fills a seeded published piece. Merge evidence: test counts, the proving-step table, and stored file sizes.

**5. Criteria and pass test**
Every saved canvas or SVG piece gets a matching picture; every other case shows the tile; no save ever fails because of capture.
**Pass test:** gates and walk pass, pushed on `feat/thumbnails`, verified with `git ls-remote`.

**Build result:** CONFIRMED in Chromium with `sandbox="allow-scripts"`. The platform script runs only in the capture document. PNG uploads are bounded to 640 pixels on each side and 2 MiB. Saves return before capture. Undo reads the selected version's reference and restore copies it. A failed capture leaves the neutral tile. Status remains Open for merge close-out.

**Proving step** — CONFIRMED with the capture script in Chromium. Each frame used the sandbox above.

| Starter | Result |
|---|---|
| Blank | Tile |
| three.js | PNG, rendered pixels |
| A-Frame | PNG, rendered pixels |
| SVG | PNG |
| p5.js | PNG, rendered pixels |
| c2.js | PNG, rendered pixels |
| Owner picture | PNG; an uploaded owner image also passed the signed-in walk |

**Gates:** CONFIRMED `npm test` passed 179/179 with no skips against `augmentrart_s8_02_test_2`; `npm run check` passed. `git diff --check` passed before this record. The first disposable database held fixtures from a timed-out walk, so the final gates used the fresh `_2` database.

**Walk:** CONFIRMED local Clerk test sign-in at 375 and 1280. Eight tests passed including both auth setups. Editor canvas save, AI edit with the fixture provider, undo, restore, broken-code tile and owner image passed. Admin backfill filled a published version without changing its id. Stored PNG sizes were 2,551 bytes for the editor canvas and 2,552 bytes for the backfill canvas at both widths. No real AI provider was called.

### Prompt S8-02.2: merge of `feat/thumbnails`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/thumbnails`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S8-02 to **Closed** in this file and records the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files the S8-02 entry and its build prompt name, with their tests; `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S8-02 reads Closed.

**Result:** CONFIRMED merged at `7fdafdfd5a4b809a790fc094a275e1171ab4e3ee`. Origin and both pinned tips matched. The diff contained the 21 named files, with 622 additions and 30 deletions. On the merged result, `npm test` passed 179/179 with zero skips against the fresh disposable database `augmentrart_s8_02_merge_test`; `npm run check` passed and `git diff --check` was clean. The merge was pushed and its remote tip verified with `git ls-remote`.

**Proving step** — CONFIRMED in the build record, using Chromium with `sandbox="allow-scripts"`.

| Starter | Result |
|---|---|
| Blank | Tile |
| three.js | PNG, rendered pixels |
| A-Frame | PNG, rendered pixels |
| SVG | PNG |
| p5.js | PNG, rendered pixels |
| c2.js | PNG, rendered pixels |
| Owner picture | PNG; uploaded owner image passed the signed-in walk |

**Stored files:** CONFIRMED in the build record. Editor canvas PNG: 2,551 bytes. Backfill canvas PNG: 2,552 bytes. The signed-in walk passed 8/8 at 375px and 1280px using the fixture AI provider.

---

## S8-03: Thumbnail presentation

- **Depends on:** S8-02
- **Creates:** a browser spec
- **Changes:** public gallery and artist reads, `src/web/components/GridView.tsx`, `UniverseView.tsx`, `src/web/styles.css`, `docs/ISSUES.md`
- **GitHub number:** 99
- **Status:** Closed
- **Target user profiles:** Curious Visitor first; all four
- **Platform effect:** Plain images and CSS; no live piece runs on the home screen. Checked at 375 and 1280.
- **What changes for existing users and pieces:** Planets and cards show each piece's picture; pieces without one show the neutral tile.
- **What must not break:** planet positions and size, one-tap open, titles always visible, reduced motion, paging
- **Maintainability criteria:** one component draws a piece's picture or tile, used in all three places
- **Smallest space:** one field, the thumbnail address, on the existing public list answer; nothing stored
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S8-03.1, part 5.

### Prompt S8-03.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/thumbnail-views`
- **Status:** Closed

**1. Deliverables**
The universe planet wears the thumbnail as its texture, round and shaded so it still reads as a planet (original AugmentrART work; no source has a sphere texture). Grid cards and artist page cards show the same capture. A piece with no capture shows the neutral tile in all three places.

**2. Functionalities**
A visitor can tell pieces apart before opening them.

**3. Data structures and algorithms**
No data change. The gallery and artist reads add the current version's thumbnail address. Images load lazily, with a fixed box so nothing shifts.

**4. Testing**
Gates and sign-in walk as in the slice rules. Walk at 375 and 1280: **universe**, **grid** and **artist page**, each with a piece that has a picture, one without, and one whose image fails to load (shows the tile); **More** pages keep pictures. Merge evidence: screenshots of the three views at both widths and test counts.

**5. Criteria and pass test**
The three views show the same capture or the same tile for one piece.
**Pass test:** gates and walk pass, pushed on `feat/thumbnail-views`, verified with `git ls-remote`.

**Build result:** CONFIRMED the gallery and artist reads return the current version's public thumbnail address or null. The existing `ThumbnailTile` draws the picture and the fallback in all three views. CSS shades the round planet and reserves fixed image space in cards. No stored data changed. Status remains Open for merge close-out.

**Scope ruling:** CONFIRMED the owner approved adding `src/web/App.tsx` solely to provide the existing thumbnail component to the shared views. The boundary test permits feature imports only from composition roots.

**Gates:** CONFIRMED `npm test` passed 179/179 with no skips against `augmentrart_s8_03_test`; `npm run check` and `git diff --check` passed.

**Walk:** CONFIRMED local Clerk test sign-in and account visibility at 375 and 1280. Four Playwright tests passed, including both auth setups. The universe, grid and artist page used controlled picture, missing-image and failed-image fixtures. Paging retained pictures, one tap opened the piece, and reduced motion disabled planet animation. Public thumbnail addresses and version changes also passed the Postgres test.

**Screenshots:** CONFIRMED local files in `/private/tmp/augmentrart-s8-03-evidence/` named `phone-universe.png`, `phone-grid.png`, `phone-artist.png`, `desktop-universe.png`, `desktop-grid.png`, and `desktop-artist.png`. These local screenshots are outside the commit.

### Prompt S8-03.2: merge of `feat/thumbnail-views`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/thumbnail-views`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S8-03 to **Closed** in this file and records the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files the S8-03 entry and its build prompt name, with their tests; `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S8-03 reads Closed.

**Merge result:** CONFIRMED merge `cc2d401dafb55af05f01f96adf22645af57d26df` was pushed and verified with `git ls-remote`. On the merged result, `npm test` passed 179/179 with no skips against fresh `augmentrart_s8_03_merge_test`; `npm run check` and `git diff --check` passed. The build walk passed four Playwright tests at 375 and 1280 with local Clerk test sign-in, picture, missing-image and failed-image fixtures, paging, one-tap opening and reduced motion. The walk was recorded in Prompt S8-03.1.

---

## S8-04: Per-piece control settings

- **Depends on:** S8-03
- **Creates:** tests
- **Changes:** `src/core/pieceRegistry.ts`, AI rules and instructions, AI route checks, `src/web/features/editor/`, `docs/ARCHITECTURE.md`, `docs/ISSUES.md`
- **GitHub number:** 100
- **Status:** Closed
- **Target user profiles:** Tinkerer, Aspiring Creator, Independent Interactive Artist
- **Platform effect:** Editor group checked at 375 and 1280.
- **What changes for existing users and pieces:** Nothing visible: every piece reads the defaults, which declare no extra control.
- **What must not break:** `click-placement` and its repair; existing settings elements; the AI door's rule that only the Settings target changes registry values; settings integrity (S6-14)
- **Maintainability criteria:** one registry entry per setting; both doors use the same read and write functions
- **Smallest space:** attributes on the existing hidden settings element only; no new store, column, table or dependency
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S8-04.1, part 5.
- This entry lands before the bars that read it.

### Prompt S8-04.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/control-settings`
- **Status:** Closed

**1. Deliverables**
The registry gains the control settings a piece declares. The reference shape is the PHP flags `camera_overlay`, `camera_placement`, `sonic_params`, `regular_hand_motion` and the per-view immersive variants. Proposed keys, all ASSUMPTION until the PHP values are read at build start:

| Plain name | Attribute | Values | Default |
|---|---|---|---|
| Camera | `data-camera-overlay` | `off`, `on` | `off` |
| Where the camera shows | `data-camera-placement` | `corner`, `behind` | `corner` |
| Instrument | `data-instrument` | `none`, `piano`, `theremin` | `none` |
| Move with your hand | `data-hand-motion` | `off`, `on` | `off` |
| Each of the above, in immersive view | `data-immersive-…` | the same, or absent | absent: same as the regular view |
| Piece kind | `data-piece-kind` | `auto`, `2d`, `3d` | `auto` |

**Piece kind is the artist's override** of the form a piece opens in: Auto, 2D or 3D, with Auto the default; it has no immersive-view variant. CONFIRMED (owner ruling, Dec 17, 2026); the attribute name and stored spellings are ASSUMPTION. S8-07 reads it.

The editor gains a plain **Controls** group (manual door), and the AI Settings target sets the same values (AI door).
**Stop line:** stop and report if a PHP flag cannot be held as an attribute on the one element.

**2. Functionalities**
An artist says which controls a piece offers, and whether it is 2D or 3D, with a list or in plain words. A control shows to viewers only when declared; piece kind is not a viewer control.

**3. Data structures and algorithms**
Data change: settings keys inside the current registry only. Read at `ad675a83`: `writeSetting` rebuilds the element with `data-click-placement` alone and removes extra elements; `sameSettingValues` and `isSettingOnlyChange` compare that one attribute. All three must cover every key, so that writing one never drops another. Unknown or missing values read as the default.

**4. Testing**
Gates and sign-in walk as in the slice rules. Unit: each key round-trips; writing one keeps the others; old elements read unchanged; parity test, manual and AI doors give the same HTML; a non-Settings AI target that changes any key is refused. Walk at 375 and 1280: **editor** set, save (naming the version count), reload, undo; AI Settings change with the stub. Merge evidence: test counts and the parity result.

**5. Criteria and pass test**
Every key is set by both doors to the same value and survives save, undo, render and download.
**Pass test:** gates and walk pass, pushed on `feat/control-settings`, verified with `git ls-remote`.

**Build result.** CONFIRMED [S8-04.1] for the registry, Controls group and Settings checks. Closed by merge d9f37f3fb4760990e39de359307c3ed9baa538d6.

- PHP read, CONFIRMED [reference helpers] for stored values. `camera_overlay` and `regular_hand_motion` use 0/1 or NULL. `camera_placement` uses overlay/background or NULL. The immersive camera columns use the same values with regular fallback. `sonic_params` is a JSON object whose instrument is synth, amsynth, fmsynth, membranesynth, metalsynth, plucksynth or duosynth. The instrument attribute represents that field alone. The table's corner/behind and piano/theremin spellings were replaced by the PHP spellings. The PHP read is silent on an immersive instrument or hand-motion override and on piece kind. Their attribute mapping remains ASSUMPTION, with piece kind's override and default CONFIRMED by the owner. App defaults remain off for camera and hand motion, overlay for placement, none for instrument and auto for kind.
- Gates, CONFIRMED [local run]. `npm test` passed 182/182 against a fresh disposable database. `npm run check` passed.
- Parity, CONFIRMED [local run]. Every changed registered value produced identical HTML through the manual writer and AI stub; non-Settings comparisons detected each change.
- Walk, CONFIRMED [local run]. Signed-in Chromium at 375 and 1280 passed, including editor control changes, save as version 2, reload, undo and a stub Settings change. Four Playwright tests passed including both auth setups. No real provider calls.

### Prompt S8-04.2: merge of `feat/control-settings`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/control-settings`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S8-04 to **Closed** in this file and records the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files the S8-04 entry and its build prompt name, with their tests; `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S8-04 reads Closed.

---

**Merge result.** CONFIRMED d9f37f3fb4760990e39de359307c3ed9baa538d6. Merged gates passed: npm test 182/182, npm run check and git diff --check clean. Build record confirms manual/AI parity and signed-in walks at 375 and 1280, including save v2, reload, undo and the stub AI edit.

## S8-05: Piece control bar, regular view

- **Depends on:** S8-04
- **Creates:** `src/web/features/controls/`
- **Changes:** `src/web/screens/PiecePage.tsx`, `App.tsx`, `styles.css`, `docs/ARCHITECTURE.md`, `docs/ISSUES.md`
- **GitHub number:** 101
- **Status:** Closed
- **Target user profiles:** all four
- **Platform effect:** Fullscreen falls back to a fill-the-window mode where element fullscreen is missing. Checked at 375 and 1280.
- **What changes for existing users and pieces:** Open on its own, Download and Love move into one bar under the piece. Embed code stays where it is, for the owner.
- **What must not break:** Download stays owner-only (S5-11); Love rules and counts; the failed-piece message; keyboard reach and 44-pixel targets
- **Maintainability criteria:** one bar component, given its buttons by `App.tsx`; features do not import each other
- **Smallest space:** no new field, setting or dependency; fullscreen is screen state only
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S8-05.1, part 5.

### Prompt S8-05.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/control-bar`
- **Status:** Closed

**1. Deliverables**
A control bar on the piece page: **Open on its own**, **Download**, **Fullscreen**, **Love**, **Take screenshot**. Declared engine controls are held for S8-09.

**2. Functionalities**
The piece's actions are in one place. Fullscreen shows the piece and the bar, and leaves with a button or Escape.

**3. Data structures and algorithms**
No data change. The bar reads the settings element through core.

**4. Testing**
Gates and sign-in walk as in the slice rules. Walk at 375 and 1280, **regular view**: signed out (no Download; Love asks to sign in), signed in not the owner, owner (Download works); fullscreen in and out, with the bar present; a piece that fails to run. Merge evidence: screenshots at both widths and test counts.

**5. Criteria and pass test**
Every action that worked before works from the bar; fullscreen holds the bar; the frame's sandbox is unchanged.
**Pass test:** gates and walk pass, pushed on `feat/control-bar`, verified with `git ls-remote`.

**Build result.** CONFIRMED [S8-05.1] The regular viewer has a shared control bar, fullscreen with a window fallback, and a fresh sandbox capture downloaded as PNG. No screenshot is stored. The owner ruling of Dec 17, 2026 adds Take screenshot here. Sound and volume are held for S8-09, where the engine lands. Reset view is held for S8-07, where the camera first moves. Camera and hand controls also await the S8-09 engine.

**Testing.** CONFIRMED [local run] npm test passed 182/182 against a fresh disposable database. npm run check passed. Chromium walk passed 6/6 including two Clerk test sign-ins at 375 and 1280. Separate visitor contexts checked sign-in to love, no Download, fullscreen, drawable PNG download, no-picture message and failed piece. Signed-in walks checked non-owner Love and owner HTML download. The drawable and failure cases used intercepted piece responses. Screenshots: /private/tmp/augmentrart-s8-05-evidence/phone.png and /private/tmp/augmentrart-s8-05-evidence/desktop.png.

### Prompt S8-05.2: merge of `feat/control-bar`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/control-bar`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S8-05 to **Closed** in this file and records the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files the S8-05 entry and its build prompt name, with their tests; `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S8-05 reads Closed.

---

**Merge result.** CONFIRMED [S8-05.2] Merged as `bc57d06fae0ced87e1929b2751e1ef88201cd3ac`. On the merged result, `npm test` passed 182/182 against a fresh disposable local PostgreSQL database, `npm run check` passed, and `git diff --check` was clean. The build record reports Chromium 6/6 at both 375 and 1280 pixels, with intercepted piece responses for drawable and failure screenshot cases.

## S8-06: Standalone view parity and VR entry

- **Depends on:** S8-05
- **Creates:** `src/web/features/viewer/`
- **Changes:** `App.tsx`, `PiecePage.tsx`, the bar, `styles.css`, `docs/ARCHITECTURE.md`, `docs/ISSUES.md`
- **GitHub number:** 102
- **Status:** Closed
- **Target user profiles:** all four
- **Platform effect:** An ordinary app address, so a web view can open it. Checked at 375 and 1280.
- **What changes for existing users and pieces:** "Open on its own" opens the new view with the bar. The bare render address keeps working.
- **What must not break:** `GET /api/pieces/:slug/render` and its `sandbox allow-scripts` header; only a published piece of a living artist shows; the embed page
- **Maintainability criteria:** one bar and one frame component in both views
- **Smallest space:** one new interface address; no field, setting or dependency
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S8-06.1, part 5.

### Prompt S8-06.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/standalone-view`
- **Status:** Closed

**1. Deliverables**
- The standalone view at `/view/:slug` (address ASSUMPTION): the piece filling the window with the same control bar and no site corners. Read at `ad675a83`, "Open on its own" opens the bare server document, which cannot hold the app's bar.
- The VR entry on the regular view: a link to the standalone view. No source has a real WebXR session; parity means the link.

**2. Functionalities**
A viewer gets the same controls in the standalone view as on the piece page. In it, the "Open on its own" place is a link back to the piece page.

**3. Data structures and algorithms**
No data change. The view uses the public piece read.

**4. Testing**
Gates and sign-in walk as in the slice rules. Walk at 375 and 1280, **standalone view**: each bar control, signed out and as owner; fullscreen; an unpublished piece shows "We could not find that."; **2D gallery form entry** (a 2D piece: VR entry lands on the standalone view) and **3D world form entry** (a 3D piece: the same). The forms themselves arrive in S8-07. Merge evidence: screenshots at both widths, the frame's sandbox value, test counts.

**5. Criteria and pass test**
Regular and standalone views offer the same controls, and the VR entry opens the standalone view.
**Pass test:** gates and walk pass, pushed on `feat/standalone-view`, verified with `git ls-remote`.

**Build result — CONFIRMED**

- Origin matched the requested URL and main tip
  `a53cf87aa34b301eccc75166c0f2171ee82c8040`.
- `npm test` with a fresh disposable PostgreSQL database passed 182 tests,
  with zero skips. `npm run check` passed.
- Local Chromium walk passed 6 tests including two Clerk setup tests at
  375 and 1280 pixels. Signed-out and owner contexts covered navigation,
  fullscreen, visibility, capture failure, owner download and Love. The VR
  link was checked with blank and Three.js pieces. The embed and bare render
  endpoint also passed. Frame sandbox was `allow-scripts`.
- Screenshots are in the local temporary directory
  `augmentrart-s8-06-evidence/` with phone and desktop signed-out,
  blank-owner and threejs-owner images. These are local evidence files.
- Build status closed by the S8-06 merge.

### Prompt S8-06.2: merge of `feat/standalone-view`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/standalone-view`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S8-06 to **Closed** in this file and records the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files the S8-06 entry and its build prompt name, with their tests; `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S8-06 reads Closed.

**Merge result — CONFIRMED**

- Merge commit `43a47743f847190061e1a5fce0a76570dd218184` on `main`.
- `npm test` passed 182 tests with zero skips against a fresh disposable PostgreSQL database. `npm run check` and `git diff --check` passed.
- The build record reports 6/6 Chromium walks at 375 and 1280 pixels, with frame sandbox `allow-scripts`.
- The merge push was verified with `git ls-remote`.


---

## S8-07: Immersive forms by piece kind

- **Depends on:** S8-06
- **Creates:** a piece-kind function in core, the gallery and world forms in `src/web/features/viewer/`
- **Changes:** `src/core/pieceDocument.ts` (world steering only), `styles.css`, `docs/ARCHITECTURE.md`, `docs/ISSUES.md`
- **GitHub number:** 103
- **Status:** Closed
- **Target user profiles:** Curious Visitor, Independent Interactive Artist; all four
- **Platform effect:** No WebXR and no headset API. CSS 3D and touch, mouse and keyboard, so a web view can do it. Checked at 375 and 1280.
- **What changes for existing users and pieces:** The VR entry opens a form that matches the piece. No piece code changes.
- **What must not break:** `sandbox="allow-scripts"` only in both forms; the regular and standalone views; click placement; reduced motion
- **Maintainability criteria:** piece kind is read in one core function; each form is testable alone
- **Smallest space:** kind is derived from the piece's own code; the only stored value is the artist's override on the existing settings element (S8-04); no new table, store, column or dependency
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S8-07.1, part 5.
- **Amendment:** the split by piece kind is the owner's ruling of Dec 16, 2026. The three forms of the owner's Nov 7, 2026 record hold: regular, immersive VR, fullscreen VR.

### Prompt S8-07.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/immersive-forms`
- **Status:** Closed
- **Build result:** Implemented on `feat/immersive-forms`; issue remains Open pending owner merge.

**1. Deliverables**
- A **2D** piece opens in an immersive gallery view: the piece as a framed plane in a 3D gallery space. The PHP immersive gallery is the reference.
- A **3D** piece opens in an immersive world view: the viewer enters the piece; steering is always on, as in PHP.
- Piece kind decides which form the VR entry opens: the artist's override first, then detection. It stays a link to the standalone view (S8-06), now opening it in that form.
- Each form has a fullscreen variant, and the control bar holds in both forms.
- **Proving step first:** steer one A-Frame piece, one three.js piece and one 3D model piece inside the sandboxed frame. Stop and report if a kind cannot be steered without weakening the sandbox or changing stored code.

**2. Functionalities**
A viewer steps into a room with a 2D piece on the wall, or into a 3D piece and moves through it by drag, touch or keys.

**3. Data structures and algorithms**
No data change in this issue. **The form choice reads the artist's override first** (S8-04): 2D or 3D wins. **On Auto, the kind is derived from the piece's own content:** a piece is 3D when its code uses A-Frame, three.js or the 3D model element; otherwise it is 2D. Why: existing pieces work with no change and no question to the artist, and the artist keeps control of their piece (owner ruling, Dec 17, 2026). The gallery form works for any piece, so it is the safe answer when unsure. A 3D override on a piece the steering script does not recognise opens the world form, where steering may have no effect (ASSUMPTION; the proving step records it); the artist can set it back.
The gallery room is drawn around the live frame, so the app never reads its pixels. World steering is a platform script added to the piece document only for this form, and speaks to the app by message. LIKELY for A-Frame and the model element; ASSUMPTION for hand-written three.js.

**4. Testing**
Gates and sign-in walk as in the slice rules. Unit: kind reading for every starter and the seed pieces on Auto; a 2D override and a 3D override each win over detection. Walk at 375 and 1280, by name: **2D gallery form** (enter, look around, bar, leave); **2D gallery form, fullscreen**; **3D world form** (enter, steer by touch or mouse and by keys, bar, leave), for A-Frame, three.js and a model; **3D world form, fullscreen**; a piece that fails to run in each form; a 3D piece overridden to 2D and a 2D piece overridden to 3D. Merge evidence: the proving-step results, the sandbox value in both forms, screenshots at both widths.

**5. Criteria and pass test**
Every published seed and starter opens in the right form on Auto, an override always wins, steering is on in the world form, and the bar holds.
**Pass test:** gates and walk pass, pushed on `feat/immersive-forms`, verified with `git ls-remote`.

**Build proof**

- **CONFIRMED** Sandboxed Chromium steering proof used A-Frame 1.7.1, the
  global Three.js starter pattern (0.160.1), and model-viewer. Drag changed
  camera orientation and keys changed position or orbit for each. Reset
  restored the starting camera in all three. No stored code or sandbox
  permissions were changed.
- **ASSUMPTION** A forced 3D piece with an unrecognised camera may open
  without steering. The artist can return to Auto or 2D. Module-only
  Three.js cameras are outside the proven steering path.
- **CONFIRMED** Reset view landed in the immersive control bar for both
  forms, returning the gallery angle and world camera to their start.
  Regular and plain standalone views retain their existing controls.
- **CONFIRMED** `npm test` passed 185 tests against the fresh disposable
  database. `npm run check` and `git diff --check` passed.
- **CONFIRMED** The local form walk passed 20 cases across 375 and 1280
  widths. The walk used intercepted piece responses for form selection,
  fullscreen, failure and override checks. Steering itself was proven
  separately with running libraries. Both frames have `sandbox="allow-scripts"`.
  Screenshots are in
  `/var/folders/27/hv6xxv915g7bd2pg98vnwdx40000gq/T/augmentrart-s8-07-evidence`
  and are not committed. Six additional standalone regression and authentication
  checks passed across both widths.
- **CONFIRMED** The gallery and world controls use the existing bar. The
  standalone address without a form continues to use the regular frame.

### Prompt S8-07.2: merge of `feat/immersive-forms`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/immersive-forms`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S8-07 to **Closed** in this file and records the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files the S8-07 entry and its build prompt name, with their tests; `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S8-07 reads Closed.

**Merge result:** CONFIRMED merge commit `6f37ff92022bad59d8450dc7d2b78048bbbb80c4` on `main`, verified with `git ls-remote`. On the merged result, `npm test` passed 185/185 against a fresh disposable PostgreSQL database, `npm run check` passed, and `git diff --check` was clean. The build proof above records steering for A-Frame, global Three.js and model-viewer, 20 form checks at 375 and 1280, and six regression and authentication checks. Module-only Three.js cameras remain outside the proven steering path.


---

## S8-08: Downloaded piece parity

- **Depends on:** S8-07
- **Creates:** a download page builder in core
- **Changes:** `src/core/pieceDownload.ts`, `src/server/features/download/routes.ts`, `src/web/features/download/`, `docs/ARCHITECTURE.md`, `docs/ISSUES.md`
- **GitHub number:** 104
- **Status:** Closed
- **Owner ruling, Dec 17, 2026 (CONFIRMED):** The S8-04 piece controls registry offers a per-piece download permission only for published pieces. Downloads require publication and permission on; drafts never download. The S8-08 build names and tests the default. S8-12 records this ruling only.
- **Target user profiles:** Tinkerer, Independent Interactive Artist (owners, who alone can download)
- **Platform effect:** One HTML file, opened in any current browser. Fullscreen has the same fallback as online. Checked at 375 and 1280.
- **What changes for existing users and pieces:** New downloads carry the controls. Files downloaded before do not change.
- **What must not break:** owner-only download; only the owner's own live files are inlined; no token in the file; foreign addresses unchanged (S7-09); the file runs from disk
- **Maintainability criteria:** the controls a view offers are listed in one place in core, read by the bar and the download
- **Smallest space:** nothing stored; no new dependency
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S8-08.1, part 5.

### Prompt S8-08.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/download-parity`
- **Status:** Closed

**1. Deliverables**
The downloaded file carries the same controls as the view it came from, and states its contents in plain words: what is inside it, and what still loads from the internet (for example a starter's library). **Named exception to parity** (owner ruling, Dec 17, 2026): the file has no Love, Download or Open on its own, because each needs the site, an account or the site page itself; the immersive gallery and world rooms stay on the site in this slice. The file keeps a link to the piece's page on AugmentrART. The contents statement names these limits in plain words, so a user reads them and does not find them by absence: no Love, no immersive rooms inside the file, and the link back to the piece page where they are. Shared runtime assets are never copied per piece. The sound and tracking engine is S8-09's part.

**2. Functionalities**
The owner's file behaves like the view, less the named exceptions: fullscreen and the declared controls work, and the file says what it leaves to the site.

**3. Data structures and algorithms**
No data change. The file is a small page with the bar, holding the piece in a `sandbox="allow-scripts"` frame.

**4. Testing**
Gates and sign-in walk as in the slice rules. Unit: inlining and token rules hold with the new page; the contents text matches what is inside and names the three limits (no Love, no immersive rooms, the link back). Walk at 375 and 1280, **downloaded file** opened from disk with the network off: taken from the regular view, the standalone view, the **2D gallery form** and the **3D world form**; a piece with a picture and a model; a starter that needs its library says so. Merge evidence: file sizes before and after, screenshots, test counts.

**5. Criteria and pass test**
The exception list is Love, Download, Open on its own and the immersive rooms. The test is not full control parity in the file: every other control the view offered works, and the file's contents text states no Love and no immersive rooms inside, with a working link to the piece page where they are. The words are true. The sound and tracking engine is not tested here; S8-09 closes it.
**Pass test:** gates and walk pass, pushed on `feat/download-parity`, verified with `git ls-remote`.

**Build result, Dec 17, 2026:** CONFIRMED on the local Chromium walk at 375 and 1280. Regular picture, standalone picture, 2D gallery and 3D world model files opened from disk with the network off. Fullscreen, reset where offered, and screenshot worked. The starter's Three.js address was listed in the contents. Draft and permission-off routes returned 403, signed-out returned 401, and the default-on published piece downloaded. The draft editor had no download setting and the disabled piece had no Download button.

**Sizes, bytes, before → after:** phone regular 1,823 → 9,466, standalone 1,823 → 9,535, gallery 1,823 → 9,573, world model 1,075,677 → 1,163,250. Desktop regular 1,823 → 9,467, standalone 1,823 → 9,537, gallery 1,823 → 9,575, world model 1,075,677 → 1,163,250. The baseline is the prior piece document with the same media inlined. Screenshots and files are in the local `augmentrart-s8-08-evidence` temporary folder.

**Gates:** CONFIRMED `npm test` passed 187/187 with no skips against fresh `augmentrart_s8_08_test_2`; `npm run check` and `git diff --check` passed. The focused browser run passed 4/4 including two Clerk setup tests. The download permission defaults to on and the refusal is 403. Issue remains Open for merge close-out.

### Prompt S8-08.2: merge of `feat/download-parity`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/download-parity`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S8-08 to **Closed** in this file and records the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files the S8-08 entry and its build prompt name, with their tests; `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S8-08 reads Closed.

**Merge result, Dec 17, 2026:** CONFIRMED. Merge `1ef83dd723d06e2459698911b763d33102fd2d4c` pushed to main and verified with `git ls-remote`. On the merged result, `npm test` passed 187/187 using a fresh disposable database, `npm run check` passed, and `git diff --check` was clean. The build run also passed 4/4 browser tests and the offline walk at 375 and 1280 for regular and standalone pictures, 2D gallery and 3D world files. Regular picture size was 1,823 to 9,466 bytes and 3D world size was 1,075,677 to 1,163,250 bytes.

---

## S8-09: Instruments and camera

- **Depends on:** S8-08
- **Creates:** `src/web/features/instruments/`, engine asset routes
- **Changes:** the bar, the viewer, core message rules, download builder and route, `package.json`, `docs/ARCHITECTURE.md`, `docs/ISSUES.md`
- **GitHub number:** 105
- **Status:** Closed
- **Target user profiles:** Curious Visitor (plays), Aspiring Creator and Independent Interactive Artist (declare)
- **Platform effect:** Needs camera and audio permission; a later app shell must grant them. No frame carries `allow-same-origin`. Checked at 375 and 1280.
- **What changes for existing users and pieces:** Only pieces that declare a binding change. Every other piece loads no engine.
- **What must not break:** no engine request on a piece with no binding; no camera before the viewer asks; no frame or image leaves the device; the sandbox; downloads without opt-in stay small
- **Maintainability criteria:** one engine folder with one load rule; the piece receives signals by message only
- **Smallest space:** new dependencies `tone` and one on-device hand tracking package, each because nothing current makes sound or finds hands; no stored field beyond S8-04's settings
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S8-09.1, part 5.

### Prompt S8-09.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/instruments`
- **Status:** Closed

**1. Deliverables**
- Tone.js piano and theremin as shared platform instruments (the PHP runtime is the source pattern; the react-node copies are unreachable in its UI), playable while the camera is open.
- Hand tracking as a runtime signal to the piece.
- The engine loads only on a declared binding. All tracking runs on the device.
- Tone.js self-hosted, with no CDN fallback; the tracking package and its model files are served by the app too (ASSUMPTION that the package allows it).
- **Download opt-in** (moved from S8-08): a download carries the engine only when the piece declares a binding and the owner opts in, with the added size stated first.
- **Proving step first:** camera, sound and tracking with the piece sandboxed, on desktop Chrome and one phone browser. Name the tracking package and its size before adding it.
**Stop line:** stop if it needs `allow-same-origin`, a CDN, or sending camera data anywhere.

**2. Functionalities**
A viewer presses the instrument or camera button, allows the camera, and plays; the piece reacts to their hand. Refusing the camera leaves the instrument playable by touch and keys.

**3. Data structures and algorithms**
No data change. The camera, tracking and instruments run in the app page, not in the piece frame, because a sandboxed frame is LIKELY refused the camera. The page sends small signals (hand position, note) into the frame by message. Stopping or leaving releases the camera and audio.

**4. Testing**
Gates and sign-in walk as in the slice rules. Unit: the load rule; message shapes; the download with and without opt-in, and the stated size. Walk at 375 and 1280 with the browser's test camera: **regular**, **standalone**, **2D gallery** and **3D world** views each open the camera and play; refusal; a piece with no binding makes no engine request; **downloaded file** with and without the engine, network off. Real hand tracking needs the owner's hand on a real camera; a test camera does not prove it. Merge evidence: the network list, sizes, and the owner's hand check.

**5. Criteria and pass test**
Piano and theremin play with the camera open in every view; tracking moves a declared piece; nothing loads without a binding.
**Pass test:** gates and walk pass, pushed on `feat/instruments`, verified with `git ls-remote`.

**Build result**

- **CONFIRMED** Local Chromium at 375 and 1280 refused sandbox camera access with SecurityError. Page capture and audio ran. MediaPipe Tasks Vision 1.4.0 (33,359,357 npm unpacked bytes) loaded its local model and WASM at both widths. The test camera returned zero hands.
- **CONFIRMED** The app bundle is 425,116 bytes. The model is 7,819,105 bytes, the standard WASM 14,754,812 bytes and its loader 336,883 bytes. The bundled script and base64 assets total 30,972,856 bytes before portable page markup. Tone.js 15.1.22 ships in the bundle.
- **CONFIRMED** `npm test` passed 190 tests with a fresh disposable database. `npm run check` and `git diff --check` passed. Automated Clerk test sign-in passed at both widths.
- **CONFIRMED** At 375 and 1280, regular, standalone, 2D gallery and 3D world opened the test camera and exercised piano, theremin, sound and volume controls. Refusal left touch and keys available. The piece received tracking and note messages. Offline downloaded files worked with and without the engine, including local camera tracking initialization.
- **CONFIRMED** The no-binding network lists contain no `/vendor/instruments/` requests. Screenshots and lists are in `/private/tmp/augmentrart-s8-09-evidence`. Sample downloads are 9,365 bytes without the engine and 30,983,126 bytes with it. Walk output is in that folder.
- **ASSUMPTION** Real hand detection and audible output on physical hardware still need the owner's hand and device check at merge time. The automated walk used Chromium viewport emulation and a test camera.

**Merge result**

- **CONFIRMED** Merge `e5a569342371e5e0d8888ef767c560673813c012` on main. Origin and both pinned tips matched; the diff contained the expected 21 files, +550/−20, with the binary model excluded from line counts. The merge push was verified with `git ls-remote`.
- **CONFIRMED** On the merged result, `npm test` passed 190/190 with a fresh disposable database, `npm run check` passed, and `git diff --check` passed. The first test run failed one AI route test; after a clean install using a writable npm cache, the full suite passed.
- **CONFIRMED** Build proof records local MediaPipe and Tone.js assets, browser walks at 375 and 1280 across all views, camera refusal and fallback controls, offline downloads, and zero engine requests without a binding. The build test camera returned zero hands.
- **CONFIRMED** The owner ruled on Dec 17, 2026 that real-hand detection moves to the S8-11 deployed walk. Physical-device audio remains an owner check.

### Prompt S8-09.2: merge of `feat/instruments`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/instruments`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S8-09 to **Closed** in this file and records the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files the S8-09 entry and its build prompt name, with their tests; `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S8-09 reads Closed.

---

## S8-10: Slice 8 review

- **Depends on:** S8-09
- **Creates:** no files
- **Changes:** `docs/ISSUES.md`
- **GitHub number:** 106
- **Status:** Closed
- **Merge proof:** `0baaca3973815762acb822bacdae892241a031ed` merged the review record; origin/main was verified at that hash after push. Diff: docs/ISSUES.md only, +211/−3. `git diff --check` passed.
- **Target user profiles:** all four
- **Platform effect:** The platform check for the slice: list any new place that would block a web view, at 375 and 1280.
- **What changes for existing users and pieces:** Nothing.
- **What must not break:** nothing is edited but the record
- **Maintainability criteria:** the report shows, for each change, where its rule lives, that it changes in one place, can be tested alone, and left no old path
- **Smallest space:** the report lists every path, field, setting and dependency added and removed, with reasons
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S8-10.1, part 5.

### Prompt S8-10.1: review

- **Kind:** review
- **Tool:** OpenCode Go
- **Model:** Claude Haiku 5.5
- **Mode:** read and report, no edits
- **Branch:** none (reads `main`)
- **Status:** Review complete

**1. Deliverables**
A findings report: each with file and line, a plain failure case, blocking or not. It includes the maintainability evidence report: paths, fields and dependencies added and removed, with reasons.

**2. Functionalities**
A second reading of slice 8 before deploy.

**3. Data structures and algorithms**
None built.

**4. Testing**
Checks: every frame `allow-scripts` only; messages accepted only from their own frame; thumbnail serving and upload access; settings parity and no key lost on write; no CDN for Tone.js or tracking; engine load rule; camera release; download tokens and inlining; migration `0013` twice; views at 375 and 1280; documents match code. It says plainly which gates and walks it did not run.

**5. Criteria and pass test**
Every check has an answer.
**Pass test:** the report is returned and `git status` is clean. **Result (Dec 17, 2026):** Passed. Report returned with two blocking and eleven non-blocking findings; verdict: not ready to deploy.

**Review record (S8-10.1), recorded by S8-10.2**

- **Run as reported:** OpenCode Go; Claude Haiku 5.5; read and report, no edits.
- **Commit read:** `c3e9beb7a2deaf0d6787f659959936dacd0436cb`.
- **Gates the review ran (as reported):** `npm ci` (255 packages, lock unchanged); `npm run check` passed; `npm test` 190 of 190 passed, 0 skipped, on disposable database `augmentrart_s8_10_review_test`; migration `0013` applied twice, the second run safe. `git status` clean at the end; no files written.
- **Not run:** the Playwright end-to-end suite, `npm run build`, any browser walk, real camera or audio, the deployed walk.
- **Outcome:** **not ready to deploy.** Two blocking findings (B1, B2) and eleven non-blocking findings (N2 to N12; numbering as reported).

S8-10.2 checked the findings by reading the code at the same commit. It ran no test, server or browser, and did not rerun PostCSS or the review's probe. Grades are for the claims as checked. Where a reported line reference did not match, the finding says so.

**Check answers** (as reported)

1. Sandbox `allow-scripts` only: **PASS.** Frame sites `PieceViewer.tsx:119`, `PieceFrame.tsx:44`, `EditorPreview.tsx:22`, `thumbnailApi.ts:12`, `pieceDownload.ts:82`; CSP `sandbox allow-scripts` (`src/server/routes.ts:34`); file route `default-src 'none'; sandbox` (`src/server/features/uploads/routes.ts:83`); no `allow-same-origin` anywhere in `src/` or `tests/`.
2. Messages only from their own frame: **PASS.** `event.source` checks at `PieceViewer.tsx:32-33` and `:110-111`, `PieceFrame.tsx:20-21`, `EditorPreview.tsx:14`, `thumbnailApi.ts:22`, `thumbnailCapture.ts:72`, `pieceDocument.ts:147`, `pieceDownload.ts:102`.
3. Thumbnail serving and upload access: **PASS** with N7, N8. Token address only for the artist's own version (`thumbnails/routes.ts:47-54`); POST by owner or admin backfill (`:55-73`); public only when it is the current version's thumbnail on a live published piece (`fileStore.ts:93-103`); listings and deletion exclude thumbnails (`fileStore.ts:70`, `:77-80`); `fileToken.ts` unchanged (HMAC, one hour).
4. Settings parity: **PASS** with N2, N3. Both doors use `readSetting` and `writeSetting` (`EditorPage.tsx:281`, `:294`; `ai/routes.ts:36`, `:145`, `:172`); `isSettingOnlyChange` and `sameSettingValues` (`ai/routes.ts:54-62`, `:163-166`); `applyAiEdit` is outside the slice diff.
5. No CDN for Tone.js or tracking: **PASS.** Tone is bundled to `/vendor/instruments/engine.js` (`instrumentAssets.ts:8-12`); MediaPipe loads from `/vendor/instruments/wasm/` and `/vendor/instruments/model.task`; the fallback uses the app's own path (`InstrumentControls.tsx:105`). CDN hits in `src/core/templates/*.ts` are piece template libraries that predate the slice, documented earlier in this file.
6. Engine load rule: **PASS.** `InstrumentControls` renders only on a non-null binding (`PieceViewer.tsx:92`); `instrumentSignals.ts:14-16` returns null for defaults; `tests/instrumentSignals.test.ts:8` proves it. The review did not run the end-to-end network check (`tests/e2e/instruments.spec.ts:54`); the S8-09 build walk ran it.
7. Camera release: **FAIL**, blocking finding B2.
8. Download rules: **PASS** with N6. Signed out 401 (`requireArtist.ts:16`); drafts, archived pieces and permission off 403 (`download/routes.ts:33-34`); unknown or deleted 404 (`:31`); only the owner's live files are inlined (`:51-56`); the `?access=` token is part of the matched address, so inlining removes it (`fileAccess.ts:3`); foreign addresses unchanged (`pieceDownload.ts:20-23`); the contents statement names the engine only when present (`pieceDownload.ts:55-63`, `:68`, `:83`).
9. Migration `0013` twice: **PASS**, confirmed by the review's run. `migrate.ts:31-45` records files in `schema_migrations`; `ADD COLUMN IF NOT EXISTS`.
10. Views at 375 and 1280: **FAIL** on B1 (read from CSS and components, not run in a browser). The iOS fullscreen fallback stands (`PieceViewer.tsx:70`).
11. Documents match code: **drift**, N9.
12. Known limits as stated: **PASS.** Module-only three.js is not steered (`pieceDocument.ts:76-82` watches `window.THREE` only); the world fixture is A-Frame-shaped (`tests/e2e/clickControl.spec.ts:262`); `hand_landmarker.task`, 7,819,105 bytes, is in the repo and served by `instrumentAssets.ts:6` and `instruments/routes.ts:8`; real-hand and device audio checks are deferred to S8-11.

**Blocking findings**

- **B1, BLOCKING.** `src/web/styles.css:650` is malformed on `main`: `.immersive-world > .piece-frame-wrap { height: calc(100.immersive-world > .piece-frame-wrap { height: calc(100% - 96px); min-height: 0; }`. The line: CONFIRMED (read by S8-10.2). PostCSS rejects the file at 650:52 ("Unclosed bracket"): CONFIRMED by Muse on GitHub after the review (not rerun here). Browser recovery likely swallows lines 651 to 656, the rest of the file: LIKELY (no browser run). They hold `.gallery-art { transform-style: flat }`, `.gallery-art iframe { pointer-events: none }`, `.gallery-open { z-index: 1 }`, `.gallery-room { pointer-events: none }`, `.gallery-art { pointer-events: auto }` and `.gallery-open { inset: auto }`. **Failure case:** the world-form frame is not shortened, so the direction buttons sit over the bottom of the piece; dragging across gallery art may not turn the room. Introduced in `a137867` (S8-12 build; CONFIRMED by `git log -S`); its 28-case walk did not catch it. **Fix path:** GitHub #109, the S8-13 entry below.
- **B2, BLOCKING.** The camera stays on after the gallery overlay closes. When the camera starts, the code takes the last iframe in the viewer (`InstrumentControls.tsx:92`; the review cited `PieceViewer.tsx:92`, which is where the controls are rendered). With the overlay open (`PieceViewer.tsx:209-213`), the video is prepended to the overlay's frame wrap (`InstrumentControls.tsx:91-101`). Closing the overlay removes the video element but never calls `stopCamera` (`InstrumentControls.tsx:73-82`), so the stream and hand tracker keep running and the button still reads "Stop camera". **Grade:** LIKELY (read-level, not run); the mechanism was read-verified by Muse and reread by S8-10.2. **Fix path:** GitHub #110, the S8-14 entry below.

**Non-blocking findings**

- **N2.** `src/core/pieceRegistry.ts:50-51`. Writing one settings key drops a second settings element's keys. CONFIRMED by the review's probe and by reading. Readers use only the first element (`:38`), so no visible behaviour changes today; it breaks the S8-04.1 rule that writing one key never drops another; reachable by hand-editing the HTML field.
- **N3.** `src/server/features/ai/routes.ts:141`. Settings edits skip the click-helper gate on keywords: a prompt containing camera, instrument, hand, piece kind, 2d, 3d, immersive or download bypasses `needs_click_repair` for any piece. The gate matches prompt text, not the requested change. CONFIRMED by reading.
- **N4.** `src/server/app.ts`. The instrument routes skip the `nosniff` header: `createInstrumentRoutes()` is mounted before the `X-Content-Type-Options` middleware. CONFIRMED by reading, at `:65` and `:66-69` (the review cited `:14` and `:16-19`).
- **N5.** `src/server/instrumentAssets.ts:1`. `esbuild` is imported but not declared; it arrives through `tsx` and `vite`. `npm start` already uses `tsx` (a devDependency), so there is no new production risk; the dependency should be declared. The import and the missing declaration: CONFIRMED.
- **N6.** `src/server/db/fileStore.ts:70` (`LIMIT 500`). The download inlines only the first 500 live files; a referenced file beyond the limit stays a relative `/files/` address, and the contents statement (`pieceDownload.ts:62`) does not say so. CONFIRMED by reading.
- **N7.** `src/server/features/thumbnails/routes.ts:34-35`. The admin thumbnail route returns 403 when signed out; the other thumbnail routes return 401 through `requireArtist`. CONFIRMED by reading.
- **N8.** Thumbnail store gaps. `thumbnailStore.ts:41-46` (`reference`) does not check the artist's deletion, unlike `owner` at `:48-54`; `thumbnails/routes.ts:75-80` can leave an orphan object if `store.save` throws after `storage.put`. CONFIRMED by reading.
- **N9.** Documentation drift. `docs/ARCHITECTURE.md:1934-1935` says the VR entry opens "the same address", while `ControlBar.tsx:22` opens `?form=immersive`; `ARCHITECTURE.md:1927` says sound awaits S8-09 and reset awaits S8-07, both landed; the download section at `ARCHITECTURE.md:1110` does not name the download `view` and `instruments` parameters or their 400 errors (`download/routes.ts:36-42`). CONFIRMED. See standing items.
- **N10.** Platform notes. `styles.css` uses `:has()` for piece-page top padding; older web views ignore it and the top spacing disappears (ASSUMPTION for web views). The camera needs `getUserMedia` permission, which an app shell must grant (already recorded in the S8-09 entry).
- **N11.** Outbound messages use target `'*'` (`InstrumentControls.tsx:19`, `PieceViewer.tsx:85`, `:219`, `:222`, `:224`, `pieceDownload.ts:98`). Sandboxed frames have an opaque origin, so `'*'` is the only option; payloads are commands and non-secret signals, and receivers check the source.
- **N12.** Small items. `thumbnailApi.ts:15` appends a 640x480 invisible frame with `pointer-events: none` (it does not block); `InstrumentControls.tsx:103` can show "Stop camera" after a stop that happens during `await video.play()`.

**Standing items for a later documentation fix** (N9; this run changes only `docs/ISSUES.md`)

- `docs/ARCHITECTURE.md:1934-1935`: the VR entry opens `?form=immersive`, not the same address.
- `docs/ARCHITECTURE.md:1927`: S8-09 sound and S8-07 reset have landed.
- `docs/ARCHITECTURE.md:1110`: name the download `view` and `instruments` parameters and their 400 errors.

**Maintainability evidence** (as reported)

| Item | Rule lives in | Tested by | Old path or note |
|---|---|---|---|
| Settings registry, 11 keys | `core/pieceRegistry.ts`, one place | `pieceRegistry.test.ts` | no old path |
| Attributes on the existing hidden settings element | same | same | no old path |
| Piece kind | new `core/pieceKind.ts` | `pieceKind.test.ts` | |
| Instrument signals | new `core/instrumentSignals.ts` | `instrumentSignals.test.ts` | no old path |
| Download inlining, controls list, statement, build | new `core/pieceDownload.ts` | `downloadRoutes.test.ts` | download route changed in place |
| Controls shared by bar and download | `pieceControls` (`pieceDownload.ts:36-45`) | | one list |
| Thumbnail capture | new `core/thumbnailCapture.ts` | `thumbnails.test.ts` | |
| Thumbnail column | migration `0013`: `piece_versions.thumbnail_file_id` (nullable FK) | `migrate.test.ts` | |
| Thumbnail store and routes | new `thumbnailStore.ts` and routes | `thumbnails.test.ts` | |
| Instrument engine and assets | new `server/instrumentAssets.ts`, `server/features/instruments/routes.ts`, `web/features/instruments/` | `instrumentSignals.test.ts`; end-to-end not run by the review | |
| One viewer for regular, standalone, immersive | new `PieceViewer.tsx` | | `PiecePage` no longer renders `PieceFrame` directly |
| Love and owner actions | `ControlBar` | | removed from `PiecePage` |
| "Open on its own" link | `ControlBar.tsx:21`, to `/view/:slug` | | old `/api/pieces/:slug/render` link removed from the UI; the endpoint still serves as public API |
| Piece-card orb | removed | | CSS and markup gone, no references remain |
| Piece-page top padding | the `:has()` rule | | replaces the old padding (N10) |
| AI settings click-helper gate | `ai/routes.ts:141` | | narrowed by keywords (N3) |

- **Fields added:** `thumbnailFileId` (editor), `thumbnailUrl` (list item).
- **Dependencies:** added `tone` ^15.1.22 and `@mediapipe/tasks-vision` ^1.4.0; none removed; `esbuild` used but undeclared (N5).
- **Binary asset:** `hand_landmarker.task`, 7.8 MB.
- **Routes added:** `/api/thumbnails/:versionId` GET and POST; `/api/thumbnails` admin GET; `/vendor/instruments/{engine.js, model.task, wasm/:file, size}`; `/view/:slug`.

### Prompt S8-10.2: documentation: review record

- **Kind:** documentation
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `docs/slice-8-review`
- **Status:** Closed

**1. Deliverables**
The findings and evidence report recorded here, and a named fix issue for each blocking finding.

**2. Functionalities**
The owner sees what stands between slice 8 and deploy.

**3. Data structures and algorithms**
None.

**4. Testing**
Each finding is checked against the code; `git diff --check` is clean.

**5. Criteria and pass test**
Only `docs/ISSUES.md` changes.
**Pass test:** pushed on `docs/slice-8-review` and verified with `git ls-remote`. **Result (Dec 17, 2026):** Findings recorded above; fix entries S8-13 (#109) and S8-14 (#110) written. Awaiting S8-10.3.

### Prompt S8-10.3: merge of `docs/slice-8-review`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `docs/slice-8-review`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S8-10 to **Closed** in this file and records the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only `docs/ISSUES.md`; `git diff --check` is clean; on a documents-only diff `npm test` and `npm run check` are not run; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S8-10 reads Closed.

---

## S8-11: Replit deploy and deployed walk

- **Depends on:** S8-10, with blocking findings settled
- **Creates:** none
- **Changes:** `docs/ARCHITECTURE.md`, `docs/ISSUES.md`
- **GitHub number:** 107
- **Status:** Closed
- **Target user profiles:** all four
- **Platform effect:** The walk is done at 375 and 1280 in exact-size frames.
- **What changes for existing users and pieces:** Slice 8 reaches the live site.
- **What must not break:** every live piece, account and address; production data
- **Maintainability criteria:** the deploy record states what was published and how ledger and schema were checked
- **Smallest space:** no new setting or dependency at deploy time
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S8-11.1, part 5.

### Prompt S8-11.1: deploy and deployed walk

- **Kind:** deploy and deployed walk
- **Tool:** Claude Code, driving the owner's Chrome
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** `feat/replit-deploy-slice8`
- **Status:** Closed

**1. Deliverables**
The deploy record.
1. Sync the workspace and run `npm run db:setup`.
2. **Migration rule:** additive only, and the production ledger and schema agree before publish. Read the whole publish diff; never approve one that drops or rewrites data.
3. Publish; signed-out smoke.
4. Run the thumbnail backfill, with the owner's word.
5. Full walk of the preserved core (gallery, universe, piece create, edit and publish, download, embed, post, feed, reactions, click placement) and of the slice 8 surface: thumbnails on planets and cards; the control bar in the regular, standalone, gallery, world and downloaded views; instruments with the camera open.
**Stop line:** stop on a failed publish, a diff that is not additive, or a failed walk step; report and do not repair by guesswork.

**2. Functionalities**
Slice 8 works on the live site.

**3. Data structures and algorithms**
Expected: migration `0013` only.

**4. Testing**
Each step recorded with its result at 375 and 1280. Width checks run in exact-size frames, and editor checks name the version count of the piece used. The owner signs in by hand where needed and does the camera and hand check.

**5. Criteria and pass test**
Every walk step passes; no key value is in any record.
**Pass test:** publish succeeds with no dropped data and every step passes. The issue stays Open until S8-11.2.

#### Deploy record (Dec 17, 2026)

Claude Code (desktop app), Claude Sonnet 5.5, auto permission mode, in the owner's Chrome. The effort setting was not read. No key value was read into any record. No app code changed. CONFIRMED unless marked. **Result: the publish passed; the deployed walk did not pass** (gallery direction buttons; camera). Nothing was repaired.

**Step 0.** Record clone `/private/tmp/augmentrart-s8-11-record`; origin correct; `origin/main` at `302031ddb5683a27c1754664c2fb3c1c1e1fcb7a`; the S8-11 heading, `GitHub number: 107` and the open S8-11.1 status were found by grep.

**Sync.** The workspace stood at `617d46c`, an empty local "Published your App" commit on `29b693c`; its shell could not authenticate to GitHub. The owner approved syncing through the Git pane knowing it could push an empty commit. Refreshing the pane replayed it on `302031dd` as `c9ea5e9ff1d852fb5142aae8ffdd36a49c688dc5` and pushed it to GitHub `main`; `git diff 302031dd c9ea5e9` is empty. Pull, Push and Sync Changes were not clicked.

**Setup.** `npm ci`, then `npm run db:setup` in the workspace, exit 0.

**Ledger and schema, read-only, before publish.** Production `schema_migrations` listed 12 rows ending `0012_reactions.sql`; the workspace 13 ending `0013_thumbnails.sql`. One summary query ran in both (production editing off). Leaving out `thumbnail_file_id` and its constraint, both gave 77 columns (md5 `5f9c928b48017bb6f49eb46d7eaec84d`), 23 indexes (`2b548c6912a6e69e1d311435886f5fd3`) and 38 primary key, unique, foreign key and check constraints (`37a1c7837aaecb13cd932521bc7f4a3c`). Production lacked the column. No ledger repair.

**Publish diff, read whole and approved:** `ALTER TABLE "piece_versions" ADD COLUMN "thumbnail_file_id" text;` and `ALTER TABLE "piece_versions" ADD CONSTRAINT "piece_versions_thumbnail_file_id_fkey" FOREIGN KEY ("thumbnail_file_id") REFERENCES "files"("id");`. Additive only.

**Publish: succeeded**, identifier `2c6ec7a7`, from `c9ea5e9` (the files of `302031dd`); Replit logged "Deployment successful" at 11:53 UTC. One health check was refused in the log before the server began listening. After publish, production listed 13 ledger rows ending `0013_thumbnails.sql` and had the column; the other three summaries were unchanged. Table row counts read on the Overview were the same before and after.

**Signed-out smoke** (the app's separate built-in browser, never signed in): the home universe and `/piece/blue-hour-garden` rendered with a Sign in link and no console error; requests with no cookies answered 200 for `/`, `/piece/blue-hour-garden`, `/api/pieces`, `/feed`, `/artists` and `/workspace`.

**Thumbnail backfill** (run with the owner's word): **saved 1, skipped 7**. The one saved is the Three.js piece. The seven skipped pieces are styled HTML with no canvas, SVG or image, which S8-02 allows to stay on the neutral tile.

**Walk method.** A same-origin frame 375 or 1280 pixels wide inside the signed-in tab (content width 360 at 375, beside the scrollbar). Many clicks, selects and text entries were dispatched by script; titles, placement clicks, direction buttons and several controls used real clicks. The live session was already signed in, so no sign-in flow was exercised. The downloaded files were opened from disk in headless Chrome through Playwright at 375 and 1280, because Chrome would not open `file:` addresses for the agent.

| Walk step | 375 | 1280 |
|---|---|---|
| Thumbnails on planets, grid cards and artist cards; neutral tile without a capture | Pass | Pass |
| Create from a starter, title, settings, save, publish | Pass (Three.js, with a description) | Pass (p5.js, without) |
| Public piece page; control bar; back-link gap from the corner links 18 px | Pass | Pass |
| Standalone view control bar | Pass | Pass |
| VR entry link | Link present | Pass: opened the world form |
| 3D world form: bar, direction buttons, drag, Reset view | Pass | Pass: drag and Reset view; buttons present, not pressed |
| 2D gallery form: bar, Reset view | Pass | Pass |
| **Direction buttons in the 2D gallery form** | **Fail (owner)** | **Fail (owner)** |
| Gallery click overlay: opens, frame takes the pointer, X closes | Pass | Pass |
| Take screenshot, live | Pass (regular view) | Not pressed |
| Download | Pass (regular view) | Pass (gallery form; world form with instruments) |
| Downloaded file from disk: bar, screenshot, fullscreen, no page error | Pass (all three files) | Pass (all three files) |
| Embed page | Pass | Pass |
| Write and publish a post; it shows in the feed | Pass | Pass |
| Feed filter and sort | Pass (Pieces, Oldest first) | Pass (Posts, Oldest first) |
| Love and un-love, a piece and a post | Pass | Pass |
| Click placement, Blue Hour Garden, three points | Pass | Pass |
| A piece with no binding shows no instrument controls | Pass | Pass |

**Editor checks by version count.** `S8 walk piece` (Three.js): settings saved by the manual door as version 2 (2 versions at its 1280 history check); the walk's hand listener saved as version 3. `S8 walk piece wide` (p5.js): manual door version 2; **one AI-door edit** (Settings target, one provider run approved by the owner) saved version 3, turning hand motion on and writing the default `data-click-placement="exact"`; 3 versions at its history check; download off version 4; hand listener version 5. Undo and restore were not exercised.

**Download rules** (live): an owner's draft answered 403 `download_disabled`; signed out answered 401; a published piece with Allow downloads off answered 403 and showed no Download button.

**Download contents statement.** Each file read: the statement named the piece's own library address (and the instrument engine where included), and no file-access token was found in the two smaller files. Every file also carries a `https://i.replit.com/script.js` tag, which Replit hosting adds to served HTML (also on live pages and slice 7 downloads; it answered 404). The statement does not name it. **Owner ruling: pass, record the finding.**

**Owner's hand and camera check: failed.** The owner reported that the camera failed, and that the arrow buttons do not move the position as expected: they change the rotation instead of moving to a different part of the gallery in the direction pressed. The page showed "Camera unavailable. Touch and keys still work." on the gallery form. Seen afterwards on that Mac: camera permission granted, the browser listing 0 video inputs, macOS listing no camera, and the four instrument assets answering 200. LIKELY the camera failed because none was connected; this does not prove the camera path works. **Not proven live:** hand tracking, the piece reacting to a hand, piano and theremin sound, the sound toggle and volume (not reported), and camera-off on closing the gallery overlay (S8-14).

**Arrow finding.** In the 2D gallery form the buttons turn (left, right) and tilt (up, down) the room by design (`gallerySteps` in `PieceViewer.tsx`); the 3D world form moves the position. S8-12 says only "steer". The owner expects movement in the gallery.

**Test content, left as drafts:** pieces `S8 walk piece` (`/piece/three-js-piece-2`) and `S8 walk piece wide` (`/piece/p5-js-piece`, Allow downloads off), posts `S8 walk post 375` and `S8 walk post 1280`. Nothing was deleted. No walk piece is in the public list.

**Observed, not graded:** on the piece page at 375 the control bar buttons touch the frame's left edge; the corner links lie over content when scrolled (also seen in slice 7).

**Camera amendment (Dec 17, 2026, CONFIRMED):** the failed camera check above was diagnosed and repeated in Prompt S8-11.3 below. The failure was a device cause (no camera was detected at the time); with the camera detected, the owner's hand and sound check passed on the live piece page. The direction-button failure is unchanged, so this walk still does not pass.

### Prompt S8-11.2: merge of `feat/replit-deploy-slice8`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/replit-deploy-slice8`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S8-11 to **Closed** in this file and records the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only `docs/ARCHITECTURE.md` and `docs/ISSUES.md`; `git diff --check` is clean; on a documents-only diff `npm test` and `npm run check` are not run; the remote tip is checked with `git ls-remote`.

**Merge proof.** Merge commit `eb57a525fbbabb40e1f8c97163bbb829dc2ab043`. `git diff --check` passed; the merge changed only `docs/ARCHITECTURE.md` and `docs/ISSUES.md`. S8-11.5 records that the walk stands complete.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S8-11 reads Closed.

### Prompt S8-11.3: live camera diagnosis and repeat hand check

- **Kind:** diagnosis and proof
- **Tool:** Claude Code (desktop app), driving the owner's Chrome
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium, read-only (run under auto permission mode). The owner then approved one temporary publish, and this record.
- **Branch:** `feat/replit-deploy-slice8` (this record only)
- **Status:** Closed

**1. Deliverables**
A verdict on why the live camera failed in the S8-11.1 walk, and, by later owner word, a repeat of the camera and hand check.

**2. Functionalities**
None. No app code and no system or browser setting changed.

**3. Data structures and algorithms**
None. `S8 walk piece` went draft to published and back to draft.

**4. Testing**
- CONFIRMED: **first run**, macOS listed no camera (`system_profiler SPCameraDataType` empty; Photo Booth "No Camera Available"; no camera on USB). Chrome's system camera toggle was on.
- CONFIRMED: **after the owner checked the camera**, macOS listed the Anker PowerConf C200 (USB) and an iPhone camera, and Photo Booth showed a picture. Site permission read `granted` by the permissions query. A direct `getUserMedia` call succeeded; one video input; no error name.
- CONFIRMED: a draft piece's public address answered "We could not find that." to the signed-in owner, the editor has no camera control, and no published piece declared an instrument. The live engine was first run from a temporary in-page panel on a published piece (camera and hand tracker started; panel then removed).
- CONFIRMED: **on the published piece page**, Start camera gave "Stop camera", 640 by 480 video from the Anker camera, and no status text.
- CONFIRMED (owner's report, "all worked"): the cube reacts to the hand; piano keys sound; theremin pitch follows the hand; sound toggle and volume; Stop camera turns the camera light off.
- CONFIRMED: after unpublish, a request without sign-in answered 404. The first unpublish attempt showed "We could not save this. Try again."; a retry after reload answered 200. The cause of the first failure was not captured.

**5. Criteria and pass test**
**Result: verdict (a), device cause.** The camera path works on the live site when the camera is detected. Why it was not detected during the walk is unknown.
- **Not covered:** camera-off on closing the gallery overlay (S8-14) on the live site.
- **Observed, not graded:** in the workspace Published list the `S8 walk piece` title wrapped one letter per line beside the row's controls. The app logs no camera error, and one message ("Camera unavailable. Touch and keys still work.") covers both camera and hand-tracker failures.

### Prompt S8-11.4: publish the S8-15 and S8-16 fixes and re-walk the gallery

- **Kind:** deploy continuation and proof
- **Tool:** Claude Code (desktop app), driving the owner's Chrome
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium (run under auto permission mode). The effort setting was not read.
- **Branch:** `feat/replit-deploy-slice8` (this record only)
- **Status:** Closed

**1. Deliverables**
The fixes from S8-15 (GitHub #111) and S8-16 (GitHub #112) published, the gallery re-walked on the live site, and this record.

**2. Functionalities**
None of its own. No app code changed.

**3. Data structures and algorithms**
None. No migration and no schema change.

**4. Testing**
CONFIRMED unless marked. No merge, thumbnail backfill, AI call or content change. No key value was read into any record.

**Sync.** Record clone `/private/tmp/augmentrart-s8-11-4-record`; origin correct; branch tip `ee5130e82d64b3af7824687a9f71899917b0884f`. The workspace held one unpushed empty "Published your App" commit from S8-11.1 (`79a0f3b`). Its shell could not authenticate to GitHub (two credential requests denied). The owner then approved "Confirm for this session", and the Git pane pulled `421750c2c4abd2b72372b656fca917dce415a97d`, leaving the empty commit replayed on top as `3283f0b`, with no file difference from `421750c2`. Push and Sync Changes were not clicked. `npm ci` and `npm run db:setup` exited 0; the workspace ledger has 13 rows ending `0013_thumbnails.sql`.

**Publish gate: passed, code only.** From the published files (`c9ea5e9`) to `421750c2`: `src/core/pieceDownload.ts`, `InstrumentControls.tsx`, `PieceViewer.tsx` and `styles.css` (these source changes read whole), plus four test files, `docs/DESIGN.md` and `docs/ISSUES.md` (listed, not read line by line). No migration or server file. Before publishing, one read-only summary query gave the same result in the workspace and production databases (production editing off): 13 ledger rows ending `0013`, 78 columns, 23 indexes and 39 primary key, unique, foreign key and check constraints, with matching hashes (production hashes compared on their visible leading characters).

**Publish: succeeded**, identifier `1e6b53b9`; provision, security checks, build, bundle and promote all passed; the new server started at 19:20 UTC on Dec 17, 2026, after one refused health check. Production table row counts were the same before and after.

**Main tip.** GitHub `main` stayed at `421750c2c4abd2b72372b656fca917dce415a97d`: no empty publish commit reached it. The workspace is two empty commits ahead (`3283f0b`, `aa21342`), not pushed.

**Signed-out smoke** (the built-in browser, never signed in): `/` and `/?view=grid` loaded with no console error. Each load warned that Clerk is running with development keys.

**Gallery re-walk (S8-15 deployed proof).** `/view/blue-hour-garden?form=immersive`, signed in, in same-origin frames exactly 375 and 1280 pixels wide (the 1280 frame scaled to 0.9 on screen). Buttons, arrow keys, drag, Reset view and the overlay used real input; positions were read from the room's transform.

| Re-walk step | 375 | 1280 |
|---|---|---|
| Up, Down, Left, Right buttons move; no turn or tilt | Pass | Pass |
| Arrow keys move the same way | Pass | Pass |
| Drag looks around | Pass | Pass |
| Reset view restores position and angle | Pass | Pass |
| Overlay opens and closes | Pass | Pass |
| Control strip clear of the piece | Pass | Pass |
| **Camera covers the whole room view** | **Fail** | **Fail** |
| Camera opacity slider present and changes the picture | Pass | Pass |

Not covered: holding a button or key down, and moving after the view has been turned.

**Camera layout spot check: failed.** No published piece declares a camera, so the live instrument engine was mounted from a temporary in-page panel on the published gallery page (as in S8-11.3), then removed. A camera was available. The video box matched the room (375 by 536, and 1280 by 740), the slider moved the video's opacity from 0.35 to 1 and 0.1, and Stop camera ended the track and restored the label. **But the room's floor is drawn over the bottom of the picture:** about the lowest 92 pixels at 375 and 160 pixels at 1280. At 1280 a thin strip at the top, about 14 pixels, is also covered. Reproduced without a camera using a plain green stand-in video; hiding `.gallery-floor` in the page showed the whole picture. LIKELY cause: the floor's tilted 3D plane crosses the flattened artwork plane in the `preserve-3d` room. The S8-16 result needs this correction. Nothing was repaired.

**Owner hand check: still owed.** The walk stopped at the failed step, so the owner was not asked and no walk piece was published. Hand response, the opacity slider in the owner's hands and camera stop on this layout are not proven. Camera-off on closing the gallery overlay (S8-14) is also still not proven live.

**Observed, not graded:** one console error on the signed-in gallery page, "Could not establish connection. Receiving end does not exist." (LIKELY a browser extension).

**5. Criteria and pass test**
**Result: the publish and the gallery movement passed; the camera layout spot check failed.** The S8-11 walk does not yet pass, and S8-11 stays Open.

### Prompt S8-11.5: publish the S8-17 fix and clear the owed live checks

- **Kind:** deploy continuation and proof
- **Tool:** Claude Code (desktop app), driving the owner's Chrome
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium (run under auto permission mode). The effort setting was not read.
- **Branch:** `feat/replit-deploy-slice8` (this record only)
- **Status:** Closed

**1. Deliverables**
The S8-17 fix (GitHub #113) published, the owed live checks run, and this record.

**2. Functionalities**
None of its own. No app code changed.

**3. Data structures and algorithms**
None. No migration and no schema change. `S8 walk piece` went draft to published and back to draft.

**4. Testing**
CONFIRMED unless marked. No merge, thumbnail backfill or AI call. No key value was read into any record.

**Sync.** Record clone `/private/tmp/augmentrart-s8-11-5-record`; origin correct; branch tip `1401c88c25ade34d22537a6cc06944526a9d4e08`. In the Replit Git pane, Pull (with the owner's word on the "Pass GitHub Credentials" prompt) brought the workspace to `main` `b807b87915a2184f359038ac1935cd64ce1116c2`, with two empty "Published your App" commits replayed on top (`38dfc4c`, `9ebfbd0`; no file difference from `b807b879`). Push and Sync Changes were not clicked. `npm run db:setup` ran clean; the workspace migration set still ends at `0013_thumbnails.sql`. The first pull attempts did nothing visible until the page was reloaded.

**Publish gate: passed, code only.** From the published files (`421750c2`) to `b807b879`: `src/web/styles.css` (two lines, the `.gallery-room:has(.piece-frame-wrap > video)` rule gains `transform-style: flat`, and `.gallery-art` gains `color-scheme: normal`; read whole), `tests/e2e/instruments.spec.ts` and `docs/ISSUES.md` (listed, not read line by line). No migration, schema, server or data-changing file.

**Publish: succeeded**, identifier `fe7ca188`; all five stages passed, the new server answered after one refused health check, "Deployment successful" at 20:36:01 UTC on Dec 17, 2026. The live CSS bundle `index-uT4gaog3.css` holds the S8-17 rule.

**Signed-out smoke** (the built-in browser, never signed in): `/` and `/?view=grid` loaded; no console messages.

**Live checks**, signed in as the owner, in same-origin iframes exactly 375 and 1280 wide (the 1280 frame scaled to 0.8 on screen). The live piece page and its instrument controls were driven, with `/api/pieces/blue-hour-garden` answered in-frame with a camera-declaring copy and `getUserMedia` replaced by a plain green stand-in video (no published piece declares a camera; nothing was saved). Painted-pixel reading: the video at opacity 100 against the screen picture, zoomed over the whole room, edges and corners. Hold tests used dispatched pointer and key events, not physical input.

| Check | 375 | 1280 |
|---|---|---|
| Camera picture whole, overlay placement (real Blue Hour Garden piece behind) | Pass: green to every edge and corner | Pass |
| Camera picture whole, background placement (transparent piece) | Pass: only the piece's own text and the direction buttons over it | Pass |
| Video box equals room box (375 by 402.5; 1280 by 688) | Pass | Pass |
| Stop camera ends the track, label reads Start camera (both placements) | Pass | Pass |
| S8-14: camera started in the overlay, overlay closed: track `ended`, video gone, label Start camera | Pass | Pass |
| S8-15: held button moves while held (60, then 144 at the clamp), no rotation, stops on release (all four) | Pass | Pass |
| S8-15: held ArrowUp and ArrowLeft move while held and stop on release | Pass | Pass |

**Observed, not graded:** with the camera on and the opacity at 100 in overlay placement, the direction buttons are hidden under the picture; the checks above run them with the camera off. One browser tab's console showed no errors.

**Owner hand check (the owner's word).** `S8 walk piece` (`three-js-piece-2`) was published on his yes, checked on its piece page, and unpublished again (draft; the public address answers 404). His reported result: hand response works, and the circle follows his finger. **Open finding, not graded:** hand movement does not rotate or turn the piece (the cube) as the Augment Humankind pieces do. LIKELY this is the known limit that module-only three.js is not steered (`pieceDocument.ts` watches `window.THREE` only, S8-10 review item 12); not confirmed, not diagnosed, nothing repaired. His answer to the layout list (hand response across the picture, the opacity slider, camera start and stop) was "all worked". Whether the missing rotation is expected for this piece, or needs its own issue, is the owner's call.

**5. Criteria and pass test**
**Result: every step 4 check passed at 375 and 1280; the S8-17 fix is live and the S8-11 walk stands complete for the camera layout, the S8-14 camera stop and the S8-15 hold to move.** The owner's hand check passed on the layout list; his hand-rotation observation is recorded above as an open finding. S8-11 stays Open until the S8-11.2 merge.

---

## S8-12: Immersive follow-up — direction buttons and gallery click overlay

- **Depends on:** S8-07
- **Changes:** viewer forms, styles, steering bridge, tests, `docs/ISSUES.md`
- **GitHub number:** 108
- **Status:** Closed
- **Target user profiles:** Curious Visitor and Tinkerer first; all four use the forms.
- **Platform effect:** Mouse and touch at 375 and 1280.
- **What changes for existing users and pieces:** Both forms gain direction buttons; the gallery opens artwork in a full-view overlay.
- **What must not break:** Keyboard steering, Reset view, control bar, regular and standalone views, click placement and reduced motion.
- **Maintainability criteria:** Buttons use the keyboard steering state; the overlay uses the existing sandboxed frame.
- **Smallest space:** No data changes or dependencies.
- **Record rule:** Build records proof here; merge flips the status after owner sign-off.
- **Acceptance criteria and pass test:** Prompt S8-12.1, part 5.

### Prompt S8-12.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT-6
- **Mode:** implementation
- **Branch:** `feat/immersive-followup`
- **Status:** Closed

**1. Deliverables**
Direction buttons in both forms, gallery click overlay, tests and the three documentation records.

**2. Functionalities**
Mouse and touch steer both forms. Clicking gallery artwork opens an interactive full-size frame; X and Escape close it with the room preserved.

**3. Data structures and algorithms**
No data change. Buttons share keyboard steering state. The existing frame uses `sandbox="allow-scripts"`.

**4. Testing**
Run npm test with a fresh disposable database, npm run check, git diff --check and the signed-in local walk at 375 and 1280. Check steering, touch, overlay interaction and close, room state and regressions.

**5. Criteria and pass test**
Both forms steer at both widths, the overlay preserves room state, documents match, and the pushed branch tip is verified. Issue remains Open.

**Build record (Dec 17, 2026, CONFIRMED):** npm test passed 185/185; npm run check and git diff --check passed. Local Chromium walk at 375 and 1280 passed 28 cases including Clerk test sign-in, gallery and world direction buttons, touch taps, interactive three.js overlay, X and Escape, preserved room, keyboard, Reset view, fullscreen and form selection. Overlay sandbox is `allow-scripts`. Evidence is in `/private/tmp/augmentrart-s8-12-evidence`. The world steering test uses an A-Frame-shaped camera fixture. The broader public and click-control regression run passed 50 and failed 4 existing link-spacing assertions: the baseline piece navigation has one link while the test expects two. Standalone owner and signed-out cases passed. No deployed walk was requested.

### Prompt S8-12.2: merge of `feat/immersive-followup`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/immersive-followup`
- **Status:** Closed

**1. Deliverables**
After owner sign-off, merge and close out with the merge hash and proof.

**2. Functionalities**
Main holds the verified build.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Verify scope, gates and remote main tip.

**5. Criteria and pass test**
The verified merge and close-out are on main and S8-12 reads Closed.

**Merge close-out (Dec 17, 2026, CONFIRMED):** Merge `271d3aa0bbe765e9cd70f856c89a51aa48b2a0f3`. On the merged result, npm test passed 185/185 with a fresh disposable PostgreSQL database, npm run check passed, and git diff --check passed. Public and click-control Chromium regression passed 50 and failed exactly four known stale link-spacing cases (phone and desktop, signed in and out). The piece topline contains one link after S8-06; the test still expects two. A separate test-fix lane remains. The build record above reports 28 Chromium walk cases and the A-Frame-shaped camera fixture limitation.

---

## S8-13: Malformed CSS rule repair

- **Depends on:** S8-10 review (B1)
- **Changes:** `src/web/styles.css`, the gate or test that runs the CSS parse check, `docs/ISSUES.md`
- **GitHub number:** 109
- **Status:** Closed
- **Target user profiles:** Curious Visitor and Tinkerer (immersive forms).
- **Platform effect:** The walk is done at 375 and 1280.
- **What changes for existing users and pieces:** The immersive forms lay out as S8-12 designed them.
- **What must not break:** every other style in the file; the S8-12 overlay and direction buttons.
- **Maintainability criteria:** the rule stands once; a malformed stylesheet fails the gates.
- **Smallest space:** no data change; the parse check in its smallest form.
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S8-13.1, part 5.

### Prompt S8-13.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/immersive-css`
- **Status:** Closed

**1. Deliverables**
Line 650 of `src/web/styles.css` repaired to the single rule `.immersive-world > .piece-frame-wrap { height: calc(100% - 96px); min-height: 0; }`; lines 651 to 656 confirmed standing as their own rules; a CSS parse check wired into the gates (the repo's own check or test path, smallest form), so a malformed stylesheet fails the run; the S8-13.1 build record in the same commit.

**2. Functionalities**
The world-form frame shortens as designed, so the direction buttons clear the piece; gallery drag turns the room because the iframe no longer takes the pointer events.

**3. Data structures and algorithms**
None.

**4. Testing**
The parse check fails on the broken file and passes on the repaired file (prove both). Gates as in the slice rules: `npm test`, `npm run check`, `git diff --check`. Walk at 375 and 1280: the world form with the direction buttons clear of the piece bottom; gallery drag turning the room; overlay open and close.

**5. Criteria and pass test**
The stylesheet parses clean; the walk passes; no other CSS rule changes.
**Pass test:** every criterion is shown, and the pushed branch tip is verified with `git ls-remote`.

**Build result — Codex, GPT Luna 6.1, Medium**

- CONFIRMED: only the malformed CSS line changed. Gallery rules on lines 651–656 remain unchanged.
- CONFIRMED: PostCSS 8.5.34, supplied by Vite, parses the repaired stylesheet. The same test against a scratch copy of the original fails at 650:52 with “Unclosed bracket” (exit 1). The repaired test exits 0.
- CONFIRMED: `npm test` passes 191 tests, with zero failures or skips, against a fresh disposable local database. `npm run check`, the web build and `git diff --check` pass.
- CONFIRMED: Chromium walk passes at 375 and 1280 using the Clerk test sign-in setup. At both widths the 3D world direction buttons clear the frame bottom by 5 px and Move Up steers the camera. The 2D gallery drag turns the room, and the overlay opens and closes. Six tests pass including two sign-in setups.
- Screenshots are in `/private/tmp/augmentrart-s8-13-evidence`. The walk used routed sample pieces to exercise both forms.
- The issue remains Open for the separately authorized merge and close-out.

### Prompt S8-13.2: merge of `fix/immersive-css`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/immersive-css`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S8-13 to **Closed** in this file and records the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the S8-13.1 build files and `docs/ISSUES.md`; `npm test`, `npm run check` and `git diff --check` pass on the merged result; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S8-13 reads Closed.

**Merge result — Codex, GPT Luna 6.1, Medium**

- CONFIRMED: merge commit `ee03431688b5f52b12588d58efd07a28076aa7f3` pushed to main and verified with `git ls-remote`.
- CONFIRMED: merged-result `npm test` passed 191 tests, zero failures or skips, against a fresh disposable local database. `npm run check` and `git diff --check` passed.
- CONFIRMED: the build record reports a failing parse of the broken stylesheet at 650:52 and a passing repaired parse, with the web build and Chromium walks at 375 and 1280 passing. The walks verified 5 px clearance, camera steering, gallery drag and overlay open and close. Six walk tests passed including two sign-in setups.


---

## S8-14: Camera stop on overlay close

- **Depends on:** S8-10 review (B2)
- **Changes:** the instrument and viewer files the chosen mechanism needs, their tests, `docs/ISSUES.md`
- **GitHub number:** 110
- **Status:** Closed
- **Target user profiles:** Curious Visitor (plays) and Aspiring Creator.
- **Platform effect:** Camera behaviour is walked at 375 and 1280.
- **What changes for existing users and pieces:** The camera turns off when its picture is gone.
- **What must not break:** camera start in every view; refusal behaviour; tracking signals while the camera is open; release on page leave (already correct).
- **Maintainability criteria:** one stop mechanism, in one place.
- **Smallest space:** no data change, setting or dependency.
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S8-14.1, part 5.

### Prompt S8-14.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/camera-overlay-stop`
- **Status:** Closed

**1. Deliverables**
The camera stops when its video element leaves the document or the overlay that holds it closes: the smallest mechanism that covers both (watch the video element's connection, or stop from the overlay close path), one mechanism, named in the build record. The camera button label follows the real stream state, including the stop-during-play case noted at `InstrumentControls.tsx:103` (N12). The S8-14.1 build record in the same commit.

**2. Functionalities**
A viewer who starts the camera inside the gallery overlay and closes the overlay has the camera off. No stream or tracker runs with nothing shown.

**3. Data structures and algorithms**
None; the page-side camera lifecycle only.

**4. Testing**
Gates as in the slice rules: `npm test`, `npm run check`, `git diff --check`. Walk with the browser's test camera at 375 and 1280: start the camera in the regular view and stop it; start it inside the gallery overlay, close the overlay, and prove the stream's tracks ended (the page state is the evidence); start it in the world form and leave the view, camera off.

**5. Criteria and pass test**
No path leaves the camera running with its video element gone; the label matches the state; gates and walk pass.
**Pass test:** every criterion is shown, and the pushed branch tip is verified with `git ls-remote`.

**Build result — CONFIRMED.** A document-level MutationObserver watches the video’s connection and calls the existing `stopCamera()` when it disconnects. This covers overlay close and other removal paths in one place. The observer disconnects on stop. A generation check after playback prevents a pending start from restoring the Stop camera label after a stop.

`npm test` passed 190 tests, `npm run check` and `git diff --check` passed. The authenticated Chromium walk passed at 375 and 1280 for regular start and stop, stop during playback startup, gallery close, world departure, and camera refusal with touch and keys. In both gallery runs the recorded track changed from `live` to `ended` and the button read `Start camera`. Screenshots and readings are local in `/private/tmp/augmentrart-s8-14-evidence-3`.

### Prompt S8-14.2: merge of `fix/camera-overlay-stop`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/camera-overlay-stop`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S8-14 to **Closed** in this file and records the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the S8-14.1 build files and `docs/ISSUES.md`; `npm test`, `npm run check` and `git diff --check` pass on the merged result; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S8-14 reads Closed.

**Merge result — CONFIRMED.** Merge `6e016077bf451c27a6915ec9c18092de545e5812` combined the pinned main and build branch. On the merged result, `npm test` passed 191/191, `npm run check` passed, and `git diff --check 329500f8 HEAD` passed. The first push was verified with `git ls-remote`. The build walk passed at 375 and 1280 for regular stop, startup stop, gallery close, world departure and refusal. Gallery tracks changed from `live` to `ended` and the button read `Start camera`.

---

## S8-15: Direction buttons move through the 2D gallery

- **Depends on:** S8-12
- **Changes:** `src/web/features/viewer/PieceViewer.tsx` (the gallery form), `src/web/styles.css` only as movement needs it, tests, `docs/ISSUES.md`
- **GitHub number:** 111
- **Status:** Closed
- **Target user profiles:** Curious Visitor and Tinkerer (gallery form).
- **Platform effect:** Buttons, touch and keys at 375 and 1280.
- **What changes for existing users and pieces:** In the 2D gallery form the four direction controls move the viewer through the room instead of turning and tilting it.
- **What must not break:** the reserved control strip layout; the S8-13 CSS repair; click placement; the gallery overlay open and close; Reset view, which now also restores the starting position; 3D world steering.
- **Maintainability criteria:** buttons and arrow keys use one movement rule.
- **Smallest space:** no data change, setting or dependency.
- **Failure repaired (CONFIRMED):** in the S8-11 deployed walk the 2D gallery direction buttons turned and tilted the room instead of moving the viewer. The code does this by design (`turn()` in `GalleryForm`), and the S8-12 text said only "steer". The owner expects movement, and the PHP original moved.
- **PHP reference (CONFIRMED, source read of `cfornesa/augment-humankind` at `f94dca4`, `public/assets/js/immersive-gallery.js`):** the function for the mounted 2D gallery is `applyGalleryDirectionalMove` (no function is named `applyDirectionalMove`). It changes the camera position and the orbit target together by the same ground-plane shift, so the viewpoint translates and does not rotate. Forward and back run along the view direction with its vertical part removed; left and right run along its perpendicular. One step is `max(0.08, camera-to-target distance × 0.035)`. Position is bounded to x within ±8 and z of at least 0.5. The four on-screen buttons act on pointer down and repeat every 90 ms while held, for mouse and touch alike. Arrow keys use the same mapping (up forward, down back, left and right strafe) at 0.05 per 60 Hz frame. A one-finger or mouse drag looks around; two fingers pan and dolly; a tap on the floor walks there.
- **Scope:** in the 2D gallery form, Up, Left, Down and Right translate the viewpoint forward, left, back and right. Arrow keys and the buttons by touch follow the same rule. Movement is bounded so the viewer stays in the room. The 3D world form keeps its current steering and is out of scope. Floor-tap walking and two-finger pan are out of scope.
- **Ruling, drag (owner, Dec 17, 2026):** drag in the gallery still looks around, as in the PHP.
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit as the code, and each merge carries a close-out commit that flips every S8-15 status line to **Closed** with the merge hash and proof.
- **Deployed proof:** after the merge, a re-walk of the gallery form on the live site, recorded by amending the S8-11 record, shows the buttons moving the viewer at 375 and 1280. The local walk does not replace it.
- **Acceptance criteria and pass test:** in Prompt S8-15.1, part 5.

### Prompt S8-15.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/gallery-direction-move`
- **Status:** Closed

**1. Deliverables**
The movement change in the gallery form, unit tests on the movement behaviour, and this entry's build record, all in one commit.

**2. Functionalities**
A visitor presses or holds a direction button, or an arrow key, and moves forward, back, left or right in the room. Drag still looks around. Reset view returns to the starting position and angle.

**3. Data structures and algorithms**
No stored data. The gallery form holds a viewer position beside its view angle. A move shifts that position along the current view direction (forward and back) or its perpendicular (left and right), clamped to the room.

**4. Testing**
Unit: each of the four inputs changes the position in the expected direction, also after the view has turned; the angle does not change; the bounds hold. `npm test` with a fresh disposable database, `npm run check`, `git diff --check`. Local-build walk at 375 and 1280: the viewpoint translates on each button (mouse and touch) and each arrow key; drag looks; Reset view; click placement; overlay open and close; the control strip stays clear.

**5. Criteria and pass test**
Every direction input translates the viewpoint and none turns or tilts the room; nothing listed under "What must not break" changes.
**Pass test:** gates and walk pass, pushed on `feat/gallery-direction-move`, verified with `git ls-remote`.

**Build result (CONFIRMED, local):** The gallery translates on the ground plane using the current yaw. Buttons repeat every 90 ms, and held arrows advance through animation frames. Drag retains look controls. Reset restores the starting position and angle. The 3D steering and CSS are unchanged.

**Bounds (CONFIRMED, CSS pixels):** x is clamped to −240 through 240, z to −90 through 240, starting at (0, 0). Button steps are 12 px and arrow steps are 2 px per 60 Hz frame.

**Gates and walk (CONFIRMED, local):** `npm test` passed 193/193 against a fresh disposable PostgreSQL database. `npm run check` and `git diff --check` passed. The signed-in production-build walk passed at 375 and 1280 (2/2 walks, 2/2 auth setups). It covered each direction button and arrow, drag, reset, overlay placement and close, and control clearance. The deployed walk remains for the post-merge proof.

### Prompt S8-15.2: merge of `feat/gallery-direction-move`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/gallery-direction-move`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips every S8-15 status line to **Closed** in this file and records the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the S8-15.1 build files and `docs/ISSUES.md`; `npm test`, `npm run check` and `git diff --check` pass on the merged result; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S8-15 reads Closed.

---

**Merge result (CONFIRMED, local):** Merge commit `4d103ac84b032a89298c116adff9d097d473805f`. `npm test` passed 193/193 against a fresh disposable PostgreSQL database. `npm run check` and `git diff --check` passed.

## S8-16: Camera overlay covers the whole piece, with opacity control

- **Depends on:** S8-09, S8-14
- **Changes:** the instrument and viewer files the change needs, their tests, `docs/DESIGN.md` (the camera line), `docs/ISSUES.md`
- **GitHub number:** 112
- **Status:** Closed
- **Target user profiles:** Tinkerer and Aspiring Creator, who perform with the camera, and the Curious Visitor, who watches them.
- **Platform effect:** Camera behaviour is walked at 375 and 1280.
- **What changes for existing users and pieces:** A piece with the overlay placement shows the camera over the whole piece, and the viewer can change its opacity. The background placement gains the same opacity control.
- **What must not break:** camera start and refusal in every view; hand tracking signals; the S8-14 stop on removal; background placement full cover; downloads with the engine.
- **Maintainability criteria:** one placement rule and one opacity control for every view and both placements.
- **Smallest space:** no stored field, setting or dependency.
- **Gap repaired (owner finding, Dec 17, 2026; GitHub #112, comments 7816151554 and 7816218971):** the overlay placement shows a small picture-in-picture style box, like a streamer camera. In the PHP original the camera covers the entirety of the piece when on, its opacity can change, and hand interaction spans the full piece. The small box makes the function moot. No opacity control exists in either placement.
- **Working reference (owner hand check, Dec 17, 2026, live):** the background placement already fills the whole piece area on the regular piece page.
- **Open: the small box is not explained by the source (CONFIRMED reading, cause unknown):** at `c9ea5e9`, `src/web/features/instruments/InstrumentControls.tsx` line 96, and in the live `engine.js`, the video is sized `inset:0`, 100% by 100%, `object-fit:cover`, inside the piece frame's wrapper, with overlay opacity fixed at 0.35. `docs/DESIGN.md` still says the camera picture "shows in a corner". **ASSUMPTION (a lead, not a finding):** in the 2D gallery that wrapper is the small hung artwork, and a camera started there does not follow into the full view.
- **PHP reference (CONFIRMED, source read of `cfornesa/augment-humankind` at `f94dca4`):**
  - Regular piece page (`public/assets/js/piece-runtime.js`): a mirrored video is synced to the piece surface's own box with `object-fit:cover`. Overlay sits above the surface at opacity 0.35; background sits behind it at 1.
  - Opacity control: a viewer slider labelled "Camera opacity", 0 to 100 in steps of 1, shown while the camera is on. There is no artist setting for it.
  - Immersive views (`public/assets/js/immersive-gallery.js`): the camera sits **behind** the art, not over it, at default 100: a camera-attached quad filling the view in 3D, and the room's back wall in the mounted 2D gallery.
- **Ruling 1, cover (owner, Dec 17, 2026):** the overlay placement covers the entirety of the piece when on.
- **Ruling 2, opacity (owner, Dec 17, 2026):** a viewer slider only, 0 to 100% in steps of 1, default 35% for overlay and 100% for background, shown while the camera is on. Nothing is stored and there is no artist setting.
- **Ruling 3, views (owner, Dec 17, 2026):** full cover plus opacity is required in the immersive forms **and** on the regular 2D piece page. The owner noted that in Augment Humankind 2D pieces did not necessarily carry this function and the immersive views did. This ruling is the owner's; it is not the PHP's immersive behaviour, which placed the camera behind the art.
- **What does not change:** camera and tracking run in the app page; signals pass by message into the frame; the frame sandbox is `allow-scripts` only; the camera stops when its element leaves the page (S8-14), in the new layout too.
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit as the code, and each merge carries a close-out commit that flips every S8-16 status line to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S8-16.1, part 5.

### Prompt S8-16.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/camera-overlay-cover`
- **Status:** Closed

**1. Deliverables**
**First step:** reproduce the small box with the browser's test camera in the regular, standalone, 2D gallery, gallery full view and 3D world views, and record where it appears and why. **Stop line:** if it cannot be reproduced, stop and report before changing anything. Then: the placement and opacity change, tests, the `docs/DESIGN.md` camera line, and this entry's build record.

**2. Functionalities**
A viewer starts the camera and sees it over the whole piece, moves the opacity slider and sees it change, and interacts by hand across the full piece surface.

**3. Data structures and algorithms**
No data change. The opacity is page state applied to the page-side video element. Hand points stay normalized to the area the video covers.

**4. Testing**
`npm test` with a fresh disposable database, `npm run check`, `git diff --check`. Unit: the default per placement and the slider's effect on the video. Local-build walk at 375 and 1280 in both placements and in each view above: full cover; a visible opacity change; hand tracking still signalling across the full surface; the camera stopping when the overlay closes and when the view is left. A test camera does not prove real hand detection; that needs the owner's hand on a real camera.

**5. Criteria and pass test**
In every view and both placements the camera covers the whole piece and the slider changes its opacity; the signal path, sandbox and stop behaviour are unchanged.
**Pass test:** gates and walk pass, pushed on `fix/camera-overlay-cover`, verified with `git ls-remote`.

**S8-16.1 build record**

- **CONFIRMED, reproduction:** On the anchored main tip, the browser test camera filled the regular, standalone, gallery-full and world frame surfaces. In the closed 2D gallery it appeared as a small box relative to the room. The video was sized by `.piece-frame-wrap` inside `.gallery-art`, whose CSS limited the hung artwork to about 72% of room width and 65% of room height. The lead assumption was confirmed for the closed gallery.
- **CONFIRMED, change:** While the camera is on, the gallery artwork fills the room surface. The shared page-side video and viewer slider serve both placements, with 35% and 100% defaults. Hand points are mirrored and mapped through the centered cover crop. Leaving the active frame stops the camera. The frame sandbox and message types remain unchanged. The portable page uses a piece-sized wrapper for its engine.
- **CONFIRMED, gates:** Fresh disposable database `augmentrart_s8_16_test`, `npm test` 195 passed, 0 failed, 0 skipped. `npm run check` and `git diff --check` passed.
- **CONFIRMED, local build walk:** Automated Clerk test sign-in passed at 375 and 1280. Both placements passed in regular, standalone, 2D gallery, gallery full view and 3D world. The video matched the piece bounds, the slider changed opacity, hand messages arrived, refusal remained usable, and stopping, closing the gallery overlay and leaving the view ended the tracks. The new walk passed 4 tests including 2 sign-in setups. The existing cleanup and offline engine download regression passed 6 tests including 2 sign-in setups.
- **ASSUMPTION remaining:** The test camera proves message delivery and the unit tests cover coordinates across the surface. Real hand detection and interaction across the surface still need the owner's hand and a real camera.

### Prompt S8-16.2: merge of `fix/camera-overlay-cover`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/camera-overlay-cover`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips every S8-16 status line to **Closed** in this file and records the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the S8-16.1 build files and `docs/ISSUES.md`; `npm test`, `npm run check` and `git diff --check` pass on the merged result; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S8-16 reads Closed.

**S8-16.2 close-out record**

- **CONFIRMED:** Merge commit `cea1ffb5dbb5ab8346ba6d274d0366207dd2f5f6`. Fresh disposable database `augmentrart_s8_16_merge_test`: `npm test` 195 passed, 0 failed, 0 skipped. `npm run check` and `git diff --check` passed.
- **ASSUMPTION remaining:** Real hand detection and interaction across the new layout still need the owner’s hand and a real camera.

---

## S8-17: Gallery floor draws over the camera picture

- **Depends on:** S8-16
- **Changes:** the gallery styles and viewer files the fix needs, their tests, `docs/ISSUES.md`
- **GitHub number:** 113
- **Status:** Closed
- **Target user profiles:** Tinkerer and Aspiring Creator, who perform with the camera, and the Curious Visitor, who watches them.
- **Platform effect:** The gallery camera view is walked at 375 and 1280.
- **What changes for existing users and pieces:** In the 2D gallery the camera picture shows whole, with nothing of the room drawn over it.
- **What must not break:** the gallery look with the camera off (floor, walls, ceiling, hung artwork); the S8-15 movement; drag, Reset view and the overlay; click placement; both camera placements and the opacity slider; the S8-14 camera stop; the other views.
- **Maintainability criteria:** one rule for the camera-on gallery layout, beside the S8-16 one.
- **Smallest space:** no stored field, setting or dependency.
- **Gap repaired (CONFIRMED; S8-11.4 live re-walk, Dec 17, 2026, publish `1e6b53b9`; record on `feat/replit-deploy-slice8` at `1401c88`):** the video box matched the room, but the room floor was drawn over the lowest 92 pixels or so at 375 and 160 at 1280, and a strip of about 14 pixels at the top was covered at 1280. A plain green stand-in video showed the same, so the fault is not in the camera feed. Hiding `.gallery-floor` showed the whole picture at 1280.
- **Lead (LIKELY, not proven):** `.gallery-room` keeps `transform-style: preserve-3d`, and the camera-on rule in `src/web/styles.css` flattens the room and artwork transforms only. The tilted floor, and probably the ceiling, then cross the artwork plane and draw in front of part of it. **ASSUMPTION:** the top strip is the ceiling; it was not isolated.
- **Why S8-16 passed it:** its walk matched the video's box to the piece bounds. A box check cannot see another element painted over the box.
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit as the code, and each merge carries a close-out commit that flips every S8-17 status line to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S8-17.1, part 5.
- **Still owed on the live site after this fix publishes (not part of the build):** the owner's hand check on the new layout (hand response across the picture, opacity slider, camera stop); camera off when the gallery overlay closes (S8-14); holding a direction button or arrow key to move (S8-15). They are recorded under S8-11, which stays Open until the walk passes.

### Prompt S8-17.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/gallery-floor-camera`
- **Status:** Closed

**1. Deliverables**
**First step:** reproduce the covering at 375 and 1280 with a solid-colour stand-in camera and name the elements that paint over the picture. **Stop line:** if it cannot be reproduced, stop and report before changing anything. Then: the layering fix, a test that fails before it and passes after, and this entry's build record.

**2. Functionalities**
A viewer starts the camera in the 2D gallery and sees the whole picture across the room view. Stopping the camera brings the room back as it was.

**3. Data structures and algorithms**
None; page-side layout while the camera is on.

**4. Testing**
`npm test` with a fresh disposable database, `npm run check`, `git diff --check`. Browser test: replace the camera with a solid-colour stream, set opacity to 100%, and read **painted pixels** near all four edges and corners of the room view; only the app's own controls may sit over the picture. A box-size check is not enough. Local-build walk at 375 and 1280 in both placements: full picture in the gallery; the slider still changes it; stop and overlay close end the tracks; the room looks as before with the camera off; movement, drag and Reset view still work.

**5. Criteria and pass test**
No room element paints over the camera picture at either width, and nothing in "What must not break" changed.
**Pass test:** the pixel test fails on the current `main` and passes on the branch, gates and walk pass, pushed on `fix/gallery-floor-camera`, verified with `git ls-remote`.

**S8-17.1 build record (CONFIRMED, Dec 17, 2026):** Origin was `https://github.com/cfornesa/augmentrart-app.git`; main was `b6627dee0cf2c4b2a3573505d9a5e29f06541418`. A green canvas stream reproduced the bottom covering at 375 and 1280. Hiding `.gallery-floor` restored the bottom; hiding `.gallery-ceiling` restored the top strip at 1280. Hiding `.gallery-wall` had no effect. Direction buttons also cover their own area.

The painted-pixel test failed on main with `Non-camera pixels at 375px` and `Non-camera pixels at 1280px`. Bottom samples included RGB `85,71,82` and top samples at 1280 included `64,61,80`. The camera-on room now uses a flat rendering context. The artwork uses the normal color scheme while the camera is on so the iframe canvas remains transparent in background placement. The room rules remain unchanged with the camera off.

The branch pixel checks passed at both widths. `npm test` passed 195 tests on fresh `augmentrart_s8_17_test_2`; `npm run check` and `git diff --check` passed. The local production build and start, Clerk test sign-in, and walks at 375 and 1280 passed in both placements. The walk checked painted edges and corners, slider changes, stopped tracks on stop and overlay close, click placement, restored room styles, movement, drag and Reset view. The final browser run passed 8 tests including two sign-in setups. No merge was performed.

### Prompt S8-17.2: merge of `fix/gallery-floor-camera`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `fix/gallery-floor-camera`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips every S8-17 status line to **Closed** in this file and records the merge hash and the proof.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the S8-17.1 build files and `docs/ISSUES.md`; `npm test`, `npm run check` and `git diff --check` pass on the merged result; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and S8-17 reads Closed.

**S8-17.2 merge record (CONFIRMED, Dec 17, 2026):** Merge commit `252d74861902c00fa49415a7cf951b924e869149`. On a fresh disposable `augmentrart_s8_17_merge_test`, `npm test` passed 195 of 195 tests with zero failures or skips. `npm run check` and `git diff --check` passed. The live checks under S8-11 stay owed until the fix publishes.

---

# AugmentrART issues, slice 9 (parity: room system, sonic depth, gallery wall)

**Purpose:** bring the remaining Augment Humankind piece-experience depth into the new app, from the Dec 17, 2026 PHP audit (120 features; the audit file is not in this repo). Scope follows "Future slices", "Slice 9". Parity of purpose, not of shape: design adapts to AugmentrART; function does not drop.

This list is a plan. It is not a go to start any issue; a planning or registry answer is a ruling to record, never an implementation go.

**GitHub issues:** Muse creates the slice 9 GitHub issues from `main` after this plan merges, before any build starts, each joining milestone 9 at creation. Slice 9 takes the GitHub numbers from 114, in entry order (S9-00 is 114); if a number shifts at creation, the created number governs and Muse records the mapping.

Grades: **CONFIRMED** (read in a named source, or an owner ruling), **LIKELY**, **ASSUMPTION**. Audit facts below are CONFIRMED from the PHP source on Dec 17, 2026, as stated in the planning prompt; no PHP behaviour beyond them is assumed. Repo facts are CONFIRMED from the documents at `a24f4972`; no code was run and no code was read for this plan, so every statement about what a file does is LIKELY until the entry's first step reads it.

## Rules for every slice 9 issue

The slice 5 to 8 rules for every issue apply, with these:

- **Routing is per prompt.** Documents: Claude Code, Claude Sonnet 5.5. Builds and all merges: Codex, GPT Luna 6.1, Medium. Review: OpenCode Go, Claude Haiku 5.5. Deploy and deployed walk: Claude Code driving the owner's Chrome. Every prompt states tool, exact model and mode at the top.
- **Record rule (constant update):** `docs/ISSUES.md` is updated constantly. Every implementation prompt is associated with an ISSUES.md update in the same commit, five parts per prompt, prompts grouped by issue, issues by slice; every merge carries the close-out commit that flips the issue status to Closed. Every build entry carries a Documentation line naming its own entry and its update step.
- **Sandbox:** `sandbox="allow-scripts"` only, in every view (regular, standalone, both immersive forms, the room, the wall, the overlay, embed, download), never `allow-same-origin`.
- **Sound:** Tone.js self-hosted only, no CDN fallback; sound loads only on a declared binding. **Microphone and camera** are visitor-activated only, never auto-on; all input is processed on the device and no frame, sample or recording leaves it.
- **Settings:** every per-piece setting lives in the existing per-piece settings registry (the S8-04 record, `sonic_params` included), with the manual door and the AI door setting the same value (slice 6 parity rule). **Smallest-space test:** a new field, state, setting or dependency must prove no current one can hold its case. Each entry names its new fields, with the proof, and an entry that adds none says so.
- **Per-visitor overrides** live in the browser only, never on the server.
- **Piece format unchanged:** HTML, CSS, JS plus metadata. No table is planned in slice 9. A migration enters only if an entry's first step proves the registry cannot hold its case, and then as a numbered migration.
- **Feature modules:** new work is under `src/server/features/<name>/` and `src/web/features/<name>/`; features never import each other (`tests/boundaries.test.ts`). Shared rules go in core (plain TypeScript).
- **Maintainability is the goal;** removal, counts and vector-space size are evidence only, never targets.
- **Personas:** Curious Visitor, Tinkerer, Aspiring Creator, Independent Interactive Artist. Each entry names the profile(s) it serves and what must not break for existing pieces and users.
- **Gates:** `npm test` against a fresh disposable database (`augmentrart_s9_NN_test`, `_2` as fallback; never drop or reuse), `npm run check` and `git diff --check`, as separate commands; the automated Clerk test sign-in walk (`tests/e2e/auth.setup.ts`, `E2E_BASE_URL` unset); a screen walk at 375 and 1280.
- **Walk method notes:** width checks run in exact-size frames; a test camera or test microphone proves wiring only, and real hand detection and audible output need the owner's hand and device (owner ruling, S8-09).

## Rulings and assumptions recorded by this plan

1. **Splits and merges against the expected grouping (reasons):** none merged, none split. The nine expected items stand as S9-00 to S9-08 (planning, steering and grammar, room, wall, effects and microphone, instruments, downloads, review, deploy). The dependency order does not invert.
2. **Room hand navigation is scoped in S9-02 (the room entry), not S9-01.** Reason: the dedicated silent controller is a room concern that needs the room to exist; S9-01 delivers the grammar as a reusable core rule, and S9-02 consumes it through a controller that never loads the sound engine's settings. CONFIRMED (this plan's choice; the audit fact it serves is the silent controller).
3. **The "collection" in the collection room and the collection ZIP is a set of published pieces read through the existing public routes** (one artist's published pieces, or one page of the public gallery). It is not a user-built collection: no collection record, no items list, no order, no editor. User-built collections stay parked and appear in no entry. ASSUMPTION; the S9-02 first step confirms the existing read routes can supply the set, and stops if a new route or field is needed.
4. **Where the room and the wall mount now:** each is reached by a plain link from the existing artist page (and the room also from the public gallery); their designed home on the artist gallery page is slice 11 work. The exact addresses are named at build. ASSUMPTION.
5. **Where the sonic voice lives:** the roadmap and the brief call it the S8-04 `sonic_params` record; the architecture table read for this plan lists the instrument attribute (`data-instrument`) and does not show a `sonic_params` row. S9-04's first step reads the registry and records the real name; the new sonic fields extend that one record or element, never a second store. LIKELY.
6. **Download shape:** parity of purpose, not of shape. The S8-08 exception (the file drops Love, Download, Open on its own and the immersive rooms, and names its limits inside the file) stands; slice 9 adds a bundle choice as data and the ZIP, nothing about PHP's file layout.

## Scope coverage (each slice 9 roadmap item in exactly one entry)

| Roadmap scope item | Entry |
|---|---|
| 1. Immersive room system (collection room, exhibit wall, navigation, room camera projection, room sound ownership, room hand navigation, immersive image view) | S9-02 |
| 2a. Effects nodes (bitcrusher, flanger, ring modulator) | S9-04 |
| 2b. Microphone voice with effects | S9-04 |
| 2c. Customizable instruments: piano and theremin through the synth voice; scale; genre preset; per-visitor overrides; ambient and step modes; movement sonification | S9-05 |
| 3. Hand steering gesture grammar, with the module-only cause question first | S9-01 |
| 4. Artist gallery wall (live budget, focus by position, overlay) | S9-03 |
| 5. Downloads, engine part (collection and wall ZIP; per-feature bundle choice) | S9-06 |
| 6. Shared camera stream rule | S9-04 (rule, where it touches the theremin); consumed by S9-01 and S9-05 |
| 7. Open line: downloaded piece, microphone and effects | S9-06 |
| Parked boundary: user-built collections | no entry |

## Order

| Key | Issue | GitHub | Depends on | Build tool and model | Needs the owner |
|---|---|---|---|---|---|
| S9-00 | Slice 9 planning pass | 114 | slice 8 closed, reconciliation merged | Claude Code, Claude Sonnet 5.5 | rulings |
| S9-01 | Steering coverage and the gesture grammar | 115 | S9-00 merged; GitHub issues created | Codex, GPT Luna 6.1 | hand check |
| S9-02 | The immersive room system | 116 | S9-01 | Codex, GPT Luna 6.1 | camera, hand, sound check |
| S9-03 | The artist gallery wall | 117 | S9-02 | Codex, GPT Luna 6.1 | no |
| S9-04 | Sonic depth: effects, microphone, shared camera stream | 118 | S9-03 | Codex, GPT Luna 6.1 | microphone and sound check |
| S9-05 | Sonic depth: instruments | 119 | S9-04 | Codex, GPT Luna 6.1 | hand and sound check |
| S9-06 | Downloads: collection and wall ZIP, bundle choice | 120 | S9-05 | Codex, GPT Luna 6.1 | no |
| S9-07 | Slice 9 review | 121 | S9-06 | OpenCode Go, Claude Haiku 5.5 (review) | no |
| S9-08 | Replit deploy and deployed walk | 122 | S9-07, blocking findings settled | Claude Code in Chrome, Claude Sonnet 5.5 | yes |

Hard dependencies: S9-01 before S9-02 (the room's silent controller uses the grammar); S9-02 before S9-03 (the wall reuses the room's slot, budget and overlay rule); S9-04 before S9-05 (instruments play through effects and the shared stream); S9-03, S9-05 before S9-06 (the ZIP covers the wall and the bundle names the instruments, camera and hand features as built). The rest of the straight line is a **staging choice** so that no two issues edit the same files at once.

---

## Planning set (slice 9)

## S9-00: Slice 9 planning pass

- **Depends on:** slice 8 closed; Option A reconciliation merged at `a24f4972`
- **Creates:** none
- **Changes:** `docs/ISSUES.md`, `docs/DESIGN.md`
- **GitHub number:** 114
- **Status:** Closed
- **Target user profiles:** all four
- **Platform effect:** none (documents only); each later entry states its own.
- **What changes for existing users and pieces:** Nothing.
- **What must not break:** nothing is edited but the two documents
- **Maintainability criteria:** each slice 9 scope item sits in exactly one entry; the dependency order is stated once
- **Smallest space:** no code, field, setting or dependency
- **Documentation (ISSUES.md constant-update rule):** this entry is the plan's own record; its merge carries the close-out commit that flips it to Closed.
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S9-00, part 5.

### Prompt S9-00: planning prompt (slice 9)

- **Kind:** planning
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** Plan Mode, documents only
- **Branch:** `docs/slice-9-planning`
- **Status:** Closed

**1. Deliverables**
This slice 9 section (S9-00 to S9-08), one pointer line in "Future slices", "Slice 9", and the slice 9 design scope notes in `docs/DESIGN.md`, in one commit. Muse creates the slice 9 GitHub issues (numbers from 114, milestone 9) from `main` after this plan merges, before any build starts.

**2. Functionalities**
A reader can tell what slice 9 builds, in what order, what each issue proves, and which lines every issue carries. No code.

**3. Data structures and algorithms**
None built.

**4. Testing**
Documents only; no gates run. `git diff --check` is clean. The diff holds only `docs/ISSUES.md` and `docs/DESIGN.md`. Every scope item in the slice 9 roadmap appears in exactly one entry (table above), and user-built collections appear in none.

**5. Criteria and pass test**
No claim contradicts the roadmap or the Dec 17, 2026 rulings. **Pass test:** pushed on `docs/slice-9-planning` and verified with `git ls-remote`. The merge is a separate later run, on the owner's word.

### Prompt S9-00.1: merge of `docs/slice-9-planning`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `docs/slice-9-planning`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S9-00 to **Closed** in this file and records the merge hash and the proof. The same commits keep `docs/ISSUES.md` (and `docs/ARCHITECTURE.md` or `docs/DESIGN.md` where the build changed what they state) matching the built result.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only `docs/ISSUES.md` and `docs/DESIGN.md` and `docs/ISSUES.md` (plus the architecture or design amendment the build names); `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and the issue reads Closed.

**Result of S9-00 itself:** The plan was written on `docs/slice-9-planning` at `e8ce892b` and merged at `40311196`. GitHub issues #114 to #122 were created and joined milestone 9. Issue #114 is closed with its evidence comment.

---

## S9-01: Steering coverage and the gesture grammar

- **Depends on:** S9-00 merged; GitHub issues created
- **Creates:** `src/core/handGrammar.ts` (the grammar as a plain rule); tests
- **Changes:** the steering bridge and the page-side hand handling in `src/web/features/instruments/` and `src/web/features/viewer/`, `src/core/pieceDocument.ts` (steering install), tests, `docs/ISSUES.md`, `docs/ARCHITECTURE.md`
- **GitHub number:** 115
- **Status:** Closed
- **Target user profiles:** Curious Visitor and Tinkerer (steer a piece with a hand); Independent Interactive Artist (declares hand motion)
- **Platform effect:** Browser: camera permission and on-device tracking, as S8-09. Needs a real camera for the owner's hand check; a later app shell must grant it. Checked at 375 and 1280.
- **What changes for existing users and pieces:** Pieces that declare hand motion steer by the grammar. Pieces that do not declare it are untouched. Keyboard, button and touch steering stay as they are.
- **What must not break:** the sandbox; no engine request without a binding; no camera before the viewer asks; keyboard steering, the S8-15 direction buttons, Reset view, click placement; existing hand-motion pieces still respond to the hand; release or hand loss stops at once
- **Maintainability criteria:** the grammar is one pure rule in core, tested alone; the page and the frame stay thin; one steering path for hand, keys and buttons
- **Smallest space:** no new stored field: the existing hand-motion setting holds the case. No new dependency. A new message field is proved needed only if the existing `augmentrart:hand` signal cannot carry pose and pinch state (then `augmentrart:hand` grows fields, no new message kind).
- **Documentation (ISSUES.md constant-update rule):** this issue's own entry (S9-01) in `docs/ISSUES.md` gains its status and build record in the same commit as each prompt's code; the close-out commit flips it to Closed. `docs/ARCHITECTURE.md` and `docs/DESIGN.md` are amended in the same pass where the build changes what they state. An entry without this note is incomplete.
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit as the code, five parts per prompt, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S9-01.2, part 5.

### Prompt S9-01.1: confirmation: the module-only cause

- **Kind:** confirmation
- **Tool:** Claude Code
- **Model:** Claude Sonnet 5.5
- **Mode:** read and record, documents only
- **Branch:** ``docs/slice-9-steering-cause` (record only)`
- **Status:** Closed

**1. Deliverables**
The recorded answer to one question, written into this entry before any grammar work is scoped: is the S8-11.5 finding (hand movement followed the owner's finger but did not rotate `S8 walk piece`, `three-js-piece-2`) caused by that piece being module-only three.js, which the S8-07 steering hook does not support?

**2. Functionalities**
None of its own. Read-only against the code, plus a read of the walk piece's source from the owner's account or a local copy of the same code.

**3. Data structures and algorithms**
None. No data change.

**4. Testing**
Read `src/core/pieceDocument.ts` (the steering install watches `window.THREE` only, per the S8-10 review item 12 as recorded), the steering bridge, and the walk piece's JS. State: how the piece imports three (global script or ES module); whether the hook ever sees its camera; whether the hand signal reaches the frame at all (the circle followed the finger, so LIKELY yes). If the cause stays unproven, say which one fact would settle it and who holds it. No code, no publish, no unpublishing of anything.

**5. Criteria and pass test**
The answer is recorded here as CONFIRMED, LIKELY or ASSUMPTION with the lines read. **Pass test:** the record is committed on `docs/slice-9-steering-cause`, pushed and verified with `git ls-remote`; S9-01.2 is scoped from it and not before. If the answer is a different cause, S9-01.2's Deliverables are corrected in the same commit.

**Cause record (S9-01.1, read at main tip `56e663c`; read-only, nothing run, published or unpublished).** **The module-only cause is NOT confirmed, and the evidence points to a different cause.**

1. **The hand signal reaches the frame, and only the piece's own code receives it.** CONFIRMED. `InstrumentControls.tsx:155` posts `augmentrart:hand` (`x`, `y`, `present`, from landmark 8, the index fingertip, `:153`) to every viewer iframe through `send` (`:48-50`). `ARCHITECTURE.md:1984` states the frame "receives only `augmentrart:hand`". The only consumers in the repo are piece code (the fixtures at `tests/e2e/instruments.spec.ts:11` and `:359`). The circle that followed the owner's finger was the walk's own listener (`ISSUES.md:10492`: "the walk's hand listener saved as version 3"), which proves the signal path is live.
2. **The steering script never reads the hand signal.** CONFIRMED. `WORLD_STEERING_SCRIPT` (`pieceDocument.ts:70-197`) has one `message` handler (`:146-155`). It answers `augmentrart:reset-view` and `augmentrart:steer` (arrow keys from the buttons) only. No code in it names `augmentrart:hand`. Its inputs are pointer drag (`:136-140`), keys (`:142-145`) and the steer message. So no hand movement can move any camera, whichever way three.js is loaded. Steering by hand is not built; it is S9-01's work, not a repair of the S8-07 hook.
3. **Steering is installed only in the world form.** CONFIRMED. `worldSteering` is true only for `ImmersiveFrame` with `world` (`PieceViewer.tsx:119`, `:279`; `pieceDownload.ts:70`). The piece page frame the owner walked is not that form, so the script was likely not in his frame at all.
4. **How the walk piece imports three.** LIKELY global script, not proven. `S8 walk piece` is listed as "(Three.js)" (`ISSUES.md:10492`); the app's Three.js template loads `three.min.js` 0.160.1 from jsdelivr as a global script (`src/core/templates/threejs.ts:5`), so `window.THREE` is set and `watchThree` (`:74-91`) would see its `PerspectiveCamera`. This weakens the module-only reading. Not proven, because the walk piece's JS is stored in the owner's database; this run had no local copy and read no database, in line with the no-database rule.
5. **The hook does see a global-script camera** (`pieceDocument.ts:74-91`, `:117-119`). Module-only three.js stays a real limit (`ISSUES.md:10298`, `pieceDocument.ts:76-82`), but it is not what stopped this walk.

**Grade:** the named cause (module-only three.js) is **ASSUMPTION, unsupported by the lines read**. The different cause (no consumer of `augmentrart:hand` in the steering script, and the frame there only in the world form) is **CONFIRMED** from the code. What the walk piece's own code did with the signal beyond drawing the circle is the one open fact.
**One fact that would settle the rest:** the walk piece's JS at versions 1 to 3 (its import line and whether its hand listener touches `camera` or `cube`). Holder: the owner (editor history of `three-js-piece-2`). Not needed to scope S9-01.2.
**Also CONFIRMED, affects scope:** the signal carries only the index fingertip and `present`; pose, pinch and palm scale are not in it (`InstrumentControls.tsx:153`, `instrumentSignals.ts:17`). The entry's own rule applies: `augmentrart:hand` grows fields, no new message kind.
**Correction to S9-01.2:** its Deliverables are re-scoped below from this record.

### Prompt S9-01.2: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/hand-steering-grammar`
- **Status:** Closed

**1. Deliverables**
Per the S9-01.1 record (the module-only cause was not confirmed): a hand consumer in `WORLD_STEERING_SCRIPT` that reads `augmentrart:hand` and moves the camera it already finds (A-Frame, model-viewer, global-script three.js), with `augmentrart:hand` growing the fields the grammar needs (pose, pinch, palm scale; no new message kind); a decision, recorded in the build, on whether the piece page frame gets the steering script or hand steering stays in the world form; module-only three.js stays a stated limit unless a camera can be reached without rewriting piece code. And the gesture grammar as one core rule: open palm looks; a pinch held through a dwell locks a pose; wrist displacement from the locked pose orbits or travels; palm scale zooms; release or hand loss stops at once. **Stop line:** stop if steering needs `allow-same-origin`, a CDN, or sending camera data anywhere, or if covering module-only cameras needs a rewrite of piece code (then record the limit plainly and keep steering for pieces that expose a camera).

**2. Functionalities**
A viewer with the camera on and hand motion declared holds an open palm to look around, pinches and holds to lock, moves the wrist to orbit or travel, opens or closes the palm to zoom, and releases to stop. Losing the hand stops motion at once, never drifts. Refusing the camera changes nothing: keys, buttons and touch still steer.

**3. Data structures and algorithms**
`src/core/handGrammar.ts`: a small state machine, states `idle`, `look`, `candidate`, `locked`, driven by samples `{present, x, y, palmScale, pinch}` and a clock. Pinch must hold for a dwell time (starting value 400 ms, ASSUMPTION, tuned at the owner's hand check) before `locked`; on lock the pose origin is stored; output while locked is a steering delta (orbit or travel per the piece kind, zoom from palm scale relative to the lock) with a dead zone and a clamp; `present` false or pinch released returns to `idle` and outputs a zero delta that frame. Output feeds the existing steering state that keys and buttons use (one rule). No stored data. The shared camera stream rule of S9-04 is respected: this reads the one inference loop and never starts a second.

**4. Testing**
Unit: each state transition; dwell; dead zone; clamp; palm zoom both ways; hand loss and release return zero delta on the same sample. Gates: `npm test` against a fresh disposable database (`augmentrart_s9_NN_test`, `_2` as fallback; never drop or reuse), `npm run check` and `git diff --check`, as separate commands; the automated Clerk test sign-in walk (`tests/e2e/auth.setup.ts`, `E2E_BASE_URL` unset); a screen walk at 375 and 1280. Walk at 375 and 1280 with the test camera: wiring, no engine request without a binding, refusal leaves keys and buttons working, a module-only fixture piece and a global-script fixture piece both steer (or the module-only limit is stated in the UI copy and the record). **Real hand detection and the feel of the grammar need the owner's hand on a real camera**; the test camera returns zero hands and does not prove it.

**5. Criteria and pass test**
The cause recorded in S9-01.1 is addressed or its limit is stated plainly; the grammar is one tested rule; hand loss and release stop at once; nothing under What must not break changes. **Pass test:** gates and walk pass, pushed on `feat/hand-steering-grammar`, verified with `git ls-remote`; the owner's hand check is recorded at merge or at the S9-08 walk.
**Build result.** CONFIRMED in code: the world frame consumes the existing hand message, with wrist, pose, pinch and palm scale added by the existing on-device inference loop. The core grammar supplies look and locked steering, with a 400 ms dwell, dead zone, clamp and immediate release/loss stop. The dwell and gesture thresholds remain ASSUMPTION pending the owner's hand check.

**Frame decision.** CONFIRMED: steering stays in the immersive 3D world frame. The ordinary piece frame and 2D gallery retain their existing interaction behavior. The viewer explains where hand steering works. Global-script Three.js, A-Frame and model-viewer use the existing camera discovery path. Module-only Three.js remains outside that path without changes to the piece code; the viewer states this limit.

**Verification.** CONFIRMED: 197 unit tests passed, TypeScript check and whitespace check passed, and Clerk test sign-in passed at both widths. Local build walks at 375 and 1280 passed with the test camera, unbound engine check, camera refusal and direction buttons, global Three.js steering from simulated messages, loss stopping, and module-only limit copy. The test camera returns zero hands. Real hand detection and feel remain unproven until the owner's check at merge or S9-08.

### Prompt S9-01.3: merge of `feat/hand-steering-grammar`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/hand-steering-grammar`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S9-01 to **Closed** in this file and records the merge hash and the proof. The same commits keep `docs/ISSUES.md` (and `docs/ARCHITECTURE.md` or `docs/DESIGN.md` where the build changed what they state) matching the built result.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the S9-01 build files and their tests and `docs/ISSUES.md` (plus the architecture or design amendment the build names); `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and the issue reads Closed.

---

**Close-out result.** CONFIRMED: merge commit `1807a7ca0b6f7f9d2c92cf96084cf1176aa7f8d4` merged the eight expected files without conflicts. On the merged tree, `git diff --check` passed, `npm test` passed all 197 tests against the fresh disposable database `augmentrart_s9_01_test_2`, and `npm run check` passed. The pushed merge was verified with `git ls-remote`.

**Frame decision.** CONFIRMED: steering stays in the immersive 3D world frame. Global-script Three.js, A-Frame and model-viewer use the existing camera discovery path. Module-only Three.js remains outside that path without changes to piece code, and the viewer states this limit.

The owner's real-camera hand check stands open and is recorded at the S9-08 walk. It is not a gate on this merge and cannot be done before the build is live.

## S9-02: The immersive room system

- **Depends on:** S9-01
- **Creates:** `src/core/exhibitSlots.ts` (live-slot budget and focus rule); `src/server/features/rooms/` only if the first step proves the existing public routes cannot supply the piece set; `src/web/features/rooms/` (collection room, exhibit wall, overlay, camera projection, room sound state, silent room controller, immersive image view); tests
- **Changes:** viewer forms, the instruments page-side code (read, sound state hand-off only), `src/web/styles.css` as the room needs, the link from the artist page and the public gallery, tests, `docs/ISSUES.md`, `docs/ARCHITECTURE.md`
- **GitHub number:** 116
- **Status:** Closed
- **Target user profiles:** Curious Visitor and Tinkerer (walk and look); Aspiring Creator and Independent Interactive Artist (their work shown as a room)
- **Platform effect:** Browser; pointer, touch and keys. Camera and audio permission as S8-09; a later app shell must grant them. Fullscreen as the S8-05 bar. Checked at 375 and 1280.
- **What changes for existing users and pieces:** New: a room view for a set of published pieces and an immersive image view. Existing pieces, immersive forms and views are unchanged; a room is reached only by its link.
- **What must not break:** the sandbox in every slot and in the overlay; the existing immersive gallery and world forms; the control bar; Love and visibility rules (only published pieces of living artists show); no camera or microphone before the viewer asks; no engine request for pieces that declare none; a failed piece shows the plain error in its slot, never breaks the room
- **Maintainability criteria:** the live-slot rule is one core function, tested alone; the room's controller never reads piece audio settings; one sound state object per room
- **Smallest space:** no table, no setting, no dependency expected. The piece set comes from existing public read routes (ruling 3). The room reads each piece's existing settings and adds none; the camera projection reuses the shared opacity control (the existing camera settings and bar control).
- **Documentation (ISSUES.md constant-update rule):** this issue's own entry (S9-02) in `docs/ISSUES.md` gains its status and build record in the same commit as each prompt's code; the close-out commit flips it to Closed. `docs/ARCHITECTURE.md` and `docs/DESIGN.md` are amended in the same pass where the build changes what they state. An entry without this note is incomplete.
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit as the code, five parts per prompt, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S9-02.1, part 5.

### Prompt S9-02.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/room-system`
- **Status:** Closed

**1. Deliverables**
(1) **Collection room:** many published pieces on the walls of one gallery room, with room navigation (the PHP `mountExhibitWall` behaviour). (2) **Progressive live slots:** the focused slot runs live, far slots suspend as still surfaces; live budget one on phone, two on tablet, three on desktop; focus chosen by the viewer's position. (3) **Wall slideshow overlay:** a full-view overlay per piece with previous and next; three.js, A-Frame and interactive pieces stay pointer-interactive in the overlay; p5 and SVG pieces are read-only previews there. (4) **Immersive image view:** a single image mounted in the room, with orbit, fullscreen and embed code. (5) **Room camera:** the visitor's mirrored camera feed on the room's back wall, with the shared opacity control. (6) **Room sound ownership:** one sound state for the room, carried between the wall and the overlay, wall and overlay controls kept in step. (7) **Room hand navigation** on a dedicated silent controller using the S9-01 grammar, so a piece's audio settings can never block walking the room. **Proving step first:** confirm the existing public routes supply the piece set and the image set (ruling 3); read the S8-07 gallery form for what the room can reuse. **Stop line:** stop if it needs `allow-same-origin`, a CDN, a new table, or sending camera data anywhere.

**2. Functionalities**
A visitor opens a room from a link, walks it by keys, buttons, touch or hand, sees the nearest pieces live within the budget, opens any piece in a full-view overlay and steps previous or next, starts the camera to see themselves on the back wall, and controls one room sound. A single image opens in the immersive image view.

**3. Data structures and algorithms**
`exhibitSlots(pieces, viewerPosition, width) -> {live: id[], resting: id[]}`: budget = 1 below 768 px, 2 from 768 to 1199 px, 3 from 1200 px (the PHP phone, tablet, desktop tiers; breakpoints ASSUMPTION, set at build against the existing breakpoints); live = the nearest `budget` slots by distance from the viewer; ties break by wall order. A resting slot shows its thumbnail (S8-02) as a still surface and holds no running frame. Overlay kind by piece kind: three.js, A-Frame, interactive keep pointer; p5 and SVG are non-interactive previews (kind read from the S8-07 piece-kind rule). Room sound state: one object `{muted, volume, engineOn}` owned by the room, passed to the one live piece with a binding; the overlay reads and writes the same object. The silent controller is a separate module that imports only the grammar and the room's movement rule, never the sound engine or settings. No stored data; the camera feed stays in the page.

**4. Testing**
Unit: the budget at each width; focus by position; ties; resting slots hold no frame; the sound state shared between wall and overlay; the silent controller imports nothing from the sound engine (a boundary test). Gates: `npm test` against a fresh disposable database (`augmentrart_s9_NN_test`, `_2` as fallback; never drop or reuse), `npm run check` and `git diff --check`, as separate commands; the automated Clerk test sign-in walk (`tests/e2e/auth.setup.ts`, `E2E_BASE_URL` unset); a screen walk at 375 and 1280. Walk: room at 375 (one live) and 1280 (three live), overlay previous and next, overlay interactivity per piece kind, image view orbit, fullscreen and embed code, camera projection with the test camera and the opacity control, a piece with audio settings that cannot block navigation, a deliberately broken piece shows its plain error. Owner check: real hand navigation, real camera, audible room sound.

**5. Criteria and pass test**
The room, the live-slot rule, the overlay, the image view, the room camera, the room sound and the silent hand navigation all work at both widths, and the live count never exceeds the budget. **Pass test:** gates and walk pass, pushed on `feat/room-system`, verified with `git ls-remote`.
**Build record (S9-02.1).** Tool Codex, requested model GPT Luna 6.1, mode Medium.

**1. Deliverables**

CONFIRMED: The public routes `GET /api/pieces`, `GET /api/pieces/:slug`, `GET /api/pieces/:slug/render` and `GET /api/artists/:slug` supply the published piece set and details. List responses supply nullable thumbnail addresses served by `GET /files/:id` under the public visibility rule. The image view uses those thumbnails. S8-07 supplies the CSS room, drag-to-look, movement and full-view patterns. The room adds a collection view, progressive slots, overlay, image view, camera projection, shared sound controls and silent hand controller. No server room folder was created.

**2. Functionalities**

CONFIRMED: The gallery links to the collection room and the artist page links to its filtered room. Slots open an overlay with previous and next. The image view supports orbit, fullscreen and embed code. Camera capture starts on request and stays in the page. Room sound controls share state across wall and overlay. Walking uses keys, buttons, drag and the separate silent hand grammar.

**3. Data structures and algorithms**

CONFIRMED: `exhibitSlots` ranks by distance and breaks ties by wall order. The build sets breakpoints at 768 and 1200 px for budgets of one, two and three. Resting slots have no iframe. The room owns `{muted, volume, engineOn}`. The controller imports only the grammar and room movement rule. No table or setting was added.

**4. Testing**

CONFIRMED: `npm test` passed 202 tests against the fresh disposable `augmentrart_s9_02_test_2`. `npm run check` and `git diff --check` passed. Clerk test sign-in passed at both widths. The local build walks passed at 375 and 1280 with one and three live slots, position changes, overlay controls and pointer behavior, an SVG preview, broken-piece isolation, test camera opacity, image orbit, fullscreen and embed code. The boundary scanner was corrected to allow imports within one feature while continuing to reject imports between features.

**5. Criteria and pass test**

CONFIRMED: The automated gates and local walks passed. Real hand navigation, the real camera picture and audible room sound remain for the owner's check at S9-02.2 or S9-08. No product AI call was made. The issue and prompt stay Open until merge close-out.

### Prompt S9-02.2: merge of `feat/room-system`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/room-system`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S9-02 to **Closed** in this file and records the merge hash and the proof. The same commits keep `docs/ISSUES.md` (and `docs/ARCHITECTURE.md` or `docs/DESIGN.md` where the build changed what they state) matching the built result.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the S9-02 build files and their tests and `docs/ISSUES.md` (plus the architecture or design amendment the build names); `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and the issue reads Closed.

**Close-out record (S9-02.2).** Merge commit `e1a2621b3f9d2b9deeb8e8ba0e2f7427c2b2574a`.

CONFIRMED: The merged tree passed `git diff --check`, `npm test` (202 tests against the fresh disposable `augmentrart_s9_02_test_3`), and `npm run check`. The merge diff contains the 20 files recorded in Step 0. The merge was pushed and its remote tip verified with `git ls-remote`.

CONFIRMED: Existing public routes supply the published set. No server room folder was created. The slot breakpoints are 768 and 1200 px. The recorded assumption is that immersive images use published thumbnails. The boundary scanner allows imports within one feature and still rejects imports between features.

The owner's real hand navigation, real camera picture and audible room sound checks stand open and are recorded at the S9-08 walk. These checks are not a gate on this merge and cannot be done before the build is live.

---

## S9-03: The artist gallery wall

- **Depends on:** S9-02
- **Creates:** `src/web/features/wall/` (the wall surface); tests
- **Changes:** the artist page link, `src/web/styles.css` as the wall needs, tests, `docs/ISSUES.md`, `docs/ARCHITECTURE.md`
- **GitHub number:** 117
- **Status:** Closed
- **Target user profiles:** Curious Visitor (browses an artist's whole work); Independent Interactive Artist (shows it); Tinkerer
- **Platform effect:** Browser; pointer, touch, keys. Checked at 375 and 1280 (one live piece at 375, three at 1280).
- **What changes for existing users and pieces:** New: a wall for an artist's published pieces, reached by a link from the artist page. Nothing existing changes.
- **What must not break:** the artist page and its cards; the sandbox; published-only visibility; the room from S9-02; the piece pages
- **Maintainability criteria:** the wall reuses `exhibitSlots` and the overlay from S9-02; it adds no second budget or overlay rule
- **Smallest space:** no setting, table or dependency. The wall is the S9-02 slot and overlay rule on a flat surface, fed by the artist's published pieces from the existing read route.
- **Documentation (ISSUES.md constant-update rule):** this issue's own entry (S9-03) in `docs/ISSUES.md` gains its status and build record in the same commit as each prompt's code; the close-out commit flips it to Closed. `docs/ARCHITECTURE.md` and `docs/DESIGN.md` are amended in the same pass where the build changes what they state. An entry without this note is incomplete.
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit as the code, five parts per prompt, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S9-03.1, part 5.

### Prompt S9-03.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/artist-wall`
- **Status:** Closed

**1. Deliverables**
The wall surface: all of one artist's published pieces at once; live budget one, two, three by screen width; the focused slot live and far slots resting as still surfaces; focus by position; the full-view overlay with previous and next (same behaviour as S9-02). **Where it mounts now:** a plain link from the artist page, to a route named at build. The wall's designed home on the artist gallery page is slice 11 work and is not built here. **Stop line:** stop if it needs a new route that exposes drafts, a new field, or a second copy of the slot rule.

**Build record (S9-03.1).** CONFIRMED: built `/artist/:slug/wall`, linked from the artist page. The read route is `/api/artists/:slug`. Extracted the shared room piece and overlay components.

**2. Functionalities**
A visitor opens an artist's wall, scrolls or moves along it, the piece nearest the viewer runs live within the budget, the rest rest as thumbnails, and any piece opens in the overlay with previous and next.

**3. Data structures and algorithms**
Reuses `exhibitSlots` (S9-02) with a flat distance (scroll position) in place of room position. The pieces list is the artist's published pieces in the existing order. No stored data.

**4. Testing**
Unit: the wall feeds `exhibitSlots` the artist's published pieces only and a draft or archived piece never appears. Gates: `npm test` against a fresh disposable database (`augmentrart_s9_NN_test`, `_2` as fallback; never drop or reuse), `npm run check` and `git diff --check`, as separate commands; the automated Clerk test sign-in walk (`tests/e2e/auth.setup.ts`, `E2E_BASE_URL` unset); a screen walk at 375 and 1280. Walk at 375 and 1280: live count by width, focus by position, overlay next and previous, a failed piece shows its plain error, the artist page link.

**Walk results.** CONFIRMED: the local built-site walk passed at 375 and 1280 with one and three live slots respectively. Position, overlay previous and next, failed-piece isolation, artist link and room entry passed. Clerk test sign-in passed at both widths.

**5. Criteria and pass test**
The wall works at both widths and the live count never exceeds the budget; one slot rule serves room and wall. **Pass test:** gates and walk pass, pushed on `feat/artist-wall`, verified with `git ls-remote`.

**Gate results.** CONFIRMED: `npm test` passed 204 of 204 against a fresh disposable database, `npm run check` passed and `git diff --check` passed. No product AI calls were made.

### Prompt S9-03.2: merge of `feat/artist-wall`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/artist-wall`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S9-03 to **Closed** in this file and records the merge hash and the proof. The same commits keep `docs/ISSUES.md` (and `docs/ARCHITECTURE.md` or `docs/DESIGN.md` where the build changed what they state) matching the built result.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the S9-03 build files and their tests and `docs/ISSUES.md` (plus the architecture or design amendment the build names); `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and the issue reads Closed.

**Close-out record (S9-03.2).** CONFIRMED: merge commit `24d6b70bec20c84e0e69769d0559d2dc8019c54f` was pushed to `main` and verified with `git ls-remote`. On the merged tree, `git diff --check` passed, `npm test` passed 204 of 204 against fresh disposable database `augmentrart_s9_03_test_4`, and `npm run check` passed. No product AI calls were made.

The wall route is `/artist/:slug/wall` and the read route is `/api/artists/:slug`. The room piece, overlay, kinds and sound were moved once into `src/web/components/` and are used by both the room and the wall.

---

## S9-04: Sonic depth: effects, microphone and the shared camera stream

- **Depends on:** S9-03
- **Creates:** `src/web/features/instruments/effects.ts` and `microphone.ts` (inside the existing instruments feature, one engine folder); `src/core/sonicSettings.ts` only if the registry needs a pure reader; tests
- **Changes:** the settings registry, the editor and AI settings controls, the instruments engine, the bar (sound and microphone controls), `package.json` only if a needed node is not in Tone.js, tests, `docs/ISSUES.md`, `docs/ARCHITECTURE.md`
- **GitHub number:** 118
- **Status:** Closed
- **Target user profiles:** Tinkerer and Curious Visitor (play with sound); Aspiring Creator and Independent Interactive Artist (declare effects and microphone)
- **Platform effect:** Browser; audio and microphone permission, camera permission as before. A later app shell must grant them. Checked at 375 and 1280.
- **What changes for existing users and pieces:** Only pieces that declare an effect or the microphone change; every other piece loads no more than today.
- **What must not break:** no engine request without a binding; the microphone never starts before the viewer presses it; no sample leaves the device; the sandbox; existing synth voices and the camera and hand paths; the room's silent controller stays silent
- **Maintainability criteria:** effects are one chain module applied to any voice; the microphone is one more voice into the same chain; one shared stream and inference loop
- **Smallest space:** effects and microphone settings go in the existing registry: expected fields `data-effects` (a list from `bitcrusher`, `flanger`, `ringmodulator`, default empty) and `data-mic` (off or on, default off) with the same immersive-variant rule as S8-04; the first step proves no current field holds them and records the real record name (ruling 5). Tone.js ships bitcrusher, a ring-modulator-capable chain and a flanger-capable chain (LIKELY; the first step confirms, and states the dependency need, if any, before adding it).
- **Documentation (ISSUES.md constant-update rule):** this issue's own entry (S9-04) in `docs/ISSUES.md` gains its status and build record in the same commit as each prompt's code; the close-out commit flips it to Closed. `docs/ARCHITECTURE.md` and `docs/DESIGN.md` are amended in the same pass where the build changes what they state. An entry without this note is incomplete.
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit as the code, five parts per prompt, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S9-04.1, part 5.

### Prompt S9-04.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/sonic-effects-mic`
- **Status:** Closed

**1. Deliverables**
(1) **Effects chain:** bitcrusher, flanger and ring modulator, applied to any voice, set per piece in the registry (manual and AI doors). (2) **Microphone voice:** live microphone input as a sound voice (the PHP `enableMic`), started by the visitor, passed through the same effects chain. (3) **Shared camera stream rule:** one camera stream and one inference loop may serve camera view, theremin and hand motion together; a second consumer attaches to the running loop and never opens a second stream. **Proving step first:** the microphone and camera inside a sandboxed page on desktop Chrome and one phone browser, as the S8-09 proving step. **Stop line:** stop if it needs `allow-same-origin`, a CDN, or sending audio or frames anywhere.

**2. Functionalities**
A visitor presses the sound or microphone control, allows the microphone, and hears themselves through the chosen effects; or plays a synth voice through the effects. Camera view, theremin and hand motion run from one stream. Refusing the microphone leaves everything else working.

**3. Data structures and algorithms**
Effects chain: voice -> optional effect nodes in declared order -> master volume. Microphone: a source node into the same chain; started and stopped by the visitor; released on stop, on leaving the page and when the room or overlay closes. Shared stream: a single `acquire(consumer)` and `release(consumer)` count on one stream and loop; the stream ends when the last consumer releases. Registry: `data-effects` and `data-mic` with defaults above; an unknown value reads as the default. Feedback guard: microphone through speakers can howl, so the microphone starts muted at the output with a plain note, and the output is limited (ASSUMPTION; tuned at the owner's sound check).

**4. Testing**
Unit: the registry reads and writes both fields and the AI door sets the same value; unknown values read as default; the acquire and release count (stream ends at zero, never opens twice). Gates: `npm test` against a fresh disposable database (`augmentrart_s9_NN_test`, `_2` as fallback; never drop or reuse), `npm run check` and `git diff --check`, as separate commands; the automated Clerk test sign-in walk (`tests/e2e/auth.setup.ts`, `E2E_BASE_URL` unset); a screen walk at 375 and 1280. Walk with the test microphone and test camera at 375 and 1280: effects on a voice, microphone started only on press and released on stop, refusal path, no engine request without a binding, camera plus theremin plus hand motion open one stream (checked on the media track list). **Audible output, real microphone behaviour and feedback need the owner's device check.**

**5. Criteria and pass test**
Effects apply to any voice, the microphone is visitor-activated and passes through the chain, one stream serves all camera consumers, and nothing leaks off the device. **Pass test:** gates and walk pass, pushed on `feat/sonic-effects-mic`, verified with `git ls-remote`.
**Build record (S9-04.1)**

- **CONFIRMED — Field proof.** `PIECE_SETTINGS` and `PieceVersion` held no effects or microphone state. The settings join the existing HTML settings element in the piece version.
- **CONFIRMED — Tone.js proof.** Installed Tone.js 15.1.22 supplies BitCrusher and the delay, oscillator and gain primitives for flanging and ring modulation. No dependency was added.
- **CONFIRMED — Sandbox proof.** Desktop Chrome and phone-sized Chrome emulation refused in-frame microphone and camera access with SecurityError. The S8-09 precedent places capture in the app page. Physical-phone in-frame access remains unverified and is unnecessary for this design. The sandbox remains allow-scripts only.
- **CONFIRMED — Built.** The registry exposes ordered effects and microphone settings with immersive inheritance. The page-side engine routes synth and microphone voices through one effects chain. The microphone starts muted, has a limited output and is released on stop or leaving the frame. Camera view and tracking share one pending request and stream, with the existing inference loop serving hand motion and theremin.
- **CONFIRMED — Gates.** `npm test` passed 207/207, 0 skipped, on fresh disposable database `augmentrart_s9_04_test_4`. Earlier attempts used `augmentrart_s9_04_test`, `augmentrart_s9_04_test_2` and `augmentrart_s9_04_test_3`. Registry and fixture issues from the first two attempts were corrected. `npm run check` and `git diff --check` passed.
- **CONFIRMED — Walk.** Local build and start on port 31947, database `augmentrart_s9_04_walk`. Clerk test sign-in and sonic walks passed at 375 and 1280, 4/4. The walk used synthetic microphone and camera streams, checked visitor activation, muted startup, stop and refusal, one camera request with hand motion and theremin enabled, and no engine request without a binding.
- **ASSUMPTION — Device check.** Audible effect quality, real microphone behaviour and feedback remain for the owner's physical-device check. No product AI calls were made.

### Prompt S9-04.2: merge of `feat/sonic-effects-mic`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/sonic-effects-mic`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S9-04 to **Closed** in this file and records the merge hash and the proof. The same commits keep `docs/ISSUES.md` (and `docs/ARCHITECTURE.md` or `docs/DESIGN.md` where the build changed what they state) matching the built result.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the S9-04 build files and their tests and `docs/ISSUES.md` (plus the architecture or design amendment the build names); `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and the issue reads Closed.

**Close-out record (S9-04.2)**

- **CONFIRMED — Merge.** `a7c62e84495d43abd4d0c65965ebc43e13e445a8` merged the feature into main. The merged tree passed `git diff --check`, `npm test` (207/207, 0 skipped) on fresh disposable database `augmentrart_s9_04_test_5`, and `npm run check`.
- **CONFIRMED — Field proof.** No prior field held effects or microphone state.
- **CONFIRMED — Tone.js proof.** Tone.js 15.1.22 supplies the nodes. No dependency was added.
- **CONFIRMED — Sandbox proof.** In-frame capture was refused with SecurityError. Capture is page-side on the S8-09 precedent.
- **ASSUMPTION — Device check.** The owner's device check of audible effect quality, real microphone behaviour and feedback stands open and is recorded at the S9-08 walk. It is not a gate on this merge and cannot be done before the build is live.

---

## S9-05: Sonic depth: instruments

- **Depends on:** S9-04
- **Creates:** `src/core/sonicPresets.ts` (scale and genre data and the step rule); tests
- **Changes:** the instruments engine (piano, theremin), the settings registry and its editor and AI controls, the bar, the browser-only override store inside the instruments feature, tests, `docs/ISSUES.md`, `docs/ARCHITECTURE.md`
- **GitHub number:** 119
- **Status:** Closed
- **Target user profiles:** Curious Visitor (plays, overrides voice); Tinkerer; Aspiring Creator and Independent Interactive Artist (choose voice, scale, genre, mode)
- **Platform effect:** Browser; touch, keys and camera. Audio permission. Checked at 375 and 1280.
- **What changes for existing users and pieces:** Pieces that declare nothing new sound as today. A piece that picks a voice, scale, genre or mode changes; visitors may override the voice for themselves.
- **What must not break:** existing synth voices and the S8-09 piano and theremin; the sandbox; no engine request without a binding; per-piece settings remain the only server-held sound data; a visitor's override never reaches the server or other visitors
- **Maintainability criteria:** genre is data (a bundle of voice, scale, effects) and not a code path; the step rule is one pure function; overrides use one small browser store
- **Smallest space:** registry fields expected: `scale` (a name from a short list, default chromatic or the current behaviour), `genre` (a preset name or none), `sonic-mode` (manual, ambient, step; default manual). Each is proved needed against the current fields: a genre expands to existing voice, scale and effects values, so it stores one name, not copies. Per-visitor override: one key in the browser's own storage, never a server field. Movement sonification uses the existing hand-motion setting plus the mode; no new field if the mode can carry it (the first step decides and records).
- **Documentation (ISSUES.md constant-update rule):** this issue's own entry (S9-05) in `docs/ISSUES.md` gains its status and build record in the same commit as each prompt's code; the close-out commit flips it to Closed. `docs/ARCHITECTURE.md` and `docs/DESIGN.md` are amended in the same pass where the build changes what they state. An entry without this note is incomplete.
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit as the code, five parts per prompt, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S9-05.1, part 5.

### Prompt S9-05.1: build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/sonic-instruments`
- **Status:** Closed

**Build field proofs and sonification decision**

- **CONFIRMED — scale:** added. The instrument setting selects a voice and holds no note set.
- **CONFIRMED — genre:** added. Instrument and effects hold individual values, not a preset name. The existing instrument and effects values can be expanded from a named bundle.
- **CONFIRMED — sonic-mode:** added. Hand motion enables tracking and does not specify playback cadence.
- **ASSUMPTION — sonification:** use hand-motion with sonic-mode for the mapping. The existing shared tracker supplies position and palm scale, so no additional field or stream is needed.
- Success test: verify preset precedence, seeded stepping, local overrides and hand-loss silence, then run the gates and browser walks below.

**1. Deliverables**
(1) The piano and the theremin play through the piece's chosen synth voice (the theremin takes its character from the same voice choice). (2) **Scale** as a setting in the registry. (3) **Genre** as a preset bundle of voice, scale and effects (data). (4) **Per-visitor voice overrides** in the browser, applied over the piece's voice. (5) **Ambient and automatic step modes:** the system steps notes on its own cadence. (6) **Movement sonification:** hand and body movement drives sound parameters as one named system (tracking signal in, parameter changes out), using the one shared stream. **Stop line:** stop if it needs a server store for overrides, a CDN, or a second camera stream.

**2. Functionalities**
A visitor plays the piano or theremin and hears the piece's voice, in the piece's scale; picks a different voice for themselves and keeps it on their next visit on that device; a piece set to ambient or step plays itself until stopped; moving a hand changes pitch or timbre as the piece declares. Genre sets voice, scale and effects in one choice, and a piece's own explicit settings win over the genre.

**3. Data structures and algorithms**
`sonicPresets.ts`: `SCALES` (name to semitone list); `GENRES` (name to `{voice, scale, effects}`); `resolveSonic(pieceSettings) -> {voice, scale, effects, mode}` with order: explicit piece field, else genre value, else default; `stepNote(scale, root, state, rng)` pure and seedable. Visitor override: browser storage key `augmentrart:voice:<piece slug>` holding one voice name; `effectiveVoice = override ?? resolved.voice`; clearing is one control. Ambient: a timer started by the visitor or the declared mode on press (never auto-on before a gesture, since audio needs one), stopped on leaving. Movement sonification: a mapping table from hand `{x, y, palmScale}` to `{pitch, filter or effect amount}` chosen by the declared mode; values clamp; hand loss ramps to silence.

**4. Testing**
Unit: scale tables; genre expansion and precedence; `stepNote` determinism with a seed; override read, write, clear; hand loss silences. Gates: `npm test` against a fresh disposable database (`augmentrart_s9_NN_test`, `_2` as fallback; never drop or reuse), `npm run check` and `git diff --check`, as separate commands; the automated Clerk test sign-in walk (`tests/e2e/auth.setup.ts`, `E2E_BASE_URL` unset); a screen walk at 375 and 1280. Walk at 375 and 1280: piano and theremin through two voices, scale change, genre change, override survives reload and affects only this browser, ambient and step start only on a gesture and stop on leave, no engine request without a binding. **Real hand movement and audible output need the owner's hand and device check.**

**5. Criteria and pass test**
Instruments use the chosen voice, scale and genre work as data, overrides stay in the browser, ambient and step modes and movement sonification run and stop cleanly. **Pass test:** gates and walk pass, pushed on `feat/sonic-instruments`, verified with `git ls-remote`.
**Build result (S9-05.1)**

1. **Deliverables** — CONFIRMED: added scale and genre data, sonic mode, browser voice storage, shared instrument voice selection and gesture-started sequences.
2. **Functionalities** — CONFIRMED: explicit settings take precedence over genre data. The voice choice stays in browser storage. Mode-specific axis mappings turn shared hand tracking into pitch and filter changes, with release on loss.
3. **Data structures and algorithms** — CONFIRMED: one preset resolver and seedable step rule in core. Hand motion plus mode carries sonification without a new stream or server store.
4. **Testing** — CONFIRMED: `npm test` 210/210, zero skipped, on fresh disposable `augmentrart_s9_05_test_3`. `npm run check` and `git diff --check` passed. Clerk test sign-in passed at 375 and 1280. Local build and browser checks passed 4/4 across both widths for instrument controls, voice persistence and isolation, sequence controls and unbound loading. Hand-loss bounds were checked in unit tests.
5. **Criteria and pass test** — LIKELY: the automated checks cover the implemented paths. The browser walk did not independently simulate tracked hand landmarks or measure audio output. Real hand movement and audible quality remain the owner's device check. This build leaves all three status lines Open.

### Prompt S9-05.2: merge of `feat/sonic-instruments`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/sonic-instruments`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S9-05 to **Closed** in this file and records the merge hash and the proof. The same commits keep `docs/ISSUES.md` (and `docs/ARCHITECTURE.md` or `docs/DESIGN.md` where the build changed what they state) matching the built result.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the S9-05 build files and their tests and `docs/ISSUES.md` (plus the architecture or design amendment the build names); `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and the issue reads Closed.

**Close-out result (S9-05.2)**

1. **Deliverables** — CONFIRMED: merged as `010c846d97067121f5993b0d463eaf4bcbc3c603`. The three S9-05 status lines are Closed.
2. **Functionalities** — CONFIRMED: scale, genre and sonic-mode were added. No current field held the scale note set, genre bundle name or playback cadence respectively.
3. **Data structures and algorithms** — ASSUMPTION: as recorded in the build record, hand-motion plus sonic-mode carries sonification. No new field or second stream is needed.
4. **Testing** — CONFIRMED: merged-tree `npm test` passed 210/210 with zero skipped on fresh disposable `augmentrart_s9_05_test_4`. `npm run check` and `git diff --check` passed. The merge diff contained the 12 expected files and the merge was pushed and verified with `git ls-remote`.
5. **Criteria and pass test** — CONFIRMED: merge gates passed. The owner's hand and device check (real hand movement through the sonification mapping, audible output) stands open and is recorded at the S9-08 walk. This check is not a gate on this merge and cannot be done before the build is live.

---

## S9-06: Downloads: collection and wall ZIP, and the per-feature bundle choice

- **Depends on:** S9-03, S9-05
- **Creates:** `src/server/features/download/bundle.ts` and the ZIP route inside the existing download feature; `src/core/downloadBundle.ts` (the bundle rule); tests
- **Changes:** the download route and builder, `src/core/pieceDownload.ts` (bundle choice), the engine opt-in size statement, tests, `docs/ISSUES.md`, `docs/ARCHITECTURE.md`; `package.json` only for a ZIP writer, after the first step proves none is present
- **GitHub number:** 120
- **Status:** Closed
- **Target user profiles:** Independent Interactive Artist (shares work offline); Aspiring Creator; Tinkerer
- **Platform effect:** Browser download of one file or one ZIP; the downloaded files run from disk. The standalone-PC and shell targets later wrap the same route. Checked at 375 and 1280 (the download controls), files opened offline.
- **What changes for existing users and pieces:** Existing single-piece download keeps its shape and its permission. New: a collection or wall ZIP and a bundle choice that decides which features a download includes.
- **What must not break:** the S8-08 per-piece download permission and its 403s; the S8-08 portable file and its stated limits; the S8-09 engine-only-on-opt-in rule and stated size; the sandbox in the downloaded file; no draft or archived piece in any download; downloads for owners only as today unless S9-06.1's first step records otherwise
- **Maintainability criteria:** one bundle rule in core decides the contents for single, wall and collection downloads; no second builder
- **Smallest space:** no table or setting. The bundle choice is request data (a list of features), not stored. A ZIP writer dependency enters only if none is present, named with its size first. The menu that asks the choice is slice 11 work; this issue builds what the bundle includes and accepts the choice as input.
- **Documentation (ISSUES.md constant-update rule):** this issue's own entry (S9-06) in `docs/ISSUES.md` gains its status and build record in the same commit as each prompt's code; the close-out commit flips it to Closed. `docs/ARCHITECTURE.md` and `docs/DESIGN.md` are amended in the same pass where the build changes what they state. An entry without this note is incomplete.
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit as the code, five parts per prompt, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S9-06.1, part 5.

### Prompt S9-06.1: build

**Build records (before implementation)**

- CONFIRMED — Permission. The existing route requires a signed-in artist, reads only that artist’s piece, and returns 403 for non-active or download-off pieces. ZIP access will remain owner-only and use the same publication and permission floor.
- CONFIRMED — ZIP writer. No ZIP writer is installed or declared in the lockfile. Add fflate 0.8.4, whose registry unpacked size is 836,063 bytes, for ZIP creation.
- CONFIRMED — Shared assets. S8-08 keeps portable files self-contained and forbids per-piece copies of shared runtime assets. A ZIP can keep a single runtime file beside the extracted HTML files, referenced by relative path. Individual HTML downloads retain inline assets. CONFIRMED — measured shared asset sizes are 279,038 bytes without tracking and 30,982,665 bytes with tracking, including base64 expansion. The model viewer is another shared file when needed. Authenticated HEAD requests report the generated download size before download.

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/download-bundles`
- **Status:** Closed

**1. Deliverables**
(1) **Collection and wall ZIP:** one ZIP of an artist's wall or a room's collection, under the published-only floor: only published pieces download at all, and a ZIP takes only public pieces whose per-piece download permission is on; the others are left out and listed by name in a plain `README` in the ZIP, never silently. (2) **Per-feature bundle choice:** `instruments`, `camera`, `hand movements` decide what a download includes, following the PHP shapes (a non-camera bundle removes camera rendering, camera theremin, visual hand motion, camera UI and MediaPipe and keeps non-camera sound). Parity of purpose, not of shape. (3) **The open line:** a downloaded piece **never opens the microphone and carries no microphone control**; the microphone is visitor-activated on the site only, so a file that cannot be vetted offline does not ask for it (ruling, recorded for the owner to confirm at merge). **Effects** travel with the instruments feature: a bundle with instruments carries the effects chain and the piece's declared effects; a bundle without instruments carries neither. The file's contents statement names what is and is not included, and the added size is stated before download. **Stop line:** stop if a ZIP could include a draft, an archived piece, a piece with download off, or a private file.

**2. Functionalities**
An owner picks a download (full, or by feature, through whatever menu slice 11 builds; until then the route takes the list), and gets one HTML file or one ZIP. A ZIP never contains what the floor forbids, and says what it left out.

**3. Data structures and algorithms**
`downloadBundle(features, pieceSettings) -> {engine, camera, instruments, effects, hand}`: `instruments` off removes sound engine, piano, theremin, effects; `camera` off removes camera rendering, camera UI and MediaPipe (and so `hand movements` that need it); `hand movements` off removes visual hand motion and its tracking; microphone is always false in a download. ZIP route: pieces = the wall or collection set filtered by `status = active` and download permission on and artist living; each piece built by the one single-piece builder with the same bundle; shared runtime assets named once in the ZIP, not repeated per piece (ASSUMPTION; the first step reads the S8-08 size rules and records whether a per-piece copy is unavoidable for a file that runs alone, and states the size). No stored data.

**4. Testing**
Unit: the bundle rule for each feature combination; the floor filters (draft, archived, download off, deleted artist) and the README lists them; the microphone is absent from every bundle; effects follow instruments. Gates: `npm test` against a fresh disposable database (`augmentrart_s9_NN_test`, `_2` as fallback; never drop or reuse), `npm run check` and `git diff --check`, as separate commands; the automated Clerk test sign-in walk (`tests/e2e/auth.setup.ts`, `E2E_BASE_URL` unset); a screen walk at 375 and 1280. Walk: a wall ZIP and a collection ZIP unzipped offline, each piece opens from disk, a non-camera bundle contains no MediaPipe, sizes stated before download match, a piece with download off is left out and listed.

**5. Criteria and pass test**
The floor holds in every ZIP, the bundle choice decides the contents through one rule, and the microphone and effects behave as ruled. **Pass test:** gates and walk pass, pushed on `feat/download-bundles`, verified with `git ls-remote`.
**Build result (S9-06.1)**

- CONFIRMED — The core rule controls single files and both ZIP routes. The owner wall uses the owner's pieces. The collection follows the gallery and lists other artists' public pieces as omitted. No code from those pieces is read. Drafts, archives and download-off pieces are named in README. The portable engine excludes microphone capture and controls, as ruled. Owner confirmation remains for merge.
- CONFIRMED — ZIPs share runtime and model viewer files. Single HTML files retain inline assets. Hand tracking requires camera; effects follow instruments. Authenticated HEAD responses give the file size, and the single-file control shows the added bytes before opt-in. No data was stored for the choice.
- CONFIRMED — `npm test` passed 213/213, zero skips, on fresh `augmentrart_s9_06_test_8`. `npm run check` and `git diff --check` passed. Clerk test sign-in passed 2/2 using `augmentrart_s9_06_test_4`, with E2E_BASE_URL unset. Chromium required permission to launch outside the sandbox.
- CONFIRMED — Production build and start on port 3418 used `augmentrart_s9_06_test_10`. At 375 and 1280 the signed-in Download control worked. Wall and collection ZIPs opened offline, with two pieces each. The non-camera asset omitted MediaPipe, the README named disabled, draft and archived pieces, and HEAD sizes matched the files. Both widths produced 82,003-byte wall ZIPs, 82,089-byte collection ZIPs and 9,242-byte default single files. The single-file opt-in size matched its response. No metered AI calls were made.

### Prompt S9-06.2: merge of `feat/download-bundles`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/download-bundles`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S9-06 to **Closed** in this file and records the merge hash and the proof. The same commits keep `docs/ISSUES.md` (and `docs/ARCHITECTURE.md` or `docs/DESIGN.md` where the build changed what they state) matching the built result.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the S9-06 build files and their tests and `docs/ISSUES.md` (plus the architecture or design amendment the build names); `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and the issue reads Closed.

**Close-out result (S9-06.2)**

- CONFIRMED — Merge commit `1c8c42de13712d3f6fe6b312fe9b255cf13e8799`. The merge was conflict-free and pushed to main. On the merged tree, `git diff --check` and `npm run check` passed. `DATABASE_URL=postgresql:///augmentrart_s9_06_test_11 npm test -- --test-concurrency=4` passed 213/213 with zero skips on a fresh disposable database.
- CONFIRMED — Downloads are owner-only today, and ZIP access follows that rule. No ZIP writer was installed. The first-step record named fflate 0.8.4 and its 836,063-byte unpacked size before adding it.
- CONFIRMED — ZIPs keep one shared runtime file beside the pieces, with a shared model viewer when needed. Single HTML files retain inline assets.
- CONFIRMED — Collection ZIPs carry the owner's own eligible pieces. Other artists' public pieces are listed as omitted in the README; their code is never read.
- CONFIRMED — Owner sign-off on this starter confirms that a downloaded piece never opens the microphone and carries no microphone control. Effects travel with instruments.

---

## S9-07: Slice 9 review

- **Depends on:** S9-06
- **Creates:** no files
- **Changes:** `docs/ISSUES.md`
- **GitHub number:** 121
- **Status:** Closed
- **Target user profiles:** all four
- **Platform effect:** The platform check for the slice: list any new place that would block a web view, at 375 and 1280, with the microphone and camera named.
- **What changes for existing users and pieces:** Nothing.
- **What must not break:** nothing is edited but the record
- **Maintainability criteria:** the report shows, for each change, where its rule lives, that it changes in one place, can be tested alone, and left no old path
- **Smallest space:** the report lists every path, field, setting and dependency added and removed, with reasons, and checks each new field against the smallest-space test
- **Documentation (ISSUES.md constant-update rule):** this issue's own entry (S9-07) in `docs/ISSUES.md` gains its status and build record in the same commit as each prompt's code; the close-out commit flips it to Closed. `docs/ARCHITECTURE.md` and `docs/DESIGN.md` are amended in the same pass where the build changes what they state. An entry without this note is incomplete.
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit as the code, five parts per prompt, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S9-07.1, part 5.

### Prompt S9-07.1: review

- **Kind:** review
- **Tool:** OpenCode Go
- **Model:** Claude Haiku 5.5
- **Mode:** read and report, no edits
- **Branch:** `none (reads `main`)`
- **Status:** Closed

**1. Deliverables**
A findings report: each with file and line, a plain failure case, blocking or not. It includes the maintainability evidence report, the platform check, and a check of the standing rules: sandbox `allow-scripts` only in the room, wall, overlay and download; no engine request without a binding; microphone and camera never auto-on; overrides in the browser only; no draft in any ZIP; one slot rule, one bundle rule, one grammar, one stream.

**2. Functionalities**
Read and report. No edits.

**3. Data structures and algorithms**
None.

**4. Testing**
Read slice 9's merged code and tests; run the project checks if allowed; list what was not run. Each finding names what must be settled before the deploy.

**5. Criteria and pass test**
The report is complete against the lists above and carries blocking and non-blocking findings. **Pass test:** the report is recorded in this entry by S9-07.2.

**Review record (S9-07.1)** — OpenCode Go, Claude Haiku 5.5, read-only, from a fresh clone at main 6a260fea (the owner's checkout was not touched). Checks run by the reviewer: `npm ci` clean; `npm run check` passed; `npm test` 213/213, 0 skipped, against the disposable database `augmentrart_s9_07_review_test`; `npx vite build` passed. Probes were run for B1, N1, N2 and N3. The reviewer's database is the reviewer's to drop; no other run uses that name.

**Blocking findings (settle before the S9-08 deploy):**

- **B1. The room's hand navigation walks the visitor the wrong way.** CONFIRMED (probe run). `src/web/features/rooms/SilentRoomController.ts:11` calls `moveRoom(position, yaw, extent, last.x*elapsed, -last.y*elapsed - last.zoom*elapsed)`; `moveRoom` is declared `(position, yaw, sideways, forward, extent)` at `src/web/features/rooms/movement.ts:7`. The room extent lands in `sideways`, and a near-zero value becomes the clamp. Failure case: drag the room to turn it, pinch, and hold still; at a yaw of 30 degrees each tick moves the visitor about 120 units deeper (z = 120, 240, 360, 480 after four ticks, until ±900); at yaw 0, sideways wrist motion becomes depth and vertical motion becomes sideways. Test gap: `tests/exhibitSlots.test.ts:27` asserts only `notDeepEqual`, so the suite passes at 213/213. What settles it: fix the argument order, and have the test assert exact axis outputs and zero delta on hold-still at any yaw.
- **B2. The camera is not one stream and one inference loop.** CONFIRMED (code read). `src/web/features/rooms/RoomCamera.tsx:19` calls `navigator.mediaDevices.getUserMedia` directly, not `sharedCamera` (`src/web/features/instruments/cameraStream.ts:2`), and `RoomCamera.tsx:34-55` runs its own HandLandmarker loop; `InstrumentControls.tsx:43` and `:208-245` are the second copy. No double stream happens today, because the pages that mount each side never mount the other (`CollectionRoom.tsx:163` mounts no `InstrumentControls`; `PieceViewer.tsx:93` mounts no `RoomCamera`). A later page that mounts both would open two streams and two loops. This contradicts the standing rule as worded and the S9-04 criterion of one shared stream and inference loop. What settles it: route `RoomCamera` through `sharedCamera` and one loop, or an owner ruling that the room and piece pages stay separate.

**Non-blocking findings:**

- **N1.** CONFIRMED (probe). Immersive "None" effects is ignored: `src/core/instrumentSignals.ts:11-12` treats `''` as unset, so a piece with `data-effects="bitcrusher"` and `data-immersive-effects=""` still gets `["bitcrusher"]` in the immersive view.
- **N2.** CONFIRMED (probe). The editor shows defaults that differ from what plays when a genre is set: `EditorPage.tsx:278` displays `readSetting(...)` defaults while `instrumentSignals.ts:14-24` uses `explicitSetting`; with `data-genre="ambient"` only, the editor shows Instrument none, Scale chromatic, Effects None, and the runtime binding is `duosynth`, `minor`, `["flanger"]`.
- **N3.** CONFIRMED (probe). The single-file download statement is missing its microphone line on the normal path: `pieceDownload.ts:62-64` writes "Microphone access is excluded" and "Sound effects travel with instruments" only when a `features` list is passed; `routes.ts:74` passes it only if the query has it; the UI opt-in request does not. The ZIP path always passes it. This contradicts S9-06: "the file's contents statement names what is and is not included."
- **N4.** CONFIRMED (grep). Left-behind endpoint: `src/server/features/instruments/routes.ts:13` serves `/vendor/instruments/size`; S9-06 switched the client to HEAD requests; the endpoint has no caller and reports the tracking-included size, so it would mislead if used.
- **N5.** CONFIRMED (code read). The room sound is a second voice path: `src/web/components/roomSound.ts:14-22` plays a fixed sine through its own `AudioContext`, used at `CollectionRoom.tsx:88-89`, so the room's notes skip the effects chain, the chosen voice and the scale. This conflicts with S9-04: "effects are one chain module applied to any voice."
- **N6.** CONFIRMED (code read). The room camera has its own opacity control (`RoomCamera.tsx:67`); the shared opacity helpers (`InstrumentControls.tsx:15-21`) are not used. This conflicts with S9-02: "the camera projection reuses the shared opacity control."
- **N7.** CONFIRMED (code read). Duplicated rules: pinch and palm measurement at `RoomCamera.tsx:45-51` and `InstrumentControls.tsx:219-224` (same `< .3` threshold); pitch mapping at `src/web/features/instruments/runtime.ts:2` repeats `src/core/sonicPresets.ts:36`.
- **N8.** CONFIRMED (grep). The feature list appears three times: `src/core/downloadBundle.ts:3`, `src/server/features/download/routes.ts:49`, `src/core/pieceDownload.ts:62`.
- **N9.** CONFIRMED (code read). The 16-value effects list appears twice: `src/core/pieceRegistry.ts:15` and `:17`.
- **N10.** CONFIRMED (code read). Movement sonification has an unreachable mode and an unused output: `sonicPresets.ts:28-32` defines a `manual` mapping the live path never selects (`instrumentSignals.ts:24` never sets `manual`); `amount` (`sonicPresets.ts:37`) is never read; S9-05 says hand loss "ramps to silence" but `InstrumentControls.tsx:240` releases the note immediately.
- **N11.** LIKELY (not run). The room's hand navigation has no staleness reset: `SilentRoomController.ts:10-11` keeps walking at the last velocity until a `present:false` sample arrives; the piece frame resets after 250 ms (`pieceDocument.ts:189`). If camera samples stall while pinched, the room keeps moving.
- **N12.** LIKELY (code read). Room look repeats every animation frame: `CollectionRoom.tsx:127-131` applies `controller.look()` on every frame while `SilentRoomController.ts:13` returns the last sample's delta until the next camera sample; look speed scales with the ratio of animation frames to camera frames.
- **N13.** ASSUMPTION (until the owner's hand check). Grammar constants are unnamed: `handGrammar.ts:22` (`.003`), `:29` (`400`), `:33-34` (`.04`, `.05`, `×2`), and `pieceDocument.ts:189` (`250`).
- **N14.** LIKELY. The frame grammar depends on bundler output: `pieceDocument.ts:63` defines a `__name` shim because `createHandGrammar.toString()` is injected into the frame; the production bundle currently emits the grammar as a self-contained function, so it works now; a build change such as `keepNames` would break it silently.
- **N15.** CONFIRMED (code read; predates slice 9). `plucksynth` plays a plain synth: `InstrumentControls.tsx:73` maps it to `Tone.Synth`; the S9-05 `acoustic` genre uses it (`sonicPresets.ts:11`), so that genre sounds like the basic synth.
- **N16.** CONFIRMED (grep). The `pose` field is redundant and unread: `InstrumentControls.tsx:228` sends `pose: pinch ? 'pinch' : 'open'`, derivable from `pinch`; `instrumentSignals.ts:35` validates it; no consumer reads it. It fails the smallest-space test.
- **N17.** CONFIRMED (code read). The room and the wall copy the keyboard note handler: `ArtistWall.tsx:63-79` and `CollectionRoom.tsx:104-116`.
- **N18.** ASSUMPTION. Deleted pieces and artists are dropped silently from ZIPs: `downloadStore.ts:13` filters `deleted_at IS NULL`, and the README names draft, archived and download-off pieces but not deleted ones. Whether deleted counts as "omitted" needs an owner ruling.

**Contradictions with the entries, as recorded by the reviewer:** S9-02 "reuses the shared opacity control" (N6); S9-04 "one shared stream and inference loop" (B2); S9-04 "effects are one chain applied to any voice" (N5); S9-05 "hand loss ramps to silence" (N10); S9-06 "the contents statement names what is and is not included" (N3). S9-06 "no second builder" and "one bundle rule" held (the duplicated feature list is N8).

**Maintainability evidence (summary):** each change's rule lives in one place, is tested alone, and left no old path, with these exceptions: the silent controller's test is weak (B1); the shared camera rule is bypassed by the room (B2); effects and microphone are covered by e2e only; the room sound is a parallel sound path (N5); the keyboard note handler is copied (N17); the size endpoint is left behind (N4). Smallest-space: every new field passes except `pose` (N16). The only dependency added in the slice is fflate 0.8.4. No files were deleted in the slice. Added routes: `/room`, `/room/image/:slug`, `/artist/:slug/wall`, `/download/:kind.zip`. Added settings: `scale`, `genre`, `sonic-mode`, `effects`, `mic`, `immersive-effects`, `immersive-mic`. Added storage key: `augmentrart:voice:<slug>`. Added signal fields on `augmentrart:hand`: `wrist`, `pose`, `pinch`, `palmScale`.

**Platform check (summary):** no frame in the slice requests camera or microphone itself; capture stays in the page, consistent with the S9-04 sandbox evidence. Camera and microphone are requested only on a visitor press, at the room camera, the piece page camera and the piece page microphone (site only). Web-view risks named: `getUserMedia` permission in a host app; blob and attachment downloads; `blob:` URLs in the downloaded engine; MediaPipe fetched from `/vendor/instruments/*` on press. Layout at 375 and 1280 was not run in the review session.

**Standing rules (verdicts):** sandbox `allow-scripts` only — CONFIRMED. No engine request without a binding — CONFIRMED, with one ASSUMPTION: room hand navigation fetches MediaPipe on press with no piece binding (`RoomCamera.tsx:34-36`); whether that counts is an owner ruling. Microphone and camera never start without a visitor press — CONFIRMED. Visitor overrides live in the browser only — CONFIRMED. No draft, archived, download-off or private piece in any ZIP, omitted pieces named in the README — CONFIRMED for draft, archived and download-off; LIKELY for private; ASSUMPTION for deleted (N18). One slot rule — CONFIRMED. One bundle rule — CONFIRMED (feature list duplicated, N8). One hand grammar — CONFIRMED (gesture measurement duplicated, N7). One camera stream — NOT MET as worded (B2). A downloaded piece carries no microphone control — CONFIRMED (the `data-mic="on"` text stays in the file's settings element, with no control). Effects travel with the instruments feature in downloads — CONFIRMED (statement caveat N3).

**Not checked:** the Playwright e2e suite; layout at 375 and 1280 (no browser run in the review session); RoomCamera and its MediaPipe runtime exercised live; the private-file ZIP path tested; `docs/ARCHITECTURE.md` and `docs/DESIGN.md` content against the build; AI door writes for the new fields end to end (prompt text only). Live-device items stand for the owner's S9-08 walk and are not findings against the code: real hand steering and dwell feel, real camera picture, real microphone and feedback, audible effects and voices, the 400 ms dwell hand check.

### Prompt S9-07.2: documentation: review record

- **Kind:** documentation
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `docs/slice-9-review`
- **Status:** Closed

**1. Deliverables**
The review report recorded in this entry, with the blocking findings listed for S9-08.

**2. Functionalities**
None of its own.

**3. Data structures and algorithms**
None.

**4. Testing**
`git diff --check` clean; the diff holds only `docs/ISSUES.md`.

**5. Criteria and pass test**
The record is on the branch, pushed and verified with `git ls-remote`.
### Prompt S9-07.3: merge of `docs/slice-9-review`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `docs/slice-9-review`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S9-07 to **Closed** in this file and records the merge hash and the proof. The same commits keep `docs/ISSUES.md` (and `docs/ARCHITECTURE.md` or `docs/DESIGN.md` where the build changed what they state) matching the built result.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only `docs/ISSUES.md` and `docs/ISSUES.md` (plus the architecture or design amendment the build names); `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and the issue reads Closed.

**Close-out record (S9-07.3)**

Merge commit `1901a1be6ad4923b449ffc03410d8ef9a34ec161` was pushed and verified with `git ls-remote`. The merge diff names only `docs/ISSUES.md`. On the merged tree, `git diff --check` and `npm run check` passed. `npm test` passed 213 of 213, with zero skipped, against the fresh disposable database `augmentrart_s9_07_test`.

The review found two blocking findings. B1 concerns the room hand navigation argument order. B2 concerns the room camera bypassing the shared stream and loop. The owner ruled on Dec 17, 2026 that B2 is fixed properly. The fixes for B1, B2 and the non-blocking items N1, N3 and N4 run as their own prompts before the S9-08 deploy. The remaining findings stand recorded for later slices.

Two rulings remain open for the fixes prompt. N18 asks whether a deleted piece counts as omitted in a ZIP README. The other asks whether the room's MediaPipe fetch on press counts as an engine request without a binding.

---

## S9-08: Replit deploy and deployed walk

- **Depends on:** S9-07, with blocking findings settled
- **Creates:** none
- **Changes:** `docs/ARCHITECTURE.md`, `docs/ISSUES.md`
- **GitHub number:** 122
- **Status:** Closed
- **Target user profiles:** all four
- **Platform effect:** The walk runs at 375 and 1280 in exact-size frames; camera and microphone states are walked as the platform requires.
- **What changes for existing users and pieces:** Slice 9 reaches the live site.
- **What must not break:** every live piece, account and address; production data; published-only visibility
- **Maintainability criteria:** the deploy record states what was published and how ledger and schema were checked
- **Smallest space:** no new setting or dependency at deploy time
- **Documentation (ISSUES.md constant-update rule):** this issue's own entry (S9-08) in `docs/ISSUES.md` gains its status and build record in the same commit as each prompt's code; the close-out commit flips it to Closed. `docs/ARCHITECTURE.md` and `docs/DESIGN.md` are amended in the same pass where the build changes what they state. An entry without this note is incomplete.
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit as the code, five parts per prompt, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S9-08.1, part 5.

### Prompt S9-08.1: deploy and deployed walk

- **Kind:** deploy and deployed walk
- **Tool:** Claude Code (desktop app), driving the owner's Chrome
- **Model:** Claude Sonnet 5.5
- **Mode:** regular mode, Medium
- **Branch:** ``feat/replit-deploy-slice9` (this record only)`
- **Status:** Closed

**1. Deliverables**
Slice 9 published on Replit from `main` after the publish gate (what changed since the published files, no migration expected; any migration is stated and checked), and the deployed walk recorded here.

**2. Functionalities**
None of its own.

**3. Data structures and algorithms**
None. No migration is planned; if the gate finds one, the walk stops and the owner decides.

**4. Testing**
In exact-size frames at 375 and 1280, signed in as the owner and signed out: **room** (budget one at 375 and three at 1280, focus by position, overlay previous and next, per-kind overlay interactivity, image view, room camera and opacity, room sound shared between wall and overlay); **wall** (live count by width, overlay); **the grammar, by the owner's hand check** on a real camera (palm look, dwell pinch lock, orbit and travel, palm zoom, release and hand-loss stop; a module-only piece included, per the S9-01.1 record); **sound and microphone states** (no sound or microphone before a press, effects audible, refusal paths, release on leave); **downloads** (single, wall ZIP, collection ZIP, bundle choice, floor: a draft and a download-off piece absent and listed; unzip and open offline). No metered AI call, no thumbnail backfill unless the owner says so; no key value read into any record.

**5. Criteria and pass test**
Every check passes at both widths, or each failure is recorded as a finding with its own issue. **Pass test:** the record is committed on the branch and verified with `git ls-remote`; the owner's hand and sound checks are recorded in his words.
**Deploy record (S9-08.1, run Dec 17 to 18, 2026; status stays Open, the S9-08.2 merge carries the close-out)**

1. **Deliverables: what was published.** CONFIRMED: Replit Republish clicked after the owner approved the publish step in this session. Replit showed Live, "published 2 minutes ago", at about 03:42 UTC on Dec 18, 2026 (`augmentrart.com` served 200 with bundle `index-C_jMRPgQ.js` at 03:43 UTC). Published tree: `25530ea51fde682d04f19d45bc05493f76278489`. GitHub `main` had moved to `727ef39`, which is `25530ea` plus three Replit Agent "Published your App" commits with an empty file diff against `25530ea`. The workspace was at `727ef39` (equal to `origin/main`) after Pull; Sync was not used and nothing was pushed. LIKELY: the live site serves slice 9 (the bundle contains `room-camera`; it is minified and cannot be matched to a commit hash).
2. **Functionalities and gate results.** CONFIRMED: no file changed between `25530ea` and the workspace tree; `src/server/db/migrations` holds 13 files ending `0013_thumbnails.sql`. Production Database (read-only view) and the workspace database each returned: 13 `schema_migrations` rows, last `0013_thumbnails.sql`, column fingerprint `82a3e19148ba`, index fingerprint `65ad3355e645`. The ledger ends at 0013 and the schema diff is empty. No migration, no data-dropping step. Read-only queries only; no key value was read.
3. **Data structures and algorithms.** None. No migration.
4. **Walk results.** Frames: exact 375x812 and 1280x800 in the built-in browser (signed out); 1280 in the owner's Chrome (signed in as owner; Chrome would not go below 500 wide, so a 500-wide signed-in run stands in for 375 and is not an exact frame).

| Check | Width | Sign-in | Result |
|---|---|---|---|
| Room live budget | 375 | out | Passed: 1 live slot, 1 frame, no horizontal overflow |
| Room live budget | 500 | in | 1 live slot (not an exact 375 frame) |
| Room live budget | 1280 | out and in | Passed: 3 live slots, 3 frames |
| Room focus by position | 1280 | in | Passed: arrows shift focus |
| Room overlay previous, next, close | 375 out; 1280 in | | Passed; live frames return after close |
| Wall live count | 375 | out | Passed: 1 live slot |
| Wall live count | 1280 | out | Passed: 2 live slots (artist has two pieces) |
| Wall overlay | 375 | out | Passed: previous, next, mute, volume, sound engine off, close shown |
| No sound or camera before a press | 375 and 1280 | out and in | Passed: "Start camera" and "Sound engine off" shown, no video or audio element |
| Room camera and opacity (wall) | | owner | Passed in the owner's hand: see below |
| Per-kind overlay interactivity, image view, room sound shared between wall and overlay | | | Not exercised (needs camera and sound in the overlay) |
| Room, wall, signed in at exact 375 | 375 | in | Not exercised (Chrome minimum width 500) |
| Signed-out room focus, wall focus, wall at 1280 overlay | | | Not exercised |
| Sound and microphone refusal paths, release on leave | | | Not exercised |
| Downloads (single, wall ZIP, collection ZIP, bundle choice, floor, unzip offline) | | | Not exercised (no download permission given in this run) |

5. **Criteria and pass test; owner's checks in his words.** The owner's words, Dec 18, 2026: "Camera works and overlays on the wall with full opacity controls. I can't access instruments or the camera in the expanded view (the exhibit view) of each piece in the gallery VR view so I cannot test the sound at all, despite the sound options being present. The microphone does not show up either in the gallery VR view in general or specifically in the exhibit view. And, because the camera doesn't work in the exhibit view, the grammar checks for the hand gestures do not work. When just in the gallery VR view without a specific piece selected, the hand navigation is a bit rough and doesn't really follow the hand that well in terms of rotating and turning the view properly."

**Findings (no issue created; each is created only on the owner's word):**
- **F1, failed:** in the room's exhibit (overlay) view the camera and instruments are not reachable, so audible sound, effect quality and shared room sound could not be tested. The sound controls are shown but do not give access.
- **F2, failed:** the microphone control does not appear in the room or in the exhibit view.
- **F3, failed (follows from F1):** the grammar hand check (palm look, dwell pinch lock, orbit and travel, palm zoom, release and hand-loss stop, module-only piece) could not be run in the exhibit view.
- **F4, failed:** room hand navigation (no piece selected) is rough and does not follow the hand well in rotating and turning. The S9-09 B1 direction fix is therefore not accepted as live by feel.
- **F5, cosmetic:** the room header ("Back", "Collection room") overlaps the site nav at 375, 500 and 1280.
- **Note:** the live slot count reads 0 while the overlay is open; this looks intended.

Not every check passed at both widths, so the pass test on the walk is not met. The record itself is committed on the branch and verified with `git ls-remote`.

### Prompt S9-08.2: merge of `feat/replit-deploy-slice9`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/replit-deploy-slice9`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S9-08 to **Closed** in this file and records the merge hash and the proof. The same commits keep `docs/ISSUES.md` (and `docs/ARCHITECTURE.md` or `docs/DESIGN.md` where the build changed what they state) matching the built result.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only `docs/ISSUES.md` and `docs/ARCHITECTURE.md` and `docs/ISSUES.md` (plus the architecture or design amendment the build names); `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and the issue reads Closed.

**Close-out (S9-08.2)**

1. **Deliverables:** CONFIRMED: merge `c841de46460ec721cd342c780f6a2f916288315f` on main includes branch tip `aef7f224fe9dc827b559dffd738cdd3fccddc6ea`. Origin and both starting tips matched the prompt. Only `docs/ISSUES.md` changed.
2. **Functionalities:** CONFIRMED: no application changes. The deployed walk and its limitations are recorded under S9-08.1. F1 covers inaccessible exhibit camera and instruments, F2 missing microphone controls, F3 blocked gesture checks, F4 rough room hand navigation, and F5 overlapping room header. Follow-up issues #124–#127 track the findings. The deployed walk did not pass every check.
3. **Data structures and algorithms:** None. The deploy record reports 13 migrations ending `0013_thumbnails.sql` and matching production and workspace schema fingerprints.
4. **Testing:** CONFIRMED: `npm test` passed 216/216, 0 failed, 0 skipped against fresh disposable database `augmentrart_s9_08_test`. `npm run check` and `git diff --check` passed. The merge was pushed and its remote tip verified with `git ls-remote`.
5. **Criteria and pass test:** S9-08 is Closed with the deployment findings recorded for follow-up. This documentation-only commit completes the close-out. Issue #122 remains for Muse to verify and close.

## S9-09: Slice 9 fixes (review findings B1, B2, N1, N3, N4, and the deleted-piece ZIP ruling)

- **Depends on:** S9-07 (closed), with the fixes settled before S9-08
- **Creates:** none
- **Changes:** `src/web/features/rooms/SilentRoomController.ts`, `src/web/features/rooms/RoomCamera.tsx`, `src/core/instrumentSignals.ts`, `src/core/pieceDownload.ts`, `src/server/features/download/routes.ts`, `src/server/features/instruments/routes.ts`, the ZIP store and README code, the covering tests, `docs/ARCHITECTURE.md` (only where it states the MediaPipe rule without the distinction below), `docs/ISSUES.md`
- **GitHub number:** 123
- **Status:** Closed
- **Target user profiles:** Curious Visitor and Tinkerer (room walking and camera); Independent Interactive Artist (downloads that state their contents truly)
- **Platform effect:** none new. The room and the downloads work at phone width and desktop width as before.
- **What changes for existing users and pieces:** Room hand navigation moves in the directions the visitor's hand shows. The room camera uses the one shared stream. A single-file download always states what is and is not included. A ZIP README names deleted works as omitted. No piece code changes.
- **What must not break:** the S9-01 grammar and its frame behaviour; the piece-page camera, theremin and hand paths; the sandbox; the ZIP floor for draft, archived and download-off pieces; the stated download sizes
- **Maintainability criteria:** the pinch and palm measurement exists once; one camera stream, one inference loop; each fix lands with a test that fails before it and passes after it
- **Smallest space:** no new table, setting, dependency or CDN; no second stream or loop
- **Documentation (ISSUES.md constant-update rule):** this issue's own entry (S9-09) in `docs/ISSUES.md` gains its status and build record in the same commit as each prompt's code; the close-out commit flips it to Closed. `docs/ARCHITECTURE.md` and `docs/DESIGN.md` are amended in the same pass where the build changes what they state. An entry without this note is incomplete.
- **Record rule:** each implementation prompt of this issue updates this entry in the same commit as the code, five parts per prompt, and each merge carries a close-out commit that flips the status to **Closed** with the merge hash and proof.
- **Acceptance criteria and pass test:** in Prompt S9-09.1, part 5.

**The fixes.** Each is stated with its anchor in the S9-07 review record (`Review record (S9-07.1)`) and the S9-07 close-out record. Rulings are by the owner, Dec 17, 2026 (CONFIRMED).

- **B1 (blocking):** `src/web/features/rooms/SilentRoomController.ts:11` passes the `moveRoom` arguments in the wrong order. `moveRoom` is declared `(position, yaw, sideways, forward, extent)` at `src/web/features/rooms/movement.ts:7`. Fix the call so each value lands in its declared parameter. Strengthen the covering test: it asserts exact axis outputs, and zero delta on hold-still at any yaw, replacing the `notDeepEqual`-only assertion at `tests/exhibitSlots.test.ts:27`.
- **B2 (blocking; owner ruling):** the room camera routes through the one shared stream and the one inference loop. `src/web/features/rooms/RoomCamera.tsx` stops calling `getUserMedia` itself and stops running its own HandLandmarker loop. It consumes `sharedCamera` (`src/web/features/instruments/cameraStream.ts`) and the one loop the instruments page uses, so the pinch and palm measurement exists once; the review's N7 duplication on this path closes with it. The alternative, a ruling that the room and piece pages stay separate, was offered and not chosen.
- **N1:** immersive "None" effects is honoured. In `src/core/instrumentSignals.ts`, an explicitly set empty immersive effects value reads as no effects, not as unset. The same explicit-value reading is checked for the other immersive variants the same code serves; any twin case is fixed in the same pass and named in the build record.
- **N3:** the single-file download contents statement always names what is and is not included, on every path. The microphone exclusion line and the effects line are written whether or not a `features` list is passed (`src/core/pieceDownload.ts`, `src/server/features/download/routes.ts`, the UI opt-in request). The ZIP path already passes the list; the single-file normal path is the gap.
- **N4:** remove the left-behind endpoint `/vendor/instruments/size` (`src/server/features/instruments/routes.ts`) and any code that exists only to serve it. Removal is safe only after a caller search across the repo (client, tests, docs) returns no caller; the build record names the search and its result. Nothing is deleted in the planning run.
- **Deleted-piece ZIP ruling (owner ruling; the review's N18):** a deleted piece, or a piece of a deleted artist, counts as omitted, and the ZIP README names it as omitted, like draft, archived and download-off pieces. Downloads are owner-only, so the README goes to the owner of the pieces. The ZIP store and README code change so deleted works are named, never dropped in silence.
- **MediaPipe ruling (owner ruling; recorded, no code change):** the no-engine-request-without-a-binding rule binds piece pages. A platform surface, the room, may load its tracking runtime when a visitor presses its hand-navigation control. The ruling is recorded here where the rule is stated, and `docs/ARCHITECTURE.md` is amended in the fixes build if it states the rule without the distinction.

**Planning record:** Prompt S9-09.0 (Claude Code, Sonnet 5.5) wrote this entry. GitHub issue 123 was created in milestone 9. The planning branch merged at `24862e0d105fba69e9159d6b41ca85a74112596a`.

### Prompt S9-09.1: slice 9 fixes build

- **Kind:** build
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/slice-9-fixes`
- **Status:** Closed

**1. Deliverables**
The B1, B2, N1, N3 and N4 fixes, the deleted-piece ZIP change, the strengthened and new tests, the `docs/ARCHITECTURE.md` amendment for the MediaPipe distinction where needed, and this entry's build record (including the N1 twin-case result and the N4 caller search with its result), all on `feat/slice-9-fixes`.

**2. Functionalities**
Room hand navigation moves in the declared directions and holds still when the hand holds still, at any yaw. The room camera shows the shared stream and runs on the one inference loop, with no `getUserMedia` call or HandLandmarker loop of its own. An explicitly empty immersive effects value reads as no effects. A single-file download states its microphone exclusion and its effects on every path. `/vendor/instruments/size` and code serving only it are gone, after a clean caller search. A ZIP README names deleted pieces, and pieces of deleted artists, as omitted.

**3. Data structures and algorithms**
No new table, setting or dependency. `moveRoom(position, yaw, sideways, forward, extent)` is called in declared order. The room camera subscribes to `sharedCamera` and the shared loop's signals. The immersive effects reader distinguishes unset from explicitly empty. The ZIP store query returns deleted works as a separate omitted class, and the README writer lists them by title with the reason. Stop line: stop if a fix needs a new table, a new setting, a CDN, or a second stream or loop.

**4. Testing**
Unit tests: movement axes give exact outputs and a zero delta on hold-still at any yaw; the immersive explicit-empty reading, with its twin variants; the single-file download statement on the no-features path; the README naming a deleted piece and a piece of a deleted artist. A caller search for `/vendor/instruments/size` across client, tests and docs, recorded with its result. Gates: `npm test` on a fresh disposable database `augmentrart_s9_09_test` (never drop or reuse), `npm run check`, `git diff --check`. The automated Clerk test sign-in walk. A local-build walk at 375 and 1280: room hand navigation by simulated hand signals moving in the declared directions; the room camera on the shared stream, with the media track list showing one stream while the room camera and hand navigation run together; a single-file download whose statement carries both lines.

**5. Criteria and pass test**
Every item above passes, and nothing in "What must not break" regresses: the S9-01 grammar and its frame behaviour; the piece-page camera, theremin and hand paths; the sandbox; the ZIP floor for draft, archived and download-off pieces; the stated download sizes. **Pass test:** the gates are green on a fresh disposable database, the walk is recorded here, the branch is pushed, and the remote tip is verified with `git ls-remote`.

**Build record (S9-09.1)**

1. Deliverables. CONFIRMED B1 corrects the movement argument order. B2 shares the stream and inference service between room and instrument controls. N1 honors explicit empty effects. N3 always states microphone exclusion and effects. N4 removes the unused size route. Deleted works are included in the omitted class.
2. Functionalities. The room uses shared hand observations. Downloads describe their contents and ZIP omissions.
3. Data structures and algorithms. The shared web camera and tracking modules own the stream and inference loop. The download store marks deleted pieces and artists. The README writer already lists omission reasons. The architecture now distinguishes platform tracking from piece bindings. The former camera module re-exports the shared camera for existing tests.
4. Testing. CONFIRMED The movement, empty effects, no-features statement and deleted README tests failed on the original code and passed after fixes. N1 twin cases cover regular effects and genre defaults, with same inheritance. N4 fixed-string search across src, tests and docs found the route definition and historical/planning mentions only, no caller. After removal only documentation mentions remain. npm test passed 216/216, zero skipped, on fresh augmentrart_s9_09_test_2. npm run check and git diff --check passed. CONFIRMED Clerk test sign-in passed at 375 and 1280 using outside-sandbox Chromium on port 3197. The local public room and portable download suites passed at both widths, six tests including auth setup. A separate simulated walk on port 3199 used fresh disposable database `augmentrart_s9_09_walk_1`. At each width, four directional hand samples moved the room and returning to the held origin stopped movement. The room video and hand navigation used one live media track. Piece camera and Theremin opened on one stream. The single-file download stated sound effects and microphone exclusion, and the wall ZIP README named the deleted test piece. An initial ZIP attempt on the reused test database encountered stale media references; the fresh database walk passed.
5. Criteria and pass test. CONFIRMED Unit gates and simulated local browser walks passed at 375 and 1280. Real hand feel and camera picture remain owner checks. The build remains Open pending owner sign-off.

Changed files and reasons. instrumentSignals and pieceDownload fix reading and statements. downloadStore, download routes and bundle handle deleted omissions. instruments routes remove the unused endpoint. InstrumentControls, RoomCamera, SilentRoomController, web/cameraStream, web/sharedTracking and the instruments/cameraStream re-export share tracking and fix movement. exhibitSlots and slice9Fixes tests cover regressions. ARCHITECTURE records the MediaPipe distinction and ISSUES records this build.

### Prompt S9-09.2: merge of `feat/slice-9-fixes`

- **Kind:** merge
- **Tool:** Codex
- **Model:** GPT Luna 6.1
- **Mode:** Medium
- **Branch:** `feat/slice-9-fixes`
- **Status:** Closed

**1. Deliverables**
First commit: the verified merge into `main`, after owner sign-off. **Second commit:** the close-out that flips S9-09 to **Closed** in this file and records the merge hash and the proof. The same commits keep `docs/ISSUES.md` (and `docs/ARCHITECTURE.md` or `docs/DESIGN.md` where the build changed what they state) matching the built result.

**2. Functionalities**
`main` holds the branch's work and documents that match it. No behaviour of its own.

**3. Data structures and algorithms**
None of its own.

**4. Testing**
Step 0: origin and both tips as reported; the diff holds only the files the build names; `git diff --check` is clean; on the merged result `npm test` (fresh disposable database) and `npm run check` pass; the remote tip is checked with `git ls-remote`.

**5. Criteria and pass test**
**Pass test:** both commits are on the verified remote `main` tip and the issue reads Closed.

**Close-out record (S9-09.2)**

1. Deliverables. CONFIRMED Merge commit `3cb164bb37ac0ad129e98ab488a565f9be0cffaa` merged branch tip `bc8d9a095512d34cea2206f003710d8186b739a9` into main.
2. Functionalities. Main contains the slice 9 fixes and matching documentation.
3. Data structures and algorithms. No additional changes.
4. Testing. CONFIRMED 216/216 tests passed, zero skipped, on fresh disposable `augmentrart_s9_09_test_1`. Type checking and git diff --check passed. The merge was pushed and its remote tip verified with git ls-remote. The build record documents Clerk sign-in at 375 and 1280 and the simulated room, camera and download walks.
5. Criteria and pass test. CONFIRMED The merge and close-out are published on main, and all three S9-09 statuses are Closed.

---


# Future slices

Roadmap for slices 7 to 13: scope lines, entry conditions and exit shapes. It holds no issue entries. Each slice's full entries are written by that slice's own planning pass, from the then-current `main`, after the prior slice closes.

Grades as in `docs/ARCHITECTURE.md`. Unless marked otherwise, every line here is CONFIRMED (owner rulings, Dec 16, 2026, planning conversation "Plan future slices for AugmentrART"), cited below as [roadmap16]. Slices 7 to 9 are built and live; **nothing in slices 10 to 13 is built.** The slice map was reconciled on Dec 17, 2026 (Option A, owner ruling): the parity slice became slice 9, and the old slices 9, 10, 11 moved whole to 10, 11, 12. It was reconciled again the same day (pass 2): a new slice 10, room and gallery completion, was inserted after the S9-08 walk, and personal spaces and design, the shells proof and the store release moved whole to slices 11, 12 and 13.

The standing rules that bind all slices (maintainability as the goal, the smallest space test, safe removal, layer guards) are in `docs/ARCHITECTURE.md`, "Future work standing rules". Design scope for slices 8 to 11 is in `docs/DESIGN.md`, "Future slices design scope".

**Owner total-set rulings, Dec 17, 2026 (CONFIRMED):** A parity slice follows slice 8 for the immersive room system and sonic depth, from the full PHP feature audit of Dec 17. Ruled Option A the same day: it is slice 9. The artist gallery wall is the gallery home, with all published pieces and a progressive live budget of 1/2/3 by viewport width. User-built named collections remain a later candidate. Platform/CMS and publishing clusters are not ported. Collection and gallery-wall ZIP downloads belong to the parity slice and include only public, download-approved pieces.

## Where this starts

Slices 1 to 6 are built, deployed, closed and live at augmentrart.com (slice 4, Dec 13, 2026; slice 5, Dec 15, 2026; slice 6, Dec 16, 2026). augmentrart.com has been the canonical live address since Dec 12, 2026. `main` stood at `86b3a578` when this was written, with 155 unit tests, and the browser suite at 90 passed, 0 failed, 4 designed skips [roadmap16; the tests were not run for this pass].

**GitHub numbers (record):** slice 6 took 71 to 85. Slice 7 issues are created next and take the numbers from 86. The walk-feedback set stands unnumbered, inside slice 11 scope (slice 10 before the Dec 17, 2026 pass 2 insert), and takes its numbers when the slice 11 issues are created (owner ruling, Dec 16, 2026). This roadmap assigns no GitHub numbers.

## Planning inputs: the reference study

The graded study of Dec 16, 2026 stands as a planning input. It read three repositories, which were not re-read for this roadmap:

| Source, as cited below | Repository | Tip studied |
|---|---|---|
| react-node | `cfornesa/augment-humankind-react-node` | `ceb639f5` |
| Creatrweb | `cfornesa/creatrweb-platform` | `c4d8fd30` |
| PHP | `cfornesa/augment-humankind` | `f94dca48` |

The study's "neither source has built" list binds planning. All of these are **new work, never assumed ports**: artist-scoped design on gallery and piece pages; artist-scoped custom CSS or HTML; a CSS sanitiser; font, spacing and placement tokens; a gallery shape picker; a sphere texture; server-side thumbnail rendering; a real WebXR session; per-artist AI for members who are not the owner; and artist-scoped design AI.

## Slice 7: hardening and maintainability

**Purpose:** make what is built safe, exact, fast enough and easy to change.

**Scope, in order:**

1. **Baseline and code map** (issue S7-01 builds the map).
2. **Migration safety:** every migration safe to run twice; one transaction per file; the ledger true after a failed run. Known case: `0011_posts.sql` and `0012_reactions.sql` are not safe to run twice, which failed the first slice 6 publish (production ledger repair, S6-13 record).
3. **Atomicity and exact counting:** save-and-publish as one server operation; version creation all-or-nothing; reactions safe to repeat; `ai_runs` gains duration and token counts; only runs that reach the provider are counted. `ai_runs` already has `input_tokens`, `output_tokens`, `started_at` and `finished_at`, so what is missing is a slice 7 planning decision.
4. **Security hardening:** post injection check; download inlining recheck; Clerk key identity, as an owner step; header and CSP review; the slice 4 file token gap ruled fix or accept (LIKELY the preview-token gap recorded as finding F12 of the S4-10 review).
5. **Efficiency:** feed and gallery paging; measured indexes only; file cache headers; lazy model-viewer; timing tests.
6. **Removal and consolidation lane,** fed by the baseline.
7. **Read-only review.**
8. **Deploy and full core walk.**

**Waits on:** slice 6 closed (met) and this roadmap merged.

**Done looks like:** the items above are settled, the read-only review is done, and the deploy and full core walk have passed. The pass line is maintainability, as the standing rules define it, never an amount of code removed.

**Planning point:** prompt S7-00 writes the full entries.

**Full entries:** "AugmentrART issues, slice 7 (hardening and maintainability)", above in this file (S7-00 to S7-08).

**Ports:** none named. This is work on AugmentrART's own code.

## Slice 8: piece experience parity

**Purpose:** give each piece the pictures, controls, download and instruments that make it feel complete.

**Scope:**

1. **Link spacing fix:** "Back to the universe" and "Open on its own" gain clear space from the nav.
2. **Automated thumbnails:** each save captures a thumbnail of the current version in the editor, stored as a file under the current file rules, with a plain neutral tile fallback and a backfill for published pieces that already exist. Client capture is the PHP pattern; no source has server rendering or a background job.
3. **Thumbnail presentation:** the universe planet wears the thumbnail as its texture (original AugmentrART work; no source has a sphere texture); grid cards and artist page cards show the same capture.
4. **Piece control bar** on the regular view: Open on its own, Download, Fullscreen, Love, plus controls the piece declares. The PHP piece-stage control set is the reference.
5. **Standalone view parity:** the same control bar in the open-on-its-own view; VR entry is a link to the standalone view. No source has a real WebXR session; parity means the link.
6. **Downloaded piece parity:** the download carries the same controls and states its contents in plain words; shared runtime assets are served once online and never copied per piece; the sound and tracking engine enters a download only when the piece declares a binding and the user opts in, with the added size stated first.
7. **Instruments and camera:** Tone.js piano and theremin as shared platform instruments; a viewer can play them while the camera is open; hand tracking is a runtime signal; the engine loads only when a piece declares a binding; all tracking runs on the device; Tone.js is self-hosted with no CDN fallback. The PHP runtime is the source pattern; the react-node copies are unreachable in its UI.
8. **Per-piece control config** in the current settings registry, with the manual and AI doors setting the same value under the slice 6 parity rule. The PHP per-piece flags `camera_overlay`, `camera_placement` and `sonic_params`, and its per-view immersive variants, are the reference shape.

**Waits on:** slice 7 closed.

**Done looks like:** the eight items work on augmentrart.com at phone and desktop width, shown by review and a deployed walk. ASSUMPTION; the slice 8 planning pass fixes the pass lines.

**Planning point:** the slice 8 planning pass writes the full entries, from the then-current `main`, after slice 7 closes.

**Full entries:** "AugmentrART issues, slice 8 (piece experience parity)", above in this file (S8-00 to S8-11), with the Dec 16, 2026 immersive forms amendment.

## Slice 9: Parity — room system, sonic depth, gallery wall

**Purpose:** bring the remaining Augment Humankind piece-experience depth into the new app, from the Dec 17, 2026 PHP audit.

**Scope:**

1. **The immersive room system** (the PHP room cluster from the audit): exhibit wall behaviour inside rooms, room sound ownership, room hand navigation. Scoped from the audit file at planning.
2. **Sonic depth:**
   - audio effects nodes: bitcrusher, flanger, ring modulator;
   - live microphone input as a sound voice, with voice effects applied through the effects chain;
   - customizable instruments: the piano plays through the piece's chosen synth voice; the theremin takes its sound character from the same voice choice; scale as a setting; genre as a preset bundle of voice, scale and effects;
   - per-visitor voice instrument overrides stored in the browser;
   - ambient and automatic step modes;
   - movement sonification as a system.
3. **The hand steering gesture grammar:** open palm looks; a dwell-confirmed pinch locks a pose; wrist displacement orbits or travels; palm scale zooms; release or hand loss stops at once. Planning first confirms the open cause question: whether module-only three.js pieces sit outside the current steering hook (the S8-11.5 record carries this as unconfirmed). It then scopes steering coverage plus the grammar.
4. **The artist gallery wall:** all of an artist's published pieces at once; live budget one, two, three running pieces by screen width; the focused slot live and far slots resting as still surfaces. Its designed home on the artist gallery page is slice 11 work; this slice builds the wall itself.
5. **Downloads, engine part:** collection and wall ZIP download under the published-only floor (only published pieces, only pieces whose per-piece download permission is on); the per-feature download choice (which features a download bundle includes: instruments, camera, hand movements), following the PHP camera and non-camera download shapes. The menu design for that choice is slice 11 work; this slice builds what the bundle includes.
6. **The shared camera stream rule** from the audit: one camera stream and inference loop may serve camera view, theremin and hand motion together.
7. **Open line carried into planning:** what a downloaded piece does with the microphone and the effects.

**Entry condition:** this reconciliation merged, and the slice 9 planning pass run from the then-current `main`.

**Exit shape:** the room system, the sonic depth set, the gesture grammar, the wall and the download engine parts stand built, reviewed and live, with a walk at 375 and 1280. ASSUMPTION; the slice 9 planning pass confirms.

**Planning point:** the slice 9 planning pass writes the full entries (S9), from the then-current `main`, after this reconciliation merges. No slice 9 planning runs before then.

**Full entries:** "AugmentrART issues, slice 9 (parity: room system, sonic depth, gallery wall)", above in this file (S9-00 to S9-08, GitHub #114 to #122). Written Dec 17, 2026; planned, not built.

## Slice 10: Room and gallery completion (new slice)

(Inserted Dec 17, 2026 by owner direction after the S9-08 deployed walk. Sources: the S9-08.1 deploy record and the owner's walk words only. CONFIRMED that the owner directed this work to become the next slice. Nothing here is built, and no item is pre-scoped: each is a planning question for the slice 10 planning pass.)

**Purpose:** close the room and gallery gaps the S9-08 deployed walk proved on the live site, so the room, the artist wall and the exhibit view carry the full piece experience.

**Scope items** (the exhibit view is the expanded view of one piece inside the room):

1. **F1, GitHub #124:** camera and instruments are not reachable in the exhibit view. Sound could not be tested there.
2. **F2, GitHub #125:** the microphone control does not appear in the room view or in the exhibit view.
3. **F3, GitHub #126:** the grammar hand checks cannot run in the exhibit view. This item depends on F1.
4. **F4, GitHub #127:** room hand navigation is rough. Rotation and turning do not follow the hand well.
5. **F5, record item only in slice 9:** the room header overlaps the site nav. It joins the site chrome item (item 14).
6. **Click-to-move:** on desktop or a touchscreen, clicking a place in the gallery does not move the visitor to that place. That behaviour existed in Augment Humankind. It is not built.
7. **Room download discoverability:** the owner could not find a download capability in the room view, so room and wall downloads stand untested by the owner. This is named as a discoverability finding, not as a built or a failed feature: S9-06 built collection and wall download. Planning first reads the code and state and states, graded CONFIRMED, LIKELY or ASSUMPTION, whether a download control exists in the room view, where it stands, and why the owner could not find it.
8. **Exhibit controls completeness:** a piece opened from the room carries sound controls only today. The owner's expectation is the full piece controls in the exhibit view, with the artist able to allow or hide camera, piano, theremin and the rest.
9. **Room geometry:** the wall must extend for as many pieces as exist, with wall, floor and ceiling edges only at the far ends plus a small margin. The floor and ceiling inclines look wrong. The target is a flat, real-gallery look.
10. **Room direction controls:** the direction-arrow placement in the room confuses the owner. Placement is part of this slice.
11. **Thumbnail coverage:** live pieces in the room show "No thumbnail" frames. The owner named this a red flag. Planning states the coverage cause and the backfill or capture fix.
12. **Collective room permission question:** the platform room at /room shows all public published pieces. No notice and no permission scheme exists for inclusion of a public piece in a room or a collection. Planning must rule whether an artist can allow or block inclusion, and what notice stands. This question does not un-park user-built named collections; that parked item stays parked and needs its own ruling.
13. **Piano keys and ranges:** planning checks whether piano keys render as keys or as letters, and scopes the owner's ask: a user-set octave range and octave count for the piano, carrying to the theremin range.
14. **Site chrome for the room:** the heading must show the actual AugmentrART icon at the upper left and a hamburger icon at the upper right that toggles a full-width or otherwise sized menu, and the room header must not overlap the site nav (F5).
15. **Room customisation boundary:** the owner wants floor, ceiling and wall colours and per-piece or per-collection frame choice, set by the owner for the platform room in the admin panel, and by each user for their collections and their personal gallery wall. Planning must draw the line between this slice and slice 11: the room geometry and the platform-room settings belong here; the artist-layer design system belongs to slice 11. Planning states that line in the entries. No part of this item is pre-ruled.

**GitHub record:** issues #124 to #127 (F1 to F4) are open today, in milestone 9, as audit records. Muse moves the milestones outside the documents, after this reconciliation merges.

**Entry condition:** this reconciliation merged, then the slice 10 planning pass run from the then-current `main`.

**Exit shape:** the four finding issues and the items above stand built or ruled out in the open, reviewed, and live, with a deployed walk at 375 and 1280 that includes the owner hand, camera, sound, microphone and room download checks that the S9-08 walk could not run. ASSUMPTION; the slice 10 planning pass confirms.

**Planning point:** the slice 10 planning pass writes the full entries, from the then-current `main`, after this reconciliation merges. Every entry it writes carries the ISSUES.md constant-update note in full, grouped by issue under slice 10, with the merge close-out commit flipping each status to Closed.

## Slice 11: Personal spaces and design

(The old slice 10, moved whole, with the Dec 17, 2026 additions below. Slice numbers moved by the slice 10 insert.)

**Purpose:** let the owner design the site and each artist design their own pages.

**Scope:**

1. **Two design layers.** A site layer set by the owner (home, gallery, feed, posts, site chrome, default theme). An artist layer set by each artist, at the Creatrweb profile-customisation level, applied to that artist's profile page, gallery page, individual piece pages and blog (post) pages.
2. **Site chrome** (nav, footer) keeps the site theme on artist pages, per the Creatrweb `UserThemeScope` pattern (`artifacts/microblog/src/components/layout/UserThemeScope.tsx`). Extending it from the profile page to gallery, piece and post pages is new work.
3. **Tokens first** (colour, theme, palette, logo, page copy). Free custom CSS is a later, separate door and new work: no source has an artist-scoped CSS path or any CSS sanitiser. How tokens are stored is a slice 11 planning decision.
4. **Versions and AI help:** design saves are versioned like pieces; AI design help follows the react-node generate, draft, snapshot, accept flow, with artist scope added (new work).
5. **Accessibility floor:** contrast is checked on save; the platform focus order is unchanged; safety and admin controls cannot be hidden by a design.
6. **Walk-feedback design items** not placed elsewhere, named here as slice 11 items: artist-first home; visibility levels Public, Community and Private; real toggles; admin link; link styling; brand header; an editor button where publish implies save.
7. **BYOK and AI profiles** (`docs/ARCHITECTURE.md`, "AI call path and key"). One app key stays the default; an artist may run on their own saved AI profile and key only after meeting their allocation. Profiles follow the Creatrweb pattern; the react-node profile pattern is not used. Slice 11 planning must state the BYOK run-counting rule and name the new server encryption secret, by name only.
8. **Refine-with-AI** for post body text and piece descriptions, with user infusions.

**Added by the owner's Dec 17, 2026 walk findings, recorded for this slice:**

9. **Control bar organisation:** one organised pattern for the per-piece bar; the duplicate Stop problem (the camera button toggles, so a separate instrument Stop reads as needless); button overlays reviewed against the accessibility floor; the direction buttons must stay reachable when the camera picture stands at full opacity.
10. **The download menu design:** Download opens a menu (a full download, or checkboxes per feature), shown only when download is permitted. The engine part is slice 9 work.

**Boundary with slice 10:** the room geometry and the platform-room settings belong to slice 10; the artist-layer design system belongs here. Slice 10 planning states the exact line.

**Entry condition:** slice 10 closed.

**Exit shape:** both design layers and the listed items work on augmentrart.com, the accessibility floor holds, and BYOK follows the stated counting rule, shown by review and a deployed walk. ASSUMPTION; the slice 11 planning pass fixes the pass lines.

**Planning point:** the slice 11 planning pass writes the full entries, from the then-current `main`, after slice 10 closes.

## Slice 12: Platform shells proof

(The old slice 11, moved whole.)

**Purpose:** prove the same web app works inside one mobile wrapper and one desktop wrapper.

**Scope:** one mobile wrapper and one desktop wrapper around the same web app. Walk sign-in, piece view, upload and AI creation on a real phone and a real PC, and now also both immersive forms, the gallery wall and the room system. The walk list also names the room, the artist wall and the exhibit view. No wrapper tool is chosen. No ports named.

**Entry condition:** slice 11 closed.

**Exit shape:** the flows above are walked on a real phone and a real PC, and pass.

**Planning point:** the slice 12 planning pass writes the full entries, from the then-current `main`, after slice 11 closes.

## Slice 13: Store and standalone release

(The old slice 12, moved whole.)

**Purpose:** release the app through stores and as a standalone PC program.

**Scope:** store listings, signing, privacy text, moderation and report flow, update path, standalone PC installer. No ports named.

**Entry condition:** slice 12 passed. Slice 13 starts only after that.

**Exit shape:** each scope item is in place for the released app. ASSUMPTION; the slice 13 planning pass fixes the pass lines.

**Planning point:** the slice 13 planning pass writes the full entries, from the then-current `main`, after slice 12 passes.

## Parked, no home slice yet

None of these is dropped, and none has an issue. A parked item gets a home only when an owner ruling places it in a slice.

| Item | Why it is parked | What would give it a home |
|---|---|---|
| Event log | Not built in slice 6 (owner ruling, Dec 15, 2026), and placed in no slice on Dec 16. No further reason is recorded. | An owner ruling. The single named store functions are LIKELY its hook point. |
| Fork feature, with its honest "source deleted" state | The same. | An owner ruling. Its shape is reserved in `docs/ARCHITECTURE.md`, and an edges table is reconsidered with it. |
| Profile sync | Deferred in slice 6: only the opt-in photo comes from Clerk, and a stale photo is the whole cost. | An account removed in Clerk having to hide its content without the admin, or a live walk showing stale photos matter; then an owner ruling. |
| Camera input beyond slice 8 item 7 and slice 9 | Only the parts placed in slice 8 item 7 and slice 9 are placed. | An owner ruling naming the further camera use. |
| User-built named collections | Parked as a later candidate by the Dec 17, 2026 total set. PHP collections were curated, not user-built. A user-facing gallery builder needs its own data model (a collection record, an items list, an order, an editor). The collective room permission question in slice 10 (item 12) does not change this line. | Its own owner ruling. |

**Record:** this roadmap was written Dec 16, 2026, from the owner's rulings in the planning conversation, before any slice 7-12 issue prompt. It was reconciled Dec 17, 2026 to the Option A map, and reconciled again Dec 17, 2026 (reconciliation pass 2) to insert the new slice 10 after the S9-08 walk, moving the old slices 10, 11, 12 to 11, 12, 13 (documents only; no issue entries written or changed).
