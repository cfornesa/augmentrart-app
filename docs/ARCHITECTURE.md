# AugmentrART architecture, slices 1 to 6 (gallery, identity and accounts, workspace and publishing, uploads, simple AI creation, click parity, posts, reactions and feed)

## How to read the grades

- **CONFIRMED**: read in a named source. Sources used here:
  - [brief]: the owner's slice 1 planning brief, including its reference study of `cfornesa/augment-humankind-react-node` (dated Dec 5, 2026). The old repo was not re-read for this document.
  - [rules]: `CLAUDE.md` in this repo.
  - [repo]: files and git state read in this clone.
- **LIKELY**: good reason to believe it, not verified.
- **ASSUMPTION**: a choice or guess made here. The owner can overrule it.

## Scope

Slice 2 (identity and accounts) is described in "Slice 2 amendments", slice 3 (workspace, publishing, admin panel, library starter templates, directory and photo consent, profile styling) in "Slice 3 amendments", slice 4 (uploads; built and deployed, Dec 13, 2026) in "Slice 4 amendments", and slice 5 (simple AI creation; deployed and walked on Dec 16, 2026; S5-09 closed Dec 15, 2026, Central time) in "Slice 5 amendments", all at the end. Slice 1 text above those sections is unchanged except where it points there.

Slice 1 covers the gallery and its universe view: gallery home (universe and grid), piece page, artist page, and seed pieces. No sign-in, no AI, no upload. CONFIRMED [brief].

## Built state at the pinned main

Read from `main` at `9437f5d` (slices 1 to 3 complete and deployed). Each line names the file that proves it.

**Migrations.** Built: `0001_slice1_schema.sql`, `0002_identity_clerk_link.sql`, `0003_soft_delete.sql`, `0004_version_graph.sql`, `0005_directory_consent.sql`, `0006_artist_photo.sql`, `0007_piece_library.sql`, `0008_artist_accent.sql`. CONFIRMED [`src/server/db/migrations/`, `tests/migrate.test.ts`]. See "Data model delta, slice 3". The runner accepts only file names of four digits, an underscore, a lowercase name and `.sql`, applied in sorted order. CONFIRMED [`src/server/db/migrate.ts`].

**Routes that exist.** The four public read routes (`GET /api/pieces`, `/api/pieces/:slug`, `/api/pieces/:slug/render`, `/api/artists/:slug`) and every route in "Routes, slice 3" (identity, workspace, editor, publishing, admin and directory). CONFIRMED [`src/server/routes.ts`, `src/server/features/`]. When `createApp` is given no identity argument, `GET` and `PATCH /api/me` answer 503 `auth_not_configured` from `app.ts` itself. CONFIRMED [`src/server/app.ts`].

**Stores that exist.** `Store` in `src/server/db/store.ts` (list, get by slug, artist with pieces) and `IdentityStore` in `src/server/db/identityStore.ts` (find, create, update by Clerk user id), both Postgres classes created from `DATABASE_URL`, plus `workspaceStore.ts`, `editorStore.ts`, `publishingStore.ts`, `adminStore.ts`, `directoryStore.ts` and `ownerLookup.ts` in the same folder. CONFIRMED [`src/server/db/`].

**Interface addresses that exist.** `/`, `/?view=grid`, `/piece/:slug`, `/artist/:slug`, `/artists`, a not-found screen for every other address, and, only when the web build has `VITE_CLERK_PUBLISHABLE_KEY`, `/sign-in/*`, `/sign-up/*`, `/account`, `/account/security/*`, `/workspace`, `/workspace/piece/:slug`, `/workspace/piece/:slug/publish` and `/admin`. The "Artists" corner link always shows; the sign-in corner (`AuthControls`) only in that keyed case. CONFIRMED [`src/web/App.tsx`, `src/web/features/identity/AuthControls.tsx`].

**Clerk packages (Clerk Core 3).** `@clerk/react` `^6.20.1` and `@clerk/express` `^2.1.105` in dependencies; `@clerk/testing` `^2.3.15` and `@playwright/test` `^1.65.2` in dev dependencies. CONFIRMED [`package.json`].

**Soft delete rule, as built.** `pieces.deleted_at` and `artists.deleted_at` are nullable timestamps. The one `PUBLIC_PIECE` query, the list's count query and the artist query all exclude a deleted piece and a deleted artist, so a deleted artist hides every piece of theirs without any piece row changing. The core rule `isPublicPiece` states the same. Account deletion, workspace delete and the admin panel set `deleted_at`; removing a version in the editor sets `piece_versions.deleted_at`. CONFIRMED [`src/server/db/store.ts`, `src/core/piece.ts`, `identityStore.ts`, `workspaceStore.ts`, `adminStore.ts`, `editorStore.ts` in `src/server/db/`].

## Shape

One repo, one Replit app, one deploy path, one Postgres database, one small Node server that serves both the data routes and the built interface. CONFIRMED [brief], [rules].

```
browser or web view
  -> src/web      screens only
  -> /api         src/server (routes)
                    -> src/server/db   the only place that talks to Postgres
src/core            plain TypeScript, used by both sides
```

## Stack

| Concern | Choice | Grade |
|---|---|---|
| Language | TypeScript in all layers | CONFIRMED [rules] |
| Interface | React | CONFIRMED [rules] |
| Interface build and routing | Vite `^8.4.1`, `react-router` `^8.5.3` | CONFIRMED [`package.json`] |
| Server | Express `^5.3.0`, run directly with `tsx` (no server build step) | CONFIRMED [`package.json`, script `start`] |
| Database | Postgres on Replit | CONFIRMED [rules] |
| Database access | `pg` with plain SQL, no ORM | CONFIRMED [`src/server/db/store.ts`] |
| Tests | Node's built-in test runner through `tsx` (`tsx --test tests/*.test.ts`); Playwright for `tests/e2e/` | CONFIRMED [`package.json`] |
| Packaging | One `package.json`, no workspaces | ASSUMPTION |
| Node version | 22 or later. This clone's machine has 24.15.0 (CONFIRMED [repo]) | ASSUMPTION that Replit's Node version supports this stack |

Scripts: `dev:server`, `dev:web` (Vite, proxying `/api` to the server), `build`, `start`, `db:setup`, `test`, `test:e2e`, `check` (type check). CONFIRMED [`package.json`]. `npm test` and `npm run check` are the project checks. CONFIRMED [rules].

## The three layers

| Layer | Folder | Holds | Must not hold |
|---|---|---|---|
| Interface | `src/web/` | Screens, layout, calls to `/api` | Business rules, database code |
| Core | `src/core/` | What a piece is, versions, the publish visibility rule, building the one page from a piece's code | Anything web-only, server-only or database code |
| Data and AI | `src/server/` | Routes, the data access place (`src/server/db/`), later the one AI call path | Screens |

CONFIRMED [brief], [rules]. "Core holds no web-only code" means it returns strings and plain objects. Building an HTML string is allowed; touching `window` or `document` from core code is not. The script text that core writes into a piece page runs inside the frame, not in core. ASSUMPTION (reading of the rule).

## The piece format

A piece is a small set of code files plus metadata. CONFIRMED [brief], [rules].

- Code, held per version: `htmlCode`, `cssCode`, `generatedCode`. `generatedCode` is the JavaScript. The names follow the reference app. CONFIRMED [brief].
- Metadata: title, description, artist, status, current version. CONFIRMED [rules].
- `htmlCode` is body markup, `cssCode` is a stylesheet, `generatedCode` is a classic script. ASSUMPTION.
- Seed pieces use no external libraries or network files, and fill whatever size the frame gives them. ASSUMPTION.
- The same code runs unchanged in a browser iframe now and in a desktop or mobile web view later. CONFIRMED as a requirement [brief].

### One source for code and preview

`buildPieceDocument` in `src/core/pieceDocument.ts` takes a title and one version's three code fields and returns one complete HTML page. CONFIRMED that the reference app works this way [brief]. In this app:

1. The piece page puts that string in a sandboxed iframe as `srcDoc`.
2. The render route returns the same string for opening a piece on its own, and for later shells.

The page it builds (ASSUMPTION):

- sets a viewport and removes default body margin;
- places `cssCode` in a style element and `htmlCode` in the body;
- runs a short error reporter first, then `generatedCode` in its own script element;
- neutralises a closing style or script tag inside the code, so the code cannot cut the page apart.

### Isolation and failure

- The iframe uses `sandbox="allow-scripts"` and nothing else. Without `allow-same-origin`, piece code cannot read the app's page or storage. LIKELY (standard web platform behaviour).
- The render route sends `Content-Security-Policy: sandbox allow-scripts`. The harm it stops: without it, opening that address directly would run piece code with the app's own origin. LIKELY.
- The error reporter sends a message to the parent on an uncaught script error or unhandled rejection, including a syntax error in `generatedCode`. LIKELY. The interface accepts the message only from that frame's own window, and shows a plain error.
- Broken HTML or CSS does not raise a script error, so it is not detected. The piece simply looks wrong inside its frame. LIKELY.
- Pieces can make network requests from inside the frame. Slice 1 pieces are all seeds written for this repo, so no network rule is added now. The slice 3 review looked at this again and the owner accepted the risk for now (see "Named risks, slice 3"). ASSUMPTION.

### Named risk: a looping piece

A piece that loops forever may freeze the whole page in some browsers or web views, because the sandbox does not promise a separate process. LIKELY. The owner accepted this as a known risk for slice 1. No new gate is added. Slice 1 limits exposure only by the fact that all pieces are seeds, and only the piece page runs piece code.

## Data model, slice 1

Two tables follow the reference save shape: a piece row with a `current_version_id` pointer, and one version row per save. CONFIRMED [brief], [rules]. The `artists` table and the exact columns below are choices for this app. ASSUMPTION.

### Artist (`artists`)

| Column | Type | Notes |
|---|---|---|
| `id` | serial primary key | |
| `slug` | text, unique, required | used in addresses |
| `name` | text, required | |
| `bio` | text, required, default empty | |
| `created_at` | timestamptz, default now | |

### Piece (`pieces`)

| Column | Type | Notes |
|---|---|---|
| `id` | serial primary key | |
| `slug` | text, unique, required | used in addresses |
| `artist_id` | references `artists` | |
| `title` | text, required | |
| `description` | text, required, default empty | |
| `status` | text: `draft`, `active`, `archived` | checked by the database; values CONFIRMED [brief] |
| `current_version_id` | references `piece_versions`, empty allowed | the foreign key is added after both tables exist |
| `created_at`, `updated_at` | timestamptz, default now | |

### PieceVersion (`piece_versions`)

| Column | Type | Notes |
|---|---|---|
| `id` | serial primary key | |
| `piece_id` | references `pieces` | |
| `version_number` | integer | unique per piece |
| `html_code`, `css_code`, `generated_code` | text, required, default empty | |
| `prompt`, `vendor`, `model` | text, empty allowed | unused until the AI slice; listed in the reference table, CONFIRMED [brief] |
| `created_at` | timestamptz, default now | |

Left out of slice 1: engine, thumbnail, categories and a stored version count. The reference app has them (CONFIRMED [brief]); slice 1 needs none of them. Planet and card colour is worked out from the slug. ASSUMPTION.

### Publish rule

A piece is public only when its status is `active`, it has a current version, the piece is not deleted and its artist is not deleted (the last two added by migration `0003`; slice 1 had the first two only). CONFIRMED [`src/core/piece.ts`]. Core holds this rule. Drafts and archived pieces are answered as not found. Publish is a status change. CONFIRMED that publish is a status change [brief]; the not-found answer is ASSUMPTION.

### Later AI work is not blocked

The AI target list is exactly: background, visual-object, audio, overlay, settings, html, css, js. CONFIRMED [brief], [rules]. `html`, `css` and `js` map to the three code fields. The other targets are parts that live inside those fields, and an edit to any target saves a new version row, so no table change is needed to add them. LIKELY. How a part is found inside the code is decided in the AI slice. Slice 1 adds no AI code, columns or settings.

## User and sign-in

Built in slice 2. See "Slice 2 amendments (identity and accounts)" at the end of this document. The requirement stands: sign-in uses a token the server checks, so it works in a browser and in a web view and does not depend on one browser. CONFIRMED as a requirement [brief], [rules].

## Routes, slice 1

All are read-only. Only public pieces are ever returned.

| Route | Returns |
|---|---|
| `GET /api/pieces?limit=&offset=` | Gallery list, newest first: `{ pieces: [{ slug, title, description, artist: { slug, name }, updatedAt }], total, limit, offset }` |
| `GET /api/pieces/:slug` | Piece page data: `{ piece: { slug, title, description, artist: { slug, name }, version: { versionNumber, htmlCode, cssCode, generatedCode } } }` |
| `GET /api/pieces/:slug/render` | The built HTML page, with the sandbox header |
| `GET /api/artists/:slug` | Artist page data: `{ artist: { slug, name, bio }, pieces: [list items] }` |

- A list route with limit and offset, a piece route and a render route match the reference app. CONFIRMED [brief]. The artist route is added here because the artist page needs it. ASSUMPTION.
- `limit` defaults to 24 and is capped at 100; `offset` defaults to 0; values that are not whole numbers in range fall back to those bounds. ASSUMPTION.
- The artist route returns all of that artist's public pieces without paging. ASSUMPTION (small numbers in slice 1).
- Unknown or non-public items answer 404 `{ "error": "not_found" }`. A server fault answers 500 `{ "error": "server_error" }` with no internal detail. ASSUMPTION.
- Prompt, vendor and model are not sent to visitors. ASSUMPTION.
- Any other non-`/api` address returns the interface's `index.html`, so page addresses work when opened directly.

Interface addresses: `/` (universe), `/?view=grid`, `/piece/:slug`, `/artist/:slug`. CONFIRMED [`src/web/App.tsx`, `src/web/screens/GalleryHome.tsx`]. Slice 2 adds the sign-in addresses listed under "Built state at the pinned main".

## Seed data

Typed data in `src/server/db/seedData.ts`. The artists and pieces are invented placeholders until the owner supplies real work. ASSUMPTION.

```ts
interface SeedArtist { slug: string; name: string; bio: string }
interface SeedPiece {
  slug: string
  artistSlug: string
  title: string
  description: string
  status: 'draft' | 'active' | 'archived'
  htmlCode: string
  cssCode: string
  generatedCode: string
}
```

- Two or three artists, six `active` pieces and one `draft` piece (to prove drafts stay hidden). ASSUMPTION.
- Each seeded piece gets version 1 and its `current_version_id` set.
- Seeding inserts only what is missing, matched by slug. It never updates or deletes. So a later edit to seed data does not change a database that already holds that slug.
- Schema and seed run in one transaction under a database lock, so two starts at once cannot collide. ASSUMPTION.

## Run and deploy on Replit

One Replit app, one Postgres database from Replit, one deployment. CONFIRMED as a requirement [brief].

For S4-11, Replit's workspace was synced to `main` at `a954708f5f4890f0096414ed2574e3dab7d8fc84`. `npm run db:setup` succeeded in the workspace and applied `0009_files.sql` there. The workspace database and production database are separate, so this could not clear production's publish diff. The first publish was canceled on the non-empty production diff; the second was canceled because Replit rendered the migration's artist foreign key as a third statement. After the owner approved all three statements as the new-table migration, the next publish succeeded. Production's approved diff created only the new `files` table (including the object-name unique key and role, content-type and size checks), its `files_artist_id_idx` index, and the foreign key from `files.artist_id` to `artists.id`. It contained no drop, no alteration of an existing table, and no other table. CONFIRMED [owner rulings and S4-11 deploy record, Dec 14, 2026].

The production app is Live at `https://augmentrart.com`. The App Storage bucket was selected in the Replit workspace; `FILE_STORE_DIR` remained unset there. Replit wrote a workspace bucket binding, but the fresh record branch's `.replit` had no such change, so the workspace-only binding is not part of the record commit. CONFIRMED [S4-11 deploy record, Dec 14, 2026].

For S5-09.1 on Dec 16, 2026, the workspace was synced to `main` at `e70ea91a1e9b28a019e300e7767bb5f8157d5e95`; `npm run db:setup` completed, and the production ledger now records `0001` through `0010`. The approved publish applied only the additive `ai_runs` table, its primary key, artist foreign key, `kind` and `status` checks, and indexes `ai_runs_artist_started_idx` and `ai_runs_status_started_idx`; no data was dropped. Replit showed the deployment Live and “published 2 minutes ago” at verification; an exact publish timestamp was not displayed. CONFIRMED [S5-09.1 deploy record, Dec 16, 2026]. The deploy window also produced Replit commits `673f44b` (“Published your App”), which added the `.replit` object-storage bucket block, and `d200b0e` (“Update replit configuration”), authored by Replit Agent. The latter's direct parent is `673f44b`; its one-line diff changes `modules = ["nodejs-22", "web"]` to `modules = ["nodejs-22", "web", "postgresql-16"]`. Thus `d200b0e` is two commits after `e70ea91a`, with `673f44b` between them. CONFIRMED [`git` history and `.replit`, S5-09.1 record].

For S6-13.1 on Dec 16, 2026, the workspace was synced to `72df145` (no file differences from `8d493591`). The approved publish applied only the additive `posts`, `post_versions` and `reactions` tables with their keys, checks, indexes and foreign keys. The first publish failed at Promote, as in slice 3: Replit created the tables, the ledger did not list `0011_posts.sql` or `0012_reactions.sql`, and start-up reran `0011` (`relation "posts" already exists`). With owner approval those two rows were inserted into production `schema_migrations`, and the republish succeeded. `0011` and `0012` do not meet the "safe to run twice" rule in the slice 5 section; until they do, or for any new migration that does not, expect this repair. Slice 6 is live at `https://augmentrart.com`. CONFIRMED [S6-13.1 deploy record, Dec 16, 2026].

For S7-08.1 on Dec 16, 2026, the workspace was synced to `b33620df` and published as `29b693c` (an empty "Published your App" commit on it, which refreshing the Replit Git pane also pushed to GitHub `main`). Production `schema_migrations` listed `0001` to `0012`, production and workspace schemas matched, and Replit asked for no migration review; no ledger repair was needed. S7-02 has since guarded `0011_posts.sql` and `0012_reactions.sql`, so the warning above about rerunning them describes the slice 6 state. Slice 7 is live at `https://augmentrart.com`. CONFIRMED [S7-08.1 deploy record, Dec 16, 2026].

For S8-11.1 on Dec 17, 2026, `302031dd` was published as `c9ea5e9` (an empty "Published your App" commit, pushed to GitHub `main` by the Replit Git pane refresh) with one reviewed additive migration, the nullable `piece_versions.thumbnail_file_id` column and its foreign key; production `schema_migrations` then listed `0001` to `0013`. Slice 8 is live at `https://augmentrart.com`; its deployed walk did not pass (gallery direction buttons). The camera failure in that walk was a device cause (no camera detected), and a repeat camera and hand check passed on the live piece page. CONFIRMED [S8-11.1 deploy record and Prompt S8-11.3, Dec 17, 2026].

- Replit's publish flow proposed an additive migration of 10 statements: the slice 3 columns from migrations `0003` to `0008`. Muse reviewed the statements and the owner approved them. None dropped data. CONFIRMED [deploy record, Dec 12, 2026].
- The first publish failed at Promote. Replit had applied the columns directly, while production `schema_migrations` still ended at `0002`. Deployment start (`npm run db:setup`) therefore reran `0003` and failed on the existing `pieces.deleted_at` column. CONFIRMED [deploy record, Dec 12, 2026].
- The owner approved the ledger repair on Dec 12, 2026. Before writing, production schema was checked read-only: all nine slice 3 columns and the `piece_versions` parent key were present; counts were 4 artists, 7 pieces and 7 versions. Six rows with the exact file names `0003_soft_delete.sql`, `0004_version_graph.sql`, `0005_directory_consent.sql`, `0006_artist_photo.sql`, `0007_piece_library.sql` and `0008_artist_accent.sql` were inserted into production `schema_migrations`. Counts were unchanged after the write. The ledger and schema now agree. CONFIRMED [deploy record, Dec 12, 2026].
- The standing deployment run remains `npm run db:setup && npm start`, matching the top-level run and this repository's `.replit`. A temporary skip of `db:setup` was set in the Replit workspace for one publish, then restored before the final republish; it never entered the repository and is not the standing configuration. CONFIRMED [repo, deploy record, Dec 12, 2026].
- The republish after the repair passed Provision, Security checks, Build, Bundle and Promote, with no migration review. The app is Live at `https://augmentrart.com`, the connected canonical public address, and `https://augmentrart-app.replit.app`, which serves the same deployment. CONFIRMED [deploy record, Dec 12, 2026].
- Standing publish warnings: never approve a publish-time migration that drops data; run setup in the workspace; production can still show its own first-time additive migration because its database is separate. Read and classify the full production diff before approval. If the production ledger and schema disagree, verify the schema read-only and reconcile the ledger before any write. Do not make skipping setup a standing fix. CONFIRMED [owner rulings, Dec 12 and 14, 2026].
- Deployed walk on Dec 12, 2026, on `augmentrart.com`, by the owner on the real account unless noted: hosted sign-in passed; workspace, Three.js template, edit and save as a new version passed; undo passed; publish with a description passed and `1st Three.js piece` remains published at the owner's choice; publish without a description and unpublish passed. Issue 33 directory toggle cycle passed (listed then withdrawn; directory stands empty); issue 35 photo toggle cycle passed with the owner's real photo; issue 38 accent selection and return to Default passed; issue 31 live non-admin check passed (the throwaway test user cannot see the admin panel); issue 26 account deletion passed (the throwaway account and page were deleted, then the owner restored it from `/admin`); and `/admin` delete and restore of a test piece passed. CONFIRMED [owner walk, Dec 12, 2026].
- The editor's links show a leave confirmation, `Leave with unsaved changes?`; declining or missing it leaves the click appearing unresponsive with no lasting message. This is a design finding. The owner's broader design feedback (artist-first home, visibility levels, publish-implies-save, brand assets and admin link) is recorded outside this repository for separate planning. CONFIRMED [owner walk, Dec 12, 2026].
- Deployed smoke on `https://augmentrart.com`, Dec 12, 2026: 14 passed, 28 skipped by design, 2 failed (44 total). Both failures were phone and desktop variants of `tests/e2e/public.spec.ts:16`, “a signed-out visitor can explore the universe, piece, and artist”: line 26 expected 6 `.piece-card` elements and found 7. The seventh is the owner's `1st Three.js piece`, published in the deployed walk and left published by the owner's ruling. This is the test's fixed seed-count mismatch, not an app defect. Recorded finding, not fixed here: `tests/e2e/public.spec.ts` hardcodes the seed piece count, so the smoke fails when a real piece is published; a later issue will make this expectation independent of the live count. The 28 designed skips were signed-in flows restricted to a local app and signed-in auth flows skipped when `E2E_BASE_URL` is set. The first sandboxed run could not launch Chromium; the rerun outside the sandbox produced these counts. CONFIRMED [smoke run and owner ruling, Dec 12, 2026].
- S4-11 live proof, Dec 14, 2026: `npm run db:setup` in the synced Replit workspace succeeded; production publish succeeded with the approved additive migration described above. Signed-out smoke on `https://augmentrart.com` reported 4 passed and 2 failed. Both failures are the brittle fixed-count assertion in `tests/e2e/public.spec.ts:26` (expected 6 `.piece-card`, received 7); this is a test fault caused by the extra live piece, not an app failure. CONFIRMED [S4-11 deploy record].
- Picture App Storage walk: uploaded a valid 64×64 PNG, added it to a blank piece, and confirmed its `/files/<id>` response was 404 signed out while unpublished. After publishing, the signed-out piece showed the picture inside the sandboxed frame at 375 px and 1280 px; both screenshots were visually checked. Unpublishing restored the 404; the piece was republished. The first walk did not retain picture response headers, sizes or timings, so those network facts are unavailable. CONFIRMED [S4-11 deployed walk].
- Model App Storage walk: uploaded a 1,404-byte GLB cube, added it to a blank piece, and confirmed its `/files/<id>` response was 404 signed out while unpublished. After publishing, the signed-out piece showed a visibly rendered cube in the sandboxed frame at 375 px and 1280 px; in both, `<model-viewer>` reported `loaded=true`, `modelIsVisible=true`, and `auto-rotate`. Both screenshots were visually checked. A first script lookup at the top level timed out because the element is inside the iframe; the corrected lookup used the frame locator and passed. Unpublishing restored the 404, then the piece was republished before cleanup. CONFIRMED [S4-11 model walk].
- Model network record: each of the two viewport visits fetched `/files/<id>` with status 200, `Cache-Control: no-cache`, `Content-Length: 1404`, 1,404 received bytes; measured response times were 201 ms and 273 ms. Each visit fetched `/vendor/model-viewer.min.js` with status 200, `Cache-Control: private, max-age=0`, `Content-Length: 1072040`, 1,072,040 received bytes; measured response times were 435 ms and 405 ms. No gstatic, Draco, KTX2 or meshopt decoder request occurred for this plain cube. CONFIRMED [S4-11 model network capture].
- Cleanup check: before the corrected model run, the test account had 0 live uploads and 1 existing piece. The model test piece and file each returned 204 on deletion. Afterward, the account still had 0 live uploads and the same 1 piece; the walk piece was absent. The earlier failed-run handlers attempted cleanup; the empty uploads list and unchanged piece count confirm no walk artifacts remained live. CONFIRMED [S4-11 cleanup check].

Secrets stay in `.env` locally or in Replit secrets, never in code or a commit. CONFIRMED [rules]. `.env.example` lists names only.

S5-09.1 owner-confirmed that `MISTRAL_API_KEY` is set as a Replit secret, the Mistral spend limit still stands, and `AI_STUB` is unset; no value or spend-limit amount is recorded. The live public HTML and its three referenced JavaScript/CSS assets were checked against the configured key without printing it: neither the `MISTRAL_API_KEY` name nor its value was present. CONFIRMED [owner confirmation and served-file scan, Dec 16, 2026].

## File tree

This is the whole slice 1 tree. Build output and installed packages are not listed.

```
.env.example                      names of environment settings, no values
.gitattributes                    base
.gitignore                        base, Node template, kept
.replit                           run and deploy settings
AGENTS.md                         working rules
CLAUDE.md                         guidance for Claude Code
LICENSE                           base
README.md                         base
index.html                        interface entry page
package.json
package-lock.json
tsconfig.json
vite.config.ts
docs/ARCHITECTURE.md
docs/DESIGN.md
docs/ISSUES.md
prototypes/universe-proof.html    optional static proof, not built: no prototypes folder exists at the pinned main
src/core/piece.ts                 types and the publish rule
src/core/pieceDocument.ts         builds the one page from piece code
src/server/index.ts               starts the server
src/server/app.ts                 assembles the app, serves the built interface
src/server/routes.ts              the four read routes
src/server/db/migrate.ts          applies ordered SQL migrations
src/server/db/migrations/0001_slice1_schema.sql  the three tables (moved from schema.sql)
src/server/db/store.ts            all database reads and writes
src/server/db/setup.ts            runs migrations, then applies missing seeds
src/server/db/seedData.ts         seed artists and pieces
src/web/main.tsx
src/web/App.tsx                   page addresses
src/web/api.ts                    calls to /api
src/web/styles.css
src/web/universeLayout.ts         colour and position of planets, plain functions
src/web/screens/GalleryHome.tsx
src/web/screens/PiecePage.tsx
src/web/screens/ArtistPage.tsx
src/web/components/GridView.tsx
src/web/components/UniverseView.tsx
src/web/components/PieceFrame.tsx
tests/pieceDocument.test.ts
tests/store.test.ts
tests/routes.test.ts
tests/universeLayout.test.ts
```

`universeLayout.ts` sits in the interface layer because where a planet sits on screen is a screen concern, not a rule about pieces. ASSUMPTION.

---

# Slice 2 amendments (identity and accounts)

Planned Dec 6, 2026, and since built and deployed; the text below is the plan as written. Each issue's record is in `docs/ISSUES.md`.

Sources added for these sections:

- [study]: the approved feasibility study `augmentrart-slices2-6-feasibility-study-2026-12-06.md` with its Dec 6 addendum, as recorded in the owner's slice 2 planning brief.
- [rulings]: the owner rulings of Dec 6, 2026 in that brief (Clerk, allocation map, guardrails, owner step for keys).
- [slice1]: the slice 1 files on `main` at `467ef40`, read for this plan.

## Slice 2 scope

Slice 2 adds identity and accounts: sign-up and sign-in, an artist record linked to a Clerk user, and an account panel to edit that artist's name, slug and bio. It adds no publishing, no workspace, no upload and no AI. Public routes and the universe home do not change for a signed-out visitor, except one small "Sign in" link (see `docs/DESIGN.md`). CONFIRMED [rulings].

Later slices, scope lines only: 3 workspace, publishing, admin panel and library starter templates (Three.js, A-Frame, SVG, p5.js, c2.js, all five proven in the piece frame on Dec 6, 2026, branch `proof/library-pieces`); 4 uploads and the file-serving route; 5 simple AI creation; 6 blogging, feed and reactions. CONFIRMED [rulings].

## Numbered migrations

Slice 1 applies one `schema.sql` on every start. That cannot add a column to a live table in a tracked way. Slice 2 replaces it with ordered migration files. CONFIRMED [slice1] for the current setup; the design below is ASSUMPTION.

