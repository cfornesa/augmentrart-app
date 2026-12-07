# AugmentrART architecture, slices 1 and 2 (gallery, identity and accounts)

## How to read the grades

- **CONFIRMED**: read in a named source. Sources used here:
  - [brief]: the owner's slice 1 planning brief, including its reference study of `cfornesa/augment-humankind-react-node` (dated Dec 5, 2026). The old repo was not re-read for this document.
  - [rules]: `CLAUDE.md` in this repo.
  - [repo]: files and git state read in this clone.
- **LIKELY**: good reason to believe it, not verified.
- **ASSUMPTION**: a choice or guess made here. The owner can overrule it.

## Scope

Slice 2 (identity and accounts) is planned in "Slice 2 amendments" at the end. Slice 1 text above that section is unchanged except where it points there.

Slice 1 covers the gallery and its universe view: gallery home (universe and grid), piece page, artist page, and seed pieces. No sign-in, no AI, no upload. CONFIRMED [brief].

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
| Interface build and routing | Vite, `react-router` | ASSUMPTION |
| Server | Express, run directly with `tsx` (no server build step) | ASSUMPTION |
| Database | Postgres on Replit | CONFIRMED [rules] |
| Database access | `pg` with plain SQL, no ORM | ASSUMPTION |
| Tests | Node's built-in test runner through `tsx`; route tests use `fetch` against the app on a free port | ASSUMPTION |
| Packaging | One `package.json`, no workspaces | ASSUMPTION |
| Node version | 22 or later. This clone's machine has 24.15.0 (CONFIRMED [repo]) | ASSUMPTION that Replit's Node version supports this stack |

Scripts (ASSUMPTION): `dev:server`, `dev:web` (Vite, proxying `/api` to the server), `build`, `start`, `db:setup`, `test`, `check` (type check). `npm test` and `npm run check` are the project checks. CONFIRMED [rules].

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
- Pieces can make network requests from inside the frame. Slice 1 pieces are all seeds written for this repo, so no network rule is added now. The showcase slice must look at this again. ASSUMPTION.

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

A piece is public only when its status is `active` and it has a current version. Core holds this rule. Drafts and archived pieces are answered as not found. Publish is a status change. CONFIRMED that publish is a status change [brief]; the not-found answer is ASSUMPTION.

### Later AI work is not blocked

The AI target list is exactly: background, visual-object, audio, overlay, settings, html, css, js. CONFIRMED [brief], [rules]. `html`, `css` and `js` map to the three code fields. The other targets are parts that live inside those fields, and an edit to any target saves a new version row, so no table change is needed to add them. LIKELY. How a part is found inside the code is decided in the AI slice. Slice 1 adds no AI code, columns or settings.

## User and sign-in

Planned in slice 2. See "Slice 2 amendments (identity and accounts)" at the end of this document. The requirement stands: sign-in uses a token the server checks, so it works in a browser and in a web view and does not depend on one browser. CONFIRMED as a requirement [brief], [rules].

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

Interface addresses (ASSUMPTION): `/` (universe), `/?view=grid`, `/piece/:slug`, `/artist/:slug`.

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

The Replit workspace `augmentrart-app` was checked on 2026-12-06. The `.replit` editor accepted the TOML configuration below, and the refreshed workspace used Node 22.23.5 with npm 10.9.9. CONFIRMED [Replit workspace].

- `.replit` selects `nodejs-22`, runs `npm run db:setup && npm start`, and sets the deployment target to Autoscale. Its deployment build and run commands are `npm ci && npm run build` and `npm run db:setup && npm start`. CONFIRMED [Replit workspace `.replit` editor].
- The exact deployment build command completed in the Replit workspace Shell. It produced `dist/web`. CONFIRMED [Replit workspace Shell].
- The run command completed and logged `AugmentrART listening on port 3000`. The workspace preview showed the gallery with six public pieces. CONFIRMED [Replit workspace Shell and Preview].
- `src/server/index.ts` uses `PORT`, or 3000 when unset, and calls `listen` without a host name. `PORT` was unset in the refreshed workspace Shell, and the server listened on 3000. CONFIRMED [repo], [Replit workspace Shell].
- No deployment port entries are configured. Replit forwards the first internal port that opens to `0.0.0.0:80`; the workspace preview opened on the server's port. CONFIRMED [Replit Publish settings and Preview].
- Replit Postgres supplied `DATABASE_URL` in the workspace: `npm run db:setup` connected successfully. The Database panel showed `artists` (3 rows), `piece_versions` (7 rows), and `pieces` (7 rows: six public, one draft). CONFIRMED [Replit workspace Database and Shell].
- `npm test` passed all 14 tests in the Replit workspace with no skips, including the Postgres idempotency test. Re-running database setup kept the six public pieces and one draft. CONFIRMED [Replit workspace Shell and Preview].
- The deployed app is live at `https://augmentrart-app.replit.app`. The deployed gallery, piece page, and sign-in link rendered during the signed-out visitor walk. CONFIRMED [deployed address, 2026-12-06].
- The Replit app has the secrets `VITE_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`; values are held only in Replit Secrets and are not recorded here. CONFIRMED [Replit Secrets, 2026-12-06].
- Issue 20, question 3b: yes. The deployment build saw the publishable key. CONFIRMED [Replit publish logs, 2026-12-06].
- Issue 20, question 3a: development-instance keys are in use on the deployed address; Clerk's development-keys warning appeared there. CONFIRMED [deployed address, 2026-12-06]. The owner's signed-in walk remains pending before question 3a is fully proven.

