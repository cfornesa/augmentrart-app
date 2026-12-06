# AugmentrART architecture, slice 1 (gallery)

## How to read the grades

- **CONFIRMED**: read in a named source. Sources used here:
  - [brief]: the owner's slice 1 planning brief, including its reference study of `cfornesa/augment-humankind-react-node` (dated Dec 5, 2026). The old repo was not re-read for this document.
  - [rules]: `CLAUDE.md` in this repo.
  - [repo]: files and git state read in this clone.
- **LIKELY**: good reason to believe it, not verified.
- **ASSUMPTION**: a choice or guess made here. The owner can overrule it.

## Scope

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

## User and sign-in (later slice)

Not built in slice 1. When it comes, a User is linked to an Artist, and sign-in uses a token that the server checks, so it works in a browser and in a web view and does not depend on one browser. CONFIRMED as a requirement [brief], [rules]. The token method, the User fields and the link to Artist are not designed yet.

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
- Replit's Publish settings say the production database will be created from development data when available. Deployment secrets are separate: Replit says they exist only while published, while Secrets-pane entries remain available for republishing. CONFIRMED [Replit Publish settings]. The app is still unpublished, so its production database and deployed `DATABASE_URL` have not yet been created or checked. CONFIRMED [Replit Publish settings].
- Replit offered `augmentrart-app.replit.app` as the available public address. Publishing is owner-held; the owner must click **Publish** in the Replit Publish panel before the deployed address or visitor walk can be verified. CONFIRMED [Replit Publish panel].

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
src/server/db/schema.sql          the three tables
src/server/db/store.ts            all database reads and writes
src/server/db/setup.ts            applies schema and missing seeds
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