- Files live in `src/server/db/migrations/` and are named `NNNN_name.sql` (four digits, then a short name). Order is the number. The folder is shared by all features, so order is global. ASSUMPTION.
- `src/server/db/migrate.ts` creates `schema_migrations (version text primary key, applied_at timestamptz default now())`, takes the same advisory lock key `setup.ts` uses for seeding, and applies each file not yet recorded, each in its own transaction, recording it in that transaction. A failing file rolls back and stops the run. CONFIRMED [`src/server/db/migrate.ts`].
- `0001_slice1_schema.sql` is the current `schema.sql` moved without change. Every statement in it is already safe to run twice (CONFIRMED [slice1]: `IF NOT EXISTS`, and the foreign key is guarded), so on the live database it runs once more, changes nothing, and gets recorded. The live data shape does not change. LIKELY; the issue proves it by running the runner on a database made by the old `schema.sql` and comparing table and column lists.
- An applied migration is never edited. Any change is a new file. There are no down files; the plan for a bad migration is a new forward migration. ASSUMPTION.
- `setup.ts` calls the runner, then seeds exactly as in slice 1 (insert missing, never update or delete).
- How setup and deploy run it: `npm run db:setup` stays the one command. `.replit` already runs `npm run db:setup && npm start` in the workspace and in the deployment run command (CONFIRMED [slice1], section "Run and deploy on Replit"), so migrations run on every start with no `.replit` change. Replit copies development data to the first production database (CONFIRMED [Replit Publish settings], as recorded above); because the runner skips recorded files and the first file is repeat-safe, that copy needs no special step. LIKELY.
- Database tests keep running only against a disposable development database. CONFIRMED [rules].

## Boundary test

One file, `tests/boundaries.test.ts`, sits in the `tests/*.test.ts` glob (CONFIRMED [slice1], `package.json`), so `npm test` fails when an import breaks the rules. The harm it stops: a layer or feature quietly reaching into another, which no type check catches. ASSUMPTION that this one test is enough.

It reads every `.ts` and `.tsx` file under `src/`, extracts import, `export ... from` and dynamic `import()` strings with a plain pattern (not a parser), and fails with the file and the offending import when any of these hold:

| Rule | Fails when |
|---|---|
| Core stays plain | a file in `src/core/` imports from `src/web/`, `src/server/`, or the packages `react`, `react-dom`, `react-router`, `express`, `pg`, or any `@clerk/*` |
| Interface stays screens | a file in `src/web/` imports from `src/server/`, or the packages `express`, `pg`, `@clerk/express` |
| Server stays server | a file in `src/server/` imports from `src/web/` or from `react*` |
| One data access place | a file outside `src/server/db/` imports `pg` |
| Features do not reach sideways | a file in a feature folder imports from a different feature folder; share code through `src/core/` |
| Features are mounted only at the roots | any file other than `src/server/app.ts`, `src/server/index.ts`, `src/web/main.tsx`, `src/web/App.tsx` imports from a feature folder |

The file also runs the scan on small bad samples held inside the test, so a broken scanner fails instead of passing quietly. If slice 1 already breaks a rule, the issue stops and reports; it does not move slice 1 files. ASSUMPTION. Limits: a pattern scan misses an import built from a string at run time. Accepted.

## Feature module rule

From slice 2, new work is a feature module. Slice 1 code is not moved or refactored. CONFIRMED [rulings].

```
src/server/features/<name>/    the feature's route file(s)
src/web/features/<name>/       the feature's screens, components and its calls to /api
src/core/<rule>.ts             the feature's plain rules, if any (no feature folder in core)
src/server/db/migrations/      the feature's tables, as numbered files named for the feature
src/server/db/<name>Store.ts   the feature's SQL
```

- A feature owns its tables through migrations and its routes in its own file. The server and the interface mount it from one line in the composition roots listed above.
- SQL stays in `src/server/db/`, so "all SQL that reads or writes app data lives under `src/server/db/`" (CONFIRMED [slice1], Issue 4) still holds. The owner may prefer the store inside the feature folder; that would change the boundary test rule above. ASSUMPTION.
- Features never import each other. Identity is the first module. The rule is also stated in `AGENTS.md` and `CLAUDE.md`, and enforced by the boundary test.

## Clerk design

Auth is Clerk, from the owner's own Clerk account (external Clerk), as a separate Clerk application on the free tier. No Replit managed Clerk tenant. CONFIRMED [rulings], [study].

### What lives where

- Clerk holds users and sessions. Our Postgres holds app data only, plus a link from the artist to the Clerk user. No webhook sync in slice 2. CONFIRMED [rulings].
- New column `artists.clerk_user_id text unique, null allowed`, added by migration `0002_identity_clerk_link.sql`. Seed artists keep it empty. Existing artist routes and pages do not read it and never return it. ASSUMPTION.
- The artist record is created lazily on the first authenticated request that needs it, not at sign-up. CONFIRMED [rulings].

### Packages

| Package | Where | Grade |
|---|---|---|
| `@clerk/react` `^6.20.1` (Clerk Core 3; the slice 2 plan named `@clerk/clerk-react`, corrected Dec 11, 2026) | web app | CONFIRMED [`package.json` at `0a23650`, owner ruling Dec 6-7, 2026] |
| `@clerk/express` `^2.1.105` | server | CONFIRMED [`package.json` at `0a23650`, owner ruling Dec 6-7, 2026] |
| `@clerk/testing` `^2.3.15` | dev only, for Playwright sign-in | CONFIRMED [`package.json`, `tests/e2e/auth.setup.ts`] |

### Session check on the server

- `clerkMiddleware` from `@clerk/express` is mounted only on `/api/me`, by a pattern in `app.ts` (`/^\/api\/me(?:\/|$)/`), and only when the server holds both keys; it is given the publishable key explicitly. A small reader (`getAuth(...).userId`) reads the signed-in user id from the request. With no user, the route answers 401 `{ "error": "unauthorized" }` as JSON, with no redirect. CONFIRMED [`src/server/app.ts`, `src/server/index.ts`, `src/server/features/identity/routes.ts`].
- Public routes stay public and need no key: `GET /api/pieces`, `GET /api/pieces/:slug`, `GET /api/pieces/:slug/render`, `GET /api/artists/:slug`, and the interface pages. CONFIRMED [rulings] ("the public routes staying public").
- If the keys are missing, the server still starts and serves every public route. The identity routes answer 503 `{ "error": "auth_not_configured" }`. The harm it stops: a deploy with missing secrets taking the whole gallery down. ASSUMPTION.
- The web app sends the Clerk session token in an `Authorization: Bearer` header on identity calls (token from `getToken()`), rather than relying on a cookie alone. This keeps the "token the server checks, not one browser" rule for a later web view. LIKELY that `@clerk/express` accepts the header as it does the cookie; Issue 16 proves it with a header-only call.
- `createApp` receives an auth reader and a Clerk-profile reader as inputs, as it already receives a store (CONFIRMED [slice1], Issue 5). `npm test` therefore never calls Clerk. Real Clerk is exercised only by the Playwright run. ASSUMPTION.

### Identity routes

| Route | Auth | Returns |
|---|---|---|
| `GET /api/me` | required | `{ artist: { slug, name, bio } }`, creating the artist first if none is linked |
| `PATCH /api/me` | required | the same shape after saving `{ name, slug, bio }` |

Both routes send only these three fields, never the Clerk user id. ASSUMPTION.

### Lazy artist creation

1. Look up the artist by `clerk_user_id`. If found, return it.
2. Otherwise read the user's display name from Clerk (full name, else username, else "New artist"). LIKELY that the Clerk backend client in `@clerk/express` can read this.
3. Make a slug from that name (lowercase, letters and digits, hyphens). If taken or invalid, add `-2`, `-3` and so on until free, up to 1,000 tries, then answer 409 `slug_taken`. The loop lives in the routes file (`getOrCreate`), not in the store. CONFIRMED [`src/server/features/identity/routes.ts`].
4. Insert with `ON CONFLICT (clerk_user_id) DO NOTHING`, then select again, so two first requests at once make one artist. ASSUMPTION.
5. The Clerk name is only the starting value. Once the artist exists, the stored name is the name; Clerk is not read again and a later change in Clerk does not overwrite it. ASSUMPTION (the "editable override" ruling).

### Profile rules and errors

The rules sit in `src/core/artistProfile.ts` as plain functions (core holds what an artist is, CONFIRMED [rules]):

- name: trimmed, 1 to 80 characters. bio: up to 500 characters, may be empty. slug: 3 to 40 characters, lowercase letters, digits and hyphens, no hyphen at either end, not on a short reserved list (for example `me`, `new`, `admin`). ASSUMPTION for every limit.
- Invalid input answers 400 `{ "error": "invalid", "field": "name" | "slug" | "bio" }`. A slug already used by another artist answers 409 `{ "error": "slug_taken" }`. ASSUMPTION.
- Changing the slug changes the artist page address. The old address answers not found; no redirect in slice 2. ASSUMPTION.

## Keys and where they live

Three names, values never travel in chat, in documents or in git. CONFIRMED [rulings], [rules].

| Name | Used by | Held in |
|---|---|---|
| `VITE_CLERK_PUBLISHABLE_KEY` | the web build (Vite exposes `VITE_` names to the browser) and, read by name, the server | `.env` locally; Replit secrets when deployed |
| `CLERK_SECRET_KEY` | the server only | `.env` locally; Replit secrets when deployed |
| `ADMIN_CLERK_USER_ID` | the server's admin identity check | `.env` locally; Replit secrets when deployed |

- `.env.example` lists the three names with no values. The server passes the publishable key to the middleware explicitly, so Clerk middleware needs no additional key name. `ADMIN_CLERK_USER_ID` was added Dec 12, 2026. CONFIRMED [repo, deploy record].
- A Vite build embeds `VITE_` values when it runs. The deployment build command (`npm ci && npm run build`, CONFIRMED [slice1]) must therefore see the publishable key at build time. The Replit deployment build sees the publishable key. CONFIRMED [Issue 20 record, `docs/ISSUES.md`]. The publishable key is designed to be public in the browser; the secret key never reaches the web build. LIKELY.
- No issue may require a key value to be written anywhere other than `.env` or Replit secrets. The owner creates the Clerk application and holds the keys. CONFIRMED [rulings].
- Production instances in Clerk need a domain the owner controls, so the Replit address may have to run on the development instance keys until augmentrart.com is attached. LIKELY, not verified; Issue 20 checks it and the owner rules on the outcome.

## Playwright

Playwright enters in slice 2 as its own command, apart from `npm test`, and covers the auth flows from the start. CONFIRMED [rulings], [study].

- `@playwright/test` as a dev dependency, `playwright.config.ts`, specs in `tests/e2e/`. Specs end in `.spec.ts` and sit in a subfolder, so the `tests/*.test.ts` glob never picks them up. New script `test:e2e` (`playwright test`). ASSUMPTION.
- Two viewport projects, Chromium only: phone (375 wide, the iPhone 13 preset on Chromium) and desktop (1280 wide), plus, only when the three Clerk names are set and `E2E_BASE_URL` is not, two sign-in setup projects (`auth-setup-phone`, `auth-setup-desktop`) that the viewport projects depend on; one worker. CONFIRMED [`playwright.config.ts`]. Browsers install with `npx playwright install chromium`, a documented setup step, not part of `npm ci`.
- Local run: the config's `webServer` starts the built app (`npm run build && npm run db:setup && npm start`), reusing a server already running. Needs a disposable `DATABASE_URL` and, for the auth specs, the two Clerk keys in `.env`. ASSUMPTION.
- Smoke against the deployed address: setting `E2E_BASE_URL` (for example the Replit address) skips the local `webServer` and runs the specs against that address. Against a deployed address only the signed-out specs run: the universe home, a piece page and the sign-in screen rendering. No signed-in run against deployed data. ASSUMPTION.
- Signed-in specs use `@clerk/testing` to sign in a test user that already exists in the development Clerk instance, by email through the secret key, with no password in any file. One more name goes in `.env.example`: `E2E_CLERK_USER_EMAIL`. The owner creates that test user. The method in use is `clerkSetup` then `clerk.signIn` by email address. CONFIRMED [`tests/e2e/auth.setup.ts`].
- `npm test` and `npm run check` stay the project checks and do not need a browser. `npm run test:e2e` is added to the checks an issue runs only when its pass test says so. ASSUMPTION.

## Data model delta, slice 2

| Table | Change | Migration |
|---|---|---|
| `artists` | add `clerk_user_id text`, null allowed, unique | `0002_identity_clerk_link.sql` |
| `schema_migrations` | new, runner-owned | created by `migrate.ts` |

No other table changes. `piece_versions`, `pieces` and the publish rule are untouched. CONFIRMED by scope.

## Scripts, slice 2

Added to the slice 1 list: `test:e2e`. `db:setup` now runs the migrations, then seeds. ASSUMPTION.

## Slice 2 file tree

New or changed relative to the slice 1 tree. Paths marked (moved) keep their content.

```
playwright.config.ts
.env.example                                         + E2E_BASE_URL, the Clerk key names and E2E_CLERK_USER_EMAIL, names only
src/core/artistProfile.ts                            profile rules
src/server/db/migrate.ts                             migration runner
src/server/db/migrations/0001_slice1_schema.sql      (moved from src/server/db/schema.sql)
src/server/db/migrations/0002_identity_clerk_link.sql
src/server/db/identityStore.ts                       identity SQL
src/server/db/setup.ts                               changed: runs migrations, then seeds
src/server/features/identity/routes.ts               GET and PATCH /api/me
src/web/features/identity/AuthControls.tsx           the corner link or account menu
src/web/features/identity/SignInPage.tsx
src/web/features/identity/SignUpPage.tsx
src/web/features/identity/AccountPage.tsx            artist profile form
src/web/features/identity/SecurityPage.tsx           Clerk's own profile component
src/web/features/identity/identityApi.ts             /api/me calls with the token
tests/boundaries.test.ts
tests/migrate.test.ts
tests/artistProfile.test.ts
tests/identityRoutes.test.ts
tests/identityStore.test.ts
tests/e2e/public.spec.ts
tests/e2e/auth.setup.ts
tests/e2e/auth.spec.ts
```

---

# Slice 3 amendments (workspace, publishing, admin panel, library templates)

Planned Dec 11, 2026, and since built and deployed (Dec 12, 2026); the text below is the plan as written. Each issue's record is in `docs/ISSUES.md`. Slice 3 is not the full application: uploads are slice 4, AI creation is slice 5, blogging, feed and reactions are slice 6.

Sources added for these sections:

- [study]: the approved feasibility study `augmentrart-slices2-6-feasibility-study-2026-12-06.md` with its Dec 6 addendum (held by Muse; not re-read here, used as stated in the slice 3 brief).
- [rulings3]: the owner rulings of Dec 6-11, 2026 in the slice 3 planning brief, and the owner's rulings on this plan's assumptions of Dec 11, 2026.
- [graph]: the owner's five graph rulings of Dec 11, 2026. The schema draft `augmentrart-graph-schema-2026-12-10.md` is held by Muse and was not re-read; where it differs from the built schema, the built schema wins. CONFIRMED [rulings3].
- [main]: `main` at `0a23650` (slices 1 and 2 complete, this plan, and Issue 23 merged), read for the "Built state at the pinned main" section and the corrections marked CONFIRMED [file] in this document.
- [slice2]: `main` at `a94951a`, read for this plan: slices 1 and 2 complete, live at `https://augmentrart-app.replit.app` on Clerk development-instance keys (see "Run and deploy on Replit").
- [proof]: branch `proof/library-pieces` at `1fc4edb4`: Three.js, A-Frame, SVG, p5.js and c2.js all pass in the sandboxed piece frame, exact versions pinned (Dec 6, 2026). CONFIRMED [rulings3]. The branch was not read for this plan.

## Slice 3 scope

Adds: a signed-in workspace; a piece editor with manual code editing and versions; publish, unpublish and archive; a sole-admin panel; five library starter templates; an opt-in public artist directory; an opt-in public profile photo; a fixed-list profile accent. Adds no upload, no AI, no fork feature, no event log and no edges table. Public routes and the universe home change for a signed-out visitor only by the new "Artists" link in the corner (see `docs/DESIGN.md`). CONFIRMED [rulings3].

Later slices, scope lines only: 4 uploads and the file-serving route; 5 simple AI creation; 6 blogging, feed, reactions, the event log and, when forks or reactions need fast reads, a derived edges table. CONFIRMED [rulings3]. augmentrart.com is connected to the deployment and is the canonical public address (Dec 12, 2026); the Replit address serves the same deployment. CONFIRMED [deploy record].

## Standing rule: proof for hosted sign-in

A local sign-in through `@clerk/testing` proves the test path only, never Clerk's hosted form. A deployed walk on the live site is the proof for hosted auth. Every slice 3 issue that touches sign-in or identity (issues 26, 31, 33, 35 and 38) names its deployed-walk step; the walks are carried out in issue 40 and recorded per issue. CONFIRMED [rulings3] (lesson of slice 2).

## The graph, versions and deletion

The app is a graph in shape: Artist, Piece, Version, Library. Links are stored as plain data in the core tables. CONFIRMED [graph].

| Link | Stored as | Grade |
|---|---|---|
| Piece to Artist | `pieces.artist_id` (slice 1) | CONFIRMED [slice2] |
| Version to Piece | `piece_versions.piece_id` (slice 1) | CONFIRMED [slice2] |
| Piece to current Version | `pieces.current_version_id` (slice 1) | CONFIRMED [slice2] |
| Version to parent Version | `piece_versions.parent_version_id`, new in `0004` | CONFIRMED [graph] (the one new schema fact) |
| Piece to Library | `pieces.library`, new in `0007`, text id of the starter template used, null for blank pieces, seeds and later uploads | ASSUMPTION (see below) |

Stable ids stay as built (serial ids plus unique slugs). CONFIRMED [graph].

**Versions are Git-like.** CONFIRMED [graph].

- Version content is never edited in place. A save of the latest version, or of a prior one, writes a new `piece_versions` row whose `parent_version_id` is the version it was based on. Edits, restores and (later) forks therefore form one history graph, not a chain.
- A restore ("Restore this version") writes a new row that copies the old row's three code fields; its parent is the version that was current when the restore was made.
- Undo is not a new row: it moves `pieces.current_version_id` to the nearest not-deleted ancestor. The version moved away from stays in the history list and can be restored. ASSUMPTION; the owner ruled it stands (Dec 11, 2026). Reason: ruling 5 makes undo free through the pointer, ruling 9 makes a reversion a new version; one control each keeps both true.
- `version_number` only rises and is never reused, deleted versions included. The save takes a row lock on the piece so two saves at once cannot take the same number. ASSUMPTION.
- Deleting a version is allowed and is soft (`piece_versions.deleted_at`). The current version cannot be deleted (409). Children of a deleted version keep their own content and parent link; history reads skip a deleted parent and show its nearest live ancestor. ASSUMPTION.

**Deletion model, slice 3 terms.** Soft delete first: the node leaves every public view at once. No hard delete of live data in slice 3, in the workspace, the account panel or the admin panel. CONFIRMED [graph].

- `pieces.deleted_at` and `artists.deleted_at` (migration `0003`), null while live. A deleted row keeps its id and slug (slugs stay reserved), so links and later graph reads stay valid.
- Public reads (list, piece, render, artist, and later the directory) add `deleted_at IS NULL` for the piece and for its artist. Deleting an artist therefore hides every piece of theirs at once by the join; no piece row is changed; a restore brings them all back. CONFIRMED for the built reads [`src/server/db/store.ts`: `PUBLIC_PIECE`, the list's count query and the artist query]; the directory read is planned (issue 34).
- Account deletion: `DELETE /api/me` sets the artist's `deleted_at`. The Clerk user is untouched (removing the sign-in itself is Clerk's own profile screen). A later `/api/me` answers `410 account_deleted`; lazy creation never makes a second artist for the same Clerk user, because the deleted row still holds the `clerk_user_id`. The admin can restore. ASSUMPTION; owner ruled it stands.
- Full piece deletion: the workspace "Delete" and the admin action both set the piece's `deleted_at`. Only the admin can restore. ASSUMPTION.
- **Forks (not built in slice 3).** The shape is reserved so deletion stays compatible: a fork would copy the source's current content into its own version 1 and keep a nullable link to the source piece; "source deleted" is then derived from the source's `deleted_at`, the fork keeps its own content, and the fork page shows an honest "The original was deleted." line. No column is added now. CONFIRMED [graph] for the behaviour; the owner ruled that no fork feature is built in slice 3.
- **No edges table.** Graph reads (fork tree, more from this artist, similar pieces) are queries over `pieces`, `piece_versions` and `artists`: "more from this artist" is the existing artist page; a fork tree is a recursive query on the parent and source links; "similar pieces" is a query on `pieces.library`. An edges table is derived data, rebuildable at any time; it is added when forks need fast reads or reactions arrive (slice 6). CONFIRMED [graph].
- **No event log in slice 3.** Slice 3 makes no choice that would block one: versions are append-only, deletes are flags with `deleted_at` times, and every write goes through one named store function, so a slice 6 log has one place to hook. CONFIRMED [graph] for the ruling; the hook-point claim is LIKELY.
- **Storage.** Piece content stays inline in `piece_versions` (`html_code`, `css_code`, `generated_code`). The draft schema's `content_hash`, `storage_key` and separate versions table shape do not govern. CONFIRMED [graph].

The `pieces.library` link is a choice made in this plan, not in the rulings. The harm it stops: a piece made from a library template could not later be linked to its Library node except by scanning its code. It costs one nullable column, set once at creation. ASSUMPTION; the owner can drop it by removing one line from issue 36.

## Data model delta, slice 3

| Table | Change | Migration | Issue | State |
|---|---|---|---|---|
| `pieces` | add `deleted_at timestamptz null` | `0003_soft_delete.sql` | 23 | Built |
| `artists` | add `deleted_at timestamptz null` | `0003_soft_delete.sql` | 23 | Built |
| `piece_versions` | add `parent_version_id integer null references piece_versions(id)`, `deleted_at timestamptz null` | `0004_version_graph.sql` | 27 | Built |
| `artists` | add `directory_listed boolean not null default false` | `0005_directory_consent.sql` | 33 | Built |
| `artists` | add `photo_url text null`, `photo_public boolean not null default false` | `0006_artist_photo.sql` | 35 | Built |
| `pieces` | add `library text null` | `0007_piece_library.sql` | 36 | Built |
| `artists` | add `accent text null` | `0008_artist_accent.sql` | 38 | Built |

All additions are nullable or defaulted, so no migration rewrites a row and the six public seed pieces are unchanged. Existing seed versions have a null parent and are roots. Migrations follow the slice 2 rules: forward-only, never edited once applied, one numbered file per change. CONFIRMED [slice2]. If an issue merges in a different order than listed, the file number follows merge order and the document is updated by that issue's own change; numbers in this document are labels.

## Visibility: the states a piece can be in

A piece has a status (`draft`, `active`, `archived`) and may be soft-deleted. Core holds one rule (`src/core/piece.ts`, changed in issue 23, CONFIRMED built): public means status `active`, a current version, the piece not deleted, and its artist not deleted. CONFIRMED [rulings3] (publish is a status change); the deleted terms follow [graph].

| State | Who can see it | Where |
|---|---|---|
| `draft` | its artist only | workspace "Drafts"; editor; publish page |
| `active` ("Published") | everyone, signed in or not | universe, grid, artist page, piece page, render address |
| `archived` | its artist only | workspace "Archived"; editor and publish page |
| deleted piece, or any piece of a deleted artist | the admin panel only | `/admin`; not the workspace, not any public view |

Status moves, in `src/core/publishRules.ts` (issue 29): draft to active (publish), active to draft (unpublish), draft or active to archived, archived to draft. Anything else answers 409 `not_allowed`. A publish needs a current version. Drafts and archived pieces answer 404 on every public route, as in slice 1. ASSUMPTION for the move list.

Publishing sets `updated_at`, so a newly published piece appears first in the universe, as slice 1 orders it. CONFIRMED [slice2] for the ordering. The published code is always the piece's current version, so saving a new version of a published piece changes the live piece at once, and Undo is the quick way back. ASSUMPTION; the owner ruled it stands. (The alternative, a separate published pointer, is not built.)

## Wiring that every signed-in feature shares

CONFIRMED [slice2] unless marked: `createApp(store, identity?)` mounts `clerkMiddleware` on `/api/me` only, and `index.ts` builds the readers (`getAuth` for the user id, Clerk for the profile).

- Each slice 3 feature mounts one router in `src/server/app.ts` and its prefix is added to the one pattern that guards `clerkMiddleware` (today the regular expression for `/api/me` alone, CONFIRMED [`src/server/app.ts`]), so the middleware runs on `/api/me`, `/api/workspace`, `/api/editor`, `/api/publishing` and `/api/admin` and on no public route. The server still starts with no keys; every signed-in route then answers 503 `{ "error": "auth_not_configured" }`. ASSUMPTION.
- `src/server/requireArtist.ts` (issue 24) is the shared guard for workspace, editor and publishing: no session 401 `{ "error": "unauthorized" }`; no keys 503; no artist yet 404 `{ "error": "no_artist" }`; deleted artist 410 `{ "error": "account_deleted" }`; otherwise the artist id. It uses `src/server/db/ownerLookup.ts`, one query by Clerk user id. Both sit outside the feature folders, so the boundary test's feature rules are untouched. ASSUMPTION.
- A piece that does not exist, belongs to someone else, or is deleted answers 404 `{ "error": "not_found" }` on every signed-in piece route, so no route reveals what exists. ASSUMPTION.
- The global JSON body limit in `app.ts` rises from Express's 100 kB default to 1 MB (issue 27), because a save sends three code fields. Each field is capped at 100,000 characters; over the cap answers 400 `{ "error": "invalid", "field": ... }`, and an over-limit body answers 413 `{ "error": "too_large" }`. The harm the cap stops: unbounded rows and an unrenderable piece. ASSUMPTION for both numbers.
- Web features call `getToken()` from `@clerk/react` and send `Authorization: Bearer`, as `identityApi.ts` does; each web feature has its own small api file, because features never import each other. CONFIRMED [slice2] for the pattern.

## Workspace

A signed-in artist's home for their own pieces. Feature `workspace` (issues 24, 25). CONFIRMED [rulings3] for the scope; the shape is ASSUMPTION.