Secrets stay in `.env` locally or in Replit's secrets, never in code or a commit. CONFIRMED [rules]. `.env.example` lists names only.

Attaching augmentrart.com is later work and needs no change to the app. ASSUMPTION.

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
prototypes/universe-proof.html    optional static proof, not part of the app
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

Planned Dec 6, 2026. This is a plan, not a go to build; each issue in `docs/ISSUES.md` starts on its own prompt.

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
- `src/server/db/migrate.ts` creates `schema_migrations (version text primary key, applied_at timestamptz default now())`, takes the same kind of advisory lock `setup.ts` uses today, and applies each file not yet recorded, each in its own transaction, recording it in that transaction. A failing file rolls back and stops the run. ASSUMPTION.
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
| `@clerk/clerk-react` | web app | CONFIRMED [rulings] |
| `@clerk/express` | server | CONFIRMED [rulings] |
| `@clerk/testing` | dev only, for Playwright sign-in | ASSUMPTION |

### Session check on the server

- `clerkMiddleware` from `@clerk/express` is mounted only on the identity routes, not on the whole app. A small helper reads the signed-in user id from the request. With no user, the route answers 401 `{ "error": "unauthorized" }` as JSON, with no redirect. ASSUMPTION; `@clerk/express` provides the middleware and request auth helper LIKELY, to be checked in Issue 16.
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
3. Make a slug from that name (lowercase, letters and digits, hyphens). If taken or invalid, add a short number until free. ASSUMPTION.
4. Insert with `ON CONFLICT (clerk_user_id) DO NOTHING`, then select again, so two first requests at once make one artist. ASSUMPTION.
5. The Clerk name is only the starting value. Once the artist exists, the stored name is the name; Clerk is not read again and a later change in Clerk does not overwrite it. ASSUMPTION (the "editable override" ruling).

### Profile rules and errors

The rules sit in `src/core/artistProfile.ts` as plain functions (core holds what an artist is, CONFIRMED [rules]):

- name: trimmed, 1 to 80 characters. bio: up to 500 characters, may be empty. slug: 3 to 40 characters, lowercase letters, digits and hyphens, no hyphen at either end, not on a short reserved list (for example `me`, `new`, `admin`). ASSUMPTION for every limit.
- Invalid input answers 400 `{ "error": "invalid", "field": "name" | "slug" | "bio" }`. A slug already used by another artist answers 409 `{ "error": "slug_taken" }`. ASSUMPTION.
- Changing the slug changes the artist page address. The old address answers not found; no redirect in slice 2. ASSUMPTION.

## Keys and where they live

Two keys, named only. Their values never travel in chat, in documents or in git. CONFIRMED [rulings], [rules].

| Name | Used by | Held in |
|---|---|---|
| `VITE_CLERK_PUBLISHABLE_KEY` | the web build (Vite exposes `VITE_` names to the browser) and, read by name, the server | `.env` locally; Replit secrets when deployed |
| `CLERK_SECRET_KEY` | the server only | `.env` locally; Replit secrets when deployed |

- `.env.example` gains these two names with no values, and nothing else. The server passes the publishable key to the middleware explicitly, so it needs no third name. LIKELY that `clerkMiddleware` accepts it as an option; Issue 16 checks.
- A Vite build embeds `VITE_` values when it runs. The deployment build command (`npm ci && npm run build`, CONFIRMED [slice1]) must therefore see the publishable key at build time. Whether Replit exposes deployment secrets to the build step is not verified. ASSUMPTION, checked in Issue 20. The publishable key is designed to be public in the browser; the secret key never reaches the web build. LIKELY.
- No issue may require a key value to be written anywhere other than `.env` or Replit secrets. The owner creates the Clerk application and holds the keys. CONFIRMED [rulings].
- Production instances in Clerk need a domain the owner controls, so the Replit address may have to run on the development instance keys until augmentrart.com is attached. LIKELY, not verified; Issue 20 checks it and the owner rules on the outcome.

## Playwright

Playwright enters in slice 2 as its own command, apart from `npm test`, and covers the auth flows from the start. CONFIRMED [rulings], [study].

- `@playwright/test` as a dev dependency, `playwright.config.ts`, specs in `tests/e2e/`. Specs end in `.spec.ts` and sit in a subfolder, so the `tests/*.test.ts` glob never picks them up. New script `test:e2e` (`playwright test`). ASSUMPTION.
- Two projects, Chromium only: phone (375 wide) and desktop (1280 wide), matching the widths slice 1 issues check. ASSUMPTION. Browsers install with `npx playwright install chromium`, a documented setup step, not part of `npm ci`.
- Local run: the config's `webServer` starts the built app (`npm run build && npm run db:setup && npm start`), reusing a server already running. Needs a disposable `DATABASE_URL` and, for the auth specs, the two Clerk keys in `.env`. ASSUMPTION.
- Smoke against the deployed address: setting `E2E_BASE_URL` (for example the Replit address) skips the local `webServer` and runs the specs against that address. Against a deployed address only the signed-out specs run: the universe home, a piece page and the sign-in screen rendering. No signed-in run against deployed data. ASSUMPTION.
- Signed-in specs use `@clerk/testing` to sign in a test user that already exists in the development Clerk instance, by email through the secret key, with no password in any file. One more name goes in `.env.example`: `E2E_CLERK_USER_EMAIL`. The owner creates that test user. LIKELY that this sign-in method works as described; Issue 18 verifies.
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
