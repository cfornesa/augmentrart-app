# Augment Humankind redesign gap audit

Planning only. Nothing here is built, and no ruling or proposal here is an implementation go.

| | |
|---|---|
| Tool, model, mode | Claude Code; the prompt named Claude Sonnet 5.5, the run reports Claude Sonnet 5.6; planning only |
| Pin | `main` at `c60951a38160d94c125d118eafebe2f3984fde4e` (matched `git ls-remote` and the fresh clone's `HEAD` before any read) |
| Branch | `docs/ah-redesign-gap-audit` |
| Date | Dec 24, 2026 |

## 0. Sources, grades and limits

**Grades.** CONFIRMED: read at the pin in the cited file. LIKELY: inferred from a read, not run. ASSUMPTION: neither. Nothing was run: no suite, build, browser or live site. "CONFIRMED" therefore means the code is present, not that it behaves well on a device.

**Augment Humankind (AH) sources.** Both were pasted into the planning conversation by the owner. The paths named in the prompt (`~/workspace/goals/augmentrart-v2-rebuild/files/`) do not exist on this machine.

- [map]: `augment-humankind-immersive-scheme-map-2026-12-19.md` (live read of the viewing surfaces).
- [inv]: `augment-humankind-feature-inventory-2026-12-23.md` (live read plus code read of both AH repos).

Every "AH has" line rests on those two documents. AH's site and code were not opened for this audit, so AH behaviour is as recorded on those dates. [map] says it read the Node site; `docs/DESIGN.md` (slice 13, "Adopted scheme") says the PHP site. The difference is not resolved here.

**Paths.** Code paths are under `src/`.

**Slice numbers.** At this pin (pass 9), slice 18 is Personal spaces and design and slice 19 is Sharing and AI. [inv] section 8 uses the older numbers. No slice is created or renumbered here.

**Slice 16.** Slice 16 is COMPLETE and closed. Main stands at `499a310fc007737e0aba98a2bdf91631c3a1761d`; `docs/ISSUES.md` counts 607 status lines, with slice 16 at 0 Open / 28 Closed. GitHub issue #211 is closed as completed, milestone 20 is closed, and the site is live on production Clerk. Any slice 18 or 19 planning pass must re-verify the cited lines on its own `main`. Slice 17 (photo pieces, AI image context) is not built and was not audited.

**ISSUES.md exception.** The standing rule is that `docs/ISSUES.md` is updated constantly, every implementation prompt carries an ISSUES.md update in the same commit, and every merge carries the close-out commit that sets its issue to Closed. This planning lane is the named exception in one point only: it writes no ISSUES.md entry, because no GitHub issue exists for it. The slice 16 lane owned `docs/ISSUES.md` while it ran; that ownership has ended. This merge carries no close-out commit for the same reason. When slice 18 (or 19) planning turns a proposed entry into a real one, that pass writes the ISSUES.md entry first, creates a GitHub issue in that slice's milestone before any build, and every later build prompt follows the standing rule in full.

**Recheck (Dec 24, 2026).** The commit list and pin-to-main diff confirm no code file changed between the audit pin and current main, so every code-based claim stands as read at the pin. The code at the pin already included thumbnail capture with CSS backgrounds (S16-01 and S16-08), tap-to-place placement moving and AI runs capped at 50 per artist and 200 app-wide (S16-02, named in P19-1), the Media library menu entry (S16-03, inventory CH2), the Clerk production switch (S16-04 and S16-07), and the quality sweep (S16-05). No audit claim changes for these items.

The S16-07 deployed walk closed with two owner FAILs on audited surfaces for moving a placed item. Phone tap-to-place did not move the item, full screen renders in a band on the piece page, and the 3D editor has no workable select or move path. The owner ruled that fixes go in a future slice. They remain in view here with no new or changed entry.

C1 and C14 stand as already ruled. WASD never moves the camera (Nov 7, 2026 contract and Dec 20, 2026 ruling), so the WASD part of P18-6 is not carried forward; its scroll zoom and floor click parts stay. No feature flag may hide a current function, per the hard gate under which this audit was written. C8 and C9 still wait for slice 18 planning.

## 1. Rules applied

- The target set is the union of AH's functions and AugmentrART's (`docs/ISSUES.md` lines 18560-18561, R1 and R2, the Dec 20, 2026 owner standing rules).
- No proposal removes, hides, weakens, slows or buries a current function. Contrast, focus order, keyboard operation and accessible names count as current functions.
- Current functions are inventoried per surface (section 2) before anything is proposed for that surface.

## 2. Surfaces: inventory, matches, gaps, keepers

Each surface has: **Inventory** (every current function found, with IDs used in the preservation checks), **(a)** AH functions AugmentrART already matches, **(b)** AH functions AugmentrART lacks, **(c)** AugmentrART functions AH lacks, which must stay unchanged.

"Where (b) goes" names a proposed entry (section 4), or **Unplaced** (section 5).

### 2.1 Site chrome (all pages)

**Inventory**

- CH1 Home icon link with accessible name; Artists and Feed links (`web/components/SiteHeader.tsx:54`).
- CH2 Signed-in links Workspace, Media library, Account, Sign out; Admin link for the admin only (`web/features/identity/AuthControls.tsx:53`).
- CH3 Inline menu from 860 px, hamburger below; Escape and outside click close it and return focus.
- CH4 Chrome hidden on `?embed` and framed pages; one-time platform-room notice for existing artists.

**(a) Matches.** AH's site title link and public navigation: CH1 (`web/components/SiteHeader.tsx:54`), CH3 (same file; the 860 px rule is `web/styles.css:822`). CONFIRMED.

**(b) Gaps**

| AH function | Grade | Evidence | Where |
|---|---|---|---|
| Owner-editable site title and tagline, logo, favicon, theme colour | CONFIRMED | No such field or table in the migrations; title is fixed in `index.html:7` | P18-4 |
| Owner-selected default theme, layouts, palettes | CONFIRMED | `web/styles.css:2` fixes `color-scheme: dark`; no theme table | P18-1, P18-4 |
| Editable and reorderable public navigation | CONFIRMED | Links are fixed in `SiteHeader.tsx` | P18-4 |
| Editable public copy blocks | CONFIRMED | Copy is fixed in the screens | P18-4 |

**(c) Keep:** CH2 (role-aware links), CH3, CH4.

### 2.2 Gallery surfaces (home, artist page, artist wall, directory, feed, posts)

**Inventory**

- GA1 Universe view of planets with thumbnails, and Grid view; 24 a page with "More worlds" (`web/screens/GalleryHome.tsx:58`, `web/components/UniverseView.tsx:25`).
- GA2 A click opens the piece in the full-view dialog; modified clicks follow the link.
- GA3 Artist page: photo (opt-in), bio, accent colour, room link, wall link, grid, embed pill, collection card (`web/screens/ArtistPage.tsx:57`).
- GA4 Artist wall: scrolling slots with live budget, arrow, Home and End keys, previous and next, full view, sound and microphone, piano keys, owner ZIP, embed (`web/features/wall/ArtistWall.tsx:110`).
- GA5 Artist directory, consent-only listing.
- GA6 Feed with Show and Sort (including most loved), held in the address; Love on cards (`web/features/feed/FeedPage.tsx:10`).
- GA7 Public post page with its linked piece and Love.
- GA8 Love reaction on pieces and posts; sign-in prompt for visitors.

**(a) Matches**

- Public gallery of pieces and artist pages: GA1, GA3 (`web/screens/GalleryHome.tsx:58`, `web/screens/ArtistPage.tsx:69`). CONFIRMED.
- Posts with draft and published states and a featured piece: GA7 (`web/features/posts/PostWritePage.tsx:129`, the `/post/:slug` route at `web/App.tsx:126`). CONFIRMED (AH's richer editor is in (b)).
- One typed reaction per user per item: GA8. CONFIRMED (`server/db/migrations/0012_reactions.sql`).
- Embed of pieces and collections in a sandbox: GA3, GA4 (`web/features/embed/EmbedCode.tsx:25`, `web/App.tsx:123`). CONFIRMED.

**(b) Gaps**

| AH function | Grade | Evidence | Where |
|---|---|---|---|
| Artist website and social links | CONFIRMED | `web/features/identity/AccountPage.tsx` has name, address, bio, directory, photo, accent only | P18-3 |
| Artist statement on the collection card | CONFIRMED | No field in migrations; `WallOverlay.tsx:428` shows title, grid size, count, owner, biography | P18-3 |
| Per-user theme, palette, colours on the artist's pages | CONFIRMED | Only six fixed accents (`core/artistAccent.ts`), on the artist page only | P18-1, P18-2 |
| Exhibits list with engine name and a View control per piece | CONFIRMED | `CollectionMetadata` has no list | P18-5 |
| Categories for pieces and posts; art media types | CONFIRMED | No table | Unplaced |
| Comments on pieces, posts, exhibits, collections | CONFIRMED | No table or route | Unplaced |
| Ratings, view counts, share buttons, suggestions, featured flag | CONFIRMED | No column or control | Unplaced |
| Outbound RSS, Atom and JSON feeds; inbound feed sources | CONFIRMED | No route | Unplaced |
| AI summaries, insights, glossary, recommendations | CONFIRMED | No such AI path | Unplaced |
| Curated platform collections, exhibits with carousel, managed pages, forms | CONFIRMED | No table | Unplaced |

**(c) Keep:** GA1 (universe view), GA2, GA4 (the wall), GA5 (consent listing).

### 2.3 Room view (platform room and artist room)

**Inventory**

- RM1 3D room, slot budget by width, resting pieces as thumbnails.
- RM2 Drag to turn; scroll to zoom (`web/features/rooms/CollectionRoom.tsx:295`); click floor or wall to move (`:438`); click a far piece to approach, a near one to open (`:463`).
- RM3 Arrow keys and movement cross with tap and hold, turn left and right, float up and down, reset (`:493`); zoom slider (`:497`).
- RM4 Gyroscope (`:470`), slideshow (`:472`), camera controls (`:476`), screenshot (`:477`), collection ZIP for signed-in owners (`:479`).
- RM5 Sound (`:485`), microphone, panel (`:487`), hand guide (`:489`), expand or fullscreen (`:490`).
- RM6 Panel: Sound, Piano, Camera, Microphone dialogs; Default, Save current view, Reset view (`:505`); hand readout (`:517`); live-slot count.
- RM7 Visitor camera wall with opacity; hand steering with status pill; reduced-motion jump.
- RM8 Owner room atmosphere: sound file and microphone effects (`:68`); owner-set room colours and frame.
- RM9 Embed pills (`:546`), collection card (`:549`), help line, Back link and title.

**(a) Matches since slice 13**

| AH function [map] | AugmentrART | Grade |
|---|---|---|
| Gyroscope toggle | `CollectionRoom.tsx:470` | CONFIRMED |
| View slideshow, full-view overlay with Prev and Next | `:472`, `WallOverlay.tsx:375` | CONFIRMED |
| Screenshot | `:477` | CONFIRMED |
| Download ZIP (collection) | `:479` (owner, signed in; see C9) | CONFIRMED |
| Collection sound and volume | `:485`, `SoundSettings` | CONFIRMED |
| Ambient, Movement, Melodic voice choices | `web/features/instruments/InstrumentControls.tsx:217` | CONFIRMED |
| Piece controls panel, hand control, Reset view, Show camera | `:487`, `:505`, camera dialog | CONFIRMED |
| Hand guide: five steps, progress dots, Previous and Next; status pill | `core/pieceCapabilities.ts:6`, `web/components/HandGuide.tsx:77` | CONFIRMED |
| Expand and return | `:490` (browser fullscreen, in-page fallback; see C4) | CONFIRMED |
| Movement cross with float up and down; zoom slider; scroll zoom | `:493`, `:497`, `:295` | CONFIRMED |
| Arrow keys and floor click to walk; drag to look | `:438`, keydown handler | CONFIRMED |
| Embed (Custom) and (CMS) with toast | `web/features/embed/EmbedCode.tsx:25`, `:31` | CONFIRMED |
| Collection info card with grid size, works, biography | `WallOverlay.tsx:428` | CONFIRMED (partial; rest in (b)) |

**(b) Gaps**

| AH function | Grade | Evidence | Where |
|---|---|---|---|
| Engine name on work labels and in the full-view header | CONFIRMED | Label is title and artist (`:463`); overlay header is title only (`WallOverlay.tsx:334`) | P18-5 |
| Exhibits list with View links | CONFIRMED | As 2.2 | P18-5 |
| Collection description and artist statement | CONFIRMED | As 2.2 | P18-3 (statement); description Unplaced, there is no collection record |
| WASD walking | CONFIRMED | Room keys are the arrows only | P18-6, see C1 |
| Keyboard "Play notes" switch | CONFIRMED | No such switch; the Piano button shows the keys | Not proposed, see C2 |
| Progressive rendering and interaction rows on the card | CONFIRMED | Card has neither row; live slots show in the panel and the help line gives interaction | P18-5 |

**(c) Keep:** RM2 approach-then-open, RM3 turn buttons, RM4 camera controls, RM5 microphone, RM6 saved view and hand readout, RM7, RM8.

### 2.4 Piece view, regular (`/piece/:slug` and `/view/:slug`)

**Inventory**

- PV1 Sandboxed piece; plain error with a way back (`web/features/viewer/PieceViewer.tsx:89`).
- PV2 Open on its own, Immersive link, Back (`web/features/controls/ControlBar.tsx:35`, `:141`).
- PV3 Screenshot; sound; microphone; piece controls; hand guide with interaction-ownership steps; expand (`ControlBar.tsx:149`, `:155`).
- PV4 Piano, theremin, visitor range and voices, camera with opacity, hand steering, when declared.
- PV5 Owner download dialog with choices and size.
- PV6 Love; embed pill, page link, selectable code; info card with engine, version, interaction, creative prompt (public only if the creator allows), sound feel, description, embed source, versions, Open editor (`web/screens/PiecePage.tsx:117`-`:139`).

**(a) Matches:** full-size view (`web/features/controls/ControlBar.tsx:141`), screenshot and download menu with Full and Non-Camera ZIP (`:143`, `web/features/download/DownloadButton.tsx`, `docs/DESIGN.md` S13-13), piece controls (`ControlBar.tsx:158`), hand guide (`:176`), embed (`web/screens/PiecePage.tsx:89`), info card rows ENGINE, VERSION, INTERACTION, CREATIVE PROMPT, EMBED SOURCE and a versions region (`PiecePage.tsx:129`-`:139`). CONFIRMED.

**(b) Gaps**

| AH function | Grade | Evidence | Where |
|---|---|---|---|
| AI PROFILE and AI PERSONA rows | CONFIRMED | `PiecePage.tsx:128`-`:137` has neither; versions store prompt, vendor, model only (`server/db/editorStore.ts:74`) | P19-1 |
| Full fields per version in the versions region | CONFIRMED | Older versions show number and date | P19-1 |

**(c) Keep:** PV1, PV4 (instruments, microphone), PV6 Love, sound feel and prompt privacy.

### 2.5 Piece view, fullscreen

**Inventory:** FS1 the whole viewer goes fullscreen with every overlay control; in-page expansion where fullscreen is refused; Escape returns; framed and fullscreen views omit the site header.

**(a) Matches:** AH expanded view keeps overlay controls and offers return (`web/components/WallOverlay.tsx:224`, `docs/DESIGN.md` S13-11.2). CONFIRMED.
**(b) Gaps:** AH expands in page with no browser fullscreen. AugmentrART does so only as a fallback. CONFIRMED. Not proposed (C4).
**(c) Keep:** FS1 browser fullscreen.

### 2.6 Piece view, immersive and VR forms (2D gallery, 3D world, image view)

No source has a real headset session; "VR" is a link to these views (`docs/DESIGN.md`, slice 8).

**Inventory**

- IM1 2D gallery room: drag, arrow keys, cross with float, turn, reset, zoom slider, gyroscope, click artwork for full view (`PieceViewer.tsx:121`).
- IM2 3D world: drag, arrow keys, cross, float, turn, zoom, gyroscope, wheel zoom for Three.js pieces (`PieceViewer.tsx:237`, `core/pieceDocument.ts:181`).
- IM3 Shared scheme controls: screenshot, sound, microphone, panel with saved view, guide, expand, camera, instruments.
- IM4 Image view `/room/image/:slug`: orbit, cross, float, zoom, gyroscope, screenshot, fullscreen, embed, info card (`web/features/rooms/ImmersiveImage.tsx:100`).
- IM5 Full-view overlay: title, sound, download, expand, screenshot, microphone, controls, guide, close; focus trap and focus return (`web/components/WallOverlay.tsx:334`).

**(a) Matches:** single-piece gallery frame and walking (`web/features/viewer/PieceViewer.tsx:121`), cross and zoom slider (`:224`, `:229`, `:289`, `:294`), full-size overlay (`:231`), scheme groups, settings panel and guide (`web/features/controls/ControlBar.tsx:149`-`:176`), embed pills (`web/features/embed/EmbedCode.tsx:25`). CONFIRMED.

**(b) Gaps**

| AH function | Grade | Evidence | Where |
|---|---|---|---|
| Scroll to zoom | CONFIRMED for 2D gallery and image view; LIKELY for non-Three worlds | No wheel handler in `GalleryForm` or `ImmersiveImage`; the world handler acts on Three.js only | P18-6 |
| Floor click to walk in the single-piece gallery | CONFIRMED | `GalleryForm` has no click-to-move | P18-6 |
| WASD walking | CONFIRMED | `core/pieceDocument.ts` collects arrow keys only | P18-6, C1 |
| Engine name in the overlay header | CONFIRMED | `WallOverlay.tsx:334` | P18-5 |

**(c) Keep:** IM1 to IM5 as listed, with the single-piece sound button, microphone, instruments, turn buttons, saved view and image view.

### 2.7 Piece editor (with create and publish)

**Inventory**

- ED1 Title rename with duplicate refusal (`web/features/editor/EditorPage.tsx:325`); status word.
- ED2 Live sandboxed preview, error with Undo; thumbnail tile.
- ED3 One prompt and one target picker over eight targets; runs left (`:42`, `:347`).
- ED4 Controls group from the settings registry, recurring audio (`:365`); Clicks group with one-run repair (`:398`).
- ED5 HTML, CSS and JS tabs; Save, Undo, Publish; unsaved-change guard.
- ED6 Add media: picker with search, filter, intent, order, placement and tap-to-place, compatibility refusal (`:418`).
- ED7 Earlier versions: restore, remove (`:423`).
- ED8 Create with a prompt and optional media; publish, unpublish, put away, description.

**(a) Matches [inv §6]:** version-based code editor, AI refine, interaction controls, media reference picker, starter templates (`web/features/workspace/WorkspacePage.tsx:101`), live preview (`EditorPage.tsx:415`, `:347`, `:365`, `:420`, `:335`). CONFIRMED.

**(b) Gaps**

| AH function | Grade | Evidence | Where |
|---|---|---|---|
| AI refine with a chosen profile and persona | CONFIRMED | One app key and model | P19-1 |
| AI alt text and media description | CONFIRMED | No such path | Unplaced |
| Admin-managed templates | CONFIRMED | Templates are files in `core/templates` | Unplaced |
| Per-piece comments and reactions toggles, featured | CONFIRMED | Not in the settings registry | Unplaced |
| A separate run/reset button on the preview | LIKELY | Preview re-runs on change (`EditorPage.tsx:193`); no reset button | Unplaced |

**(c) Keep:** ED3 target picker, ED4 click repair, ED6 placement controls (AH has none, [inv] headline 8), ED7 remove.

### 2.8 Workspace pages (workspace, media library, posts, account)

**Inventory**

- WS1 Pieces grouped Drafts, Published, Archived: open, publish, download, delete with confirm.
- WS2 Media library: kind and state filters, search, sort, grid and list, paging, confirm with title and alt text, edit, replace, restore, duplicate warning, delete, focus return (`web/features/uploads/UploadsPage.tsx:333`, `:354`).
- WS3 Posts list and editor: title, words, one piece, save, publish, unpublish, delete (`web/features/posts/PostWritePage.tsx:129`).
- WS4 Account: name, address, bio, directory switch, photo switch, accent, sign-in and security, delete account (`web/features/identity/AccountPage.tsx:137`, `:157`).

**(a) Matches:** AH media library behaviour (filters, search, views, sort, alt text, draft then ready, replace in place): WS2. CONFIRMED. Profile name, photo and bio: WS4. CONFIRMED.

**(b) Gaps**

| AH function | Grade | Evidence | Where |
|---|---|---|---|
| User style settings: layout theme, palette, light and dark colours, preview, reset | CONFIRMED | WS4 has accent only | P18-1 |
| Website and social links | CONFIRMED | As 2.2 | P18-3 |
| Own AI profiles, keys, personas (AH manages them in admin) | CONFIRMED | No table | P19-1 |
| Post section builder, post images, featured image, publish date, archive, post categories | CONFIRMED | `post_versions` holds title, body, piece | Unplaced |
| AI Improve with restore-original | CONFIRMED | No such control | P19-2 |
| Media: copy direct URL, import from URL, user-facing trash, AI description, posters | CONFIRMED for import, AI description, trash screen; LIKELY for URL copy and posters | No control seen in `UploadsPage.tsx` | Unplaced |

**(c) Keep:** all of WS1 to WS4. AH has no user workspace at all ([inv] headline 5).

### 2.9 Admin

**Inventory**

- AD1 Platform room colours and frame with preview (`web/features/admin/AdminPage.tsx:128`).
- AD2 Fill missing thumbnails with a named failure list (`:150`).
- AD3 Artists, pieces and posts: filter, delete and restore with confirm (`:174`).
- AD4 Non-admins see "not found"; server guard 401, 403, 503.

**(a) Matches:** user list, content moderation by soft delete and restore (`web/features/admin/AdminPage.tsx:106`, `:174`). CONFIRMED (partial).

**(b) Gaps**

| AH function | Grade | Evidence | Where |
|---|---|---|---|
| Site Identity: title, tagline, design, assets | CONFIRMED | AD1 to AD3 are all there is | P18-4 |
| Navigation editing; public copy | CONFIRMED | Same | P18-4 |
| Admin sets or overrides a user's style | CONFIRMED | Same | P18-4, C8 |
| Dashboard, Pages, Categories, Comments, External Feeds, both feature-flag layers, AI Settings, Exhibits and collections, Art Media, Media, Trash, Forms, Setup Checklist, audit log, Connections | CONFIRMED absent | Same | Unplaced (parity program); syndication is ruled not ported |

**(c) Keep:** AD1, AD2, AD4.

### 2.10 Groups

AH has no groups ([inv] headline 6), so group work is not a list (b) item and nothing is drafted for it. The recorded slice 18 and 19 group items stay where they are.

## 3. Conflicts

| # | Conflict | Mitigation that keeps both, or mark |
|---|---|---|
| C1 | AH walks with WASD. AugmentrART plays piano notes on A, S, D, W (`InstrumentControls.tsx:168`), and `docs/DESIGN.md:698` records arrows as movement and WASD for notes. | WASD walks only while no instrument keyboard is switched on; with the keyboard on, the keys play notes, as now. Text fields are unaffected. This reopens a recorded slice 13 decision, so slice 18 planning confirms it before building. |
| C2 | AH has a "Play notes" switch; AugmentrART shows the keyboard with a Piano button. | Both do the same job. Keep the Piano button; add no second switch. |
| C3 | AH starts with the gyroscope on. AugmentrART starts off, asks permission, and makes it exclusive with hand steering. | Keep off by default. The toggle already gives AH's function; only the default differs. |
| C4 | AH expands in page; AugmentrART's one button uses browser fullscreen with an in-page fallback. | Keep as is. Return and all controls already work in both. |
| C5 | AH's full style set would replace the six artist accents. | Accents stay as choices. Tokens layer on top; an artist who sets none sees no change. |
| C6 | AH colour freedom can produce unreadable pages; current contrast and focus rings are fixed. | Check every text and control pair at 4.5:1 (3:1 for large text and control edges) on save. Focus outline colour is derived and checked, not freely set. Focus order never changes. |
| C7 | A site or artist theme could override the owner's platform room colours (AD1). | Theme tokens never touch room or immersive surfaces. |
| C8 | AH lets an admin set any user's style. AugmentrART's artist owns their choices. | Offer only "reset to default", which keeps the artist's saved version and can be undone. **OWNER RULING NEEDED** if the owner wants an admin to set arbitrary styles over an artist's. |
| C9 | AugmentrART downloads need the signed-in owner and the piece's download permission (`server/features/download/routes.ts:131`-`:138`). [map] was read signed in as AH's owner, so AH visitor downloads are UNVERIFIED. | **OWNER RULING NEEDED** if AH's download is meant for visitors. Nothing proposed. |
| C10 | AH runs on many saved vendor keys; AugmentrART has one app key and run limits. | Already ruled: the app key stays the default, and own keys apply after the allocation (`docs/ISSUES.md`, slice 19). |
| C11 | AH navigation editing could remove Workspace, Account, Admin or Sign out. | Only public links are editable. Signed-in and safety links are fixed. |
| C12 | AH editable public copy could replace status words and accessible names. | A fixed list of prose blocks only. Labels, button names and messages are not editable. |
| C13 | AH custom theme code against the sandbox and the "tokens first" ruling. | Not proposed. Free CSS is a later, separate door. |
| C14 | AH feature flags turn features off for visitors. | **OWNER RULING NEEDED** before any flag can hide a current function. Belongs to the parity program; nothing proposed. |
| C15 | AH comments and ratings beside Love. | Additive; Love unchanged. Unplaced. |

## 4. Proposed entries

IDs are provisional labels for this document, not issue numbers.

**Order.** Dependencies: P18-1 before P18-2 and P18-4. Everything else is a **sequencing choice**: P18-3 first because it is small and independent; P18-5 and P18-6 after the design work; slice 19 after slice 18 by its recorded entry condition; P19-2 after P19-1 as a sequencing choice only (it can run on the app key). The order is P18-3, P18-1, P18-2, P18-4, P18-5, P18-6, P19-1, P19-2. Slice 18 also holds recorded scope (section 5), so its planning pass must apply the eight-entry sizing rule.

**Common testing rules for every entry.** `npm run check` and `npm test`. Every AugmentrART test run in a later build uses one fresh disposable database per run, named `augmentrart_<slice>_run_HHMMSS` (`augmentrart_s18_run_HHMMSS`, `augmentrart_s19_run_HHMMSS`; named again in each entry), set as `DATABASE_URL` for that run only, never reused and never dropped by the runner. Store tests skip without `DATABASE_URL`, so a run with skips is not a pass. Signed-in e2e needs the local Clerk test values; if absent, those paths are reported as not run. Hosted sign-in paths are proven only by a deployed walk. The `immersive`, `piano`, `instruments`, `sonic` and `siteChrome` specs have their own Playwright configs and are run with them. Layouts are checked at 375 and 1280. New migrations take the next free number at build time.

**Common accessibility proof (part of every preservation check).** For each changed screen: a Playwright test that records the Tab order before the change and asserts the old stops keep their relative order; `getByRole` by the current accessible name for every inventoried control; keyboard-only operation of each; and a computed contrast check of changed colour pairs. No WCAG conformance claim.

### P18-3: Artist links and statement

Profiles: Aspiring Creator, Independent Interactive Artist; Curious Visitor reads them.

1. **Deliverables.** Optional website, social links and artist statement on Account; shown on the artist page and collection card.
2. **Functionalities.** Add, edit and clear; empty values show no label; only `http` and `https` links, opened with `rel="noreferrer noopener"`.
3. **Data structures and algorithms.** One migration: `artists.website TEXT`, `artists.links JSONB` (bounded list of label and URL), `artists.statement TEXT`. Validation in `core/artistProfile.ts`; public reads add only these fields.
4. **Testing.** Existing: `artistProfile`, `identityRoutes`, `identityStore`, `directoryRoutes`, `directoryStore`, `artistAccent`, e2e `directory`, `accent`, `public`. New: unit tests for URL refusal and limits; e2e save, show, clear. Database: a fresh `augmentrart_s18_run_HHMMSS` per run, never reused or dropped.
5. **Criteria and pass test.** A signed-out visitor sees saved links and statement; a `javascript:` address is refused; an artist with none sees the same page as before.
6. **Ramifications.** Existing users: nothing changes until they add something. Existing pieces: none. Must not break: profile save, directory consent, photo opt-in, address change. Public links are a new abuse path; admin artist delete already covers removal.

**Preservation check.** GA3, GA5, WS4. Proof: the tests above plus an e2e that saves every existing account field and the new ones together, and the accessibility proof on `/account` and `/artist/:slug`. Pass line: every existing field saves and shows as before, and the old Tab order holds.

### P18-1: Design tokens and the artist style on the artist page

Profiles: Tinkerer, Aspiring Creator, Independent Interactive Artist.

1. **Deliverables.** A token model, a style screen with preview and reset, and the artist page using the saved tokens.
2. **Functionalities.** Choose a palette or set colours; preview; save a version; restore an earlier one; reset to default. Contrast refusal names the failing pair. Layout themes and light mode are sized by slice 18 planning.
3. **Data structures and algorithms.** Token object in `core/` (a small fixed set of colour keys); WCAG relative-luminance ratio check in `core/`; versioned rows with a current pointer, the same shape as pieces; applied as CSS custom properties on the artist page root only. Unknown or invalid stored values fall back to defaults. Storage shape is the recorded slice 18 planning decision.
4. **Testing.** Existing: `artistAccent`, `cssParse`, `boundaries`, `artistProfile`, `migrate`, e2e `accent`, `public`, `thumbnail.public`. New: contrast and validation unit tests; store tests for versions and ownership; e2e save, preview, restore, reset at both widths. Database: a fresh `augmentrart_s18_run_HHMMSS` per run, never reused or dropped.
5. **Criteria and pass test.** A saved style shows on that artist's page only; a low-contrast pair is refused; reset returns the original look.
6. **Ramifications.** Existing users: no change until they choose a style; accents keep working (C5). Pieces and thumbnails: none. Must not break: accent choice, focus rings, the sandbox, room colours (C7).

**Preservation check.** GA3, WS4 (accent), CH1 to CH4. Proof: `artistAccent` and e2e `accent` unchanged and green; a computed-style comparison showing an artist with no tokens renders the same colours as before; the accessibility proof under the default and one custom palette. Pass line: zero differences for the no-token artist; all named controls reachable in the old order.

### P18-2: Artist style on piece, wall and post pages

Profiles: Independent Interactive Artist; Curious Visitor sees it. Depends on P18-1.

1. **Deliverables.** The artist's tokens on their piece, wall and post pages. Site nav and footer keep the site theme.
2. **Functionalities.** Automatic on those pages; nothing new to operate.
3. **Data structures and algorithms.** Public piece and post reads include the artist's current tokens; one scope component sets custom properties below the site chrome. Not applied to the piece iframe, embeds, downloads, rooms or immersive surfaces.
4. **Testing.** Existing: `pieceScheme`, `artistWall`, `postRoutes`, `embedPages`, `downloadBundles`, `roomLook`, e2e `pieceScheme.public`, `embed`, `posts`, `download-dialog.public`, `siteChrome`. New: e2e that each page type scopes the style and the chrome does not change. Database: a fresh `augmentrart_s18_run_HHMMSS` per run, never reused or dropped.
5. **Criteria and pass test.** The three page types follow the artist; chrome, iframe, embed, download and rooms are unchanged.
6. **Ramifications.** Existing artists with no tokens: no change. A slow or failed token read must fall back to defaults and never delay the piece. Must not break: overlay controls, which keep their own opaque fills.

**Preservation check.** PV1 to PV6, FS1, GA4, GA7, IM5. Proof: the existing tests above; screenshot comparison of chrome and overlay buttons before and after; keyboard walk of piece controls; the accessibility proof under a custom palette. Pass line: every listed control works with an unchanged name and no contrast failure.

### P18-4: Site layer for the owner

Profiles: all four see the result; the owner (admin) operates it. Depends on P18-1.

1. **Deliverables.** Admin section for site title, tagline, logo, favicon, theme colour, default tokens, public navigation links, a fixed list of copy blocks, and "reset this artist's style".
2. **Functionalities.** Edit, preview, save a version, restore. Signed-in and safety links are not editable (C11). Copy is limited to prose blocks (C12).
3. **Data structures and algorithms.** Single-row site settings with versions (the `platform_room_look` pattern); bounded ordered link list; logo and favicon through the existing file store with byte-type checks; the P18-1 contrast check.
4. **Testing.** Existing: `adminRoutes`, `adminStore`, `siteChrome`, `authControls`, `roomLookRoutes`, `uploadRoutes`, `uploadRules`, e2e `admin`, `siteChrome`. New: guard tests (401, 403, 503); validation; fallback when unset; reset keeps the artist's version. Database: a fresh `augmentrart_s18_run_HHMMSS` per run, never reused or dropped.
5. **Criteria and pass test.** The owner changes each item on the live site and restores the default; a non-admin cannot.
6. **Ramifications.** With nothing saved, the site is identical. A bad value must not make the menu or sign-in unreachable. Must not break: AD1 to AD4, role-aware links, the 860 px menu.

**Preservation check.** CH1 to CH4, AD1 to AD4, GA1. Proof: the tests above; a no-settings snapshot of the header and home page; keyboard walk of the menu with the maximum link count at 375 px. Pass line: unchanged with no settings; all fixed links present under any setting.

### P18-5: Collection and piece information

Profiles: Curious Visitor, Tinkerer. Placement in slice 18 is ASSUMPTION; the slice 13 surfaces are closed and the recorded slice 18 scope does not name these.

1. **Deliverables.** An exhibits list below the room, artist room and wall, with engine name and a View link per piece; engine name on room labels and the overlay header; interaction and rendering rows on the collection card.
2. **Functionalities.** View opens the piece's immersive view; the room is unchanged.
3. **Data structures and algorithms.** Public list reads add the engine value from `modeOf` in `core/pieceCapabilities.ts`, computed on the server, with no new table. The list renders in wall order and follows the room's paging.
4. **Testing.** Existing: `embedPages`, `overlayGuide`, `exhibitSlots`, `roomLayout`, `routes`, `artistWall`, e2e `roomCapture.public`, `thumbnail.public`, `embed-pages.embed`. New: list order and privacy (published only); e2e View and keyboard. Database: a fresh `augmentrart_s18_run_HHMMSS` per run, never reused or dropped.
5. **Criteria and pass test.** Every room piece appears once, in wall order, with a working View; drafts never appear.
6. **Ramifications.** Longer pages below the viewer; the viewer's size and position must not change. No extra live iframes. Must not break: screenshots, which include the placards as now.

**Preservation check.** RM1 to RM9, IM5, GA4. Proof: existing tests; a live-slot count assertion before and after; room label accessible name still starts "Open <title>". Pass line: same live budgets, same names, same controls.

### P18-6: Walking and zoom in the immersive views

Profiles: Curious Visitor, Tinkerer. Placement in slice 18 is ASSUMPTION, as for P18-5.

1. **Deliverables.** Scroll zoom in the 2D gallery and image views; floor click to walk in the single-piece gallery; WASD walking under C1, after the planning confirmation.
2. **Functionalities.** Additional inputs only; every current input stays.
3. **Data structures and algorithms.** Reuse the room's wheel step and clamp, and `moveGallery` bounds; no new state shape. A drag over 2 px is not a click. WASD is ignored in text fields and while an instrument keyboard shows. Worlds that handle the wheel themselves keep doing so.
4. **Testing.** Existing: `galleryMovement`, `immersiveScheme`, `roomMove`, `roomHandStep`, `imageRoom`, `pieceDocument`, `gyroscope`, `instrumentRange`, e2e `immersive`, `piano`, `instruments`. New: key arbitration and wheel clamp unit tests; e2e for each form. Database: a fresh `augmentrart_s18_run_HHMMSS` per run, never reused or dropped.
5. **Criteria and pass test.** Each new input moves or zooms; with the piano showing, A, S, D, W play and nothing moves.
6. **Ramifications.** Wheel over the viewer no longer scrolls the page there; panels and the area below the viewer must still scroll. A piece's own click handling inside the frame keeps priority. Must not break: hand steering, gyroscope exclusivity, downloads (the document builder is shared, so downloaded files must be re-checked).

**Preservation check.** IM1 to IM4, PV4, RM3. Proof: the existing tests; e2e of arrows, cross, drag, slider, reset and saved view in each form; download bundle tests. Pass line: every prior input behaves the same and piano keys never move the view while showing.

### P19-1: Own AI profiles and keys, with profile provenance

Profiles: Aspiring Creator, Independent Interactive Artist.

1. **Deliverables.** Self-service profile and key screens; a profile choice on create and edit after the allocation; AI profile rows on the info card and versions region.
2. **Functionalities.** Add, test, use and delete a profile; keys are write-only; the app key stays the default. Personas are not in the recorded slice 19 scope: slice 19 planning asks the owner before including them or the AI PERSONA row.
3. **Data structures and algorithms.** Creatrweb profile pattern (ruled); key encrypted at rest under a new server secret named by name only; profile reference on each version; a BYOK run-counting rule stated at planning; calls go through the one AI door.
4. **Testing.** Existing: `aiRoutes`, `aiStore`, `aiGenerate`, `aiEdit`, `aiRules`, `mediaAi`, `editorStore`, `securityHardening`, `security`, e2e `ai`, `editor`. New: ownership, encryption round trip, no key in any response or log, run counting. Database: a fresh `augmentrart_s19_run_HHMMSS` per run, never reused or dropped.
5. **Criteria and pass test.** An artist with no profile works exactly as now; with one, a run uses it after the allocation; the key never returns to the browser.
6. **Ramifications.** Storing other people's keys is the main new risk. Existing versions show no profile row. Must not break: 50 per artist and 200 app-wide limits, prompt privacy setting.

**Preservation check.** ED3, ED4, ED8, PV6. Proof: existing AI tests with the stub; e2e create, edit and click repair with no profile; the accessibility proof on changed screens. Pass line: default path, limits and privacy unchanged.

### P19-2: Improve post words and piece descriptions

Profiles: Aspiring Creator, Independent Interactive Artist.

1. **Deliverables.** An "Improve" control on the post body and piece description, with "Restore original".
2. **Functionalities.** Plain-language request with the artist's added notes; the result is shown as a draft; nothing saves or publishes by itself.
3. **Data structures and algorithms.** The one AI door with a text answer shape and length limits; the original is held until save; runs are counted under the stated rule.
4. **Testing.** Existing: `postRoutes`, `postStore`, `postRules`, `publishingRoutes`, `publishRules`, `aiStore`, e2e `posts`, `publishing`. New: stubbed improve, restore, refusal and limit tests. Database: a fresh `augmentrart_s19_run_HHMMSS` per run, never reused or dropped.
5. **Criteria and pass test.** Improve then Restore returns the exact original; a failed run changes nothing.
6. **Ramifications.** Existing users see one new optional control; existing posts and pieces do not change. Words are sent to the AI service, which the screen must say. Uses runs. Must not break: manual writing, save, publish, unpublish.

**Preservation check.** WS3, ED8, GA7. Proof: existing tests; e2e writing and publishing without touching Improve; the accessibility proof on both screens. Pass line: the manual path is step for step unchanged.

## 5. Not drafted

**Unplaced AH gaps.** Each is marked in section 2. The admin and workspace parity program is the recorded, unnumbered home for the admin items. The visitor and content items (categories, comments, ratings and counts, outbound and inbound feeds, AI summaries and recommendations, curated collections and exhibits, richer post editor, media extras) have no recorded slice. They need an owner ruling to get one.

**Recorded slice 18 and 19 scope that is not an AH gap.** It stays in `docs/ISSUES.md` and is not restated as proposals: artist-first home, visibility levels, private publishing, group profiles and roles, room filter, room naming, artist-level room customisation, atmosphere and sound inside embeds. For slice 18 planning, some recorded items look already built at this pin and should be re-checked: the Admin link (`AuthControls.tsx:53`), switch controls (`AccountPage.tsx`), the download menu and the microphone icon. LIKELY.

## 6. Checked, not checked, assumed

**Checked (read at the pin):** the pin; `docs/DESIGN.md` from the piece views onward; the slice map and union rules in `docs/ARCHITECTURE.md` and `docs/ISSUES.md`; the slice 18 and 19 sections; the routes, room, image view, viewer, control bar, overlay, gallery, wall, editor, create, publish, workspace, account, directory, feed, post and admin screens; migration and route names; test file names and opening test titles.

**Not checked:** the slice 13, 14 and 15 records were searched and sampled, not read line by line; `docs/ARCHITECTURE.md` was not read in full; test bodies were not read, so "covers" in section 4 is LIKELY; `UploadsPage.tsx`, `MediaPicker.tsx` and `InstrumentControls.tsx` were read in part; no test, build, browser, device or live site; AH's site and repositories; VoiceOver or other screen readers.

**ASSUMPTION or UNVERIFIED:**

- The two AH documents are accurate and current.
- AH tap versus hold on the movement cross ([map]: UNPROVEN).
- Whether AH visitors can download (C9).
- Placement of P18-5 and P18-6 in slice 18.
- The new column shapes, size limits and contrast thresholds, which are proposals for planning.
- "Focus order unchanged" for screens with new controls means old stops keep their relative order.