- Screen `/workspace`: own pieces that are not deleted, in three plain groups (Drafts, Published, Archived), each row showing title, state in plain words and last change, with "Open" (the editor), "Publish…" or "Unpublish…" (links to the publishing page) and "Delete". "New piece" opens a small picker: Blank or one of the five templates (issue 36 adds the templates; before that "New piece" makes a blank piece). Delete asks once ("Delete this piece? You can ask the admin to bring it back.") and soft-deletes.
- A new piece is a `draft` with version 1 (empty code, or the template's code), made in one transaction with the pointer set. Its slug is made from the title (default "Untitled piece"), with a number added until free; the slug never changes afterwards, so shared links stay valid. ASSUMPTION.
- Signed-out visitors: nothing changes. `/workspace` while signed out goes to `/sign-in`. A signed-in person with no artist yet sees "Set up your artist page first" with a link to `/account` (sign-in already lands there), so the workspace never needs the identity feature's code. ASSUMPTION.
- Not in slice 3: AI creation (slice 5), uploads (slice 4), duplicate or fork, search, folders.

## Editor and visual/code parity

Feature `editor` (issues 27, 28). Address `/workspace/piece/:slug`. CONFIRMED [rulings3] for the Augment Humankind pattern and for parity being necessary; the rest is ASSUMPTION unless marked.

**What it is.** The piece large in the centre in a sandboxed frame; above or beside it the title; a code view with HTML, CSS and JS tabs; plain controls: Save, Undo, a list "Earlier versions" with Restore and Remove, and a "Publish…" link. One plain prompt box and one plain target picker stand where the pattern puts them. The picker lists exactly the eight targets (background, visual-object, audio, overlay, settings, html, css, js). Choosing html, css or js moves to that code tab, which is the manual edit path in slice 3. The other five targets and the prompt box are shown disabled with one plain line, "AI editing arrives in a later release." The AI edit itself is slice 5. The owner ruled the disabled controls stand.

**Parity rule (binding).** The editor holds one state `{ htmlCode, cssCode, generatedCode }`. It is the only source. The code fields read and write it; the preview is always `buildPieceDocument` of that state, set as `srcDoc` on a frame with `sandbox="allow-scripts"` only (the same function the public piece page and render route use, CONFIRMED [slice2]); Save writes exactly that state as the next version. There is no second model, no scene document, and nothing a visual control could change that is not also text in one of the three fields. In slice 3 there is no direct-manipulation visual editing, so "visual to code" is satisfied by construction and "code to visual" by the live preview. A slice 5 AI edit and any later visual control must write through the same state as code text, and a slice 5 issue must prove it. Proof now: a unit test that the preview document equals `buildPieceDocument` of the saved version, and a Playwright spec that types code, sees the preview change, saves, reloads and sees the same page.

**Save, undo, restore.**

- Save sends the version it was based on (`baseVersionId`). If that is not the piece's current version the answer is 409 `{ "error": "stale" }` and the screen offers "Load the latest". The harm it stops: a second window silently moving the pointer. A save with no change from the current version is refused in the screen without a request.
- The preview refreshes a moment after typing stops, not on every key. A piece that raises a script error shows "This piece could not run." over the frame with "Undo" (the way back to the last good version, which the slice 1 ruling put in the editor slice) and "Try again"; the code fields stay editable.
- Title is edited in the editor and saved with `PATCH`; it does not make a version. Description is set only when publishing (see below). Neither is part of the version.
- Editing never touches a version row. Restore and Remove follow "The graph, versions and deletion" above.

**What it does not do yet.** No AI edit, no upload, no libraries picker beyond the templates, no diff view, no side-by-side compare, no collaboration, no autosave. The editor never runs piece code outside the sandboxed frame.

## Publishing

Feature `publishing` (issues 29, 30). Its own page, `/workspace/piece/:slug/publish`, reached by link from the editor and the workspace rows, because features never import each other. CONFIRMED [rulings3] for the description rule; the page shape is ASSUMPTION.

- Publish is a status change; undo is free through the pointer and through unpublish. CONFIRMED [rulings3].
- **Description at publish.** The page asks, in the artist's own words, for a description. It is never required and never silent: a textarea prefilled with the piece's current description, a "Publish with this description" button and a visible "Publish without a description" button. The description is also editable there for a piece already published ("Save description"). Description limit 0 to 1,000 characters, ASSUMPTION; empty is allowed.
- **What a published piece shows.** In the universe as a planet, in the grid as a card, on the artist page as a card, and on its piece page, exactly as seeds do today (CONFIRMED [slice2]), with the title and the description it was published with. An empty description shows nothing extra.
- The page shows the current state, the allowed moves as plain buttons ("Publish", "Unpublish", "Put away" for archive, "Move to drafts"), and a link to the public address once published.

## Admin panel

Feature `admin` (issues 31, 32). The owner is the sole admin in slice 3. CONFIRMED [rulings3] for scope; the identification is ASSUMPTION and the owner ruled it stands.

- **Who can reach it.** One Clerk user id, held in the name `ADMIN_CLERK_USER_ID` (`.env` locally, a Replit secret when deployed; value in no document or commit). The server compares the session's user id to it. Name unset: every admin route answers 503 `{ "error": "admin_not_configured" }`. Another signed-in user: 403 `{ "error": "forbidden" }`. No session: 401. The screen at `/admin` shows "We could not find that." to anyone who is not the admin, and has no link anywhere; the owner opens it by address.
- **What it lists.** All artists (name, address, deleted or not, directory yes or no, number of pieces) and all pieces (title, address, artist, status, deleted or not), newest change first, each list capped at 500 rows (ASSUMPTION; paging comes when a number needs it).
- **What it can change.** Soft-delete and restore a piece; soft-delete and restore an artist. Nothing else. A deleted piece or artist leaves every public view and the owner's workspace at once, and an artist cannot undo an admin delete by republishing, because publish is refused on a deleted piece (404).
- **What it must never do to live data.** Hard-delete any row; edit a piece's code, a version or a bio; return a Clerk user id or email in any answer; run or preview piece code; change a piece's status; change anyone's consent. It never shows the Clerk user id of any artist.
- No event log in slice 3: the two writes are single named store functions in `src/server/db/adminStore.ts`, the one place a slice 6 log would attach. Each admin write answers the changed row, so the screen shows the new state without a second read.

## Library starter templates

Feature `workspace` (issue 36 extends it; the template data is plain core code). CONFIRMED [rulings3] for the five libraries and their proof; how each loads is not decided here.

- Where templates live: `src/core/templates/`, one file per library (`threejs.ts`, `aframe.ts`, `svg.ts`, `p5.ts`, `c2.ts`) and `index.ts` holding the list plus a plain Blank starter. Each entry is plain data: `id`, plain `label`, `library`, `version` (the exact pinned version string), and the three code fields. Core holds no web-only code; the web picker and the server both import the list. A test checks that every `version` is an exact version (digits and dots only, no range, no `latest`) and that every template builds a document with `buildPieceDocument`.
- The exact versions and the way each library is brought into the piece frame are read, by the issue, from `proof/library-pieces` at `1fc4edb4` and copied unchanged. This plan does not state them. ASSUMPTION that the proven method is a pinned external script address per library, which means a piece made from a template needs the network to run. No integrity hash is added: the frame has no same-origin access, so a hostile script is limited to the frame; the owner can rule otherwise. If the proof branch shows a different method, the issue follows the branch and reports.
- A new piece from a template: the workspace picker sends `{ templateId }`; the server looks the id up in the core list (unknown id answers 400), writes a draft with version 1 holding the template's code, and sets `pieces.library` to the template's library id (null for Blank). The artist then lands in the editor with the piece running. The template data is copied into the version; later changes to a template never touch an existing piece.
- Acceptance checks name one test piece per library: for each of Three.js, A-Frame, SVG, p5.js and c2.js the Playwright spec creates a piece from its template, opens the editor, and asserts the library's own marker is present in the frame and no piece error appears (and again on the public piece page after publishing). These need the network for the library address; a run offline fails and says why instead of passing quietly.

## Directory with consent, photo with consent, accent

Features: `directory` (issue 34); consent and photo fields extend `identity` (issues 33, 35, 38); the owner's rulings of Dec 7 and Dec 11, 2026 govern. CONFIRMED [rulings3] unless marked.

- **Directory consent.** `artists.directory_listed`, a yes or no for "show me in the public directory", default no, set by `0005`. Nobody is listed by default, and existing artists, seeds included, start unlisted. The account panel gets one toggle with the label "Show me in the artist directory" and the help line: "Off unless you turn it on. When on, your name and bio appear on the Artists page. Your artist page and published pieces are public to anyone with the link either way. You can turn this off at any time and you leave the page at once." The toggle saves with the rest of the profile through `PATCH /api/me`.
- **The directory page.** `/artists` and `GET /api/directory` (public, no key needed) list only artists with `directory_listed = true` and `deleted_at IS NULL`, by name, each linking to the artist page. Up to 200 are returned (ASSUMPTION; a "More" button comes when a number needs it). The page is read live on every request, with no cache and no copy, so consent withdrawn means gone from the next load. An artist who deleted their account, or who the admin deleted, is never listed whatever their toggle says. The directory never lists an artist's Clerk id or email.
- **Photo, with its own consent** (owner ruling on this plan, Dec 11, 2026). Clerk holds each user's profile photo and Clerk's own profile screen already lets a user set one. The app stores the photo address only: `artists.photo_url`, refreshed from the Clerk profile image address at sign-in (in practice at each `GET /api/me`, which is where sign-in lands, `/account`), and only when Clerk says the user has an image. `artists.photo_public boolean not null default false`. The account panel gets its own toggle, "Show my profile photo on my artist page", default off, separate from the directory toggle. The artist page and the directory show the photo only when `photo_public` is true; the public routes never return `photo_url` otherwise. Turning it off removes the photo from both pages at once. Reason recorded: a provider sign-in photo can be a real face the user did not choose for this app, so public display needs its own consent. No upload: full uploads of a person's own files stay in slice 4. LIKELY that Clerk's user object gives an image address and says whether an image exists; issue 35 checks this against the real Clerk before relying on it.
- **Profile styling** (owner ruled it in, Dec 11, 2026). `artists.accent text null`, one value from a fixed list of six in `src/core/artistAccent.ts` (ids and plain names), picked in the account panel with radio buttons, applied on that artist's page as a CSS variable. Null means the app's default accent. Free-form CSS for profiles is out of slice 3. ASSUMPTION for the list size.
- The additive fields appear on `GET /api/artists/:slug` as optional properties (`photoUrl` only when public, `accent` when set); the slice 1 shape is otherwise unchanged. ASSUMPTION.

## Routes, slice 3

All "signed in" routes use the shared guard above. Errors not listed follow the slice 1 and 2 answers (`500 server_error`).

| Route | Auth | Returns |
|---|---|---|
| `GET /api/workspace/pieces` | signed in | `{ pieces: [{ slug, title, status, updatedAt }] }`, own, not deleted |
| `POST /api/workspace/pieces` `{ title?, templateId? }` | signed in | 201 `{ piece: { slug } }` |
| `DELETE /api/workspace/pieces/:slug` | signed in, owner | 204 (soft delete) |
| `GET /api/editor/pieces/:slug` | signed in, owner | `{ piece: { slug, title, status }, version: { id, versionNumber, htmlCode, cssCode, generatedCode }, versions: [{ id, versionNumber, parentVersionId, createdAt }] }` |
| `PATCH /api/editor/pieces/:slug` `{ title }` | signed in, owner | `{ piece }` |
| `POST /api/editor/pieces/:slug/versions` `{ baseVersionId, htmlCode, cssCode, generatedCode }` | signed in, owner | 201 as the GET; 409 `stale` |
| `POST /api/editor/pieces/:slug/undo` | signed in, owner | as the GET; 409 `nothing_to_undo` |
| `POST /api/editor/pieces/:slug/restore` `{ versionId }` | signed in, owner | 201 as the GET |
| `DELETE /api/editor/pieces/:slug/versions/:id` | signed in, owner | 204; 409 `current_version` |
| `GET /api/publishing/pieces/:slug` | signed in, owner | `{ piece: { slug, title, description, status } }` |
| `POST /api/publishing/pieces/:slug/status` `{ to, description? }` | signed in, owner | `{ piece }`; 409 `not_allowed`; `description` present means set it, absent means leave it |
| `PATCH /api/publishing/pieces/:slug` `{ description }` | signed in, owner | `{ piece }` |
| `GET /api/admin/me` | admin | `{ admin: true }` |
| `GET /api/admin/artists`, `GET /api/admin/pieces` | admin | the lists above |
| `PATCH /api/admin/artists/:slug`, `PATCH /api/admin/pieces/:slug` `{ deleted }` | admin | the changed row |
| `GET /api/directory` | public | `{ artists: [{ slug, name, bio, photoUrl? }] }` |
| `DELETE /api/me` | signed in | 204 (soft delete); later `/api/me` answers 410 |
| `GET /api/me`, `PATCH /api/me` (changed) | signed in | gain `directoryListed`, `photoPublic`, `photoUrl` (the owner's own, to preview), `accent` |

ASSUMPTION for every shape and limit. The public routes of slice 1 keep their answers except that deleted rows are excluded.

## Keys, slice 3

One new name: `ADMIN_CLERK_USER_ID`, a Clerk user id used only by the server. It joins `.env.example` with no value. It is held in `.env` locally and in Replit secrets when deployed, and no issue writes its value anywhere else. The Clerk user id is not a secret key, but it identifies a person, so it is treated as private. The two Clerk key names and `E2E_CLERK_USER_EMAIL` are unchanged. CONFIRMED [rulings3] for the key rule; the name is ASSUMPTION.

## Playwright, slice 3

Extends the slice 2 suite; same shape and same skip rules. CONFIRMED [slice2] for the base: `tests/e2e/*.spec.ts`, phone 375 and desktop 1280, Chromium only, `test:e2e` apart from `npm test`, signed-in flows run only when the keys and test user are set and never against a non-local `E2E_BASE_URL`, with a printed reason when skipped.

- New specs (issue 37): `workspace`, `editor` (parity, save, undo, restore, stale save), `publishing` (description prompt with the skip choice visible, publish shows in universe and grid, unpublish hides, archive), `admin`, `directory` (default unlisted, toggle on lists, off removes; photo toggle default off, public only when on, off removes) and `templates` (one test piece per library). The sign-in corner assertions in `auth.spec.ts` are updated for the "Workspace" and "Artists" links (issues 25 and 34 change them where they check the exact link set). Profile styling carries its own spec, `accent.spec.ts`, in issue 38.
- The admin spec reads `GET /api/admin/me` and runs only if it answers 200 for the test user; otherwise it runs the signed-out and non-admin checks (401, 403) and skips the rest with the reason printed. The test user is not made admin by any file.
- Each signed-in spec soft-deletes the pieces it made, so the disposable database stays small. A piece frame that needs a library address needs the network; the spec says so on failure.
- Against a deployed address only signed-out specs run; the deployed walk of issue 40 is the proof for hosted sign-in (standing rule above).

## Feature folders and files, slice 3

New work follows the feature module rule. No slice 1 or slice 2 file moves; slice 1 files that change are named in the issues (`store.ts`, `core/piece.ts`, `app.ts`, `index.ts`, `App.tsx`, `styles.css`, `ArtistPage.tsx`, `api.ts` as needed). `tests/boundaries.test.ts` covers the new folders without change.

```
src/core/pieceRules.ts                      title rule, piece slug maker
src/core/versionRules.ts                    code field limits, undo target
src/core/publishRules.ts                    status moves, description rule
src/core/artistAccent.ts                    the six accents
src/core/templates/index.ts                 the list plus Blank
src/core/templates/threejs.ts               (also aframe.ts, svg.ts, p5.ts, c2.ts)
src/server/requireArtist.ts                 shared signed-in guard
src/server/db/ownerLookup.ts                artist by Clerk user id
src/server/db/workspaceStore.ts
src/server/db/editorStore.ts
src/server/db/publishingStore.ts
src/server/db/adminStore.ts
src/server/db/directoryStore.ts
src/server/db/migrations/0003_soft_delete.sql
src/server/db/migrations/0004_version_graph.sql
src/server/db/migrations/0005_directory_consent.sql
src/server/db/migrations/0006_artist_photo.sql
src/server/db/migrations/0007_piece_library.sql
src/server/db/migrations/0008_artist_accent.sql
src/server/features/workspace/routes.ts
src/server/features/editor/routes.ts
src/server/features/publishing/routes.ts
src/server/features/admin/routes.ts
src/server/features/directory/routes.ts
src/web/features/workspace/WorkspacePage.tsx   and workspaceApi.ts
src/web/features/editor/EditorPage.tsx         EditorPreview.tsx, previewDocument.ts, editorApi.ts
src/web/features/publishing/PublishPage.tsx    and publishingApi.ts
src/web/features/admin/AdminPage.tsx           and adminApi.ts
src/web/features/directory/DirectoryPage.tsx   and directoryApi.ts
tests/pieceRules.test.ts, versionRules.test.ts, publishRules.test.ts, artistAccent.test.ts, templates.test.ts, editorParity.test.ts
tests/workspaceRoutes.test.ts, editorRoutes.test.ts, publishingRoutes.test.ts, adminRoutes.test.ts, directoryRoutes.test.ts
tests/workspaceStore.test.ts, editorStore.test.ts, publishingStore.test.ts, adminStore.test.ts, directoryStore.test.ts
tests/e2e/workspace.spec.ts, editor.spec.ts, publishing.spec.ts, admin.spec.ts, directory.spec.ts, templates.spec.ts, accent.spec.ts
```

The editor builds its own small preview component rather than reusing `PieceFrame`, because `PieceFrame` is bound to the public piece shape and its error words ("Back to the universe"); the editor's error offers Undo instead. The sandbox attribute and the origin check on the error message are the same. ASSUMPTION.

## Named risks, slice 3

- **A save changes a published piece at once.** Accepted (owner). Undo and unpublish are one click.
- **Library addresses.** A template piece needs the network and a third party to be up. LIKELY. The sandbox without same-origin limits what a hostile script can reach; no integrity hashes are added.
- **Piece network access.** Pieces can still make network requests from the frame; slice 3 now lets any signed-in artist write and publish such code. The slice 1 note said the showcase slice must look at this again; the slice 3 review (issue 39) reported on it and the owner accepted the risk for now (Dec 11, 2026). No new gate is added now, because no harm to another person's data is possible from a frame without same-origin access. LIKELY.
- **Looping pieces.** The slice 1 risk stands and now also applies in the editor: a piece that loops forever can freeze the editor tab until it is closed. Undo is the way out, and closing the tab always works. A worker or timeout gate is not added; it would need a named harm beyond the artist's own tab.
- **Clerk development keys.** The live site runs on Clerk development-instance keys until augmentrart.com is attached (CONFIRMED [slice2], "Run and deploy on Replit"). Slice 3 adds no Clerk configuration.

---

# Slice 4 amendments (uploads)

Planned Dec 13, 2026, and since built and deployed (Dec 13, 2026); the text below is the plan as written. Each issue's record is in `docs/ISSUES.md` under slice 4 (keys S4-00 to S4-12).

Sources added for these sections:

- [starter4]: the owner's slice 4 planning starter of Dec 13, 2026, including the rulings it restates.
- [rulings4]: the owner's eight rulings on this plan, Dec 13, 2026. They are rulings to record, not a go to implement.
- [study]: the approved feasibility study of Dec 6, 2026 with its addendum (held by Muse; not re-read here, used as stated in [starter4]).
- [main4]: `main` at `796d463de3c8d5af4c0a3f3f7d7de67b700e35f0`, read for this plan.
- [docs]: Replit's App Storage overview and TypeScript SDK reference pages, the `@google/model-viewer` 4.4.0 file list and README, and the npm registry, read Dec 13, 2026.

The owner's slice 3 walk-feedback set is built between slice 3 and slice 4. It may change the editor, the workspace, publishing and the public-piece rule before slice 4 is built. Every slice 4 build prompt re-reads the files it names as they are then. CONFIRMED that the set comes first [starter4]; what it changes is not known here.

## Slice 4 scope

Adds: private file storage, a `files` table, one upload route, one serving route, an uploads screen, two insert actions in the editor (a picture, a 3D model), a self-hosted `<model-viewer>` element, and soft delete of one's own file. Adds no general media library, no layer engine, no unified editor change, no SVG upload, no audio or video, no AI. Signed-out visitors see no new screen or control. CONFIRMED [starter4].

Later slices, scope lines only: 5 simple AI creation; 6 blogging, feed and reactions. CONFIRMED [starter4].

## The shape of an upload

```
browser (uploads screen)
  -> POST /api/uploads          signed in; size cap; type read from the bytes
       -> file storage          App Storage on Replit, a folder locally
       -> files row             owner, object name, type, size
piece code holds the address    /files/<id>
  -> GET /files/:id             one access rule; bytes streamed from storage
```

File bytes never enter Postgres. CONFIRMED [starter4], [study].

## App Storage service

- Store: Replit App Storage, backed by Google Cloud Storage, reached through the `@replit/object-storage` SDK (version 1.0.0 in the npm registry), not an S3 API. CONFIRMED [starter4], [docs].
- Buckets are private; Google's public access prevention is enforced. There is no public link for an uploaded file. CONFIRMED [docs].
- One small interface, `FileStorage`, in `src/server/storage/`: `put(objectName, bytes)`, `read(objectName)` returning a stream, `remove(objectName)`. `remove` exists only to clean up a failed upload (below). The App Storage adapter maps these to `uploadFromBytes`, `downloadAsStream` and `delete`; the first and last answer `{ ok, value, error }`, and stream errors are emitted on the stream. CONFIRMED [docs] for the method names; the interface is ASSUMPTION.
- A second adapter writes to a local folder. It is used only when `FILE_STORE_DIR` is set, for local runs and tests. That name joins `.env.example` with no value and is never set on Replit: an autoscale deployment's disk is not kept. The harm the second adapter stops: no test or local walk could run, because the SDK pages do not say it works outside Replit. ASSUMPTION.
- The SDK client is created on first use, not at start, so a missing or unreachable bucket cannot stop the gallery from starting. File routes then answer 503 `{ "error": "storage_unavailable" }`. ASSUMPTION; issue S4-02, which first wires storage into the server, proves it with no bucket.
- Creating the bucket is an owner step in Replit's App Storage tool. CONFIRMED [docs]. During S4-11 Replit wrote the selected bucket binding into its workspace `.replit`; the fresh record branch did not contain that workspace-only edit, so the record commit does not include `.replit`. CONFIRMED [S4-11 deploy record].
- The development workspace and the deployment can share a bucket, while their databases differ. LIKELY [docs] ("share data between the development and production environments"); the separate workspace and production databases were observed during S4-11. So object names are random, and no script or task ever empties or sweeps the bucket.
- **Live adapter proof:** the owner-created bucket was selected in Replit, `FILE_STORE_DIR` was unset there, and the S4-11 signed-in upload plus signed-out serving walk succeeded on the deployed site for both PNG and GLB files. CONFIRMED [S4-11, Dec 14, 2026].
- No per-object size limit is stated in the pages read. **UNVERIFIED** as a platform fact. The app sets its own cap (below).

### Object naming

`uploads/<artistId>/<fileId>.<ext>`, where `fileId` is 16 random bytes written as 32 hex characters and `ext` is one of `png`, `jpg`, `glb`, `gltf`, chosen from the checked bytes. The user's file name never enters the object name. ASSUMPTION.

## Files table

Migration `0009_files.sql`, after `0008`; it was applied to the workspace during S4-11 setup and to production by the approved additive publish migration. CONFIRMED [S4-11 deploy record, Dec 14, 2026].

| Column | Type | Notes |
|---|---|---|
| `id` | text primary key | the 32-hex `fileId`; used in the address |
| `artist_id` | references `artists`, required | the owner |
| `object_name` | text, unique, required | where the bytes are |
| `role` | text: `image`, `model` | checked by the database |
| `content_type` | text: `image/png`, `image/jpeg`, `model/gltf-binary`, `model/gltf+json` | checked by the database; set by the server from the bytes |
| `size_bytes` | integer, greater than 0 | |
| `original_name` | text, required | shown to its owner only; trimmed to 120 characters |
| `created_at` | timestamptz, default now | |
| `deleted_at` | timestamptz, null | soft delete |

Plus one index on `artist_id`. ASSUMPTION for the columns beyond owner, object name, type and size, which are CONFIRMED [starter4].

**Every migration is safe to run twice** (`CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`). The harm it stops: in the slice 3 deploy, Replit applied the schema change to production itself, the ledger did not record it, and start-up reran the file and failed (see "Run and deploy on Replit"). CONFIRMED for that event; LIKELY that Replit would do the same for a new table.

No edges table and no usage table. Which pieces use a file is read from the current versions' code when asked. A version's content is never edited in place; the editor's Remove soft-deletes a version row (slice 3); a file delete never touches version rows; graph reads never rewrite rows. CONFIRMED [starter4] for "the graph reads rows and never rewrites them".

## Upload route and validation

`POST /api/uploads?role=image|model&name=<file name>`, the file as the raw request body with `Content-Type: application/octet-stream`. No multipart form and no new upload package. ASSUMPTION.

Order of checks, each before the next costs anything:

1. The shared signed-in guard (`requireArtist`). It runs **before** the body is read, so a signed-out request cannot make the server hold a large body.
2. The body is read with `express.raw`, limited to the cap. Over it: 413 `{ "error": "too_large" }`, the answer the app already gives.
3. `role` is `image` or `model`; anything else is 400 `{ "error": "invalid", "field": "role" }`.
4. The type is read from the bytes, never from the name or the browser's label (`src/core/uploadRules.ts`).
5. The type must match the role: PNG or JPEG for `image`; GLB or glTF for `model`.
6. `put` to storage, then insert the row. If the insert fails, `remove` the object. A row therefore never points at missing bytes.

| Type | Accepted when |
|---|---|
| PNG | starts with the eight PNG signature bytes |
| JPEG | starts `FF D8 FF` |
| GLB | starts `glTF`, version 2, stated length equals the body length, a readable JSON chunk, and passes the one-file rule |
| glTF | parses as a JSON object with `asset.version` starting `2`, and passes the one-file rule |
| anything else, SVG included | 415 `{ "error": "wrong_type" }` |

**One-file rule (the `.gltf` answer).** A model is accepted only if every `buffers[].uri` and `images[].uri` is either absent (GLB's own binary chunk) or a `data:` address. A `.gltf` with any other address points at files that were never uploaded; it is rejected, 415 `{ "error": "model_not_single_file" }`, and the screen says: "This model points to other files. Export it as a single .glb file and upload that." A GLB with an outside address is rejected the same way. A self-contained `.gltf` is accepted. Addresses hidden inside glTF extensions are not looked for. Self-contained only; otherwise the person is asked for a `.glb`, in plain words. CONFIRMED (owner ruling, Dec 13, 2026) [rulings4].

SVG is refused because it can carry script and `/files` must not become a script host on our own origin. CONFIRMED [starter4].

**Upload cap: 10 MB (10,485,760 bytes) per file.** A product rule of this app, not a platform limit. CONFIRMED (owner ruling, Dec 13, 2026) [rulings4]. It lives in one constant in `src/core/uploadRules.ts`, used by the server and by the screen's words. The harm it stops: one file that is slow on a phone, costs transfer on every view, and is held whole in the server's memory.

**Recorded deviation from the feasibility study.** The study [study] describes an upload that the server passes through to storage as it arrives. Slice 4 does not do that: the server reads the whole file into memory, checks it, and only then stores it, because the GLB and glTF checks need the whole file and nothing should reach storage before it passes. At the 10 MB cap the memory used per upload is bounded. CONFIRMED (owner ruling, Dec 13, 2026) [rulings4]. Serving is different: `GET /files/:id` streams the bytes from storage to the browser.

There is no cap on the number of files or the total per artist in slice 4. CONFIRMED (owner ruling, Dec 13, 2026) [rulings4]. Named risk below.

## Serving route and access rule

`GET /files/:id`. Mounted before the catch-all that returns the interface page; `vite.config.ts` proxies `/files` and `/vendor` in development. The address form `/files/<id>` is stored inside piece code, so it cannot change later. ASSUMPTION.

**The constraint that shapes the rule.** A piece runs in a frame with `sandbox="allow-scripts"` and no `allow-same-origin`. Requests from inside it for a picture or a model carry no sign-in: an `<img>` cannot send a token header, and the frame's origin is opaque, so session cookies are not to be relied on. LIKELY (standard web platform behaviour); S4-03 proves it in a real browser. So "only the owner" cannot be checked from a session inside a piece frame.

**The rule.** A live file (its row and its owner not deleted) is served when **either**:

1. **It is published:** the current version of at least one public piece **of the same artist** contains the text `/files/<id>` in one of its three code fields; or
2. **The request carries the owner's access token for this one file:** `?access=<expiry>.<signature>`, where the signature covers this file's id and the expiry. It is valid for one hour and authorises that file id and no other. It is issued only to the file's owner.

Otherwise the answer is **404 `{ "error": "not_found" }`**, the same answer as an id that does not exist, a deleted file or another artist's private file. It reveals nothing.

Grade: the rule is CONFIRMED (owner ruling, Dec 13, 2026) [rulings4], including the one-file scope of the token. The browser behaviour it depends on is still unproven. Cheapest proving step: a route test per row of the table below, then one browser check that a signed-out visitor sees the picture in a published piece and gets 404 after unpublish.

| File is used by | Signed-out visitor | Owner in the editor or uploads screen |
|---|---|---|
| a published piece of its owner | served | served |
| only drafts, archived or deleted pieces, or nothing | 404 | served, with the token |
| only another artist's published piece | 404 | served, with the token |
| a deleted file, or a deleted artist's file | 404 | 404 |

- "Public piece" is the one predicate the public reads use (`PUBLIC_PIECE` in `src/server/db/store.ts`). If the walk-feedback set adds visibility levels, the serving rule follows whatever that predicate then means. CONFIRMED [main4] for today's predicate.
- Publish, unpublish, save and undo change the answer on the very next request, with no flag to keep in step. An admin deleting a piece also removes public access to its files.
- **Limit of the reference check.** The address must appear as written text in the current version. A piece that builds it in script (`'/files/' + id`) does not make the file public. ASSUMPTION that no user needs this.
- **Limit of the ids.** The ids are random and unguessable, but the rule does not rest on that for private files: knowing an id is not enough. For a published file, anyone with the address can fetch it while the piece is published.
- **Limit of the token.** It opens one file for one hour to whoever holds it, and sits in an address, so it can appear in server request logs. In the editor preview, the piece's own script, including a third-party library it loads, can read the tokens for the files that piece names. It opens no other file of the artist. CONFIRMED (owner ruling, Dec 13, 2026) [rulings4].
- The token is signed with HMAC-SHA-256. The signing key is derived one way from `CLERK_SECRET_KEY`, by HMAC with a fixed label, so there is no new secret to set and it works across server instances. The secret itself is never the token and never appears in a file address. Rotating the Clerk secret ends every live preview token at once; that is acceptable because a token lives one hour. CONFIRMED (owner ruling, Dec 13, 2026) [rulings4].
- The route reads no session and no cookie. That is what makes the open cross-origin header safe.
- **The smaller alternative, not chosen:** serve any live file to anyone who has its unguessable address. No token and no reference check, but unpublished work would be protected only by the address staying secret. [starter4] asks for unpublished work to stay private.

### Response headers

| Header | Value | Why |
|---|---|---|
| `Content-Type`, `Content-Length` | from the row | |
| `X-Content-Type-Options` | `nosniff` | the browser must not guess a different type |
| `Content-Security-Policy` | `default-src 'none'; sandbox` | a file opened directly can run nothing |
| `Access-Control-Allow-Origin` | `*` | the model element fetches from the frame's opaque origin. LIKELY required |
| `ETag` | `"<id>-<revision>"` | replacement changes the revision while preserving the file address |
| `Cache-Control` | `no-cache` when published; `private, no-store` with a token | the browser revalidates published bytes, so unpublishing takes effect at once; an unchanged file may answer 304 with no body and no storage read |

Transfer is the meter to watch, because every view can pull a file again. CONFIRMED [study]. In the S4-11 deployed walk, the opaque-origin frame fetched the 1,404-byte GLB with a 200 response and `Cache-Control: no-cache` at both viewport widths; no 304 was observed. CONFIRMED [S4-11].

## Insert, and the 3D element

- Inserting is an ordinary code change made by the app: it adds a few lines to `htmlCode` in the editor's one state and saves through the existing version route, giving a **new version**. No version row is edited, no new server route, no piece shape change. CONFIRMED [starter4] for the new version; the mechanism is ASSUMPTION. Plain functions in `src/core/pieceInsert.ts`.
- A picture adds one `<img src="/files/<id>" alt="<file name>">`, placed over the middle of the piece by an inline style so it is visible even in a full-screen template piece. ASSUMPTION.
- A model adds `<script src="/vendor/model-viewer.min.js"></script>` (once per piece) and one `<model-viewer src="/files/<id>" alt="<file name>" camera-controls auto-rotate>` that fills the piece. ASSUMPTION.
- **Hosting.** `@google/model-viewer` pinned to an exact version (4.4.0 is current in the npm registry), with `three` as its peer dependency. The server serves the package's classic build `dist/model-viewer-umd.min.js` at `/vendor/model-viewer.min.js`. CONFIRMED [docs] that the file exists and `three` is a peer dependency. Built (S4-06): `@google/model-viewer` 4.4.0 and `three` 0.183.2, both exact; `GET /vendor/model-viewer.min.js` sends `node_modules/@google/model-viewer/dist/model-viewer-umd.min.js`, 1,072,040 bytes. CONFIRMED that this one script is enough, with three.js inside it: the walk saw no other request for the element [S4-06]. A classic script is chosen because a module script from an opaque origin would need cross-origin approval. LIKELY.
- **The load-bearing one, CONFIRMED [S4-06, S4-11]:** `<model-viewer>` runs inside the sandboxed frame and loads a model from `/files`. S4-06 proved it in local Chromium. S4-11 proved the deployed App Storage path in headless Chromium: a 1,404-byte GLB loaded and was visible with auto-rotate at 375 px and 1280 px on signed-out piece pages. Other browsers and real phones were not tried.
- A model compressed with Draco, KTX2 or meshopt may make the element fetch a decoder from Google. Accepted for slice 4 as a known external dependency; no rejection rule. The `<model-viewer>` element itself stays self-hosted. CONFIRMED (owner ruling, Dec 13, 2026) [rulings4]. For Draco, CONFIRMED [S4-06]: `draco_wasm_wrapper.js` and `draco_decoder.wasm` are fetched from `https://www.gstatic.com/draco/versioned/decoders/1.5.6/`. No KTX2 or meshopt fetch was seen; where those come from was not observed, because no such sample was loaded.
- Relative addresses resolve inside the frame: a `srcdoc` frame takes the parent page's base address, and the render route has its own. LIKELY; S4-05 proves both.

### The editor preview

The preview is still `buildPieceDocument` of the editor's one state, with one stated difference: each `/files/<id>` in the preview text that is one of the owner's live files gets that file's own `?access=` token. Another address is left as it is. The token is never written into the state and never saved. A unit test holds that the preview differs from the saved document only there. This amends the "Parity rule" of slice 3. ASSUMPTION.

## Deletion

- **A file.** `DELETE /api/uploads/:id` sets `deleted_at` on the owner's row; anyone else gets 404. The bytes stay in storage. The address answers 404 at once.
- **Pieces that used it** keep their code and their versions unchanged. They show a gap: the picture's name where the picture was, or an empty space where the model was. The rest of the piece runs. Restoring or undoing to a version that uses the file shows the same gap. CONFIRMED [S4-06] that a deleted or missing model raises no piece error (Chromium). A browser that already holds a file whose stored bytes have gone can still show it, because the 304 answer reads no storage; a deleted file answers 404 at once.
- There is no undo of a file delete in slice 4, in the artist's screens or the admin panel. The row and bytes are kept, so a later restore is possible. Before a delete, the screen says in plain words that pieces that use the file will show a gap and that the delete cannot be undone for now; the delete does not proceed without that warning. CONFIRMED (owner ruling, Dec 13, 2026) [rulings4].
- **A piece.** Deleting a piece changes no file. Its files stay in the artist's list and stop being public unless another published piece of theirs uses them.
- **An account.** `DELETE /api/me` sets the artist's `deleted_at`, as today. File rows are not changed; every one of the artist's files answers 404 at once, by the join. An admin restore of the artist brings them back. Bytes are kept. CONFIRMED [starter4] for soft delete first; CONFIRMED (owner ruling, Dec 13, 2026) [rulings4] for hidden files and kept bytes.
- No hard delete and no purge of stored bytes in slice 4. Named risk below.

## Routes, slice 4

| Route | Auth | Returns |
|---|---|---|
| `GET /api/uploads` | signed in | `{ files: [{ id, name, role, contentType, sizeBytes, createdAt, usedIn: [{ slug, title, status }], access }], maxBytes }`, own, not deleted, newest first. Each file's `access` is one string, `<expiry>.<signature>` (the expiry in milliseconds), for that file only, and arrives with S4-03; `usedIn` arrives with S4-07 |
| `POST /api/uploads?role=&name=` | signed in | 201 `{ file }`; 400, 413, 415, 503 as above |
| `DELETE /api/uploads/:id` | signed in, owner | 204 |
| `GET /files/:id[?access=]` | public rule or token | the bytes, 304, or 404 |
| `GET /vendor/model-viewer.min.js` | public | the script |

The `clerkMiddleware` path pattern in `app.ts` gains `uploads`; `/files` and `/vendor` stay outside it. A file name is data: it is escaped wherever it is shown or written into code. ASSUMPTION for every shape.

## Feature folders and files, slice 4

```
src/core/uploadRules.ts                 types, cap, roles, byte checks, one-file rule
src/core/fileAccess.ts                  adding the token to file addresses (S4-03)
src/core/pieceInsert.ts                 the picture and model snippets
src/server/storage/fileStorage.ts       the interface and the choice of adapter
src/server/storage/appStorage.ts        Replit App Storage adapter
src/server/storage/diskStorage.ts       local folder adapter
src/server/fileToken.ts                 sign and check the access token
src/server/db/fileStore.ts              all files SQL
src/server/db/migrations/0009_files.sql
src/server/features/uploads/routes.ts   upload, list, delete, serve
src/web/features/uploads/               UploadsPage.tsx, uploadsApi.ts
src/web/features/editor/                FilePicker.tsx and changes (App.tsx passes FilePicker to EditorPage; features never import each other)
```

The boundary test covers the new folders without change. LIKELY.

## Named risks, slice 4

- **No total limit.** A signed-up person can upload many files. Storage is cheap at this scale and transfer is the meter [study]; the owner watches Replit usage. A per-artist limit is added when a number needs it.
- **Kept bytes.** Deleted files and deleted accounts leave their bytes in storage. A person who asks for erasure needs a manual step by the owner, and slice 4 builds none.
- **Uploaded content is not reviewed.** A published file is public. The admin's existing delete of a piece or artist removes public access.
- **Shared bucket.** Workspace test uploads and live uploads can sit in one bucket. Random names keep them apart; nothing may sweep the bucket.

---

# Slice 5 amendments (simple AI creation)

Planned Dec 14, 2026. This section records the slice 5 plan and built state. S5-01 (the provider-neutral AI call path and run ledger) and S5-02 (the creation server) are built and merged; S5-03 (the creation screen) is built. The S5-09.1 deployment and live walk ran Dec 16, 2026; its record and remaining findings are in `docs/ISSUES.md`. S5-09 closed on Dec 15, 2026, Central time, with its S5-09.2 merge close-out. CONFIRMED [S5-09.1 record, S5-09.2 result].

Sources added for these sections:

- [starter5]: the owner's slice 5 planning starter of Dec 13, 2026, including the platform goal it sets.
- [rulings5]: the owner's rulings and plan amendments in the planning conversation, Dec 14, 2026. They are rulings to record, not a go to implement. The rulings on the plan's assumptions are listed in Prompt S5-00.1 in `docs/ISSUES.md`.
- [main5]: `main` at `d98538fc8ca7e0d68f55b9e775b97abc99d80f8e`, read for this plan.
- [apiref]: the Claude API reference bundled with Claude Code (model table cached Nov 3, 2026), read Dec 14, 2026. It was not checked against the live pages.

The staged order puts the owner's nine-point walk-feedback set before slice 5. That set is not recorded in this repo, so what it changes is not known here. Every slice 5 build prompt re-reads the files it names as they are then. CONFIRMED that the set stands first [starter5]; LIKELY that it touches the workspace or editor.

## Slice 5 scope

Adds: one server-side AI call, a run ledger with limits, a create route and a creation screen, an edit route and the live prompt box and target picker in the editor. Adds no layers, plan chains, per-layer runs, persona chains, chat history, image or audio generation, new piece format, new file type or contract change. No store, desktop or mobile shell work. CONFIRMED [starter5].

Later slices, scope lines only: 6 blogging, feed and reactions. CONFIRMED [starter5].

```
creation screen or editor (src/web)         words in, result shown
  -> /api/ai/...        signed in
       -> limits        src/core/aiRules.ts, counted in ai_runs
       -> AI call       src/server/ai/  -> configured provider (Mistral first)
       -> check         src/core/aiRules.ts, src/core/aiEdit.ts
       -> save          a new draft piece, or a new version
piece frame                                  unchanged, sandboxed
```

## AI call path and key

- **One call path.** `src/server/ai/generate.ts` owns the provider-neutral interface and dispatch. `src/server/ai/providers/` contains wired provider adapters; only that server folder imports provider SDKs. The boundary test enforces the rule. The harm it stops: provider SDKs and keys reaching the web bundle. CONFIRMED (owner ruling, Dec 14, 2026) [rulings5.3].
- **Provider and model.** `AI_PROVIDER` defaults to `mistral`; Mistral is the first wired provider. `AI_MODEL` defaults to `mistral-medium-latest`, for both creation and edits. Unknown provider names report not configured. CONFIRMED (owner ruling, Dec 14, 2026) [rulings5.3].
- **No second model.** A refusal from the model answers 422 `ai_refused` and saves nothing. No fallback model runs in slice 5, silently or otherwise. A fallback later needs its own ruling and a named model. CONFIRMED (owner ruling, Dec 14, 2026) [rulings5].
- **The key.** `MISTRAL_API_KEY`: `.env` locally, a Replit secret when deployed, a name only in `.env.example`, never in a document, commit or log. The server passes it explicitly to the Mistral SDK client. It never reaches the browser. CONFIRMED (owner ruling, Dec 14, 2026) [rulings5.3].
- **No key.** The server starts and the whole gallery works. AI routes answer 503 `{ "error": "ai_not_configured" }` and the screens say so. The same answer as missing Clerk keys in shape. ASSUMPTION.
- **Call settings.** The answer is JSON Schema structured output: `{ title, htmlCode, cssCode, generatedCode }` for creation, `{ edits: [{ field, find, replace }] }` for an edit. The server streams and waits for the end. Output limit is 16,000 tokens, with no automatic retry and a 180-second timeout. No effort setting is used; medium/low effort was specific to the superseded Anthropic plan. The SDK call shape is CONFIRMED against the exact installed Mistral SDK by S5-01. S5-06 measured ten real runs (Dec 15, 2026): 1.0 to 11.6 seconds and 70 to 2,270 output tokens each, so neither setting was reached. CONFIRMED [S5-06] for those runs; the record is in `docs/ISSUES.md`.
- **S5-09.1 live calls.** A real creation and edit both completed on `augmentrart.com`. The UI exposed no duration or token counts; the read-only `ai_runs` query returned no rows. The shell command used `psql "$DATABASE_URL"`; whether that connection targeted the workspace development database or production is unknown. The two runs' duration and token counts therefore remain unrecorded. CONFIRMED [S5-09.1 walk record]. This successful short walk does not measure the proxy's long-request limit.

### Amendment: artist keys after the allocation (ruled, not yet built)

Ruled Dec 16, 2026. **This changes the slice 5 one-key rule.** The text above and "Run limits" below still describe what is built. Build home: slice 19 (Sharing and AI) (was slice 9 before the Dec 17, 2026 reconciliation). CONFIRMED (owner ruling, Dec 16, 2026).

- **The app key stays the default** and pays for runs inside each artist's allocation: the standing limits of 10 runs per artist and 50 app-wide in any 24 hours, one run in flight per artist.
- **BYOK opens only after an artist meets their allocation.** The artist may then run on their own saved AI profile and key.
- **AI profiles follow the Creatrweb pattern:** per-user `user_ai_vendor_settings` and `user_ai_vendor_keys`; keys encrypted; a read-back returns `hasKey` only; per-task default slots for piece generation, text improve and alt text; a per-run override is honoured; stale defaults are cleared. The react-node TypeScript profile pattern is not used, because its profiles never select the provider. Source facts are from the Dec 16, 2026 reference study, not re-read here.
- **Left to slice 19 planning:** the table shapes here, the BYOK run-counting rule, and the new server encryption secret, which is named by name only.
- AI calls still go only through `src/server/ai/`.

## Cost

- Mistral list price checked Dec 14, 2026: $0.15 per million input tokens and $0.60 per million output tokens. LIKELY [owner price check, Dec 14, 2026].
- Measured by S5-06 (ten real runs, Dec 15, 2026, token counts from `ai_runs`, priced at the list price above): creation $0.00046 to $0.00137 a run, edit $0.00018 to $0.00033 a run, $0.0039 for all ten. CONFIRMED [S5-06] for the token counts; the dollar figures are LIKELY, as the price is. At the dearest measured run, 50 runs cost about $0.07 a day. LIKELY.
- Upper bound: a run that used all 16,000 output tokens would cost about $0.01, so 50 such runs about $0.50 a day plus input. LIKELY (computed, not observed).
- **Owner step, set in S5-06 and checked in S5-09:** create the Mistral key and set the spend limit in the Mistral console, in the same sitting, before the first real run. At deploy time S5-09 checks that the limit is still in place and records the check. CONFIRMED (owner ruling, Dec 14, 2026) [rulings5.3].

## Run limits

The limits protect spend and the memory of one small server. The model call is asynchronous, so a waiting run does not block other requests in the Node process. LIKELY.

| Limit | Value | Grade |
|---|---|---|
| Artist prompt length | 1 to 1,000 characters | ASSUMPTION, approved |
| Runs in flight per artist | 1 | ASSUMPTION, approved |
| Runs in flight, whole app | 3 | ASSUMPTION, approved |
| Runs per artist in any 24 hours | 50 | CONFIRMED (R-A, S16-02) |
| Runs for the whole app in any 24 hours | 200 | CONFIRMED (R-A, S16-02) |
| Time per run | 180 seconds | CONFIRMED [S5-06] as enough: ten runs took 1.0 to 11.6 seconds |
| Output per run | 16,000 tokens | CONFIRMED [S5-06] as enough: ten runs used 70 to 2,270 |
| Code an edit will accept | 40,000 characters across the three fields | ASSUMPTION, approved |

"ASSUMPTION, approved" means approved by the owner, Dec 14, 2026, and not yet measured; S5-06 measured only run time and output size. The numbers are core constants in `src/core/aiRules.ts`; a later, normal issue can change them. They are counted in Postgres, not in memory, because an autoscale deployment restarts and may run more than one instance. LIKELY.

**Migration `0010_ai_runs.sql`**, after `0009_files.sql` (the last on `main`, CONFIRMED [main5]), safe to run twice:

| Column | Type | Notes |
|---|---|---|
| `id` | serial primary key | |
| `artist_id` | references `artists`, required | |
| `kind` | text: `create`, `edit` | checked by the database |
| `status` | text: `running`, `done`, `failed`, `not_sent` | checked by the database; `not_sent` is a run that never reached the provider |
| `error` | text, null | the error code of a failed run |
| `model` | text, required | |
| `input_tokens`, `output_tokens` | integer, null | as the provider reports them |
| `started_at` | timestamptz, default now | |
| `finished_at` | timestamptz, null | |

No prompt text is stored in this table. A run is reserved before the call: under one advisory lock, count, then insert a `running` row. A run that reached the provider counts toward the 24-hour limits, failed or not, because it can cost money. A run that failed before reaching the provider is marked `not_sent` and does not count; where the server cannot tell, the run counts. CONFIRMED that failed runs that reached the provider count (owner ruling, Dec 14, 2026); the `not_sent` mark is ASSUMPTION. Checks that need no provider (bad input, stale version, piece too large, no key) come before the reservation and count nothing. A `running` row older than 5 minutes no longer counts as in flight, so a restart cannot lock an artist out. ASSUMPTION. If the publish of a slice changes production by itself, the ledger steps in "Run and deploy on Replit" apply.

## Routes, slice 5

All are signed in through `requireArtist`; `ai` joins the `clerkMiddleware` path pattern in `src/server/app.ts`. No public route changes.

| Route | Returns |
|---|---|
| `GET /api/ai/status` | `{ configured, stub, remainingToday }` |
| `POST /api/ai/pieces` `{ prompt }` | 201 `{ piece: { slug } }` |
| `POST /api/ai/pieces/:slug/edits` `{ baseVersionId, target, prompt }` | 201, the same shape as `GET /api/editor/pieces/:slug` |

`target` is one of exactly: `background`, `visual-object`, `audio`, `overlay`, `settings`, `html`, `css`, `js`. CONFIRMED [rules], [rulings5]. There is no whole-piece edit; a single element is named in the prompt.

## Save shape

- **Creation** writes a `draft` piece and its version 1 in one transaction, through the same slug loop as a new workspace piece. The AI's title passes `normalizePieceTitle` (cut to 80 characters first; empty becomes "Untitled piece"). `library` stays null.
- **An edit** writes a new version whose parent is the version it was based on, through the editor's existing save, with its row lock and stale check. No version row is edited. CONFIRMED (graph rulings) for new versions.
- `piece_versions.prompt`, `vendor` and `model` exist since `0001` and are unused; slice 5 fills them for AI versions. Visitors are still not sent them. CONFIRMED [main5] that the columns exist.
- **Reuse:** `createDraft` in `src/server/db/workspaceStore.ts` gains optional code and provenance; `save` in `src/server/db/editorStore.ts` gains optional provenance; size checks use `invalidVersionField` and `VERSION_CODE_LIMIT` from `src/core/versionRules.ts`. ASSUMPTION.
- No piece changes shape and no existing piece is changed by the migration or by creation.
- Undo, restore and publish work on AI versions as on any other. An AI edit to a published piece changes the live piece at once, as a save does today, and Undo takes it back. CONFIRMED (owner ruling, Dec 14, 2026).

## The smallest-change rule

An edit is not a rewritten piece. The model returns find-and-replace pairs, and a plain core function (`src/core/aiEdit.ts`) applies them:

1. `field` is one of the three code fields. For the targets `html`, `css` and `js` it must be that field.
2. A non-empty `find` applies to every place its text appears. Identical `field`, `find` and `replace` pairs count as one pair. If there is no exact match, whole lines may match after trimming leading and trailing whitespace; the pair applies to every matching line. A pair that matches nowhere refuses the edit. Replacement text is inserted as sent. An empty `find` adds `replace` at the end; identical append pairs count as one pair.
3. If any pair group fails, none is applied.
4. A result that equals the base code is a failure, not a new version.

So text outside the replaced spans is the same to the byte. An edit never touches the title, the description, the status, another piece or an earlier version. **Limit:** that the replaced span is really the part the user named is model behaviour; no code proves it, and only walks show it. ASSUMPTION for the design.

An edit keeps the parity rule: it starts from the saved version (the screen refuses with unsaved changes), and its result is code text in the editor's one state, so the preview is still `buildPieceDocument` of that state. S5-05 proves it.

## Error shapes

Nothing is saved on any failure. Every answer is `{ "error": <code> }`, with `field` for `invalid`.

| Status | Code | When |
|---|---|---|
| 400 | `invalid` (`prompt`, `target`, `baseVersionId`) | bad input |
| 404 | `not_found` | not your piece, deleted, or no such piece |
| 409 | `run_in_progress` | this artist already has a run in flight |
| 409 | `stale` | the base version is no longer current (checked before the call and again at save) |
| 413 | `piece_too_large` | the code is over the edit cap |
| 422 | `ai_refused` | the model refused |
| 422 | `ai_no_change` | a pair matches nowhere, or nothing changed |
| 429 | `daily_limit` / `app_limit` / `busy` | artist cap, app cap, too many in flight |
| 502 | `ai_unavailable` | the provider failed or could not be reached |
| 502 | `ai_bad_output` | the answer is not the expected shape, edits a field it may not, exceeds a size limit, fails classic-script parsing, or dynamically imports a local target |
| 502 | `ai_empty` | all three code fields are blank |
| 502 | `ai_too_long` | the answer hit the output limit |
| 503 | `ai_not_configured` | no key, or a stub set beside a real key |
| 504 | `ai_timeout` | over 180 seconds |

The shared guard's answers (401, 404 `no_artist`, 410, 503 `auth_not_configured`) are unchanged.

## Safety

- AI output is untrusted piece code. It goes into the same frame (`sandbox="allow-scripts"` only) and the same publish flow as hand-written code. The server never runs it, and nothing runs it outside the frame. CONFIRMED [starter5].
- On AI creates and edits, the server compiles the JavaScript field and inline HTML scripts as classic scripts without running them. A syntax error or a literal dynamic import of an app-local target answers `ai_bad_output` before saving. Remote imports remain allowed by this check. Targets held in variables are not checked. CONFIRMED [S14-09.2].
- Code of the right shape that fails when it runs can still be saved, and the frame shows "This piece could not run." A new piece has no earlier version to undo to, so the way back is to make another or to edit the code.
- The instructions ask for self-contained code with no outside address or library. That is asked, not enforced; the network risk the owner accepted in slice 3 stands. CONFIRMED (owner ruling, Dec 14, 2026).
- **Sent to the provider:** the prompt and, for an edit, the piece's title and code. No name, email, Clerk id or file token (the saved code never holds a token). The screens say in one line that the words go to an AI service. No further consent step is added. CONFIRMED (owner ruling, Dec 14, 2026).

## The test stub

`AI_STUB=1` selects a fixture generator in `src/server/ai/stub.ts`, chosen by a marker in the prompt (`[stub:before-send]`, `[stub:fail]`, `[stub:empty]`, `[stub:refuse]`, `[stub:cutoff]`, `[stub:broken]`, `[stub:repeat]``, otherwise a good piece; a good edit always appends to the HTML). CONFIRMED [`src/server/ai/stub.ts`]. If `MISTRAL_API_KEY` is also set, the generator answers `ai_not_configured`: a fixture is never used on an origin that holds a real key. The stub does not raise the run limits: 10 per artist and 50 app-wide apply, and the browser tests delete the ledger rows they make. CONFIRMED [`src/server/index.ts`, `tests/e2e/ai.spec.ts`]. `GET /api/ai/status` reports `stub`, and the browser tests create nothing unless it is true. The stub is never set on Replit. An earlier ruling allowed raised limits with the stub (Dec 14, 2026); they were not built. The local browser-test server starts with `AI_STUB=1` and an empty `MISTRAL_API_KEY`, on port 3000 unless `E2E_PORT` is set. CONFIRMED [`playwright.config.ts`]; the rule the stub serves is CONFIRMED [starter5].

**As built:** `src/server/index.ts` does not pass high run limits; the normal limits apply with the stub too. CONFIRMED (read in S5-03).

## Feature folders and files, slice 5

```
src/core/aiRules.ts                     targets, limits, input and output checks
src/core/aiEdit.ts                      apply find-and-replace pairs
src/core/aiInstructions.ts              the words sent to the model
src/server/ai/generate.ts               the one AI call path
src/server/ai/stub.ts                   the fixture generator for tests
src/server/db/aiStore.ts                the run ledger SQL
src/server/db/migrations/0010_ai_runs.sql
src/server/features/ai/routes.ts        status, create, edit
src/web/features/create/                CreatePage.tsx, createApi.ts
src/web/features/editor/                the live prompt box and picker
```

## Piece download (S5-11)

- `GET /api/download/pieces/:slug`, signed in, owner only: 200 with `<slug>.html` as an attachment, built by `buildPieceDownload` from the current saved version, published only. 401 with no session; 403 for drafts, archived pieces or downloads switched off; 404 for a piece that is unknown, deleted or another artist's; 503 `storage_unavailable` when a file it needs cannot be read.
- **CONFIRMED [S11-06.2 implementation]** The single-file attachment uses `application/octet-stream` with the HTML filename, `private, no-store` and `nosniff`. Whether the live host leaves the file unchanged remains LIKELY pending S11-08.
- In the downloaded copy only, `src/core/pieceDownload.ts` turns each app-relative `/files/<id>` of the owner's own live files into a `data:` address and puts the model-viewer script inside. Any other address stays as written. The saved piece, the files route and visibility do not change.
- Feature folders: `src/server/features/download/`, `src/web/features/download/`.
- A downloaded file with a picture and a model runs from disk with no network: CONFIRMED in Chromium [S5-11.1]; other browsers ASSUMPTION. Template libraries still load from their outside address.

**CONFIRMED [S9-06 implementation]** Owner-authenticated
`GET /api/download/wall.zip` and `GET /api/download/collection.zip` return
one archive. The wall contains the owner's pieces. The collection follows
the gallery and names other artists' public pieces as omitted because owner
permission is required. Drafts, archived pieces and download-off pieces are
listed in README. Deleted artists and deleted pieces never supply files.
`features` accepts a comma-separated list of `instruments`, `camera` and
`hand movements`. An empty value excludes all. The same rule applies to
`/api/download/pieces/:slug`. With no choice, ZIPs include declared features
and the single-file route retains its opt-in. The menu is slice 18 work.
Authenticated HEAD requests return the exact file size in Content-Length.
The single-file control compares sizes with and without opt-in before download.

**CONFIRMED [S10-06.2]** The room overlay checks the owner-only editor read
and requests the full piece bundle. The wall compares its slug with the
authenticated /api/me artist slug. The room and wall request their existing
ZIP routes with HEAD for the archive size, then GET for the download.
The room collection control is available to signed-in owners. No new route
or builder is used.

**CONFIRMED [S9-06 implementation]** Hand movements require the camera
choice. Effects follow instruments. Downloaded engines omit microphone
capture and controls. ZIP HTML files reference shared runtime files in
`assets/` after extraction. Single HTML files keep their assets inline.
Media belonging to each piece is inlined from the owner's live files only.
The sandbox remains allow-scripts without same-origin access.

**CONFIRMED [S8-08 implementation]** The portable page holds the piece in a
`sandbox="allow-scripts"` frame. The bar and download read the same control
list. The file supports fullscreen, screenshots, back navigation and reset
where applicable. Love, Download, Open on its own and immersive rooms stay
on the site. The file describes its contents and links to the piece page.
External library addresses remain unchanged and need internet access.

**CONFIRMED [S8-08 implementation]** The `download` setting on the existing
settings element defaults to on. The editor offers it for active pieces.
The owner-only download route requires active status and permission on,
and returns 403 when either condition fails.

## Piece embed (S5-12)

- `/embed/:slug` is an interface address, not a server route: the same web build, with no corner links. It reads the public `GET /api/pieces/:slug`, so only a Published piece of a living artist shows, and plays it in `PieceFrame` with `sandbox="allow-scripts"` only.
- The owner of a published piece gets the `<iframe>` code on its piece page, behind the same owner check as Download. No server, schema or format change.
- Feature folder: `src/web/features/embed/`.
- A page on another origin frames it and the piece plays: CONFIRMED in local Chromium [S5-12.1]. The live external-origin test was not run in S5-09.1 because the browser blocked the test page URL; the local-origin proof from S5-12.1 still stands. The live `/embed/:slug` page rendered its frame and minimal footer while published, then returned its empty/not-found state after unpublish. Whether the live host sends no header forbidding frames remains ASSUMPTION.

## Named risks, slice 5

- **A long request may be cut.** A run can take minutes, and this plan assumes Replit's front proxy keeps the request open for 180 seconds. ASSUMPTION; S5-09.1 completed create and edit requests but their durations were unavailable, so it did not verify the 180-second limit. If a future walk sees a connection cut, record it and name a follow-up issue that changes the call to start-then-poll on the run row. No cut occurred in S5-09.1.
- **Mobile gallery overflow.** At 375 px in the S5-09.1 signed-out walk, the gallery loaded but showed a horizontal scrollbar. CONFIRMED [S5-09.1 walk record]; recorded as a finding, not fixed in the deploy record.
- **Open sign-up on the owner's key.** The app-wide cap bounds spend; a few accounts can use it up for everyone for a day.
- **Unreviewed AI output can be published.** The admin's delete removes it.
- **Kept rows.** `ai_runs` rows of a deleted account are kept; they hold no words of the artist.

## Platform goal

**The goal** (owner, Dec 13, 2026), four working forms: (1) the browser application, live at augmentrart.com; (2) a desktop-native application; (3) a mobile-native application, listed in the Apple App Store and in Google Play; (4) a standalone PC application. CONFIRMED [starter5].

**The portability rules** that bind every slice (Dec 5, 2026 new-repo plan): the core is plain TypeScript with no web-only code and holds the business rules; the interface holds no business rules; a piece runs in a web view in every form and its files do not change; screens work at phone and desktop width; the app uses relative links; sign-in uses a token the server checks and does not depend on one browser; no feature depends on a browser-only trick a web view cannot do. CONFIRMED [starter5].

**Open routes.** A wrapper (for example Capacitor for phones, Tauri or Electron for desktop) or a native front end on the same core and server. No route and no tool is chosen. CONFIRMED [starter5].

**What slice 5 keeps.** The AI call and key stay on the server behind the API; creation rules are in core; the piece format is unchanged; calls are relative `/api` paths with a token header. A later shell that does not load the pages from our own server would need a server address setting. LIKELY. S5-08 checks the slice 5 code for anything that would block a web view.

**Future slices** (ruled Dec 16, 2026; not built): the parity slice (room system, sonic depth, gallery wall) is slice 9, room and gallery completion (inserted Dec 17, 2026 after the S9-08 deployed walk) is slice 10, the piece experience findings from the S10-13 deployed walk (inserted Dec 18, 2026) is slice 11. It was reconciled a fifth time on Dec 19, 2026 (pass 5, owner ruling): a new slice 13, Viewing surface redesign, was inserted, and personal spaces and design, sharing and AI, the platform shells proof and the store and standalone release moved whole to slices 14, 15, 16 and 17. Slice map after the Dec 19, 2026 pass 5 insert: slice 12 is Quality and defects; slice 13 is Viewing surface redesign; slice 14 is Personal spaces and design; slice 15 is Sharing and AI; slice 16 is the platform shells proof; slice 17 is the store and standalone release. It was reconciled a sixth time on Dec 22, 2026 (pass 6, owner ruling): a new slice 14, Media assets and editor insertion, was inserted, and personal spaces and design, sharing and AI, the platform shells proof and the store and standalone release moved whole to slices 15, 16, 17 and 18. Slice map after the Dec 22, 2026 pass 6 insert: slice 12 is Quality and defects; slice 13 is Viewing surface redesign; slice 14 is Media assets and editor insertion; slice 15 is Personal spaces and design; slice 16 is Sharing and AI; slice 17 is the platform shells proof; slice 18 is the store and standalone release. Slice 14 covers inserting 2D and 3D media assets into pieces (3D pieces host both, 2D pieces only 2D): upload and confirm, media references on piece versions, an editor picker, a compatibility gate, AI prompt support, render helpers and proof pieces, opening with an inventory; the scope list is in `docs/ISSUES.md`, slice 14. Sizing rule: a slice holds about eight entries at most, and a split happens at planning, not mid-build. The Dec 17, 2026 reconciliations moved the old slices 9, 10, 11 to 10, 11, 12, and then inserted the new slice 10, moving personal spaces and design, the shells proof and the store release to 11, 12 and 13, and the Dec 18, 2026 reconciliation inserted the new slice 11 and moved those three to 12, 13 and 14; an earlier proposal had numbered the last two 7 and 8. See "Future slices" in `docs/ISSUES.md`. CONFIRMED (owner ruling, Dec 16, 2026).

It was reconciled a seventh time on Dec 23, 2026 (pass 7, owner ruling): slice 14 is complete and live; a new slice 15, Placement and media library (working name), was inserted; and personal spaces and design moved from 15 to 16, sharing and AI from 16 to 17, the platform shells proof from 17 to 18 and the store and standalone release from 18 to 19. Slice map after the Dec 23, 2026 pass 7 insert: slice 12 is Quality and defects; slice 13 is Viewing surface redesign; slice 14 is Media assets and editor insertion; slice 15 is Placement and media library; slice 16 is Personal spaces and design; slice 17 is Sharing and AI; slice 18 is the platform shells proof; slice 19 is the store and standalone release. The admin and workspace parity program, on the Augment Humankind model, is its own later slice; its number is assigned at its own planning pass. Lines written before this pass that name old slices 15 to 18 as future work now mean slices 16 to 19. Slice 15 covers editor placement (bring to front, send to back, and a position the user can specify) and the media library. Augment Humankind holds no placement controls; this capability is new design in AugmentrART's design language.

It was reconciled an eighth time on Dec 24, 2026 (pass 8, owner ruling, Choice A): slice 15 is complete and live; a new slice 16, Core completion and hardening, was inserted; and personal spaces and design moved from 16 to 17, sharing and AI from 17 to 18, the platform shells proof from 18 to 19 and the store and standalone release from 19 to 20. Slice map after the Dec 24, 2026 pass 8 insert: slice 12 is Quality and defects; slice 13 is Viewing surface redesign; slice 14 is Media assets and editor insertion; slice 15 is Placement and media library; slice 16 is Core completion and hardening; slice 17 is Personal spaces and design; slice 18 is Sharing and AI; slice 19 is the platform shells proof; slice 20 is the store and standalone release. The admin and workspace parity program stays an unnumbered future slice. Lines written before this pass that name old slices 16 to 19 as future work now mean slices 17 to 20. Slice 16 covers the slice 15 carry queue: thumbnail capture completion, clear and direct placement moving, a menu entry to the media library, security, the quality and maintainability sweep, and evidence completion.

It was reconciled a ninth time on Dec 24, 2026 (pass 9, owner ruling, Choice A): a new slice 17, Photo pieces and AI image context, was inserted; and personal spaces and design moved from 17 to 18, sharing and AI from 18 to 19, the platform shells proof from 19 to 20 and the store and standalone release from 20 to 21. Slice 16 does not change. Slice map after the Dec 24, 2026 pass 9 insert: slice 12 is Quality and defects; slice 13 is Viewing surface redesign; slice 14 is Media assets and editor insertion; slice 15 is Placement and media library; slice 16 is Core completion and hardening; slice 17 is Photo pieces and AI image context; slice 18 is Personal spaces and design; slice 19 is Sharing and AI; slice 20 is the platform shells proof; slice 21 is the store and standalone release. The admin and workspace parity program stays an unnumbered future slice. Lines written before this pass that name old slices 17 to 20 as future work now mean slices 18 to 21. Slice 17 covers photo pieces with a public drawing surface, and one image reference for AI requests in the create flow and the editor.

---

# Slice 6 amendments (click placement and parity, posts, reactions, feed)

Planned Dec 15, 2026. Built in S6-01 to S6-12 and S6-14, and live since Dec 16, 2026 (S6-13.1 deploy record). Issues are S6-01 to S6-13 in `docs/ISSUES.md`.

Sources added for these sections:

- [starter6]: the owner's slice 6 planning starter, with the click placement and parity rulings of Dec 15, 2026.
- [rulings6]: the owner's rulings of Dec 15, 2026 on this plan's sixteen open questions, recorded in Prompt S6-00.1 in `docs/ISSUES.md`. Rulings to record, not a go to implement.
- [main6]: `main` at `209b157f1096e36cc8966d06e5860ec54bd9430f`, read for this plan.

## Slice 6 scope

Adds, in this order: a click helper and a parity registry with one entry; a built-in click repair and a manual control; posts; reactions; a feed. Adds no new piece format, file type, library, AI provider, model, edit target or run limit. No fork, event log, edges table, comments, follows, notifications, search, profile sync, store or shell work. CONFIRMED [starter6] for click parity, posts, feed and reactions as the slice; the rest is ASSUMPTION unless marked.

**Named later items, parked:** the event log, a fork feature and camera input for pieces. None is built in slice 6, none is dropped, and none has an issue in this plan. This replaces the earlier lines in this document that place the event log in slice 6. CONFIRMED (owner ruling, Dec 15, 2026) [rulings6].

## The settings part and the registry

**There is no stored "settings part" today.** A piece version holds `html_code`, `css_code` and `generated_code` only; `settings` is an AI edit target whose parts live inside those fields. CONFIRMED [main6: `src/core/aiRules.ts`, `src/core/aiEdit.ts`, migrations `0001` to `0010`]. The ruling says registry values are written "into the settings part" [starter6], so the settings part is defined as the smallest thing that changes no format: one reserved, hidden element in the HTML field. CONFIRMED (owner ruling, Dec 15, 2026) [rulings6].

```
<div id="augmentrart-settings" data-click-placement="exact" hidden></div>
```

It is ordinary HTML, so download, embed, render, versions and undo carry it with no change. No column, table or migration. LIKELY; proving step (S6-01): a unit test that writes a value, reads it back and finds it in `buildPieceDocument`.

The registry is plain data in `src/core/pieceRegistry.ts`, with `readSetting` and `writeSetting`. Its entries are listed below:

| Plain name | Part | Allowed values | Default |
|---|---|---|---|
| Where new things appear when you click | settings (`data-click-placement`) | `exact`, `top`, `middle`, `bottom` | `exact` |
| Camera | settings (`data-camera-overlay`) | off, on | off |
| Where the camera shows | settings (`data-camera-placement`) | overlay, background | overlay |
| Instrument | settings (`data-instrument`) | none, synth, amsynth, fmsynth, membranesynth, metalsynth, plucksynth, duosynth | none |
| Move with your hand | settings (`data-hand-motion`) | off, on | off |
| Piece kind | settings (`data-piece-kind`) | auto, 2d, 3d | auto |

`exact` is Rule A: the new thing lands where the artist clicked. CONFIRMED (owner ruling, Dec 15, 2026). The named areas are the top, middle and bottom thirds, CONFIRMED (owner ruling, Dec 15, 2026) [rulings6]; that the click's height is mapped into the third and the sideways place is kept is ASSUMPTION. A named area is set only when the artist asks. A missing element or an unknown value reads as `exact`. A piece gains a stored value only when its artist or the repair sets one.

S8-04 adds camera overlay (off/on), camera placement (overlay/background), instrument (none or a synth family), hand motion (off/on), and piece kind (auto/2d/3d). Their defaults are off, overlay, none, off and auto. Each control except piece kind has an immersive attribute, with absence or `same` inheriting the regular value. CONFIRMED [S8-04] for the shared registry and editor controls. PHP placement and instrument spellings were read from the reference helpers. The mapping to these attributes is ASSUMPTION [S8-04]. Both editor and AI use the registry functions. The AI checks every registered attribute and permits only valid settings changes on the Settings target.

**Ruled, not yet built (Dec 17, 2026):** slice 9 is the home of the sonic depth set: effects nodes, microphone voice, customizable instruments with scale and genre presets, per-visitor voice overrides, ambient and step modes, and movement sonification. CONFIRMED (owner ruling, Dec 17, 2026).

A function that only free code provides keeps code-level parity (the editor's one state) until a repeating pattern earns a registry entry. CONFIRMED (owner ruling, Dec 15, 2026).

## The click helper

`buildPieceDocument` adds one small platform script before the piece's own script. It defines `window.augmentrartPoint(event, area)`, which answers `{ x, y, xPercent, yPercent }` for a click or pointer event, measured from the `area` element (from the frame when none is given), after applying the click placement value read from the settings element. The script text lives in `src/core/clickHelper.ts`.

- Editor preview, piece page, embed, render route and download all build through `buildPieceDocument`, so all five get the same helper. CONFIRMED [main6: `previewDocument.ts`, `PieceFrame.tsx`, `routes.ts`, the download route].
- The piece format and stored code do not change. An existing piece gains an unused function and behaves as before. LIKELY; S6-01 proves it by comparing documents.
- The creation instructions tell the model to use the helper and never to compute click positions itself. That is asked, not enforced. ASSUMPTION; the click test shows whether it holds.

## The two doors and the repair

- **Manual door.** The editor's plain control reads and writes the value with the core functions, into the editor's one state. Save makes a new version. The editor reads `GET /api/ai/status` to disable the repair button while AI is off. Its read-only **Platform code** panel shows `CLICK_HELPER_SCRIPT` and the settings element, which the screen finds with the browser's `DOMParser` for display only; no value rule is in the screen.
- **AI door.** For target `settings`, the server adds the settings element (at its default) to the code it sends if it is missing, and the instructions say to change only that element's value for click placement. A result that changes the value must change nothing else and must hold an allowed value, or it answers `422 ai_no_change`. A piece whose script does not call the helper answers `422 needs_click_repair`. The answer shape `{ edits }` is unchanged, ASSUMPTION for the checks and error codes. The AI door rejects changes to registry values unless the Settings target is chosen. CONFIRMED (owner ruling, Dec 15, 2026) [rulings6].
- **Repair.** `POST /api/ai/pieces/:slug/repairs/click-placement` `{ baseVersionId }` runs one edit on the `js` part: the model returns find/replace edits under fixed instructions in core. The repair keeps an existing valid settings value and writes `exact` only when the element is absent or its value is invalid. It is one AI run (`ai_runs.kind` = `edit`), saved as a normal new version with provenance. A result that does not call the helper saves nothing. CONFIRMED (owner ruling) for the label, the one run and the new version; the route shape is ASSUMPTION. That `mistral-small-latest` rewrites the diagnosed code correctly is ASSUMPTION; proving step: three real runs on the Blue Hour Garden fixture in S6-02.

## Click test

A Playwright spec loads a piece document, clicks at 25, 50 and 75 percent of the height and compares the click point with the anchor of each new element: the corner its placement sets. For an element placed with `left` and `top` that is the box's top-left corner; for one placed with `left` and `bottom` (the ripple) it is the bottom-left corner. More than 8 pixels from the anchor is a named finding. CONFIRMED (owner ruling, Dec 16, 2026). An earlier form compared the element's centre, which failed a perfectly placed 12-pixel element at 8.49 pixels. A piece that draws only on a canvas adds no element and is reported as not measured, never as passed. CONFIRMED for the three heights and the named finding [starter6]. "In the review step" means this spec, run at the slice review, not a screen in the app: CONFIRMED (owner ruling, Dec 15, 2026) [rulings6]. The tolerance is ASSUMPTION.

## Posts

A post is a title (1 to 80 characters) and plain text (1 to 5,000 characters, line breaks kept, no HTML or markdown), with an optional link to one of the author's own Published pieces. The text shape, the 5,000 characters and the link are CONFIRMED (owner ruling, Dec 15, 2026) [rulings6]; the title limit is ASSUMPTION.

**Migration `0011_posts.sql`** (the last on `main` is `0010_ai_runs.sql`, CONFIRMED [main6]):

- `posts`: `id`, `slug` unique, `artist_id`, `status` (`draft`, `published`), `current_version_id`, `created_at`, `updated_at`, `deleted_at`.
- `post_versions`: `id`, `post_id`, `version_number`, `title`, `body`, `piece_id` null, `created_at`; unique on post and number.

Every change writes a new version and moves the pointer; a version is never edited. CONFIRMED (graph rulings, Dec 11, 2026) as the rule, and for posts: versions are kept, with no history screen; a post is draft or published, and a saved change to a published post is live at once. CONFIRMED (owner ruling, Dec 15, 2026) [rulings6]. Rules in `src/core/postRules.ts`, SQL in `src/server/db/postStore.ts`. A post is public when `published`, not deleted and its artist not deleted. The piece link shows only while that piece is public. Any signed-in artist can post, with no daily limit. CONFIRMED (owner ruling, Dec 15, 2026) [rulings6].

A post response also carries `updatedAt`, the time of the last change (`posts.updated_at`, which a save, a status move and an admin delete or restore all set). The post page shows it as the post's date. The page reads the artist's name from `GET /api/artists/:slug` and the piece card's title from `GET /api/pieces/:slug`. CONFIRMED (S6-06 build).

## Reactions, and the edges-table point

One kind, `love`, on a piece or a post. Signed-in artists only; a second press removes it; counts are public and names are not shown. CONFIRMED (owner ruling, Dec 15, 2026) [rulings6].

**Migration `0012_reactions.sql`:** `reactions`: `id`, `artist_id`, `piece_id` null, `post_id` null, `kind` (checked), `created_at`, `deleted_at`; exactly one of `piece_id` and `post_id` is set; one row per artist, target and kind (two partial unique indexes). Removing sets `deleted_at`; reacting again clears it, so nothing is hard-deleted. Counts leave out deleted rows and deleted artists. Rules in `src/core/reactionRules.ts`, SQL in `src/server/db/reactionStore.ts`.

**No edges table.** The Dec 11 record says an edges table earns its place when reactions arrive [graph]. This plan keeps it out: a `reactions` row is itself the link stored as data, with foreign keys; a count is one indexed query; an edges table would be a second, derived copy to keep in step, with no read that needs it. It is reconsidered with a fork feature or a measured slow read. This replaces the Dec 11 expectation. CONFIRMED (owner ruling, Dec 15, 2026) [rulings6].

## Feed rules

The feed holds Published pieces and published posts together, readable signed out. The contents, the filter and sort choices and the meaning of "newest" are CONFIRMED (owner ruling, Dec 15, 2026) [rulings6]; the tie order, page size and item fields are ASSUMPTION. `src/core/feedRules.ts` holds the choices and the order:

- Show: **Everything** (default), **Pieces**, **Posts**.
- Sort: **Newest first** (default), **Oldest first**, **Most loved**.
- "Newest" means last changed (`updated_at`), as the universe orders pieces today. Ties go by time, then kind, then slug.
- 24 items, then **More**.

`src/server/db/feedStore.ts` follows the same order in SQL, and a test compares the two. An item carries kind, slug, title, artist name and slug, updated time and love count. Posts also carry the first 20 words. Most loved ties use newest time, then kind and slug. No piece code is sent and no frame runs in the feed. CONFIRMED (S6-09 build and ordering tests).

## Routes, slice 6

| Route | Auth |
|---|---|
| `POST /api/ai/pieces/:slug/repairs/click-placement` | signed in, owner |
| `GET, POST /api/writing/posts`; `GET, DELETE /api/writing/posts/:slug` | signed in, owner |
| `POST /api/writing/posts/:slug/versions`, `.../status` | signed in, owner |
| `GET /api/posts/:slug` | public |
| `GET /api/pieces/:slug/love` | signed in |
| `GET /api/posts/:slug/love` | signed in |
| `POST, DELETE /api/pieces/:slug/love` | signed in |
| `POST, DELETE /api/posts/:slug/love` | signed in |
| `GET /api/feed?show=&sort=&offset=` | public |
| `GET /api/admin/posts`, `PATCH /api/admin/posts/:slug` `{ deleted }` | admin |

The writing and piece/post love routes use `clerkMiddleware`; public reads stay outside it. Counts accompany public piece and post reads, including the piece list and artist page. POST and DELETE are idempotent. CONFIRMED (S6-07 build). GET answers the caller's own `{ loved, loveCount }` for a public target, so the pressed state survives a reload; it answers 401, 404, 410 and 503 as the guard does. CONFIRMED (S6-08 build). New routers mount before the admin router, which answers 404 to anything that reaches it. CONFIRMED [main6: `src/server/app.ts`, `features/admin/routes.ts`]. A post that is not the caller's answers 404. A visitor's reaction answers 401. ASSUMPTION for the shapes.

**Moderation.** The admin lists, soft-deletes and restores posts. Deleting an artist hides their posts and drops their reactions from counts by the join. Reactions have no screen of their own. No report button. CONFIRMED (owner ruling, Dec 15, 2026) [rulings6].

## Profile sync

**Deferred; no issue.** Other people see a post author's name, address and accent, all of which live in our `artists` table and are not read again from Clerk after creation. CONFIRMED [main6: `identityStore.ts`; slice 2, "Lazy artist creation"]. Only the opt-in photo comes from Clerk, refreshed on the artist's own `GET /api/me`; a stale photo is the whole cost. A webhook would add a public endpoint, a secret and a retry path for that. It is reconsidered if an account removed in Clerk must hide its content without the admin, or a live walk shows stale photos matter.

## Feature folders and files, slice 6

```
src/core/pieceRegistry.ts, clickHelper.ts, postRules.ts, reactionRules.ts, feedRules.ts
src/server/db/postStore.ts, reactionStore.ts, feedStore.ts
src/server/db/migrations/0011_posts.sql, 0012_reactions.sql
src/server/features/posts/, reactions/, feed/
src/web/features/posts/, reactions/, feed/
```

Features do not import each other; the reaction button reaches the piece page, post page and feed as a prop from `App.tsx`. CONFIRMED that the boundary test requires this [`tests/boundaries.test.ts`].

## Platform goal, slice 6

No piece format change and no new file type. All rules are in core; screens show data and send actions; calls are relative `/api` paths with a token header. A desktop or mobile app would use the same API, and a shell that does not load pages from our server needs the server address setting already named in slice 5. LIKELY. S6-12 lists anything that would block a web view.

## Slice 14 media assets (complete and live)

Planned by S14-00, Dec 22, 2026; entries in `docs/ISSUES.md`, S14-00 to S14-07. **Complete and live (Dec 23, 2026).** Entries S14-00 to S14-09 are closed and GitHub issues #184 to #193 are closed. `main` is `52d53276`, with 547 status lines and slice 14 at 0 Open / 32 Closed. Migration `0017` is in production, and the media helper contract is live (`AugmentrMedia.loadTexture()` / `loadModel()`).

- **File states:** image and model uploads are stored as drafts and become ready when the owner adds a title and alt text. Migration `0017` adds `files.title`, `files.alt_text`, `files.confirmed_at`, widens the content-type check for GIF and WebP, and adds `piece_versions.media_refs`. No new table.
- **Media reference:** `media_refs` is a JSON list of `{ fileId, intent, sortOrder }`, default empty, so older versions read as no references. No position, scale or rotation: placement lives in the piece code. Every version write path carries it. It is never in a public response. Public file access still follows the code, not the list.
- **Gate:** one core function (file kind against `pieceKind()`), run at pick, at save and before generation (before a run is reserved). A model is refused on a 2D piece with content; an empty piece accepts either.
- **AI:** media policy and per-kind capability text live in core, apart from any provider. Generated code writes each asset's literal `/files/<id>` address, which preview tokens and downloads depend on.
- **Media helper:** served by this app under `/vendor/`, loads image textures and GLB or glTF models; a loaded model is recentred and rescaled so its largest dimension is 3 units.

---

# Future work standing rules

Ruled Dec 16, 2026. They bind slices 7 to 21 and all later work. Every rule here is CONFIRMED (owner rulings, Dec 16, 2026). The slice map is in `docs/ISSUES.md`, "Future slices".

## Maintainability is the goal

A change passes on maintainability when:

- a new reader can find the rule,
- a change can be made in one place,
- the change can be tested alone, and
- an old path can be retired clean.

Code removal, code counts and vector-space size are checks and evidence only. They are never targets and never a pass line. Reviews report paths added, paths removed, fields and states added, and dependencies added, as evidence, with a plain reason for any net growth.

## Smallest space test

A check, under the rule above. A new feature first tries the path that exists. A new field, state, setting or dependency must prove that no current one can hold the case.

## Safe removal

- A **code map** stands in this document (below).
- Removal needs **four-part use proof:** code search, route list, tests, and the live log window where relevant.
- **Character tests** lock current behaviour before an inner change.
- Removal is **one complete step:** the code, its tests (removed or moved), settings and config lines, document lines, and its package if nothing else uses it.
- A replacement path gets its removal issue **in the same slice**. No dual path crosses a slice end without an owner ruling.
- Nothing is deleted until all checks pass.
- Data keeps soft delete only. Removed code is recovered through git history.

## Layer guards

- Core imports no web or server code.
- Web calls core rules and server routes only.
- Routes stay thin and call a store or a service.
- AI calls go through the one provider door in `src/server/ai/` only.
- Each algorithm has one home and a stated bound, with timing tests where slice 4 found the stall class: upload parsing, AI edit matching, feed reads.
- The sandbox rule holds: `allow-scripts` only, never `allow-same-origin` for the regular piece view.

## Code map (S7-01)

Built by S7-01 at `91ce6fc2` (Dec 16, 2026). One line for each of the 193 tracked files in `src/` and `tests/`. CONFIRMED by reading the source; test files were read by test name and imports. "Called by" names direct callers; "tests" means a unit or browser test also imports it.

### Core (`src/core/`): plain rules, no web or server code

| File | One job | Layer | Called by |
|---|---|---|---|
| `src/core/aiEdit.ts` | applies the AI find-and-replace pairs to piece code | core | ai routes; tests |
| `src/core/aiInstructions.ts` | the AI system instructions and the click-repair text | core | `ai/generate.ts`, ai routes; tests |
| `src/core/aiRules.ts` | AI targets, limits, prompt and answer checks, AI error codes | core | `ai/generate.ts`, `ai/stub.ts` types, ai routes, `aiStore.ts`, `aiEdit.ts`, `workspaceStore.ts`; tests |
| `src/core/artistAccent.ts` | the fixed accent list | core | identity routes, `AccountPage`, `ArtistPage`; tests |
| `src/core/artistProfile.ts` | artist name, address and bio rules; slug from a name | core | identity routes, `identityStore.ts` (type); tests |
| `src/core/clickHelper.ts` | the script every piece gets for click positions | core | `pieceDocument.ts`, `EditorPage`; tests |
| `src/core/feedRules.ts` | feed choices, page size, item shapes, sort order | core | `feedStore.ts`, feed routes, `FeedPage`, `feedApi.ts`; tests |
| `src/core/fileAccess.ts` | matches app-relative file addresses and adds preview tokens | core | `previewDocument.ts`, `pieceDownload.ts`; tests |
| `src/core/piece.ts` | piece, version and artist types; `isPublicPiece` | core | stores and `pieceDocument.ts` (types); `isPublicPiece` only from a test |
| `src/core/pieceDocument.ts` | builds the one HTML page for a piece | core | `routes.ts` (render), download routes, `PieceFrame`, `previewDocument.ts`; tests |
| `src/core/pieceDownload.ts` | puts media and the 3D script inside a downloaded piece | core | download routes; tests |
| `src/core/pieceInsert.ts` | adds a picture or 3D model to piece code | core | `EditorPage`; tests |
| `src/core/pieceRegistry.ts` | the piece settings registry | core | ai routes, `EditorPage`; tests |
| `src/core/pieceRules.ts` | piece title and slug rules | core | ai, editor and workspace routes, `workspaceStore.ts`; tests |
| `src/core/postRules.ts` | post text rules | core | posts routes, `PostWritePage`, `postStore.ts` (types); tests |
| `src/core/publishRules.ts` | allowed status moves and description length | core | publishing routes; tests |
| `src/core/reactionRules.ts` | the one reaction kind and its targets | core | `reactionStore.ts`, reaction routes |
| `src/core/uploadRules.ts` | reads upload bytes for type; size cap; name cut | core | uploads routes, `UploadsPage` (cap); tests |
| `src/core/versionRules.ts` | version code size limit and undo target | core | editor and ai routes, `editorStore.ts`; tests |
| `src/core/templates/index.ts` | the starter template list | core | workspace routes, `workspaceStore.ts`, `WorkspacePage`; tests |
| `src/core/templates/aframe.ts` | A-Frame starter | core | `templates/index.ts` |
| `src/core/templates/c2.ts` | c2.js starter | core | `templates/index.ts` |
| `src/core/templates/p5.ts` | p5.js starter | core | `templates/index.ts` |
| `src/core/templates/svg.ts` | SVG starter | core | `templates/index.ts` |
| `src/core/templates/threejs.ts` | three.js starter (library from a CDN) | core | `templates/index.ts` |

### Server: start, wiring, shared (`src/server/`)

| File | One job | Layer | Called by |
|---|---|---|---|
| `src/server/index.ts` | reads the environment, builds every store, starts the server | server | `npm start`, `npm run dev:server` |
| `src/server/app.ts` | wires Clerk, routes, the vendor script, static files and the 413 answer | server | `index.ts`; tests |
| `src/server/routes.ts` | public piece, render and artist reads | server | `app.ts`; tests |
| `src/server/requireArtist.ts` | turns a session into an artist id or a named refusal | server | ai, download, editor, posts, publishing, reaction, upload and workspace routes |
| `src/server/fileToken.ts` | signs and checks the one-hour file token | server | uploads routes; tests |

### Server: feature routes (`src/server/features/`), each wired by `app.ts`

| File | One job | Layer | Called by |
|---|---|---|---|
| `src/server/features/admin/routes.ts` | admin lists and soft delete; also answers 404 for any unknown `/api` path (registered last) | server feature | `app.ts`; tests |
| `src/server/features/ai/routes.ts` | AI status, create, edit and click repair; run accounting | server feature | `app.ts`; tests |
| `src/server/features/directory/routes.ts` | public artist directory | server feature | `app.ts`; tests |
| `src/server/features/download/routes.ts` | owner download of one piece | server feature | `app.ts`; tests |
| `src/server/features/editor/routes.ts` | read, rename, save, undo, restore, remove version | server feature | `app.ts`; tests |
| `src/server/features/feed/routes.ts` | public feed | server feature | `app.ts`; tests |
| `src/server/features/identity/routes.ts` | own profile read, change and delete; artist creation on first call | server feature | `app.ts`; tests |
| `src/server/features/posts/routes.ts` | public post read and owner post writing | server feature | `app.ts`; tests |
| `src/server/features/publishing/routes.ts` | status moves and description | server feature | `app.ts`; tests |
| `src/server/features/reactions/routes.ts` | love read, add and remove | server feature | `app.ts`; tests |
| `src/server/features/uploads/routes.ts` | upload, list, delete and serve files | server feature | `app.ts`; tests |
| `src/server/features/workspace/routes.ts` | own piece list, create and delete | server feature | `app.ts`; tests |

### Server: AI and file storage

| File | One job | Layer | Called by |
|---|---|---|---|
| `src/server/ai/generate.ts` | the one AI call path: provider choice, answer checks, error naming | data and AI | `index.ts`, ai routes (types); tests |
| `src/server/ai/providers/mistral.ts` | the Mistral adapter | data and AI | `ai/generate.ts` |
| `src/server/ai/stub.ts` | the fixture provider for tests | data and AI | `ai/generate.ts` |
| `src/server/storage/fileStorage.ts` | storage interface, file ids and object names | data and AI | uploads and download routes, both adapters; tests |
| `src/server/storage/appStorage.ts` | Replit App Storage adapter; chooses the adapter | data and AI | `index.ts`; tests |
| `src/server/storage/diskStorage.ts` | folder adapter for local use | data and AI | `appStorage.ts`; tests |

### Data (`src/server/db/`): the only place that imports `pg`

| File | One job | Layer | Called by |
|---|---|---|---|
| `src/server/db/adminStore.ts` | admin lists and soft delete | data | `index.ts`, admin routes; tests |
| `src/server/db/aiStore.ts` | `ai_runs`: reserve, finish, remaining | data | `index.ts`, ai routes; tests |
| `src/server/db/directoryStore.ts` | listed artists | data | `index.ts`, directory routes; tests |
| `src/server/db/editorStore.ts` | own piece read, save, undo, restore, version remove | data | `index.ts`, editor, ai and download routes; tests |
| `src/server/db/feedStore.ts` | the feed query | data | `index.ts`, feed routes; tests |
| `src/server/db/fileStore.ts` | `files` rows, "used in", public check | data | `index.ts`, upload and download routes; tests |
| `src/server/db/identityStore.ts` | artist rows by sign-in id | data | `index.ts`, identity routes; tests |
| `src/server/db/ownerLookup.ts` | sign-in id to artist id | data | `index.ts`, `requireArtist.ts`; tests (types) |
| `src/server/db/postStore.ts` | posts and post versions | data | `index.ts`, posts routes; tests |
| `src/server/db/publishingStore.ts` | status and description writes | data | `index.ts`, publishing routes; tests |
| `src/server/db/reactionStore.ts` | reactions and the shared love-count SQL | data | `index.ts`, reaction routes, `store.ts`, `feedStore.ts`, `postStore.ts`; tests |
| `src/server/db/store.ts` | public gallery, piece and artist reads | data | `index.ts`, `routes.ts`; tests |
| `src/server/db/workspaceStore.ts` | own piece list, draft create, soft delete | data | `index.ts`, workspace and ai routes; tests |
| `src/server/db/migrate.ts` | runs numbered migrations once each | data | `setup.ts`; tests |
| `src/server/db/setup.ts` | migrate, then seed | data | `npm run db:setup` (`.replit` run and deploy); tests |
| `src/server/db/seedData.ts` | seed artists and pieces | data | `setup.ts`; `tests/e2e/public.spec.ts` |

### Data: migrations (all run by `migrate.ts`)

| File | One job | Layer | Called by |
|---|---|---|---|
| `src/server/db/migrations/0001_slice1_schema.sql` | `artists`, `pieces`, `piece_versions` | data | `migrate.ts` |
| `src/server/db/migrations/0002_identity_clerk_link.sql` | `artists.clerk_user_id` | data | `migrate.ts` |
| `src/server/db/migrations/0003_soft_delete.sql` | `deleted_at` on pieces and artists | data | `migrate.ts` |
| `src/server/db/migrations/0004_version_graph.sql` | version parent and soft delete | data | `migrate.ts` |
| `src/server/db/migrations/0005_directory_consent.sql` | `artists.directory_listed` | data | `migrate.ts` |
| `src/server/db/migrations/0006_artist_photo.sql` | artist photo and its consent | data | `migrate.ts` |
| `src/server/db/migrations/0007_piece_library.sql` | `pieces.library` | data | `migrate.ts` |
| `src/server/db/migrations/0008_artist_accent.sql` | `artists.accent` | data | `migrate.ts` |
| `src/server/db/migrations/0009_files.sql` | `files` | data | `migrate.ts` |
| `src/server/db/migrations/0010_ai_runs.sql` | `ai_runs` | data | `migrate.ts` |
| `src/server/db/migrations/0011_posts.sql` | `posts`, `post_versions` | data | `migrate.ts` |
| `src/server/db/migrations/0012_reactions.sql` | `reactions` | data | `migrate.ts` |

### Interface: shell and shared (`src/web/`)

| File | One job | Layer | Called by |
|---|---|---|---|
| `src/web/main.tsx` | mounts the app, with Clerk when a key is built in | interface | `index.html` |
| `src/web/App.tsx` | all screen routes; hands each screen its API and buttons | interface | `main.tsx` |
| `src/web/api.ts` | public gallery, piece and artist calls | interface | home, piece, artist, embed and post screens |
| `src/web/styles.css` | all styles | interface | `main.tsx` |
| `src/web/universeLayout.ts` | colour and planet placement from a slug | interface | `GridView`, `UniverseView`; tests |
| `src/web/components/GridView.tsx` | piece cards | interface | `GalleryHome`, `ArtistPage` |
| `src/web/components/UniverseView.tsx` | pieces as planets | interface | `GalleryHome` |
| `src/web/components/PieceFrame.tsx` | sandboxed piece frame and its failure panel | interface | `PiecePage`, `EmbedPage` |
| `src/web/screens/GalleryHome.tsx` | home: universe and grid | interface | route `/` |
| `src/web/screens/PiecePage.tsx` | one public piece | interface | route `/piece/:slug` |
| `src/web/screens/ArtistPage.tsx` | one public artist | interface | route `/artist/:slug` |

### Interface: features (`src/web/features/`), imported only by `App.tsx` or their own folder

| File | One job | Layer | Called by |
|---|---|---|---|
| `src/web/features/admin/AdminPage.tsx` | admin screen | interface feature | route `/admin` |
| `src/web/features/admin/adminApi.ts` | admin calls | interface feature | `App.tsx` |
| `src/web/features/create/CreatePage.tsx` | make a piece with a prompt | interface feature | route `/workspace/create` |
| `src/web/features/create/createApi.ts` | AI status and create calls | interface feature | `App.tsx` |
| `src/web/features/directory/DirectoryPage.tsx` | artist directory | interface feature | route `/artists` |
| `src/web/features/directory/directoryApi.ts` | directory call | interface feature | `App.tsx` |
| `src/web/features/download/DownloadButton.tsx` | download button | interface feature | `App.tsx` (workspace and piece page) |
| `src/web/features/download/OwnerDownload.tsx` | shows owner-only actions | interface feature | `App.tsx` (piece page) |
| `src/web/features/download/downloadApi.ts` | piece file and ownership calls | interface feature | `App.tsx` |
| `src/web/features/editor/EditorPage.tsx` | piece editor | interface feature | route `/workspace/piece/:slug` |
| `src/web/features/editor/EditorPreview.tsx` | editor preview frame | interface feature | `App.tsx` into `EditorPage` |
| `src/web/features/editor/FilePicker.tsx` | pick a picture or model | interface feature | `App.tsx` into `EditorPage` |
| `src/web/features/editor/editorApi.ts` | editor, file list and AI edit calls | interface feature | `App.tsx` |
| `src/web/features/editor/previewDocument.ts` | preview page with file tokens | interface feature | `App.tsx`; tests |
| `src/web/features/embed/EmbedCode.tsx` | embed code box | interface feature | `App.tsx` (piece page) |
| `src/web/features/embed/EmbedPage.tsx` | one piece for another site | interface feature | route `/embed/:slug` |
| `src/web/features/feed/FeedPage.tsx` | feed screen | interface feature | route `/feed` |
| `src/web/features/feed/feedApi.ts` | feed call | interface feature | `App.tsx` |
| `src/web/features/identity/AccountPage.tsx` | profile and account delete | interface feature | route `/account` |
| `src/web/features/identity/AuthControls.tsx` | sign-in and account corner | interface feature | `App.tsx` |
| `src/web/features/identity/SecurityPage.tsx` | Clerk security screen | interface feature | route `/account/security` |
| `src/web/features/identity/SignInPage.tsx` | sign in | interface feature | route `/sign-in` |
| `src/web/features/identity/SignUpPage.tsx` | sign up | interface feature | route `/sign-up` |
| `src/web/features/identity/identityApi.ts` | `/api/me` calls | interface feature | `App.tsx` |
| `src/web/features/posts/PostPage.tsx` | one public post | interface feature | route `/post/:slug` |
| `src/web/features/posts/PostWritePage.tsx` | write a post | interface feature | routes `/workspace/posts/new` and `/:slug` |
| `src/web/features/posts/PostsPage.tsx` | own posts list | interface feature | route `/workspace/posts` |
| `src/web/features/posts/postsApi.ts` | post calls | interface feature | `App.tsx` |
| `src/web/features/publishing/PublishPage.tsx` | publish screen | interface feature | route `/workspace/piece/:slug/publish` |
| `src/web/features/publishing/publishingApi.ts` | publishing calls | interface feature | `App.tsx` |
| `src/web/features/reactions/LoveButton.tsx` | love button | interface feature | `App.tsx` into piece, post and feed screens |
| `src/web/features/reactions/loveApi.ts` | love calls | interface feature | `App.tsx` |
| `src/web/features/uploads/UploadsPage.tsx` | own files | interface feature | route `/workspace/uploads` |
| `src/web/features/uploads/uploadsApi.ts` | upload, list and delete calls | interface feature | `App.tsx` |
| `src/web/features/workspace/WorkspacePage.tsx` | own pieces | interface feature | route `/workspace` |
| `src/web/features/workspace/workspaceApi.ts` | workspace calls | interface feature | `App.tsx` |

### Tests: unit and route (`tests/`)

| File | One job | Layer | Called by |
|---|---|---|---|
| `tests/adminRoutes.test.ts` | admin guard, fields and soft delete routes | test | `npm test` |
| `tests/adminStore.test.ts` | admin soft delete against public and workspace reads (database) | test | `npm test` |
| `tests/aiEdit.test.ts` | find-and-replace rules | test | `npm test` |
| `tests/aiGenerate.test.ts` | provider choice, outcomes and fail-closed cases | test | `npm test` |
| `tests/aiRoutes.test.ts` | AI routes, limits, error shapes, run finishing | test | `npm test` |
| `tests/aiRules.test.ts` | AI targets, limits and answer checks | test | `npm test` |
| `tests/aiStore.test.ts` | run reservation limits (database) | test | `npm test` |
| `tests/artistAccent.test.ts` | accent list and contrast | test | `npm test` |
| `tests/artistProfile.test.ts` | profile rules and slug | test | `npm test` |
| `tests/boundaries.test.ts` | layer and feature import rules | test | `npm test` |
| `tests/clickHelper.test.ts` | click positions per placement | test | `npm test` |
| `tests/clickParity.test.ts` | manual and AI settings read the same value | test | `npm test` |
| `tests/clickRepair.test.ts` | repair instructions and registry changes | test | `npm test` |
| `tests/directoryRoutes.test.ts` | directory route and consent | test | `npm test` |
| `tests/directoryStore.test.ts` | listed live artists only (database) | test | `npm test` |
| `tests/downloadRoutes.test.ts` | media swap and owner-only download | test | `npm test` |
| `tests/editorParity.test.ts` | preview equals the piece document | test | `npm test` |
| `tests/editorRoutes.test.ts` | editor guard, answers and the 1 MB limit | test | `npm test` |
| `tests/editorStore.test.ts` | version graph and concurrent saves (database) | test | `npm test` |
| `tests/feedRules.test.ts` | feed choices and order | test | `npm test` |
| `tests/feedStore.test.ts` | feed query and route (database) | test | `npm test` |
| `tests/fileAccess.test.ts` | token in preview text and token checks | test | `npm test` |
| `tests/fileRoutes.test.ts` | file serving access rule | test | `npm test` |
| `tests/fileStorage.test.ts` | folder adapter and object names | test | `npm test` |
| `tests/fileStore.test.ts` | file isolation and "used in" (database) | test | `npm test` |
| `tests/identityRoutes.test.ts` | profile routes, delete, consent | test | `npm test` |
| `tests/identityStore.test.ts` | one artist per sign-in under concurrency (database) | test | `npm test` |
| `tests/migrate.test.ts` | migration ledger, shape and rollback (database) | test | `npm test` |
| `tests/pieceDocument.test.ts` | built page and public-piece rule | test | `npm test` |
| `tests/pieceInsert.test.ts` | picture and model insert, escaping | test | `npm test` |
| `tests/pieceRegistry.test.ts` | settings registry read and write | test | `npm test` |
| `tests/pieceRules.test.ts` | title and slug rules | test | `npm test` |
| `tests/postRoutes.test.ts` | post writing ownership and validation | test | `npm test` |
| `tests/postRules.test.ts` | post text limits | test | `npm test` |
| `tests/postStore.test.ts` | post versions, visibility, moderation (database) | test | `npm test` |
| `tests/publishRules.test.ts` | status moves and description limit | test | `npm test` |
| `tests/publishingRoutes.test.ts` | publishing route answers | test | `npm test` |
| `tests/publishingStore.test.ts` | status changes against public reads (database) | test | `npm test` |
| `tests/reactionRoutes.test.ts` | love routes and hidden targets (database) | test | `npm test` |
| `tests/reactionStore.test.ts` | idempotent love and counts (database) | test | `npm test` |
| `tests/routes.test.ts` | public piece and artist routes | test | `npm test` |
| `tests/store.test.ts` | setup twice and public reads (database) | test | `npm test` |
| `tests/templates.test.ts` | template versions and documents | test | `npm test` |
| `tests/universeLayout.test.ts` | stable, non-overlapping planets | test | `npm test` |
| `tests/uploadRoutes.test.ts` | upload, reject, clean up, delete | test | `npm test` |
| `tests/uploadRules.test.ts` | byte inspection and its time bound | test | `npm test` |
| `tests/vendorRoute.test.ts` | the 3D element script route | test | `npm test` |
| `tests/versionRules.test.ts` | code size limit and undo target | test | `npm test` |
| `tests/workspaceRoutes.test.ts` | workspace guard, list, create, delete | test | `npm test` |
| `tests/workspaceStore.test.ts` | unique drafts and soft delete (database) | test | `npm test` |

### Tests: fixtures

| File | One job | Layer | Called by |
|---|---|---|---|
| `tests/fixtures/blueHourGarden.ts` | a piece with the old click fault | test fixture | `e2e/clicks.spec.ts` |
| `tests/fixtures/uploadBytes.ts` | small PNG, JPEG, glTF and GLB bytes | test fixture | upload, store and e2e tests |

### Tests: browser (`tests/e2e/`)

| File | One job | Layer | Called by |
|---|---|---|---|
| `tests/e2e/accent.spec.ts` | choose and reset an accent | browser test | `npm run test:e2e` |
| `tests/e2e/admin.spec.ts` | admin guard, delete and restore | browser test | `npm run test:e2e` |
| `tests/e2e/ai.spec.ts` | stubbed create, edit, errors and limits | browser test | `npm run test:e2e` |
| `tests/e2e/auth.setup.ts` | signs in the test user and saves the session | browser test | `npm run test:e2e` |
| `tests/e2e/auth.spec.ts` | signed-out screens and the account flow | browser test | `npm run test:e2e` |
| `tests/e2e/clickControl.spec.ts` | click control and repair in the editor | browser test | `npm run test:e2e` |
| `tests/e2e/clicks.spec.ts` | clicks before and after repair, preview and download | browser test | `npm run test:e2e` |
| `tests/e2e/directory.spec.ts` | directory and photo consent | browser test | `npm run test:e2e` |
| `tests/e2e/editor.spec.ts` | save, undo, restore, stale save | browser test | `npm run test:e2e` |
| `tests/e2e/embed.spec.ts` | embed page and owner embed code | browser test | `npm run test:e2e` |
| `tests/e2e/feed.spec.ts` | feed browsing, sort and visibility | browser test | `npm run test:e2e` |
| `tests/e2e/posts.spec.ts` | write, publish and read a post | browser test | `npm run test:e2e` |
| `tests/e2e/public.spec.ts` | signed-out universe, piece, artist and directory | browser test | `npm run test:e2e` |
| `tests/e2e/publishing.spec.ts` | publish, unpublish, archive | browser test | `npm run test:e2e` |
| `tests/e2e/reactions.spec.ts` | love as visitor and member | browser test | `npm run test:e2e` |
| `tests/e2e/templates.spec.ts` | each starter runs in editor and public page | browser test | `npm run test:e2e` |
| `tests/e2e/uploads.spec.ts` | upload, attach, publish, protect, delete | browser test | `npm run test:e2e` |
| `tests/e2e/workspace.spec.ts` | create, list and delete a piece | browser test | `npm run test:e2e` |

## Route list (S7-01)

Every server route and the screen code that calls it. CONFIRMED by code search; every route has a caller.

| Route | Called by |
|---|---|
| `GET /api/pieces`, `GET /api/pieces/:slug`, `GET /api/artists/:slug` | `web/api.ts`; `loveApi.ts` for the public love count |
| `GET /api/pieces/:slug/render` | the "Open on its own" link on `PiecePage` |
| `GET`, `PATCH`, `DELETE /api/me` | `identityApi.ts` |
| `GET`, `POST /api/workspace/pieces`; `DELETE .../:slug` | `workspaceApi.ts` |
| `GET`, `PATCH /api/editor/pieces/:slug`; `POST .../versions`, `.../undo`, `.../restore`; `DELETE .../versions/:id` | `editorApi.ts`; `downloadApi.ts` (ownership check) |
| `GET`, `POST .../status`, `PATCH /api/publishing/pieces/:slug` | `publishingApi.ts` |
| `GET /api/ai/status`; `POST /api/ai/pieces`; `POST .../:slug/edits`; `POST .../:slug/repairs/click-placement` | `createApi.ts`, `editorApi.ts` |
| `GET /api/download/pieces/:slug` | `downloadApi.ts` |
| `GET`, `POST /api/uploads`; `DELETE /api/uploads/:id` | `uploadsApi.ts`; `editorApi.ts` (list) |
| `GET /files/:id` | picker, uploads screen, piece code |
| `GET /vendor/model-viewer.min.js` | piece code from `pieceInsert.ts`; `vite.config.ts` proxies it |
| `GET /api/posts/:slug`; `GET`, `POST /api/writing/posts`; `GET`, `DELETE .../:slug`; `POST .../versions`, `.../status` | `postsApi.ts` |
| `GET`, `POST`, `DELETE /api/pieces/:slug/love` and `/api/posts/:slug/love` | `loveApi.ts` |
| `GET /api/feed` | `feedApi.ts` |
| `GET /api/directory` | `directoryApi.ts` |
| `GET /api/admin/me`, `/artists`, `/pieces`, `/posts`; `PATCH .../artists/:slug`, `/pieces/:slug`, `/posts/:slug` | `adminApi.ts` |

## Field audit (S7-01)

Writers and readers of each column, by file in `src/server/db/` unless named. CONFIRMED by reading the queries. "Never read" means no application code reads it; a person can still read it in the database pane. Seeding (`setup.ts`) is named as "seed".

### `artists`

| Column | Written by | Read by |
|---|---|---|
| `id` | database | joins in every store; `ownerLookup` |
| `slug` | seed; `identityStore` create and update | `store`, `feedStore`, `directoryStore`, `adminStore`, `identityStore`, `postStore` |
| `name` | seed; `identityStore` | the same readers |
| `bio` | seed; `identityStore` | `store` (artist page), `directoryStore`, `identityStore` |
| `created_at` | default | `adminStore` list order only |
| `clerk_user_id` | `identityStore` create | `identityStore`, `ownerLookup` |
| `deleted_at` | `identityStore` soft delete; `adminStore` | every public and owner read |
| `directory_listed` | `identityStore` update | `identityStore`, `directoryStore`, `adminStore` |
| `photo_url` | `identityStore` refresh from Clerk | `identityStore`; `store` and `directoryStore` only when `photo_public` |
| `photo_public` | `identityStore` update | `identityStore`, `store`, `directoryStore` |
| `accent` | `identityStore` update | `identityStore`, `store` (artist page) |

### `pieces`

| Column | Written by | Read by |
|---|---|---|
| `id` | database | joins; `editorStore`, `reactionStore`, `postStore` |
| `slug` | seed; `workspaceStore` create | all piece reads |
| `artist_id` | seed; `workspaceStore` | owner and public joins |
| `title` | seed; `workspaceStore`; `editorStore` rename | public, owner, admin, file and feed reads |
| `description` | seed; `publishingStore` | `store`, `publishingStore` |
| `status` | seed; `workspaceStore` (`draft`); `publishingStore` | public filters, owner lists, `fileStore`, `postStore`, `reactionStore` |
| `current_version_id` | seed; `workspaceStore`; `editorStore` save, undo, restore | public and owner reads |
| `created_at` | default | **never read** |
| `updated_at` | `editorStore`, `publishingStore`, `workspaceStore` delete, `adminStore` | `store` and `feedStore` order, workspace and admin lists |
| `deleted_at` | `workspaceStore`, `adminStore` | every public and owner read |
| `library` | `workspaceStore` create | **never read** |

### `piece_versions`

| Column | Written by | Read by |
|---|---|---|
| `id` | database | `pieces.current_version_id` joins; `editorStore` |
| `piece_id` | seed; `workspaceStore`; `editorStore` | `editorStore` |
| `version_number` | same | `editorStore`, `store` |
| `html_code`, `css_code`, `generated_code` | same | `editorStore`, `store`, `fileStore` (file-use search) |
| `prompt`, `vendor`, `model` | `workspaceStore` and `editorStore` for AI runs | **never read** by the app; `tests/editorStore.test.ts` reads them |
| `created_at` | default | `editorStore` (version list) |
| `parent_version_id` | `editorStore` save and restore; null on a first version | `editorStore` (version list, undo) |
| `deleted_at` | `editorStore` version remove | `editorStore` |

### `files`

| Column | Written by | Read by |
|---|---|---|
| `id` | uploads route through `fileStore.insert` | `fileStore`; matched inside piece code |
| `artist_id`, `object_name`, `role`, `content_type`, `size_bytes`, `original_name`, `created_at` | `fileStore.insert` (`created_at` by default) | `fileStore` records: list, serving, download (`artist_id` for ownership, `object_name` for storage) |
| `deleted_at` | `fileStore.softDelete` | every `fileStore` read |

### `ai_runs`

| Column | Written by | Read by |
|---|---|---|
| `id` | database | `aiStore.finish` |
| `artist_id` | `aiStore.reserve` | `reserve`, `remaining` (limits) |
| `kind` | `reserve` | **never read** |
| `status` | `reserve` (`running`), `finish`, the stale sweep | `reserve`, `remaining` |
| `error` | `finish`, the stale sweep | **never read** by the app |
| `model` | `reserve` | **never read** by the app |
| `input_tokens`, `output_tokens` | `finish` | **never read** by the app |
| `started_at` | default | `reserve` and `remaining` (24-hour window, stale sweep) |
| `finished_at` | `finish`, the stale sweep | **never read** by the app |

**Do real runs hold tokens and times? Recorded (CONFIRMED for successful runs).** Production read by the owner, read-only with editing off, Dec 16, 2026, grouped by status:

| status | rows | input null | input zero | output null | output zero | started null | finished null |
|---|---|---|---|---|---|---|---|
| `done` | 3 | 0 | 0 | 0 | 0 | 0 | 0 |

Production holds no `failed`, `not_sent` or `running` row, so failure paths are not proven by data. Read from code (CONFIRMED):

- A provider failure that returns an answer (refusal, cut-off, empty, bad output) keeps its token counts.
- A thrown provider error or timeout records null tokens: the counts are not known.
- The `catch` in both AI routes calls `finish` with no tokens, so a failure **after** the provider answered (for example the save throws) records null. Assigned to S7-03.
- The stale sweep records `finished_at` and no tokens.
- The Mistral adapter writes 0 when the provider sends no usage, so 0 can mean "not reported". No production row holds 0.

### `posts` and `post_versions`

| Column | Written by (`postStore` unless named) | Read by |
|---|---|---|
| `posts.id` | database | `postStore`, `reactionStore`, `feedStore`, `adminStore` |
| `posts.slug`, `posts.artist_id` | create | all post reads |
| `posts.status` | default `draft`; `change` | public filters, owner and admin lists |
| `posts.current_version_id` | `change` | joins; the stale check |
| `posts.created_at` | default | **never read** |
| `posts.updated_at` | `change`, `remove`, `adminStore` | list and feed order, shown date |
| `posts.deleted_at` | `remove`, `adminStore` | every post read |
| `post_versions.id`, `post_id`, `version_number` | `change` | joins and the next number |
| `post_versions.title`, `body` | `change` | post reads, feed excerpt, admin list (title) |
| `post_versions.piece_id` | `change` | post reads (linked piece) |
| `post_versions.created_at` | default | **never read** |

### `reactions`

| Column | Written by (`reactionStore`) | Read by |
|---|---|---|
| `id`, `created_at` | database | **never read** |
| `artist_id`, `piece_id`, `post_id`, `kind` | `setLove` insert | love counts, own love, the unique indexes |
| `deleted_at` | `setLove` (set on remove, cleared on add) | love counts, own love |

## Settings inventory (S7-01)

Environment names. CONFIRMED by searching every `process.env` and `import.meta.env` read. "Owner" is who sets the value. Locally, values are exported into the shell; the app itself loads no `.env` file.

| Setting | Default | Owner | Required | Use |
|---|---|---|---|---|
| `DATABASE_URL` | none | Replit, or developer | required | every store; database tests skip without it |
| `PORT` | 3000 | Replit | optional | server port |
| `VITE_CLERK_PUBLISHABLE_KEY` | none | owner (Replit secrets) | required for sign-in; the app boots without it | web build and server |
| `CLERK_SECRET_KEY` | none | owner | required for sign-in | server; also derives the file-token key |
| `ADMIN_CLERK_USER_ID` | none | owner | optional; unset answers `admin_not_configured` | admin routes |
| `FILE_STORE_DIR` | unset: Replit App Storage (Playwright defaults it to a temp folder) | developer | optional | folder storage |
| `MISTRAL_API_KEY` | none | owner | required for AI | AI provider |
| `AI_PROVIDER` | `mistral` | owner | optional; only `mistral` works | AI provider choice |
| `AI_MODEL` | `mistral-medium-latest` | owner | optional | model name |
| `AI_STUB` | unset | tests | optional; refused beside a real key | fixture provider |
| `E2E_BASE_URL` | unset (local server) | developer | optional | browser tests; not in the app |
| `E2E_PORT` | 3000 | developer | optional, not listed in `.env.example` | browser tests |
| `E2E_CLERK_USER_EMAIL` | none | owner | required for signed-in browser tests | browser tests |
| `E2E_CLERK_SECOND_USER_EMAIL` | none | owner | optional, not listed in `.env.example` | `e2e/posts.spec.ts` |
| `CI` | unset | test runner | optional, not listed in `.env.example` | Playwright server reuse |
| `TEST_WORKER_INDEX` | set by Playwright | Playwright | not set by hand | cleanup guard |

CONFIRMED. Empty or unset `AI_PROVIDER` and `AI_MODEL` use the defaults `mistral` and `mistral-medium-latest`. Both startup and the generator apply this rule.

Settings a user owns (stored, not environment):

| Setting | Default | Owner | Required |
|---|---|---|---|
| `click-placement` (piece, `pieceRegistry.ts`): `exact`, `top`, `middle`, `bottom` | `exact` | the piece's artist | optional |
| `directory_listed` | off | artist | optional |
| `photo_public` | off | artist | optional |
| `accent` | none (violet shown) | artist | optional |

Fixed limits in code (changed only by a code change):

| Limit | Value | Home |
|---|---|---|
| AI prompt, edit code size | 1,000; 40,000 characters | `core/aiRules.ts` |
| AI runs in flight (artist, app); daily (artist, app) | 1, 3; 10, 50 | `core/aiRules.ts` |
| Stale run | 5 minutes | `core/aiRules.ts` |
| AI output tokens, timeout | 16,000; 180 seconds | typed in `ai/providers/mistral.ts`; `core/aiRules.ts` holds unused copies |
| Version code, per field | 100,000 characters | `core/versionRules.ts` |
| Upload size | 10 MiB | `core/uploadRules.ts` ("10 MB" also typed in `UploadsPage`) |
| JSON request body | 1 MB | `app.ts` |
| Gallery page (default, max); feed page | 24, 100; 24 | `routes.ts`; `core/feedRules.ts` |
| Directory list; admin lists | 200; 500 | `directoryStore.ts`; `adminStore.ts` |
| File token life | 1 hour | `fileToken.ts` |

Deploy and tool configuration: `.replit` (run, build, `autoscale`, the object storage bucket id), `vite.config.ts`, `tsconfig.json`, `playwright.config.ts`, `.env.example`.

Unbounded reads, recorded for S7-05 (CONFIRMED by reading; production sizes not measured): an artist page's pieces, the owner's workspace list, post list and file list, and the editor read, which returns every live version of a piece with its full code on each open, save, undo and restore.

## Package audit (S7-01)

CONFIRMED by code search, `package.json` and the lock file.

| Package | One job | Used in |
|---|---|---|
| `express` | HTTP server and routing | `server/app.ts`, `index.ts`, `routes.ts`, feature routes, route tests |
| `pg` | Postgres client | `server/db/`, database tests |
| `react` | interface | `web/` screens and features |
| `react-dom` | mounts the interface | `web/main.tsx` |
| `react-router` | screen routes and links | `web/App.tsx`, screens, features |
| `@clerk/express` | session check and user read | `server/app.ts`, `index.ts` |
| `@clerk/react` | sign-in screens and tokens | `web/main.tsx`, signed-in features |
| `@mistralai/mistralai` | AI provider client | `server/ai/providers/mistral.ts` |
| `@replit/object-storage` | file bytes on Replit | `server/storage/appStorage.ts` |
| `@google/model-viewer` | the 3D element script | served from `node_modules` by `app.ts`; read by the download route and its test |
| `three` | required peer of `@google/model-viewer` (`^0.183.0`), pinned | no import in `src/` or `tests/`; the three.js starter loads its own copy (0.160.1) from a CDN |
| `@clerk/testing` (dev) | test sign-in | `tests/e2e/` |
| `@playwright/test` (dev) | browser tests | `playwright.config.ts`, `tests/e2e/` |
| `tsx` (dev) | runs TypeScript for server, setup and tests | `package.json` scripts, so `npm start` needs it |
| `typescript` (dev) | type check | `npm run check` |
| `vite` (dev) | web build and dev server | `vite.config.ts`, `npm run build` |
| `@vitejs/plugin-react` (dev) | React support in the build | `vite.config.ts` |
| `@types/express`, `@types/node`, `@types/pg`, `@types/react`, `@types/react-dom` (dev) | type declarations | the type check |

`tsx` and `vite` are development dependencies that the deploy build and run commands need. CONFIRMED [`.replit`]; it works today because `npm ci` installs them.

## Error table inventory (S7-01)

Every code a server route answers. The answer body is `{ "error": code }`, plus `field` on some `invalid` answers. CONFIRMED by code search and reading each screen. "Generic" is the screen's own "We could not load / save this. Try again." line.

| Code | Status | Raised in | What the screen says |
|---|---|---|---|
| `invalid` | 400 | publishing, posts, workspace, identity, editor, admin, upload and AI routes (`postStore` `invalid_piece` also answers it) | account: a sentence per field; create and editor AI: "Keep your description under 1,000 characters."; uploads: the `wrong_type` sentence; elsewhere generic |
| `unauthorized` | 401 | `requireArtist`, identity, admin | goes to sign-in on load; admin: "We could not find that."; actions: generic |
| `forbidden` | 403 | admin | "We could not find that." |
| `not_found` | 404 | public, editor, publishing, post, reaction, upload, file, download, workspace, identity, admin and AI routes | "We could not find that."; delete actions: their own "could not delete" line |
| `no_artist` | 404 | `requireArtist` | workspace, create, posts, love: "Set up your artist page first."; editor and publish screens: "Set up your artist page first." |
| `not_allowed` | 409 | publishing (`publishingStore` `missing_version` also answers it) | "This piece cannot make that move right now." |
| `stale` | 409 | editor, posts, AI | "This piece changed in another window."; post: "This post changed somewhere else. Reload the page to see it." |
| `slug_taken` | 409 | identity | on save: "That address is taken."; on load: generic |
| `nothing_to_undo` | 409 | editor | generic |
| `current_version` | 409 | editor | generic |
| `run_in_progress` | 409 | AI (`artist_in_flight`) | "You already have a run going. Wait for it to finish." |
| `account_deleted` | 410 | `requireArtist`, identity | "Your account was deleted. Contact the admin to bring it back." on account, workspace, create and posts; elsewhere generic |
| `too_large` | 413 | `app.ts` (JSON over 1 MB, upload over 10 MiB) | editor save: "This piece is too large to save."; AI edit: "This piece is too large for AI changes. You can still edit the code."; upload: "That file is larger than 10 MB." |
| `piece_too_large` | 413 | AI edit | editor AI edit: "This piece is too large for AI changes. You can still edit the code." |
| `wrong_type` | 415 | upload (`core/uploadRules.ts`) | "That file is not a PNG, JPEG, GLB or glTF, so it was not uploaded." |
| `model_not_single_file` | 415 | upload | "This model points to other files. Export it as a single .glb file and upload that." |
| `ai_refused` | 422 | AI | "The AI would not make that. Try describing it another way." |
| `ai_no_change` | 422 | AI edit and repair | "The AI could not make that change. Nothing changed. Try naming the part differently."; repair: "The AI could not fix the clicks. Nothing changed. Try again." |
| `needs_click_repair` | 422 | AI edit (settings) | "Use Make clicks land where I click first." |
| `busy` | 429 | AI (`app_busy`) | "The AI is busy. Try again in a minute." |
| `daily_limit` | 429 | AI | "You have used your runs for today. Try again tomorrow." |
| `app_limit` | 429 | AI | "AugmentrART has used all of today's AI runs. Try again tomorrow." |
| `server_error` | 500 | every route's `catch` | generic; download: "We could not download this. Try again." |
| `ai_unavailable` | 502 | AI | "We could not reach the AI. Nothing was saved. Try again." |
| `ai_bad_output`, `ai_empty` | 502 | AI | "The AI did not send back a piece. Nothing was saved. Try again." |
| `ai_too_long` | 502 | AI | "That came out too big to finish. Ask for something smaller." |
| `auth_not_configured` | 503 | `requireArtist`, identity, `app.ts` | generic (signed-in screens are not routed without a publishable key) |
| `admin_not_configured` | 503 | admin | "We could not find that." |
| `ai_not_configured` | 503 | AI | "Making with AI is not available right now." |
| `storage_unavailable` | 503 | upload, download | "Uploads are not available right now."; download: its generic line |
| `ai_timeout` | 504 | AI; also stored by the stale sweep | "That took too long, so nothing was saved. Try something simpler." |

Codes made in the browser, never sent by the server: `connection` ("We lost the connection. Check your workspace before trying again."), `request_failed`, `invalid_response`, `directory_request_failed`, `feed_request_failed` (all generic). The love button says "We could not do that. Try again."; the file picker says "We could not load this. Try again."

One answer has no code: a malformed JSON body gets Express's default 400 page (assigned to S7-04).

## Candidate list for S7-06 (S7-01)

Baseline use proof follows. The S7-06 build outcomes are recorded in `docs/ISSUES.md`. "Code" = code search, "Routes" = route list, "Tests" = test coverage, "Log" = live log window. No log window was read in this run: no candidate removes a route or an address. CONFIRMED. No route or address was removed in the build, so no live log window was needed.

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

Seen and kept, not candidates: `pieces.library` and the version `prompt`, `vendor`, `model` columns (written, not read: stored provenance; data is never dropped); `compareFeedItems` (test oracle for the SQL order); the status-move condition in `publishingStore` (it guards against a concurrent change).

### S7-03 atomic saves and AI counting

CONFIRMED by database tests. `POST /api/publishing/pieces/:slug/save-and-publish`
accepts `baseVersionId`, `htmlCode`, `cssCode` and `generatedCode`.
The publishing store locks the owned piece, checks its state and base version,
and uses the editor's shared version write in the same transaction as activation.
Drafts become active, active pieces remain live, and archived pieces are refused.
The separate save and status routes remain available. The editor's combined
button is slice 18 work and has no caller for this endpoint yet.

CONFIRMED by route and store tests. AI reservations count statuses other than
`not_sent` within 24 hours, against 10 per artist and 50 app-wide. Failures
after a provider response retain its token usage. Run finalization is attempted
once per outcome. A finalization error is logged and does not turn a saved
change into a failed response. A failed finalization can leave a running row
until the existing stale-run cleanup handles it.

## S7-04 response security review

- **CONFIRMED** The app sends `X-Content-Type-Options: nosniff` on all responses. This prevents MIME sniffing. Express's `X-Powered-By` header is disabled to avoid unnecessary framework disclosure.
- **CONFIRMED** The render route retains `Content-Security-Policy: sandbox allow-scripts` and the file route retains `default-src 'none'; sandbox`. The render policy permits piece scripts while isolating the document. The file policy restricts active content.
- **ASSUMPTION** A page-wide CSP could be inherited by srcdoc frames. No app-wide CSP is added because a restrictive policy could block CDN libraries, inline scripts or Clerk. The existing sandbox is unchanged.
- **CONFIRMED** No `X-Frame-Options` or `frame-ancestors` restriction is added because external sites must frame `/embed`. No blanket `Cross-Origin-Resource-Policy` restriction is added because pieces and embeds need resource access. No new `Referrer-Policy`, `Permissions-Policy` or HSTS header is added in this slice. Their effects on integrations and TLS hosting need separate validation.
- **CONFIRMED** API JSON parse failures return status 400 with `{"error":"invalid_json"}`. File address matching is shared by preview token insertion and download inlining. Only the owner's live files are supplied to the download.

## S7-05 read bounds and cache behavior

- **CONFIRMED** Gallery and artist pieces use limit/offset, default 24, maximum 100, ordered by update time descending then slug. Artist responses include `hasMore`.
- **CONFIRMED** Feed uses offset and 24 items per page with one lookahead row, ordered by the selected sort with kind and slug tie breakers.
- **CONFIRMED** Directory caps at 200. Admin artists, pieces and posts cap at 500. Workspace pieces, own posts and files each cap at 500 in their stores.
- **CONFIRMED** Editor reads one current version's code and lists live version metadata in descending version order. Restore reads the selected version's code on the server.
- **CONFIRMED** Public files require revalidation (`no-cache`), private files use `private, no-store`, and the vendor script uses `public, max-age=0, must-revalidate`. Access is checked before a conditional response.

### Shared rules after S7-06.1

CONFIRMED. `src/server/db/pool.ts` supplies the shared application pool. Store factories accept that pool or a connection string for isolated tests. `publicPiece.ts` supplies the active, live piece and artist SQL condition. Queries retain their own version joins and post status conditions.

CONFIRMED. `requireArtist.ts` owns the artist response guard, and `app.ts` reuses readers for each lookup. The Mistral adapter reads the output and timeout limits from `AI_LIMITS` and maps the SDK error finish to provider unavailability.

CONFIRMED. `src/web/request.ts` owns JSON requests and bearer headers. `src/web/aiSentences.ts` supplies shared creation and edit messages. Uploads send `application/octet-stream`; a byte-detected role mismatch returns `role_mismatch`. File streams are destroyed when the response closes.

### S8-02 automated thumbnails

**CONFIRMED** Migration `0013_thumbnails.sql` adds one nullable file reference to
`piece_versions`. The editor's shared version write starts without a reference;
undo selects an existing version and restore copies its reference. The public
piece read returns the current reference. No stored piece code is changed.

**CONFIRMED** `src/core/thumbnailCapture.ts` supplies the optional capture script
in `pieceDocument.ts`. `src/web/features/thumbnails/` runs a sandboxed frame,
checks its message source and request, and uploads a PNG after the save returns.
Canvas rendering is sampled after animation callbacks. SVG and owner images
are rasterized in the frame. Unavailable, tainted and broken content can use the
neutral tile. Styled HTML without a canvas, SVG or image used the tile in slice 8.

### S10-07 thumbnail coverage

**CONFIRMED** The capture script serializes the live document into an SVG
`foreignObject`, with computed styles and readable style rules, and draws it
to PNG inside the sandbox. Canvas, SVG and image paths remain available.
Model-viewer uses its public `loaded` and `toDataURL` API. A-Frame waits for
the scene and any `gltf-model` mesh. A scene can request a readiness wait with
`data-thumbnail-wait` and dispatch `augmentrart:thumbnail-ready` when ready.
The animation wrapper samples after the piece callback for WebGL buffers.
An unreadable or unready scene can still fail within the capture deadline.

**CONFIRMED** The editor attempts capture after a save and when opening a
published version without a thumbnail. The admin visits missing published
versions in order and shows each failed title and cause. Existing references,
file access rules and the nullable column remain in use. Capture does not hold
up editor actions. The visible proof frame retains a 640 by 480 layout scaled
to the viewport. The product frame remains hidden. CONFIRMED by the S10-07.2
phone editor save and upload trace.

**CONFIRMED** `src/server/features/thumbnails/routes.ts` checks the owner or
configured admin and validates the PNG bounds. `src/server/db/thumbnailStore.ts`
locks the version and stores the file record and reference together. The admin
screen requests published versions one at a time. Backfill changes only the
thumbnail reference. The file store excludes referenced thumbnails from uploads
and serves them publicly only when a live published piece currently uses them.
Other thumbnail files require a file token. Existing files remain stored.

**CONFIRMED** The local signed-in walk covered both widths, the fixture AI edit,
undo, restore, failed capture, owner images and admin backfill. The proving
results and gate counts are recorded under S8-02. **ASSUMPTION** The capture
limit is 640 pixels on the long side. Browser support for canvas export and
cross-origin image access determines whether a picture is available.

### S8-05 regular piece controls

**CONFIRMED** `src/web/features/controls/ControlBar.tsx` renders the actions supplied by the app. The piece screen owns fullscreen state and accepts capture replies only from its frame with the matching request and PNG size limit. The frame retains `sandbox="allow-scripts"`. Captures download locally without writing thumbnails. Sound and volume await S8-09, and Reset view awaits camera movement in S8-07.

### S8-06 standalone view

**CONFIRMED** `/view/:slug` reads the public piece and uses the same
`PieceViewer`, `PieceFrame` and `ControlBar` as the piece page. It fills the
viewport below the site header and links back to the piece page. Open on its
own opens this address in a new tab. The regular view's VR entry opens the
same address for flat and spatial pieces. A WebXR session is outside this
slice. The bare render endpoint and embed view remain available.

**CONFIRMED** Local Chromium walks cover 375 and 1280 pixels with separate
signed-out and Clerk test-user contexts. The frame sandbox is
`allow-scripts`. See S8-06 for gate counts and evidence paths.


### S8-07 immersive forms

**CONFIRMED** `/view/:slug?form=immersive` selects the immersive form. The VR
link uses this address. Without the parameter the standalone view remains
unchanged. Fullscreen applies to either form and its control bar.

**CONFIRMED** `src/core/pieceKind.ts` reads the artist's piece-kind setting
first, then detects A-Frame, Three.js or model-viewer in the piece code.
Other pieces use the gallery. The gallery draws the room around the live
sandboxed frame.

**CONFIRMED** The world document installs steering before piece scripts.
The frame accepts `augmentrart:reset-view` from its parent by message.
The frame uses `sandbox="allow-scripts"`. Steering supports A-Frame cameras,
global Three.js cameras and model-viewer camera orbits. The app never reads
frame pixels.

**ASSUMPTION** A forced 3D piece whose camera is not accessible to the
steering script can open without responding to steering. The artist can
choose Auto or 2D. Module-only Three.js cameras are also outside the
proven steering path.

### S8-09 instruments and camera

**CONFIRMED** The viewer checks the S8-04 settings with
`src/core/instrumentSignals.ts`. Immersive settings inherit regular settings
when set to `same`. Instrument, camera or hand-motion bindings enable the
engine. Unbound piece views request no engine assets. The platform room may load its tracking runtime when the visitor starts hand navigation. The room and piece controls share one camera stream and inference loop on the page.

**CONFIRMED** `src/web/features/instruments/` contains the page-side engine.
The app serves the bundled Tone.js and MediaPipe engine at
`/vendor/instruments/engine.js`, the model at
`/vendor/instruments/model.task`, and the allowlisted WASM files at
`/vendor/instruments/wasm/:file`. Camera capture starts on a viewer action.
Frames stay in the page and are processed locally. The sandbox remains
`allow-scripts` and receives `augmentrart:hand` with normalized
`x`, `y`, `present`, plus wrist, pose, pinch and palm scale, and
`augmentrart:note` with `midi`, `on` by postMessage. Stopping or leaving releases the media tracks and synths.

**CONFIRMED** Owner downloads include the engine only with a binding and
explicit opt-in. The size shown before download is the difference between the two generated
HTML file sizes. The portable page uses local blob URLs for the model and
WASM. The contents statement names the engine when included.

### S9-04 sonic depth

**CONFIRMED** The existing piece settings element stores the ordered
`data-effects` list and `data-mic` switch. Immersive values inherit by default.
The page-side instrument engine connects voices through one effects chain and
master volume. The visitor starts microphone capture explicitly. Its output
starts muted and passes through a limiter. Stopping or leaving releases the
capture tracks. Camera view and tracking acquire the same stream, and one
inference loop supplies hand motion and theremin. The last release stops the
stream. The piece sandbox remains unchanged.

### S9-01 hand steering

**CONFIRMED** The immersive 3D world frame consumes the hand signal through
the shared core grammar. Open-palm movement looks around. A sustained pinch
locks the wrist pose, then displacement steers and palm scale zooms. Release
and loss stop steering on the same sample. The existing inference loop supplies
the signal without storing camera data. Ordinary frames and 2D galleries retain
their existing behavior. Module-only Three.js cameras remain inaccessible to
the global camera hook.

**ASSUMPTION** The 160 ms dwell and gesture thresholds need the owner's
real-camera check. The automated test camera does not establish hand feel.


### S9-02 collection room

**CONFIRMED** `src/core/exhibitSlots.ts` selects the nearest live slots with
wall-order ties and budgets of one below 768 px, two below 1200 px and three
above. `src/web/features/rooms/` owns the collection room, overlay, image
view, camera projection and room sound state. Resting slots show public
thumbnails without frames. Live frames retain `sandbox="allow-scripts"`.

**CONFIRMED** The room uses the existing public piece and artist routes and
public thumbnail file addresses. The image view mounts a thumbnail. Camera
tracks stay in the page and start on request. The silent controller imports
only the hand grammar and room movement rule. The room owns sound state
across the wall and overlay. No room server feature, table or setting was
added.

**ASSUMPTION** Real hand navigation, camera picture and audible sound await
the owner's walk.

### S9-03 artist gallery wall

**CONFIRMED** `/artist/:slug/wall` reads all pages of
`/api/artists/:slug` in their public order. The wall maps horizontal position
to the same `exhibitSlots` rule used by the room. Resting slots use public
thumbnails. The room and wall share the sandboxed piece renderer, full-view
overlay and sound state helpers in `src/web/components/`. No server route,
stored field or setting was added.

### S9-05 sonic instruments

**CONFIRMED — settings and resolution.** `src/core/sonicPresets.ts` holds scale tables, genre bundles and the seedable step rule. Explicit registered attributes override genre values. The instrument binding remains absent when no instrument, camera, hand or microphone is enabled.

**CONFIRMED — browser ownership.** The instrument controls keep a per-piece voice choice in local storage. The shared engine routes both instruments through the effects chain and starts sequences on a visitor gesture. Hand motion uses the existing camera stream and tracking signal. Leaving the viewer stops playback and capture.

**ASSUMPTION — device proof.** Audible quality and real hand tracking remain for the owner's device walk.

### S10-01 exhibit controls

**CONFIRMED** `src/core/exhibitControls.ts` resolves immersive declarations and
per-control visibility from the existing settings element. The registry adds
four exhibit visibility attributes with show defaults. The manual editor and
AI settings instructions and validation use the same registry. The shared
room and wall overlay mounts the page instrument engine on request and uses
the shared camera and room sound state. Frames retain their script-only sandbox.

**CONFIRMED** World frames run the existing hand grammar for accessible
cameras. Module-only Three.js cameras do not pass through the global THREE
hook. Hand samples reach the sandbox grammar, including look, dwell and
release states, but orbit, travel and palm zoom cannot move the module camera.
No module camera access was added in S10-01.

### S10-02 room microphone

**CONFIRMED** The focused live piece supplies the room binding; the overlay
supplies its selected piece's binding. The room owns one microphone controller
across both surfaces and releases it when the selection or overlay changes or
the room unmounts. The sound state retains its three fields. The microphone
state rule lives in `src/core/microphoneState.ts`. Audio stays in the browser
and passes through the declared effects and a limiter. The sandbox is unchanged.
**CONFIRMED** The existing regular-view microphone still uses its original
control lifecycle. Its state transitions have yet to be connected to this rule.

### S10-03 room hand navigation

**CONFIRMED** The silent room controller retains the shared grammar for gesture
state and locked movement. Open-palm look uses displacement from a room-local
neutral pose, with a dead zone, capped rate and time-based smoothing in the
room movement rule. Neutral and hand loss stop rotation immediately. Piece
grammar and sound ownership remain unchanged.

**ASSUMPTION** Real-camera hand feel awaits the owner's device check.

### S10-05 room geometry

**CONFIRMED** The pure `roomLayout` rule derives wall length, slot positions
and movement bounds from count, pitch and margin. The room draws the wall,
level floor and ceiling and end walls in CSS 3D. Public pages append as they
arrive, with the visitor position adjusted to preserve the existing view.
The shared live-slot budget and sandbox remain unchanged.

### S10-08 platform room inclusion

**CONFIRMED** The version's settings element holds the `platform-room` on/off
choice. The editor and AI settings path share the registry. The public pieces
read accepts a platform room flag and filters the current HTML before pagination.
Other public reads retain their existing visibility rules. No migration is needed.

**CONFIRMED** The identity route checks for an existing artist before the
browser displays the notice. Browser storage remembers it per account on that
browser.


### S10-09 piano ranges

**CONFIRMED:** `src/core/instrumentRange.ts` supplies the clamped MIDI
endpoints and notes for both the piano and theremin. The existing
`augmentrart-settings` element holds the artist’s starting octave and count
in registered attributes. The editor and AI settings door share the registry.
The instrument controls keep visitor changes in per-piece session storage
and clear them back to the artist default. No database table is added.

### S10-11 platform room look

**CONFIRMED** The core `roomLook` rule returns six-digit hex colours and one
of classic, slim or dark, defaulting invalid fields. The owner-only save route
rejects invalid complete requests. Migration 0014 creates a singleton JSONB
record in `platform_room_look`. The public read returns the validated look.
The platform room applies CSS variables and a frame class. Artist rooms retain
the existing defaults.

### S11-01 room controls

**CONFIRMED (S13-02.3)** The room mounts the shared button groups, movement
cross, zoom slider and settings panel. The room's direction step in
`movement.ts` uses `moveRoom` and the `roomMove.ts` clamp; keys and the
cross share the step and repeat clock. Click targets use the same clamp
before the glide. Zoom is transient view state applied to the scene depth.
The room keeps its capture target and the hand readout class.

**CONFIRMED** The room and shared wall overlay place controls over the view.
Pointer and keyboard movement use the same room movement rule and 32-unit
steps at 40 ms intervals. A held direction ends at the boundary or on release,
cancellation, leave, window blur or view change. Reset restores the room's
starting position and angle or reloads the overlay frame.

**CONFIRMED** Room documents enable the existing capture responder. The regular
viewer and exhibit overlay use the frame capture hook. Outside an exhibit, the
room redraws live geometry onto a canvas, painting the camera directly and
projecting frame pictures and scene labels. The image view uses the same redraw.
Downloads are local; no capture is stored. The exhibit controls rule continues to
govern conditional controls. Instrument and microphone slots remain available
for S11-02 and S11-03. Downloaded files are unchanged.

### S11-02 instruments and recurring audio

**CONFIRMED** The room scene and shared overlay mount the existing instrument
runtime in the instrument slot. The binding and exhibit rule govern visibility.
The registry stores an optional uploaded file path in the settings element.
Migration 0015 widens the existing file role and content-type checks for audio.
The displayed view owns the looping element and releases it on departure.
Downloaded pieces have no platform audio owner and omit recurring audio.

### S11-03 room and wall microphone

**CONFIRMED** The room and artist wall each own one `createRoomMicrophone`
controller for their lifetime. The shared `useRoomMicrophone` hook reads the
existing piece binding and supplies the control to the room scene or the
overlay. The scene copy is absent while the overlay is open. The composition
root supplies the hook to the artist wall to preserve feature boundaries.
Selection, overlay changes and departure release the stream and audio graph.
The regular viewer keeps its existing lifecycle. No microphone exhibit key
or download path is added.

### S12-01 room hand readout

**CONFIRMED** The room reads an ephemeral snapshot from the shared tracking
module while hand navigation is active. The room frame clock supplies a rolling
second of timestamps; room samples supply the session absence count. The
tracking delegate and the controller's shared turn target supply the other
values. The panel refreshes every 250 ms and clears its counters on stop.
The snapshot has no storage or network path.

### S13-10 hand navigation

**CONFIRMED (S13-21.2, simulated proof)** The shared core grammar filters wrist
motion, uses a 160 ms pinch dwell, and holds the pose chosen at pinch start.
A gap up to 250 ms preserves the lock without motion. Zoom consumes palm
changes without resetting a walk. Room and 3D Look use 396° yaw and 252° pitch
per frame-width and height. Room Orbit circles the focused wall slot within
room bounds and faces it. The pill shows the action alone, ready for a
still hand, or NO HAND SEEN after input stops. The readout counts tracker
samples and shows wrist displacement and implied yaw. The 2D view retains
its interaction behavior.


**CONFIRMED (S13-11.2)** The shared viewing components in `src/web/components/WallOverlay.tsx` provide dialog selection context and the fullscreen hook. `MovementCross.tsx` supplies held float repetition. Surface components retain their own movement cadence and state. The sandbox and piece document format remain unchanged.

### S13-13 single-piece ZIP

**CONFIRMED** The owner-only download route serves a single-piece ZIP through
the existing ZIP wrapper. The estimate endpoint returns known part sizes and
regular and immersive bindings without building a ZIP. The pure
`estimateSize` and `selectDownload` read the same selection. The estimate
counts uncompressed parts, including the separate browser fallback file.
Media and tracking files are included separately. Local file browsing uses
`portable-data.js` because the sandbox cannot fetch sibling files. Serving
the extracted directory over HTTP reads the current media files. Collection
and wall ZIP assembly retains its existing format and omission lists.

### S13-14 screenshot camera composition

**CONFIRMED:** The parent composes the piece camera after the sandbox reply using the sibling video’s displayed rectangle, opacity and placement. The room originally substituted a still frame inside the cloned camera wall. S13-20.F16 replaces that path with a canvas scene redraw, including direct camera painting and projected labels. Camera-off capture paints the walls. The image view has no camera feed.

**ASSUMPTION:** Real-device Safari frame availability awaits S13-20. The black-frame cause remains UNPROVEN.

**CONFIRMED (S13-15.2):** `src/core/pieceCapabilities.ts` derives control availability and guide steps from version code and registered settings. A-Frame and Three signals select the 3D defaults, including background camera placement. Weak p5 and SVG signals and undecidable c2 modes retain the exhibit behavior. No engine or mode is stored. S13-25 extends gyroscope support to rooms and immersive views with a usable view or camera. The parent handles permission and sends relative look changes to the frame.

**LIKELY (S13-15.2):** A melodic voice means an instrument or sound instrument is present. A tracking voice uses the existing binding's mode and hand flag. The latter can be true with no instrument, so a playable theremin control also requires a voice.


**S13-16.2 mount and animation path.** CONFIRMED in simulated browser fixtures:
`PieceViewer` selects the engine form using the contract mode. The shared
sandbox document accepts orientation messages for an accessible A-Frame
camera. Room slots send approach state to live frames at a distance of 800
CSS pixels. The injected script controls requestAnimationFrame and CSS
animation playback. Custom clocks remain outside this support. ASSUMPTION:
physical sensor behavior requires a device walk. Interactive canvas detection
uses explicit 2D context and pointer handlers and retains the gallery fallback
when those signals are absent.

### Viewing metadata
CONFIRMED: shared viewing controls and a metadata renderer serve piece and collection surfaces. Creative Prompt visibility is stored in the existing version HTML settings as `data-public-creative-prompt`, defaulting off. The public store reads the prompt only when enabled; the authenticated editor read supplies it to the owner.

### S13-19 gallery atmosphere

**CONFIRMED** An optional artist JSONB setting stores one audio file ID and microphone configuration. The upload routes check the authenticated artist and the store checks file ownership and role. Public artist responses provide a signed serving URL. The room uses the existing sound state and stops the atmosphere while the exhibit overlay is open. AI generation is deferred to slice 19 planning.

### S13-26 site header and switches

**CONFIRMED (S13-26.2)** The app supplies the header through the viewing context for the exhibit dialog. The header is omitted in frames and hidden during fullscreen or expanded views. The dialog keeps the header within its focus boundary. The shared switch uses a button with switch semantics and retains the existing boolean values. A combined width and height media query adds spacing to the room atmosphere, admin and feed surfaces at 761 px by 600 px or larger. No database or piece format changes.


### S13-25 gyroscope and steering

**CONFIRMED in simulated tests:** `src/core/gyroscope.ts` projects the phone's rear axis into yaw and pitch. `useGyroscope` takes a baseline on activation and shares driver changes with room and instrument hand controls through `augmentrart:view-driver`. Frame steering applies the same changes to its existing camera state. The room and gallery use their own angle limits. A camera-ready message prevents a control appearing for an inaccessible 3D camera.

**ASSUMPTION:** Physical iPhone permission and motion feel await the owner's S13-20.7 walk. Embed code grants gyroscope and accelerometer permission to the embedded page.

### S13-20.F16 scene pictures

**CONFIRMED (implementation):** Room and image-view capture project the live
scene transforms onto a 2D canvas. Planes are clipped at the eye and painted
far to near. Facing slots receive their frame pictures and projected title
placards. The camera is drawn directly behind the room surfaces. Page controls
never enter the drawing. Piece and exhibit capture retain their existing path.

**ASSUMPTION:** Physical iPhone camera read and the deployed retest remain
unproven. The owner’s retest follows a redeploy.

### Media assets and version references (S14-01)

**CONFIRMED** Migration 0017 adds nullable title, alt text and confirmation time to files, accepts GIF and WebP content types, and adds a JSONB media reference list to each piece version with an empty default. Image and model files are drafts until confirmed. Audio remains available without confirmation.

**CONFIRMED** The owner-only `POST /api/uploads/:id/confirm` accepts a title and alt text and can update them after confirmation. References contain `fileId`, `intent` and the zero-based `sortOrder`. The shared version writer copies the parent list by default, and restore copies the selected version's list. New references require a live, confirmed image or model owned by the artist. Carried references remain valid for saving after file deletion. Public piece responses and file-serving permissions remain unchanged.

**ASSUMPTION** Confirmation text is limited to 120 characters for the title and 500 for alt text. A version permits 10 references, each with up to 200 characters of intent.

### S14-03 media helper

**CONFIRMED:** The build bundles Three.js 0.183.2 and its GLTFLoader into
`/vendor/media-helper.js`. Load the classic script before using
`AugmentrMedia.loadTexture(address)` or `AugmentrMedia.loadModel(address)`.
Both return promises. The model call returns a centred group whose largest
bounding dimension is 3, or leaves zero-size models unscaled. The address may
include a private preview token. Plain 2D images need no helper.

**CONFIRMED:** With the template's Three.js 0.160.1 loaded first, the helper
preserves the existing `window.THREE` and uses its bundled 0.183.2 internally.
The browser check measured the returned model with the older global's
Box3 and retained the same global. Load the template first when using both.
Without an existing global the helper supplies its own for world steering.
The build must be regenerated when Three.js changes. Downloads include the
helper only when the piece loads it.

### S14-04 media AI

**CONFIRMED:** Core builds the media policy and capability text for the shared AI request path. The server resolves owned, confirmed files in selection order and checks compatibility before reserving a run. Deleted files are omitted from edit prompts. A model reference requires a 3D result before saving. The draft writer stores selected references on the first version; edits carry the current version's references forward.

**ASSUMPTION:** Live model adherence remains unproven until S14-07.

### Slice 15: placement and media library

CONFIRMED: built and deployed in slice 15. Full entries are in `docs/ISSUES.md`, S15-00 to S15-07.

**Placement data.** An optional field on the existing media reference, so it is versioned with no migration:

```ts
placement?: { layer: 'over' | 'behind'; x: number; y: number }   // whole percent, 0 to 100
          | { layer: 'background'; fit: 'contain' | 'cover' }
```

Order among placed items is `sortOrder`. No placement means the code renders as written. The server validates the shape; only fixed words, bounded numbers and hex file IDs reach the output.

**One source.** A core function writes one managed block into `htmlCode` on every write that takes new code, and tags the matching `img` or `model-viewer` with `data-media-id`. Every surface builds from the code, so preview, viewer, room, wall, embed and download need no new path. The block holds no `/files/` address, so file publicity rules do not change. It is rebuilt on each save and counts toward the code limit.

**S15-01 build record.** CONFIRMED on the build branch: `applyPlacement` rebuilds the marked style and hidden `augmentrart-placement` data element on each version write. The element's `data-items` holds ordered file IDs, placements and sort order. Matching page elements receive `data-media-id`. The block counts toward the code limit. The editor applies the same function for preview. S15-02 applies the data to 3D scenes.

**3D scenes (S15-02).** CONFIRMED: `AugmentrMedia.loadModel(address)` reads the file ID and the document's placement data. A valid Over or Behind placement moves an inner group in scene coordinates. X and Y map 0–100 to −3–3 and 3–−3 respectively. Behind adds −3 on Z. The returned outer group remains available for piece transforms. Without valid placement, the original fitted group is returned unchanged. Background is ignored for models. Textures remain positioned by piece code. ZIP paths retain the ID and data URLs carry it in an `augmentrart-file` fragment, including the local-file fallback.

**Library listing.** `GET /api/uploads` takes `kind`, `state`, `q`, `sort`, `offset` or `ids`, is scoped to one owner argument, and returns 24 rows with the total from the same statement. "Used in" is computed for the returned rows. No unbounded list and no new index at the planned scale (332 files and above). There is one `files` store.

**S15-03.1 build record.** CONFIRMED: the library page requests a 24-row page and total from one owner-scoped statement. The statement excludes thumbnails and computes Used in for the returned rows. Search covers title, original name and alt text. Existing callers still receive the legacy list, assembled from the same query without the 500-file cap. S15-03.2 migrates those callers and removes the legacy response. No description column is present.

**S15-03.2 build record.** CONFIRMED: the uploads route always returns a bounded page and total. The `ids` form accepts up to 100 file IDs, with the same owner and live-file checks. The audio picker can request 100 rows per page. Editor preview and downloads resolve code and media references in ID groups. The legacy list has been removed.

**Replace in place.** CONFIRMED (S15-04.1 build): migration `0018_file_revisions.sql` adds `files.description`, `files.revision` and a `file_revisions` table keyed by file ID and revision. Old object names and metadata are kept. The file ETag is ID plus revision. Details, replacement and restore are owner-scoped; thumbnail files are excluded. Replacement writes a new object first, then stores the old row values and updates the current file in one transaction. Restore uses the same swap and records its current content so it can be undone. Library search includes description.

**S15-04.1 build record.** CONFIRMED: `POST /api/uploads/:id/details`, `PUT /api/uploads/:id/content`, and `POST /api/uploads/:id/restore` live in the existing uploads feature and store. A same-artist live file with the same original name and byte size prompts on upload; `again=1` accepts it. File serving checks the ID and revision ETag against the current row. Storage objects are retained across replacement and restore.

**Titles.** Checked in core and in the write transaction, per owner, with no database constraint (owner ruling, Dec 23, 2026).

### Feature flags: the capability-registry pattern

Recorded Dec 23, 2026 (owner ruling). It governs any future flag. **No flag and no registry is built**, and slice 15 needs none.

- Each flag names its dependencies and its default.
- A flag that is off blocks new content only. Published content stays live.
- **Precedence:** where a registry flag and a surface toggle could both speak, the registry wins. A toggle can only narrow what the registry allows; it cannot turn on what the registry has off.
- No toggle may promise more than its setting delivers.
- The visitor-facing toggle surface belongs to the admin and workspace parity program.
- The future registry is not `src/core/pieceRegistry.ts` (per-piece settings, which are surface toggles) and not `src/core/pieceCapabilities.ts` (what a piece declares).

### S15-05 walk fixes

**CONFIRMED (S15-05.1 build):** the create screen takes the rolling run count from the AI status response and the maximum from `AI_LIMITS.dailyPerArtist`. Publishing asks the existing thumbnail API to capture an unthumbnailed current version before changing status; capture failure or timeout does not refuse publication. `App.tsx` passes capture services into the publishing screen so feature modules remain independent.

**CONFIRMED:** download estimates measure each payload with the ZIP writer's level 6 compression. Fixed engine measurements are cached in memory for the route instance. ZIP entries and selection rules remain unchanged.

**CONFIRMED:** `resolvePieceTitle` in core compares trimmed, case-insensitive names. Workspace create and editor rename check inside a transaction after locking the artist row. They only consider the artist's non-deleted pieces. Typed collisions return a refusal; app-supplied collisions receive a numbered title. There is no database constraint.

## Slice 16: core completion and hardening

Planned by S16-00 (Dec 24, 2026). Entries and rulings are in `docs/ISSUES.md`, slice 16. S16-01 is built on its feature branch. The remaining work is planned.

- **CONFIRMED (S16-01.1 build). Thumbnails:** CSS background and document images are read into data addresses before the snapshot. Pieces with placed media are composed from the whole page. A failed capture stores a browser-drawn title tile through the existing route. Publishing resolves file access in batches of 100.
- **CONFIRMED (S16-08.1 build). Captures:** The viewer, room and downloaded page answer the existing image requests during capture. The app shares its image validation with thumbnail capture. Image waits pause the frame retry count, with the existing image and capture time limits retained.
- **Placement:** a layer over the editor preview turns a tap into the existing `x` and `y` percentages. No new stored data.
- **Run limits:** 50 per artist and 200 app-wide in any 24 hours (owner ruling, Dec 24, 2026). "Run limits" above describes the S16-02 build.
- **Accounts:** the live site moves to a production Clerk instance, with one approved relink of `artists.clerk_user_id`. Local and test keys stay development keys.
- **Hardening:** `nosniff` covers the instrument routes; a final error handler returns no stack.

**S16-05.1 build.** CONFIRMED: successful AI runs finish in the same transaction as the version write. A failed run update rolls back the version. The file listing and ID batch bounds come from `src/core/uploadRules.ts`. Replacement removes the new storage object when the database write fails. Download sizing and instrument bundle caches release rejected promises for retry.

## Slice 17: photo pieces and AI image context (not yet built)

Scope summary in `docs/ISSUES.md`, slice 17 (owner ruling, Dec 24, 2026). Planned by S17-00 (Dec 25, 2026); nothing here exists yet. The code inventory and the open rulings are in that section.

- **Photo pieces:** a piece type declared in the piece settings registry.
- **AI image context:** the reference goes through the one AI door in an extended request shape, and is stored as part of the run record, private to the user and deleted with the record. It never enters the media library or a piece.

**AI reference image (owner ruling, Dec 24, 2026).** The image is associated with a prompt to help the model understand the user's intent; that is its whole definition. It is stored as part of that run record, beside the prompt it served. It is private to that user and shows only in that user's run history. It is deleted when the record is deleted. It never enters the media library and never enters a piece. C2.js pieces and editor pieces use existing media, not references.

**Planned shape (not built).**

- **Settings:** `piece-type` (`code` default, `photo`) and `drawing` (`off` default, `owner`, `signed-in`, `anyone`) in the piece settings registry; AI edits change neither.
- **Photo:** a media library file named by the piece code (ruling 2, choice 1).
- **Drawing:** a canvas owned by the page, outside the sandboxed frame and laid over the area where the frame shows the photo; screenshots compose it over the frame picture.
- **Saved drawing:** one stored layer per piece, outside the media library (rulings 1 and 2; saving needs sign-in).
- **AI request:** an optional image part at the one door; the server checks size (2 MB) and type from the bytes before a run is reserved; the AI routes get their own JSON size limit. A probe proves vision before the build.
- **Run record:** prompt and reference held on `ai_runs`; deleting clears them and keeps the row so the 24-hour limits hold (ruling 5, choice 1).
- **Modules:** `src/server/features/photo/` and `src/web/features/photo/`; new tables and columns in numbered migrations.

### S16-04 Clerk production switch runbook

**CONFIRMED (S16-04.1 build):** artist ownership is linked by the unique
`artists.clerk_user_id`; pieces and versions retain their existing artist
references. The server reads `VITE_CLERK_PUBLISHABLE_KEY`,
`CLERK_SECRET_KEY` and `ADMIN_CLERK_USER_ID`. The web publishable key is
compiled into the app. This build makes no key or database changes.

**Owner only, S16-07.** Keep all key values in Replit secrets or the local
secret store. Never paste them into chat, logs, SQL, reports or commits.
Keep local and test keys on the development instance.

1. Create the Clerk production instance for augmentrart.com.
2. Add the DNS records Clerk supplies at the domain host and wait for verification.
3. Configure your own provider credentials for each social sign-in retained.
   Which providers are currently enabled has not been checked.
4. Create the owner's production user and privately note its new user ID.
   Identify any other existing artists who need verified production ID mappings
   before cutover. Keep unmapped rows intact and defer cutover if ownership
   cannot be verified. Do not infer ownership from a display name.
5. Put the production publishable key, secret key and new admin user ID into
   the three corresponding Replit secrets. Prepare the rebuild and republish.
6. Obtain owner approval for the one-time relink. Pause writes during the
   cutover. Privately record the old artist IDs and old Clerk IDs and verify
   the new IDs are unused. Keep that record in a restricted location outside
   the repository and retain it for rollback. In a transaction, lock the
   affected rows, verify the recorded mapping and run one update of
   `artists.clerk_user_id` using the verified mapping. For example, with
   privately supplied psql variables for the owner, use the following SQL.
   Extend the mapping with other verified pairs if required.

   ```sql
   BEGIN;
   SELECT id, clerk_user_id FROM artists
     WHERE clerk_user_id = :'old_id' FOR UPDATE;
   SELECT id FROM artists WHERE clerk_user_id = :'new_id';
   UPDATE artists SET clerk_user_id = :'new_id'
     WHERE clerk_user_id = :'old_id' RETURNING id;
   -- Commit only after verifying exactly the intended row was updated.
   COMMIT;
   ```

   Supply variables through a private session without shell history or SQL
   logging. Roll back on any mismatch. Record the old values before the update.
   For multiple mappings use one UPDATE joined to the verified mapping and
   verify the returned row count before committing. Preserve all artist rows.
7. Republish to rebuild the web app with the production publishable key.
   Walk the live site in S16-07, signing in again and checking the owner's
   existing pieces, editing access and admin access. Check another mapped
   artist's ownership if applicable. A local Clerk test sign-in proves only
   the test path. If verification fails, pause writes, restore the recorded
   IDs in one checked update, restore the prior secrets privately and republish.

**R36, ASSUMPTION until deploy:** read the effective `sslmode` setting in
`DATABASE_URL` at deploy without printing the URL or credentials. Record only
the transport setting and verify the deployed connection uses TLS (for example,
`SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()` on the app's
connection). The pool passes the connection string to pg. Resolve missing or
unexpected transport settings with the owner before cutover. No production
transport setting was read in this build.

**R36 at deploy (owner ruling, Dec 24, 2026): LIKELY encrypted.** The app's
`sslmode` is one of `prefer`, `require` or `verify-ca`, which the database
library treats as `verify-full`. The database reports `ssl = false` for the
app's connections. Encryption likely ends at a Replit proxy; that part is not
verified. The record is in `docs/ISSUES.md`, S16-07.1.

**CONFIRMED (S16-04.1 tests):** the settings target can bypass the click-helper
check on keywords, but the saved edit must change registered settings only.
The no-helper test rejects HTML content, CSS and JavaScript changes and accepts
a settings-only change. The gate remains unchanged.

## Celestial theme (THEME-01)

**CONFIRMED (read in the source at `0f2ca62`).**

- **Store:** table `platform_sky_theme`, one row (`id = 1`) holding the theme as JSONB (migration `0019_platform_sky_theme.sql`); access in `src/server/db/skyThemeStore.ts`. No row means the defaults apply, and reset deletes the row.
- **Core:** `src/core/skyTheme.ts` holds the type, defaults, ranges and motion rules; `validSkyTheme` for writes (every key, in range, no unknown key); `skyTheme` for reads (each bad or missing value falls back to its own default); and the contrast check (`lowContrast`, against the background with all three washes at peak).
- **Routes:** `src/server/features/sky/routes.ts`: public `GET /api/sky-theme`; `PUT` and `DELETE /api/admin/sky-theme` with the admin 503, 401, 403 guard. A low-contrast write answers 400 `low_contrast`. The router is mounted before the admin router, whose catch-all would answer 404.
- **Web:** `src/web/features/sky/` holds the layer, shooting stars, "Pause sky" switch and admin editor; `App.tsx` passes the editor to the admin screen, because features do not import each other. The layer reads the theme once per page load and sets the page colour and font properties on `<html>`.
- **Read failure:** if the read fails, no sky is drawn: no sky element, no `<html>` class and no "Pause sky". The page also paints plain until the read answers.
- **Slice 18:** its planning takes this store as given for the owner site layer, and does not make a second theme store (`docs/celestial-theme-plan.md`, section 2.2, overlap note).

## S17-01 photo pieces

**CONFIRMED (build):** `src/core/photoPiece.ts` produces a contained image
and its media reference. The photo routes check the signed-in artist and
the file's ownership, image role and readiness. Creation uses the workspace
draft transaction. Changing a photo uses the editor's versioned save with
a base-version check. The existing file-serving query exposes a file while
a published current version names its address. No migration is needed.
The registry defaults to `piece-type=code` and `drawing=off`. The AI edit
route rejects changes to either setting.


## S17-02.1 drawing surface

**CONFIRMED (build):** The viewer composes the photo feature's page-owned
canvas around the sandboxed frame. The photo's intrinsic dimensions determine
the canvas size, capped at 1600 pixels on the longest side. The contained
rectangle is measured against the frame on resize. Pointer coordinates map
to canvas pixels. Erasing uses canvas compositing and leaves the frame intact.
Pencil, Paint, Eraser, Line, Rectangle and Circle share the canvas. Shape
previews restore a pixel snapshot while dragging. The colour button opens a
native colour input and a hex field. Tool, save and clear controls overlay
the surface, which is also the fullscreen target.

**CONFIRMED (build):** The screen checks the drawing setting. For an owner-only
piece, the signed-in visitor's ownership is checked through the existing
authenticated editor read. Drawing remains in component memory and is cleared
when the viewer leaves. No drawing route or storage is added.

## S17-02.2 photo screenshots

**CONFIRMED (build):** `WallOverlay.tsx` composites the page-owned drawing
in frame coordinates before applying the existing camera composition.
Photo screenshots over 2,800,000 characters are scaled to fit that limit.
Code-piece capture and thumbnail paths retain their existing limits.

## S17-03 permitted save

**CONFIRMED (build):** Migration 0020 adds photo_drawings. Migration 0022 keys rows by piece and photo file together.
The photo routes read the current version and enforce sign-in and ownership or
public drawing permission. A piece row lock serializes revision checks,
replacement and owner clear. PNG validation bounds bytes and dimensions.
The current photo selects its own row. Saves carry the rendered photo file ID and refuse a changed photo. Clear retains the pair with empty contents and advances its revision. The drawing setting off denies saves to every artist, including the owner. Owner clear remains available.
The page-owned canvas displays the layer on the piece page, /view and embed.
Other views and exports continue to use the photo alone.

## S17-11 photo drawing session

**CONFIRMED (S17-11.1 build):** The page-owned drawing surface keeps a flat
loaded drawing as its base and replays ordered session marks above it.
`src/core/photoDrawingSession.ts` holds plain TypeScript marks, geometry,
colour, width and past and future lists. Add, move, erase and clear commit
new lists. A new act clears redo. The base is never in history. Eraser
marks use destination-out on the drawing canvas only, leaving the photo
underneath. Hit testing walks newest to oldest and stops at an erased
portion. The selection border is a separate SVG overlay. Saving still
sends the composed flat PNG through the existing route and revision check.
A reload makes that picture the base and starts a new session.

**CONFIRMED (S17-11.2 build):** The page surface groups tools and colour
controls separately from right-aligned actions. The banner follows tool and
save state. Background colour is component state and is never persisted.
Screenshot composition uses it to fill the frame surround before drawing
the photo and ink. A beforeunload listener is installed only for a
server-eligible user whose rendered PNG differs from the saved baseline.
Local Save stores the drawing PNG in browser local storage under the piece
slug and photo path. Loading prefers the local picture when server Save is
unavailable. Clear removes the local entry and reloads the server base.
Storage errors are reported in the notice area. Server save rules and
revision checks remain unchanged.


## S17-12 stored drawing layers

Decision record from S17-12.1 (Dec 28, 2026). The full plan is in `docs/ISSUES.md`, S17-12. **CONFIRMED (S17-12.2):** The record model, migration, save and read paths, masks and single mark surface integration are built. **CONFIRMED (S17-12.3):** The surface provides the layer panel, multi-selection, shared clamped nudges and drag, transient notices and background opacity control.

- **Records:** the `photo_drawings` row, still keyed by piece and photo, gains `marks` (NULL for older drawings), `base_png`, `base_erase`, `base_hidden`, `background_colour` and `background_opacity` (migration 0023, additive). A mark is id, kind, points, colour, width, hidden and erase strokes; array order is layer order.
- **Flat picture:** `png` stays the composed visible layers without the background, drawn by surfaces that carry no tools. Tool surfaces replay the records.
- **Requests:** Save sends JSON (flat PNG, records, base instruction, background) under the existing revision and photo checks. Limits: 500 marks, 20,000 points, 512 KB of records, 2 MB per PNG, 7 MB per request.
- **Core:** record types, limits, hit testing, bounds clamp, group move and history are plain TypeScript in `src/core`.
- **Eraser:** a per-mark mask painted on an offscreen canvas.
- **Capture:** composed from the frame picture, the background colour and opacity and the layer canvas; page DOM is never rendered. The panel and selection borders are separate elements.

## AI reference pictures

**CONFIRMED (S17-04.2).** The signed-in AI create and edit routes accept one optional picture of at most 2 MB. The server checks the decoded bytes with the upload inspector before reserving a run. PNG, JPEG, WebP and GIF are accepted. The AI routes allow 3 MB JSON bodies and other routes retain the 1 MB limit. Click repair rejects a picture.

**CONFIRMED (S17-04.2).** The Mistral adapter sends text followed by an image URL containing the data URL. Text-only requests retain their string content. The reference stays in the request and provider call. No file or piece stores it. S17-05 adds run storage.


## AI picture run history

**CONFIRMED (S17-05.1 build).** Migration 0021 adds nullable `prompt`, `reference_bytes` and `reference_type` to `ai_runs`. Reservation writes these only for runs with a reference, before the provider call. Failed runs retain the reference. Text-only runs leave the columns null. No reference is written to the files table or piece code.

**CONFIRMED.** The signed-in history endpoints list only the owner's reference runs, read their metadata and serve pictures with private, no-store caching and nosniff. Deletion clears the three columns and keeps the row, preserving the daily counts. Missing identities and foreign runs receive 404. The workspace links to the history screen.

## S17-13 surface selection

**CONFIRMED (S17-13.1):** The photo surface uses one set of mark ids, with zero representing the earlier drawing. Core geometry computes shared bounds and applies group transforms and colour changes as single history steps. Migration 0024 stores the optional base image transform. The base's ink bounds are measured on load. Circle boxes support corner and centre drawing while older circle records remain readable.

## S17-13 panel layout

**CONFIRMED (S17-13.2):** The photo drawing session stores optional folders, layer order and base membership. Marks carry their folder id. Migration 0025 stores layout JSON with the drawing row; records without it load at the top level. The surface and panel share one selection set. Stack placement, folder changes and colour changes use session history. The renderer composites the base at its stored position and saves a flat PNG.

## S17-14 panel corrections

**CONFIRMED (S17-14.2):** Optional mark and folder opacity and the base opacity and root row order are stored with the drawing and layout JSON. Missing opacity loads as 100. The renderer isolates each folder before compositing it at its opacity, so overlapping contents receive group opacity once. Pointer capture handles mouse and touch row dragging. Focused row buttons use arrow keys for ordering. Slider previews share a single history entry on release or close.

**CONFIRMED (S17-15.1):** Photo marks may carry a name or reference the stored base PNG as a picture layer. The layout records when the original base has been removed while picture copies remain. Names and picture geometry use the existing drawing save path and history. No migration is required.

## S17-16 editor schemes (planned, not built)

Plan and open questions: `docs/ISSUES.md`, S17-16.

- **CONFIRMED (planning ruling).** Objects and assets that a person places are kept in a record beside the piece. The piece's HTML, CSS and JS are never rewritten to hold them. A fork carries the record.
- **ASSUMPTION.** The record follows the drawing record's pattern: one row per piece in its own table, a revision number, a stale save refused, limits checked at the table and route, added by a numbered migration.
- **CONFIRMED (read at `70263bf`).** Three rules read only piece code today and must also read the record before assets ship: which files are public, where a file is used, and which files a download holds.
- **CONFIRMED (owner ruling, OQ1).** A scene the platform cannot reach still takes placed objects, drawn on a layer over the piece, never hidden behind the piece's own shapes.
- **CONFIRMED (owner ruling, OQ2).** 2D code pieces get the surface editor: shapes, drawing, and images on the surface, on the photo editor's model.
- **CONFIRMED (owner ruling, OQ3).** Signed-in visitors keep saving over a photo drawing at the server until the fork build ships; from that build, visitor changes are local plus fork.
- **CONFIRMED (owner ruling, OQ4).** A visitor may insert the piece's own files, plus their own media library files when signed in. No device-only files. Primitives are always available.
- **CONFIRMED (owner rulings, OQ5 and OQ6).** Visitor downloads get a new piece setting, off by default. The existing `download` setting is not reused for visitors. Visitor editing and visitor forking both default off, until the artist turns them on per piece.
- **CONFIRMED (owner ruling, OQ7).** When the artist turns editing off, the viewer's existing changes stay and stand read-only, with the fork offer where forking is allowed. Nothing is hidden or deleted.
- **CONFIRMED (owner ruling, OQ8).** The download is the ZIP plus the PNG. No GLB scene file in this slice.

### Piece additions host (S17-16.3)

**CONFIRMED:** Migration 0026 adds one `piece_additions` row per piece, separate from versioned HTML, CSS and JavaScript. The store serializes saves under a piece lock and checks the revision. Existing thumbnails are replaced in the same transaction when a fresh capture is supplied. A save without an existing thumbnail creates none. The previous reader ignores the additional table.

**CONFIRMED:** The shared piece document loads the platform's bundled three.js host only when a record exists. A-Frame exposes its scene and global three exposes a scene render hook. Other fixtures use a transparent WebGL layer. The original sandbox remains `allow-scripts`. The capture path composites the layer over the piece. The proof and its limits are recorded in S17-16.3.

### Artist 3D editor (S17-16.4)

**CONFIRMED:** `src/core/threeSession.ts` holds selection, immutable record history and layer operations. The additions frame host raycasts against its scene viewport and projects bounds for marquee selection. The viewer supplies the authenticated artist's editor and saves through the additions revision route. Version code stays separate from the record.

### 3D model and image assets (S17-16.5)

**CONFIRMED:** Additions retain file IDs in the existing record. The save transaction checks ownership, readiness and role against live files. Public serving reads the current record beside the current version and requires the file and piece to share an artist. Library usage and download file selection include those IDs.

**CONFIRMED:** The additions host uses GLTFLoader with Draco, Meshopt and KTX2 support. Draco and Basis decoder files are served from the pinned Three.js dependency through a local allowlisted route. Images are decoded to a still canvas for plane textures. The thumbnail capture receives the artist's file access tokens.


### Piece forks (S17-16.8)

**CONFIRMED:** Migration 0027 records a source link and title on the new piece. The fork store locks the public source, copies the current version and structured additions or photo drawing into a draft owned by the forker, and rewrites IDs for copied source files. Files already owned by the forker remain referenced. Source visibility can change without affecting the fork. Each fork consumes storage for its distinct copied files and its database rows. The transaction cleans up newly written objects on failure.


### 2D surface on code pieces (S17-16.9, planned, not built)

Full answers and rulings: `docs/ISSUES.md`, S17-16.9. **ASSUMPTION** throughout unless graded or ruled otherwise.

**CONFIRMED (owner rulings, Dec 31, 2026):**

- SQ1: a new `piece_surfaces` table, one row per piece, on the additions pattern, not part of the additions record. A ruled departure from the S17-16.1 assumption. Settles the record's home.
- SQ2: a fixed 4:3 canvas. Settles the surface's shape; the pixel size below is the plan's value.
- SQ3: the background is a colour wash over the whole piece, off by default. Settles the meaning of `background` for a surface.
- SQ4: a saved surface shows in every view, rooms, wall and thumbnails included; photo drawings are unchanged. Settles which builder callers pass it.
- SQ5: the piece keeps running; no Pause button. Settles that the frame gets no pause control.
- SQ6: `visitor-editing` is hidden on 2D code pieces; `drawing` governs the surface. Settles the permission source.
- SQ7: a deleted image's pixels stay in the saved picture until the artist saves again; the delete warning names the piece. Settles that nothing re-renders on delete.

**Record.** **CONFIRMED (S17-16.9.1):** Migration 0028 adds `piece_surfaces`, keyed by `piece_id`, with `record` JSONB, `png` BYTEA, `revision`, `artist_id` and `saved_at`. The record has version 1, a 1600x1200 canvas, drawing marks, folders and order, background wash, empty base erasures and `baseHidden: false`. The drawing validator limits marks and points to 512 KB of drawing data, with a 1 MiB record cap and 2 MiB PNG cap. PNG dimensions may be 1600x1200, 1200x900 or 800x600. The PNG excludes the wash. Image layers remain for S17-16.9.3. Photo pieces keep their own table.

**Routes.** **CONFIRMED:** `GET`, `POST`, `DELETE /api/pieces/:slug/surface` use the hosted sign-in matcher. Reads respect draft ownership. Writes require the artist, lock the piece and check the revision. A supplied thumbnail replaces the version thumbnail in the same transaction, and an existing thumbnail requires a replacement on save. The public piece read carries the record and base64 PNG when present.

**Render.** **CONFIRMED:** `buildPieceDocument` adds a non-interactive canvas after the piece script for frame views. The piece page and `/view` own their canvas outside the frame. The canvas contains the wash and saved PNG at 4:3. Room, wall, embed, render route and existing downloads use the frame layer. Capture composites the wash and PNG over the view picture, including thumbnail backfill. A document without a surface is unchanged.

**CONFIRMED (S17-16.9.2):** DrawingSurface selects the photo or code source from the piece type and kind. The code source loads the surface record and revision, uses a 1600x1200 drawing session and saves the transparent ink PNG with the record and a composed thumbnail. Visitor changes use localStorage. The live screenshot path composites the piece capture, wash and ink. The code controls flow below the canvas. The photo path retains its own store and layout. The regular piece page and /view mount the editor; immersive and other read views retain their saved surface render. The visitor download accepts a code drawing picture.

**Files, planned.** Public serving, "Used in" and delete warning, download file set, fork copy set and the visitor's piece-file list read `piece_surfaces` beside `piece_additions`.

**Carries, planned for .4.** Visitor changes live in `localStorage` (`augmentrart:surface:visitor:<slug>`). The download and fork requests carry `{record, png}`; the artist's row is never written by a visitor. The ZIP holds `surface.json`, `assets/drawing.png`, image files and the layer in the HTML.

**Build order.** **CONFIRMED (owner ruling, Dec 31, 2026):** the fork sign-in fix first, alone, then the 3D thumbnail fix, each under its own entry; S17-16.9.1 does not start until both stand closed. A fork fault that does not reproduce closes as a record; a thumbnail fix touching the fork's files merges the two. Then S17-16.9.1 record and read render, .2 editor and saves, .3 images, .4 download and fork.
