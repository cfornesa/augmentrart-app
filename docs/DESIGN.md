# AugmentrART design, slice 1 (gallery)

Grades: **CONFIRMED** means read in the owner's slice 1 planning brief or `CLAUDE.md`. **LIKELY** means believed but not verified. **ASSUMPTION** means a choice made here that the owner can overrule.

Slice 1 serves one person: the **Curious Visitor**, who has no account and has come to look.

## A visit in three steps

1. **Arrive.** Open the site address. The home screen is a universe: a dark sky where every art piece is a planet with its name under it.
2. **Open a planet.** Click or tap a planet once. Its piece page opens.
3. **View the piece.** The piece plays large on the page, in its own sealed frame, with its title, description and artist beside or below it.

From there: the artist's name leads to the artist page, and "Back to the universe" leads home. Anyone who prefers a plain list presses "Grid" on the home screen and sees the same pieces as cards.

## Feel

The model is the original Augment Humankind app: the art is the main thing, with a few plain controls around it. It is not a photo editor or a design tool. CONFIRMED. There are no layers panels, tool bars or number fields anywhere in slice 1.

- Dark space background, light text, one accent colour. ASSUMPTION.
- Each piece has its own colour, used for its planet and its card, worked out from its address name so it stays the same on every visit. ASSUMPTION.
- Plain words on buttons, or an accessible name and a word on keyboard focus for scheme icons. Panel rows carry words. CONFIRMED (owner ruling, Dec 19, 2026).

## Rules for every screen

- Works at phone width and desktop width. CONFIRMED. "Phone" below means narrower than 700 pixels; "desktop" means 700 and wider. The universe layout code switches at 700 pixels (`src/web/universeLayout.ts`), while the stylesheet's phone rules switch at 760 pixels (`src/web/styles.css`). CONFIRMED; the 700 figure is the design intent and the 760 figure is what is built.
- Everything that can be clicked can be tapped (at least 44 pixels) and reached by keyboard. Nothing depends on hovering, pinching or special browser features, so a web view can do it all later. CONFIRMED as a requirement for web views; the sizes are ASSUMPTION.
- Motion is gentle, and stops when the device asks for reduced motion. ASSUMPTION.
- While loading: a short "Loading" line. If loading fails: "We could not load this. Try again." with a button. If nothing exists: "No pieces yet." ASSUMPTION.
- An address that leads nowhere shows "We could not find that." with a link home. The unknown-address screen links "Back to AugmentrART"; a missing piece or artist links "Back to the universe". CONFIRMED [`src/web/App.tsx`, `src/web/screens/PiecePage.tsx`, `src/web/screens/ArtistPage.tsx`].

## Home: universe view

The universe is the home screen. CONFIRMED. It is new work: the reference app has only a card grid. CONFIRMED.

- A header with the small label "A universe gallery", the name "AugmentrART", the line "Your assets. Your world.", and a two-way switch: **Universe** (selected) and **Grid**. The page ends with the footer line "A little room for the extraordinary." CONFIRMED [`src/web/screens/GalleryHome.tsx`].
- Below it, a quiet starfield with one planet per public piece. Each planet is a round, coloured body with the piece title under it, always visible. The artist name appears under the title. ASSUMPTION.
- Planets differ a little in size and sit slightly off a regular pattern, so the sky looks natural. Positions stay the same between visits to the same list, and loading more never moves the planets already shown. A newly added piece appears first and may shift the others. ASSUMPTION.
- One click or tap on a planet opens its piece page. No pop-up in between.
- The first 24 pieces show. If there are more, a "More worlds" button at the bottom adds the next 24. ASSUMPTION.
- Planets are drawn with ordinary page elements. No live piece runs on the home screen, so one bad or heavy piece cannot spoil the sky. ASSUMPTION.

| Phone | Desktop |
|---|---|
| Header stacked: name, line, then the switch across the full width. | Header in one row: name and line on the left, switch on the right. |
| Planets drift down the screen in two loose columns. Scroll up and down only. No sideways scrolling, no zooming. | Planets spread across the width in three to six loose columns, like a constellation. Taller than the screen means ordinary scrolling. |

## Home: grid view

The same pieces in the same order, one click from the universe on the switch, and one click back. CONFIRMED.

- Each card: a coloured panel in the piece's colour, title, artist name, and up to two lines of description. ASSUMPTION.
- The card opens the piece page. The artist name opens the artist page.
- Same "More worlds" button.
- The switch is remembered in the address (`/?view=grid`), so a shared link or the back button returns to the same view. ASSUMPTION.

| Phone | Desktop |
|---|---|
| One card per row, full width. | Two to four cards per row, in a centred column no wider than about 1200 pixels. |

## Piece page

- Top: "← Back to the universe", with "Open on its own ↗" on the same line. If the visitor came from the grid, the browser's back button returns to the grid. CONFIRMED [`src/web/screens/PiecePage.tsx`].
- The piece, large and central.
- Title, artist name (a link to the artist page), description.
- "Open on its own": shows only the piece, filling the window. ASSUMPTION.
- No editing controls of any kind in slice 1.
- Since slice 5 the signed-in owner, and no one else, also sees **Download** under the description: the piece as one HTML file (S5-11).
- Since slice 5 the signed-in owner also sees **Embed this piece on your site**: the frame code in a read-only box with **Copy code** (S5-12).

| Phone | Desktop |
|---|---|
| One column. Frame spans the full width and about 70 percent of the screen height, so the title peeks below it. Details follow underneath. | Frame centred, up to about 1100 pixels wide and 75 percent of the screen height. Title, artist and description sit below it, aligned to its left edge. |

Sizes are ASSUMPTION.

### How a piece shows inside its frame

- The piece runs in a sealed (sandboxed) frame built from its own HTML, CSS and JavaScript. CONFIRMED. It can run its script but cannot reach the rest of the page.
- The frame has a thin border and a dark ground, with no browser bars of its own.
- The piece fills the frame and adjusts when the screen turns or resizes. Seed pieces are written to do this. ASSUMPTION.
- The frame carries the piece title as its accessible name.
- Touches and keys inside the frame belong to the piece. The page can still be scrolled from the area around and below it, which is why the phone frame does not cover the whole screen.

### When a piece fails

If the piece's script breaks, the frame is covered by a plain message: **"This piece could not run."** with two choices: **Try again** and **Back to the universe**. The title, artist and description stay visible, and the rest of the app keeps working. LIKELY that script errors can be detected this way. A piece whose layout is merely wrong, without a script error, is not detected.

**Owner ruling:** slice 1 shows this plain error only. The way back to the last good version came with the editor (slice 3). Visitors cannot choose versions in slice 1.

A piece that loops forever may freeze the page in some browsers or web views. This is a known risk, recorded in `docs/ARCHITECTURE.md`.

## Embed page (`/embed/:slug`)

For other sites to frame. The piece fills the frame; one bar under it holds the title, "by" the artist name, and **View on AugmentrART**, which opens the piece page in a new tab. No header, corner links or footer. A piece that is not Published shows only "We could not find that."

## Artist page

- "Back to the universe".
- Artist name and short bio.
- The artist's pieces as the same cards as the grid view, each opening its piece page, directly under the name and bio. There is no "Pieces by this artist" heading; with no pieces the page says "No pieces yet." CONFIRMED [`src/web/screens/ArtistPage.tsx`]. (Corrected in the Dec 11, 2026 documentation pass; the earlier text named a heading that was never built.)
- No follower counts, contact forms or other profile features. If the bio is empty it is left out.

| Phone | Desktop |
|---|---|
| Name, bio, then cards one per row. | Name and bio across the top in a readable column; cards two to four per row below. |

## Not in slice 1

Sign-in, publishing your own art, AI creation, editing, likes, comments and search. CONFIRMED for sign-in, AI and upload; the others are simply not planned here.

Editing arrived in slice 3 (see "Editor" below): the piece large in the centre, one plain prompt box and one plain target picker, with AI editing still to come. CONFIRMED. It is not designed in this section.

---

# AugmentrART design, slice 2 (identity and accounts)

Grades as above. Sources: the owner's slice 2 planning brief of Dec 6, 2026 (CONFIRMED where stated) and `docs/ARCHITECTURE.md`, "Slice 2 amendments".

Slice 2 serves four people. It is built for the last three to get a name, and for the first to notice nothing.

| Profile | What slice 2 gives them |
|---|---|
| **Curious Visitor** | Nothing changes. The universe, grid, piece page and artist page work with no account. The only addition is one small "Sign in" link. |
| **Tinkerer** | Can sign up in a minute, return, and see that the app knows them. Slice 2 itself has nothing to build with; the account was the first step toward trying things in slice 3. |
| **Aspiring Creator** | Signs up and gets an artist page of their own, with their name and a short bio, at an address they can share. |
| **Independent Interactive Artist** | Owns a stable address (`/artist/<slug>`), chooses its slug, name and bio, and manages sign-in details in one familiar place. |

## Sign-in placement

- One small text link in the top corner of every screen: **Sign in** when signed out; **Account** and the person's avatar menu (Clerk's user menu) when signed in. It is a fixed bar at the top right of the window over the corner of the header, so the universe, the planets, the Universe/Grid switch and every layout in slice 1 stay as they are. CONFIRMED as built [`src/web/features/identity/AuthControls.tsx`, `src/web/styles.css`]; the placement itself is an ASSUMPTION the owner can overrule. If overruled, there is no link and `/sign-in` is reached by address only.
- The link is plain text at least 44 pixels tall to tap, reachable by keyboard, and does not move when the page scrolls. ASSUMPTION.
- If the web build has no `VITE_CLERK_PUBLISHABLE_KEY`, the link and every sign-in and account address are absent and nothing else changes. CONFIRMED [`src/web/App.tsx`]. (The earlier text said "on the server"; the web build's own key decides what the screens show, and the server answers 503 without its keys.)
- Addresses: `/sign-in`, `/sign-up`, `/account`, `/account/security`, each also matching what follows it (`/sign-in/*`). CONFIRMED [`src/web/App.tsx`].

## Sign-in and sign-up screens

- Clerk's own ready-made sign-in and sign-up components, placed in the app shell: the dark ground, the name "AugmentrART" and its line above, the component centred below, and "Back to the universe" under it. CONFIRMED [rulings] (Clerk prebuilt components); the layout is ASSUMPTION.
- The components are themed to the dark ground and the one accent colour, using Clerk's appearance options only, with no custom form of our own. ASSUMPTION.
- After signing in or signing up, the visitor lands on `/account`. A visitor sent to sign in from `/account` returns there. ASSUMPTION.
- What sign-in methods exist (email, social providers) is chosen in the Clerk dashboard by the owner, not in the app. CONFIRMED [rulings] (Clerk holds users).

| Phone | Desktop |
|---|---|
| Component fills the width with a small side margin; no sideways scrolling. | Component centred, about 400 pixels wide, under the name. |

## Account panel

Two screens, one link between them, both behind sign-in. A signed-out visitor who opens either is sent to `/sign-in`.

**Artist profile (`/account`)** is ours. Plain labelled fields: **Name**, **Address** (the slug, shown as `…/artist/` followed by the field), **Bio**. A **Save** button, a line that says "Saved" afterwards, and a link "See your artist page". On the first visit the name is filled from the person's Clerk profile and the address is made from it; both can be changed. ASSUMPTION.

**Sign-in and security (`/account/security`)** is Clerk's own profile component: email, password, connected accounts and sign out. It is used as it comes rather than rebuilt, because it is mature, accessible and keeps our code small. ASSUMPTION (the plan's judgement).

States, in the plain words used elsewhere:

- Loading: "Loading". Failed: "We could not load this. Try again." with a button.
- Field problems appear under the field: "Name is needed.", "Address needs 3 to 40 letters, numbers or hyphens.", "That address is taken.", "Bio is too long." ASSUMPTION.
- Changing the address changes the artist page link; a note under the field says so ("Changing this address means the old link will stop working."), because the old link will stop working. A failed save says "We could not save this. Try again." CONFIRMED [`src/web/features/identity/AccountPage.tsx`].

| Phone | Desktop |
|---|---|
| One column. Fields full width, Save below the fields. "Sign-in and security" is a link under Save. | One column no wider than about 600 pixels, centred, with "Sign-in and security" as a link beside the page title. |

The page title block reads "Your account" above "Artist profile". CONFIRMED [`src/web/features/identity/AccountPage.tsx`].

Rules that apply as everywhere: 44-pixel touch targets, keyboard reachable, no hover-only controls, no JSON or machine syntax asked of anyone. CONFIRMED [rules].

## What the account panel does not do in slice 2

No publishing, no workspace, no pieces list, no editing or creating pieces, no uploads, no AI, no avatar upload, no followers, notifications, comments or reactions. Slice 3 has since added the workspace, publishing, the pieces list and editing; the rest belong to slices 4 to 6. CONFIRMED [rulings]. The account panel shows the artist's name, address and bio only. Whether Clerk's profile component lets a person delete their account is a Clerk dashboard setting; slice 2 builds nothing for it. ASSUMPTION.

---

# AugmentrART design, slice 3 (workspace, publishing, admin, directory)

Grades as above. Sources: the owner's slice 3 planning brief and rulings of Dec 6-11, 2026 (CONFIRMED where stated) and `docs/ARCHITECTURE.md`, "Slice 3 amendments".

Slice 3 gives the three signed-in people a place to make and publish, and gives the Curious Visitor more to look at without changing how they arrive.

| Profile | What slice 3 gives them |
|---|---|
| **Curious Visitor** | Sees only published pieces, as before, and a new **Artists** page listing artists who chose to be listed. Nothing else changes; no account is needed. |
| **Tinkerer** | Starts a piece from a library template (Three.js, A-Frame, SVG, p5.js or c2.js), sees it run at once, and changes the code to see what happens. |
| **Aspiring Creator** | Opens the workspace, makes a first piece, saves it, and publishes it so it appears in the universe under their name. |
| **Independent Interactive Artist** | Keeps versions of each piece and can go back, writes a description when publishing, chooses whether to be listed and whether their photo shows, picks an accent for their artist page, and can delete a piece or their account. |

## Built state at the pinned main

At `main` `9437f5d` slice 3 is built and deployed: the extended corner, the workspace, editor, publishing page, admin panel, directory, the **Your page** group and **Delete my account**. A piece that is deleted, or whose artist is deleted, is absent from the universe, grid, piece page and render address, and a deleted artist's page shows "We could not find that." AI editing is not built (slice 5). CONFIRMED [`src/web/App.tsx`, `src/web/features/`, `src/server/db/store.ts`].

## The corner

The slice 2 corner (one small text link) grows to a short row of plain links, in this order, at least 44 pixels tall, keyboard reachable, not moving on scroll. ASSUMPTION; the owner ruled the "Artists" link stands.

- Signed out: **Artists**, then **Sign in** (when sign-in is configured). "Artists" shows even with no keys, because the directory needs none.
- Signed in: **Artists**, **Workspace**, **Account**, then the avatar menu.
- There is no link to the admin panel anywhere; the owner opens `/admin` by address.
- The universe, planets, the Universe and Grid switch and every slice 1 layout are otherwise unchanged. On a phone the row wraps under the header rather than overlapping it. ASSUMPTION.

## Rules for every slice 3 screen

All slice 1 and slice 2 rules carry: phone under 700 pixels and desktop from 700; 44-pixel touch targets; keyboard reachable; nothing hover-only; motion gentle and off under reduced motion; no JSON or machine syntax asked of anyone; plain words (piece, artist, universe, grid). Loading says "Loading"; a failed load says "We could not load this. Try again." with a button; an unknown or not-yours address says "We could not find that." with a link home. No dense tool bars, no layers panel, no numeric inspector. CONFIRMED [rules].

Plain state words used everywhere a state is shown: **Draft** (only you), **Published** (everyone), **Archived** (only you, put away). A deleted piece is not shown to its artist at all.

## Workspace (`/workspace`)

- Top: the page title "Your workspace" and a **New piece** button.
- Three groups with plain headings: **Drafts**, **Published**, **Archived**. An empty group is left out; with no pieces at all: "You have no pieces yet. Start one with New piece."
- Each piece is a row: title, the state word, "Changed" and a short date, then **Open** (the editor), **Publish…** or **Unpublish…** (the publishing page), **Download** (since slice 5: the piece as one HTML file, in every state) and **Delete**. While downloading the button reads "Downloading…"; a failure says "We could not download this. Try again." Delete asks once: "Delete this piece? You can ask the admin to bring it back." with "Delete" and "Keep it".
- **New piece** opens a small chooser, one choice per row with a short plain line: Blank, Three.js, A-Frame, SVG, p5.js, c2.js. Choosing one makes a draft and opens it in the editor.
- A signed-in person with no artist page yet sees "Set up your artist page first." with a link to the account panel. After an account deletion: "Your account was deleted. Contact the admin to bring it back."
- Signed out: the visitor is sent to the sign-in screen, as for the account panel.

| Phone | Desktop |
|---|---|
| One column. Each row stacks: title and state on the first line, actions on the next, each a full-width 44-pixel button or link. | One column up to about 800 pixels, centred. Row actions sit on the right of each row. |

## Editor (`/workspace/piece/:slug`)

The model is Augment Humankind: the piece large in the centre, one plain prompt box, one plain target picker, and a few plain controls. CONFIRMED [rules].

- Top: "Back to your workspace", the title (editable in place) and the state word.
- Centre: the piece running in its sealed frame, as large as the screen allows.
- Below it: the **prompt box** and the **target picker** (Background, Visual object, Audio, Overlay, Settings, HTML, CSS, JS). In slice 3 the prompt box and the first five targets are disabled, with one plain line: "AI editing arrives in a later release." HTML, CSS and JS work: choosing one opens that code tab. ASSUMPTION; the owner ruled the disabled controls stand.
- **Code view**: three tabs, **HTML**, **CSS**, **JS**, each a plain text area in a fixed-width face. It is the same text the piece is built from, so a change appears in the frame a moment after typing stops. Nothing in the editor changes the piece except these three fields.
- Controls, in one row: **Save**, **Undo**, **Publish…**. Save is disabled until something changed; after saving: "Saved as version 4." Undo goes back to the version before the current one.
- **Earlier versions**: a list, newest first: "Version 4 · today 14:02", each with **Restore** and **Remove**. Restore says "Restored as version 5." and Remove asks once. The current version has no Remove.
- If the script breaks: the frame is covered by "This piece could not run." with **Undo** and **Try again**, and the code stays editable. If a save is stale: "This piece changed in another window." with **Load the latest**. If code is too large: "This piece is too large to save."
- A page left with unsaved changes asks once before leaving. ASSUMPTION.

| Phone | Desktop |
|---|---|
| One column: frame (about 55 percent of the screen height), then the prompt box and picker, then the code tabs with the text area at least 12 lines tall, then controls, then earlier versions. | Two columns from about 1000 pixels: frame on the left (up to about 60 percent of the width), code view and controls on the right; prompt box and picker under the frame; earlier versions under the code. Between 700 and 1000 pixels the phone order is kept. |

## Publishing page (`/workspace/piece/:slug/publish`)

- Title of the piece and its state word, with a link to the editor and, once published, a link to its public address.
- **Description**, in the artist's own words: "Say something about this piece, in your own words. You can leave it empty." A text area prefilled with the current description.
- Two equal buttons for a draft: **Publish with this description** and **Publish without a description**. For a piece already published: **Save description**, **Unpublish** ("Back to drafts") and **Put away** (archive). For an archived piece: **Move to drafts**.
- After publishing: "Published. It now appears in the universe." with "See it in the universe". After unpublishing: "Back to drafts. Only you can see it."
- A piece with no current version cannot be published; the page says so in plain words. In practice every piece has version 1.

| Phone | Desktop |
|---|---|
| One column; buttons full width, stacked. | One column up to about 600 pixels, centred; the two publish buttons side by side. |

## Admin panel (`/admin`)

Reached by address only, by the owner. To anyone else the page shows "We could not find that." CONFIRMED [rulings3] for a fully functional panel kept to the smallest useful set.

- Two plain lists under the headings **Artists** and **Pieces**, with a short filter box per list (matches name or address).
- Artists: name, address, "Listed" or "Not listed", number of pieces, state (Live or Deleted) and one button: **Delete** or **Restore**.
- Pieces: title, artist, state word (Draft, Published, Archived), Live or Deleted, and one button: **Delete** or **Restore**. A piece of a deleted artist shows "Hidden with its artist".
- Delete and Restore each ask once, naming the thing. There is no button that hard-deletes, edits code or shows a piece's code.
- The panel looks like the rest of the app, not a dashboard of charts and counters.

| Phone | Desktop |
|---|---|
| Each row stacks into a small card, button last. | A plain table up to about 1100 pixels, centred. |

## Directory (`/artists`) and consent placement

- **Artists page**: the heading "Artists", one line "Artists who chose to be listed.", then cards: name, a two-line bio and a link to the artist page. A photo appears on a card only for an artist who turned their photo on. With no one listed: "No artists have chosen to be listed yet."
- **Account panel** (`/account`), under the profile form and above "Sign-in and security", a small group called **Your page**:
  - Toggle **Show me in the artist directory**, off by default, with the help line: "Off unless you turn it on. When on, your name and bio appear on the Artists page. Your artist page and published pieces are public to anyone with the link either way. You can turn this off at any time and you leave the page at once."
  - Toggle **Show my profile photo on my artist page**, off by default, separate from the first, with the help line: "Your photo comes from your sign-in profile. It shows on your artist page and on the Artists page only when this is on. Change the photo itself in Sign-in and security." The panel shows the photo (to its owner only) so the choice is informed.
  - **Accent colour** (issue 38): six plain named swatches as radio buttons, and "Default".
  - **Delete my account**: a quiet link-style button at the bottom: "Delete my account" asks once: "This hides your artist page and every piece you published. The admin can bring it back." with "Delete" and "Keep my account".
  - Both toggles and the accent save with the existing Save button; the page says "Saved".
- **Artist page**: shows the photo above the name only when the artist turned it on. The accent colours the name and links on that page only. No photo means the name alone, with no placeholder. A deleted artist's page says "We could not find that."

| Phone | Desktop |
|---|---|
| Directory cards one per row; Your page group full width, toggles with 44-pixel rows. | Directory cards two to four per row up to about 1200 pixels; Your page group in the same centred column of about 600 pixels as the profile form. |

## What slice 3 does not do

No AI creation or AI prompt that works (slice 5), no uploads, no file-serving route (slice 4), no fork or duplicate, no sharing controls, no comments, reactions, feed or blog (slice 6), no search, no free-form profile styling, no event log. CONFIRMED [rulings3]. augmentrart.com has since been connected (Dec 12, 2026).

---

# AugmentrART design, slice 4 (uploads)

Grades as above. Sources: the owner's slice 4 planning starter and the owner's eight rulings on the plan, both Dec 13, 2026 (CONFIRMED where stated), and `docs/ARCHITECTURE.md`, "Slice 4 amendments". Slice 4 is built and deployed (Dec 13, 2026). The walk-feedback set was planned to come first, but slice 4 was built first in the end, so the screens stand as built.

Slice 4 lets a signed-in artist bring their own picture or 3D model into a piece. An import is specific: the person names what it is and what it is for. There is no media library, no layers and no new editor layout. CONFIRMED.

| Profile | What slice 4 gives them |
|---|---|
| **Curious Visitor** | Sees published pieces that now may hold pictures and 3D models. No new screen, link or control. |
| **Tinkerer** | Uploads one file, adds it to a piece with one press, and reads the few lines the app wrote. |
| **Aspiring Creator** | Puts their own artwork into a first piece without writing any code. |
| **Independent Interactive Artist** | Keeps a plain list of their files, sees which pieces use each, and deletes their own. |

## Rules for these screens

All earlier rules carry: phone under 700 pixels and desktop from 700; 44-pixel touch targets; keyboard reachable; nothing hover-only; plain words; no JSON or machine syntax asked of anyone. Errors shown in words, never as codes. CONFIRMED [rules].

## Uploads screen (`/workspace/uploads`)

- Reached by a plain link, **Your files**, on the workspace under the title. ASSUMPTION. Signed out, the visitor is sent to sign in, as for the workspace.
- Title "Your files", and "Back to your workspace".
- **Upload form**, three steps in order:
  1. The **role picker**: two radio choices, **Picture (PNG or JPEG)** and **3D model (GLB or glTF)**. Neither is chosen at first.
  2. **Choose a file**: an ordinary file control. No drag-and-drop is required. Under it: "Up to 10 MB per file."
  3. **Upload**, disabled until a role and a file are chosen.
- Under the form, one line: "A file stays private until you publish a piece that uses it."
- **The list**, newest first: a small picture for a picture (no preview for a model, the words "3D model"), the file name, the role, the size, the date.

| State | Words |
|---|---|
| Loading | "Loading" |
| List failed | "We could not load this. Try again." with a button |
| Nothing uploaded | "You have no files yet." |
| Uploading | "Uploading…", button disabled |
| Done | "Uploaded. Open a piece and choose Add a picture or Add a 3D model." |
| Wrong type | "That file is not a PNG, JPEG, GLB or glTF, so it was not uploaded." |
| Type does not match the choice | "That file does not match your choice. Pick the other kind, or another file." |
| Too large | "That file is larger than 10 MB." |
| Model in several files | "This model points to other files. Export it as a single .glb file and upload that." |
| Storage not available | "Uploads are not available right now." |
| Other failure | "We could not upload this. Try again." |

The 10 MB limit per file, no limit on the number of files, and accepting a `.gltf` only when it is self-contained are CONFIRMED (owner rulings, Dec 13, 2026). The screen checks the size before sending; the server checks again. A refused file leaves the chosen role in place. ASSUMPTION.

| Phone | Desktop |
|---|---|
| One column: form, then one file per row, actions under the name as full-width 44-pixel buttons. | One column up to about 800 pixels, centred; actions on the right of each row. |

## Editor: adding a file

- Two plain buttons beside the editor's existing controls: **Add a picture** and **Add a 3D model** (the second arrives with S4-06). ASSUMPTION.
- Pressing one opens a short list in place, not a pop-up window: the artist's own files of that kind, each with its name, a small picture where there is one, and an **Add** button; and **Close**.
- **Add** puts the file in the middle of the piece and saves: "Added. Saved as version 5." **Undo** takes it away again, as any change. CONFIRMED that an insert saves a new version [starter4].
- With unsaved changes the two buttons are disabled with "Save your changes first." One version, one change. ASSUMPTION.
- With no files of that kind: "You have no pictures yet." or "You have no 3D models yet.", and a link **Upload a file**.
- The existing stale and too-large messages apply unchanged.
- The preview shows the artist's private files; visitors see them only once the piece is published.
- Moving or resizing is done in the code view in slice 4; there is no drag handle and no number field. CONFIRMED [rules] for no numeric inspector.

| Phone | Desktop |
|---|---|
| The two buttons full width in the controls; the list below them, one file per row. | The two buttons in the controls row; the list below in the right column. |

## A 3D model in a piece

- The model fills the piece, turns slowly, and can be turned by dragging or touch. The file name is its accessible description. ASSUMPTION.
- A compressed model (Draco, KTX2 or meshopt) may need a decoder fetched from Google to show. The 3D element itself comes from our own site. CONFIRMED (owner ruling, Dec 13, 2026).
- A published piece shows it to everyone. A piece that loads nothing where a model was shows the rest of the piece.

## Deleting a file

- Each row has **Delete** and, under the name, "Used in: <piece titles>" or "Not used in any piece." Only pieces using it now are named. ASSUMPTION.
- Delete asks once, with "Delete" and "Keep it". The warning is always shown, and nothing is deleted until "Delete" is pressed under it:
  - used in no piece: "Delete this file? Any piece that uses it will show a gap where it was. You cannot undo this yet."
  - used in pieces: "Delete this file? Pieces that use it will show a gap where it was. Used now in: <titles>. You cannot undo this yet."
  - used in a published piece, add: "Visitors will see the gap at once."
  "Yet" is the plain word for "not in this release": slice 4 has no undo for a file delete. CONFIRMED (owner ruling, Dec 13, 2026) for the warning and for no undo; the exact words are ASSUMPTION.
- After: "File deleted." A failure: "We could not delete this. Try again."
- The account panel's **Delete my account** words gain "and your files": "This hides your artist page, every piece you published and your files. The admin can bring it back." ASSUMPTION.

## What slice 4 does not do

No SVG, audio or video upload, no media library shared between artists, no layers, no cropping or editing of files, no thumbnails of models, no replacing a file in place (upload the new one and add it), no admin file list, no AI (slice 5), no blog, feed or reactions (slice 6). CONFIRMED [starter4] for the scope lines; the rest ASSUMPTION.

---

# AugmentrART design, slice 5 (simple AI creation)

Grades as above. Sources: the owner's slice 5 planning starter of Dec 13, 2026, the owner's rulings of Dec 14, 2026 (including those on the plan's assumptions, Prompts S5-00.1 and S5-00.3 in `docs/ISSUES.md`), and `docs/ARCHITECTURE.md`, "Slice 5 amendments". The server-side call path is built (S5-01, S5-02) and the creation screen is built (S5-03); changing one part is still a plan.

Slice 5 lets a signed-in person describe a piece in plain words and get one piece back, then change one part of it at a time. One prompt, one run, one piece. CONFIRMED [starter5].

| Profile | What slice 5 gives them |
|---|---|
| **Curious Visitor** | Sees published pieces as before. No new screen for anyone signed out. |
| **Tinkerer** | Types one line, gets a running piece, and reads the code it came with. |
| **Aspiring Creator** | Makes a first piece without writing code, changes one part, and publishes it. |
| **Independent Interactive Artist** | Uses a prompt for a small change and keeps every version to go back to. |

## Rules for these screens

All earlier rules carry: phone under 700 pixels and desktop from 700; 44-pixel touch targets; keyboard reachable; nothing hover-only; motion off under reduced motion; plain words; no JSON or machine syntax asked of anyone; errors in words, never as codes. No browser-only step: a text box, a list and buttons. CONFIRMED [rules].

## Where it starts

The workspace header gains **Make with a prompt** beside **New piece**. CONFIRMED, button names approved (owner ruling, Dec 14, 2026). The button names and target labels on these screens are the approved ones.

## Creation screen (`/workspace/create`)

- Title "Make a piece", and "Back to your workspace".
- One large text box, labelled **Describe the piece you want to see**, with an example as its placeholder: "A night ocean where each tap sends out a ring of light." Up to 1,000 characters.
- **Make it**, disabled while the box is empty.
- Under it: "You have 7 runs left today." ("1 run" for one; left out while AI is off) and "The prompt and the piece code are sent to the AI service to make or change the piece." No extra consent step. CONFIRMED (owner ruling, Dec 14, 2026).
- No target picker, no options, no settings. CONFIRMED that creation is one plain prompt [starter5].
- While waiting: "Making your piece. This can take a few minutes." with "If you leave, it will appear in your workspace." The button is disabled and the words stay in the box.
- On success the editor opens with the piece running. Title, code view, Save, Undo and **Publish…** are already there; publishing asks for a description as before, never required and never silent.
- A failure keeps the words in the box, so trying again is one press.
- With AI off the screen says so when it opens, and **Make it** stays disabled.
- Signed out: sent to the sign-in screen. No artist page yet: "Set up your artist page first." as in the workspace.

| Phone | Desktop |
|---|---|
| One column, box at least 6 lines, button full width. | One column up to about 700 pixels, centred. |

## Editor: changing one part

The prompt box and the picker that slice 3 showed disabled become live, in the same place.

- Box: **Describe the change**, placeholder "Name the part, for example: make the big circle slower."
- Picker: **What should change**. Its plain labels stand for the eight fixed targets; both the labels and the targets are CONFIRMED (owner ruling, Dec 14, 2026).

| Label | Target |
|---|---|
| Background | `background` |
| Picture or shape | `visual-object` |
| Sound | `audio` |
| Text or overlay | `overlay` |
| Settings | `settings` |
| Layout (HTML) | `html` |
| Style (CSS) | `css` |
| Behaviour (JS) | `js` |

- Choosing Layout, Style or Behaviour also opens that code tab, as today.
- Button **Change it**. Disabled while the box is empty, while a run is going, and with unsaved changes ("Save your changes first.").
- On a published piece, one line by the button: "This piece is published. A change shows to visitors at once." Undo takes it back. CONFIRMED (owner ruling, Dec 14, 2026).
- While waiting: "Changing your piece. This can take a few minutes." The code tabs are read-only until it ends.
- Done: "Changed. Saved as version 5. Undo takes it back." The box is cleared.
- There is no "whole piece" choice. To start over, make a new piece.

| Phone | Desktop |
|---|---|
| Box, picker and button stacked full width under the frame. | Under the frame in the left column, picker and button on one row. |

## Words for every state

| State | Words |
|---|---|
| No key, or AI off | "Making with AI is not available right now." |
| Your daily limit | "You have used your runs for today. Try again tomorrow." |
| App daily limit | "AugmentrART has used all of today's AI runs. Try again tomorrow." |
| Too many at once | "The AI is busy. Try again in a minute." |
| You already have one going | "You already have a run going. Wait for it to finish." |
| Words too long | "Keep your description under 1,000 characters." |
| Refused | "The AI would not make that. Try describing it another way." |
| Provider failed | "We could not reach the AI. Nothing was saved. Try again." |
| Took too long | "That took too long, so nothing was saved. Try something simpler." |
| No usable answer, or empty | "The AI did not send back a piece. Nothing was saved. Try again." |
| Answer cut off | "That came out too big to finish. Ask for something smaller." |
| Change could not be applied | "The AI could not make that change. Nothing changed. Try naming the part differently." |
| Piece too large to change | "This piece is too large for AI changes. You can still edit the code." |
| Changed in another window | "This piece changed in another window." with **Load the latest** |
| Connection lost | "We lost the connection. Check your workspace before trying again." |
| Anything else | "We could not do that. Try again." |

## A new piece that does not run

The frame shows "This piece could not run." with **Try again**. When the piece has no earlier version, **Undo** is replaced by **Make another**, which opens the creation screen. The code stays editable. A piece with an earlier version keeps **Undo**, the way back to the last good one. CONFIRMED (owner ruling, Dec 14, 2026).

## What slice 5 does not do

No chat thread, no multi-step plans, no layers, no per-layer runs, no personas, no model or setting choice, no image or sound files made by AI, no whole-piece rewrite, no store, desktop or mobile app. CONFIRMED [starter5].

---

# AugmentrART design, slice 6 (click parity, posts, reactions, feed)

Grades as above. Sources: the owner's slice 6 planning starter and `docs/ARCHITECTURE.md`, "Slice 6 amendments". Built in S6-01 to S6-12 and S6-14, and live since Dec 16, 2026 (S6-13.1 deploy record). The shapes the owner ruled on Dec 15, 2026 are marked CONFIRMED (Prompt S6-00.1 in `docs/ISSUES.md`); other button names and words are ASSUMPTION unless marked.

| Profile | What slice 6 gives them |
|---|---|
| **Curious Visitor** | A **Feed** of new pieces and posts, post pages, and love counts, with no account. |
| **Tinkerer** | Fixes where clicks land with one button, and reads the helper call in the code. |
| **Aspiring Creator** | Chooses where clicks land without code, writes a first post, and hears back through loves. |
| **Independent Interactive Artist** | Writes about their work, linked to a piece, and keeps control to unpublish or delete. |

## Rules for these screens

All earlier rules carry: phone under 700 pixels and desktop from 700; 44-pixel touch targets; keyboard reachable; nothing hover-only; motion off under reduced motion; plain words; no machine syntax asked of anyone; "Loading", "We could not load this. Try again." and "We could not find that."

## The click control (editor)

A small group under the prompt box, headed **Clicks**.

- If the piece's script uses the click helper: a labelled list **Where new things appear when you click**, with **Exactly where I click** (default), **In the top part**, **In the middle**, **In the bottom part**. A change shows in the frame and is kept with **Save**, undone with **Undo**.
- If it does not: the button **Make clicks land where I click** (label CONFIRMED, owner ruling, Dec 15, 2026) with "Uses one AI run and saves a new version." While it runs: "Fixing where clicks land. This can take a few minutes." Done: "Fixed. Saved as version 5. Undo takes it back." Disabled with unsaved changes and while AI is off; the published-piece warning applies.
- The named areas are the top, middle and bottom thirds. CONFIRMED (owner ruling).
- Inside the group, one collapsed panel, **Platform code**, read-only, with the line "Added by the platform when the piece runs. Not stored in your piece." It shows the helper script the platform adds (the text core holds) and the piece's settings element as the editor's HTML holds it now, or "No settings element yet. The platform reads the value as: Exactly where I click." It stores nothing and changes no format. CONFIRMED (owner decision recorded in the S6-03 build starter).
- With unsaved changes the group says "Save your changes first."; while AI is off, "Making with AI is not available right now." The published-piece warning is the one already directly above the group, not a second copy.
- A repair that changes nothing says "The AI could not fix the clicks. Nothing changed. Try again."; other failures use the AI edit's sentences.
- The AI box sets this value only with **Settings** chosen. CONFIRMED (owner ruling). It changes the same value. If the piece needs the repair first: "Use Make clicks land where I click first."

| Phone | Desktop |
|---|---|
| Full width, stacked under the prompt box. | Under the prompt box in the left column. |

## Posts

Any signed-in artist can post, with no daily limit. A post is a title and plain text up to 5,000 characters, with an optional link to one of their own Published pieces. It is draft or published, a saved change to a published post is live, and there is no history screen. The admin can delete and restore a post; there is no report button. CONFIRMED (owner ruling).

- **Your posts** (`/workspace/posts`), linked from the workspace: **New post**, then each post with title, **Draft** or **Published**, **Open** and **Delete** (asks once).
- **New post** opens `/workspace/posts/new`; the post is created by the first **Save** or **Publish**, because it needs a title and words. CONFIRMED (S6-06 build).
- **Writing** (`/workspace/posts/:slug`): **Title**; **Your words** (a large plain text box, up to 5,000 characters); **About one of your pieces** (a list of your Published pieces, "None" first). **Save**, **Publish** or **Unpublish**. A published post says "A saved change shows to readers at once." Unsaved changes ask before leaving (links, reload and close; not the browser's Back button). A published post links to its public page, "Read it as visitors do". CONFIRMED (S6-06 build).
- **Post page** (`/post/:slug`): title, "by" the artist's name with a link, the date, the words with line breaks kept, a card linking to the piece if one is chosen and public, and the love button. The date is the last change. The love button sits below the words and the piece card. CONFIRMED (S6-08 build).
- The delete-account words become "This hides your artist page, every piece and every post you published." CONFIRMED (owner ruling) that posts are named. The next sentence, "The admin can bring it back.", stays; files are no longer named. CONFIRMED (S6-06 build).
- **Admin panel:** a third list, **Posts**, with **Delete** or **Restore**.

| Phone | Desktop |
|---|---|
| One column; buttons full width. | One column up to about 700 pixels, centred. |

## Loves

One reaction, Love, on pieces and posts. Only signed-in artists react, and they can remove it; the count is public and no names are shown. CONFIRMED (owner ruling).

A button with a heart, the word **Love** and the count, on the piece page, the post page and each feed card. Pressed reads **Loved** and is marked for screen readers as pressed; a second press takes it back. Signed out: the count shows and the button reads "Sign in to love". Signed in with no artist page: "Set up your artist page first." A failure restores the old count and says "We could not do that. Try again." The embed page and the universe show no loves.

As built on the piece and post pages: signed out, "Sign in to love" is a link to the sign-in page and adds nothing. "Set up your artist page first." appears when a signed-in person with no artist page presses the button. A site with sign-in not configured shows no button and no count. Feed cards carry the same button. CONFIRMED (S6-08 and S6-10 builds).

## Feed (`/feed`)

Pieces and posts together, readable signed out, with the choices below; "Newest" means last changed. CONFIRMED (owner ruling).

- **Feed** joins the corner beside **Artists**, for everyone.
- Two labelled lists: **Show** (Everything, Pieces, Posts) and **Sort** (Newest first, Oldest first, Most loved). The choice stays in the page address, so back and reload keep it.
- Cards: the word **Piece** or **Post**, title, artist, date, two lines of text, the love button. No running frames. As built, only post cards have the two lines: the feed sends no text for pieces. CONFIRMED (S6-10 build).
- **More** loads the next 24. Empty: "Nothing here yet."

| Phone | Desktop |
|---|---|
| Lists stacked full width; one card per row. | Lists side by side; one column of cards up to about 800 pixels. |

## What slice 6 does not do

No comments, follows, notifications, search, tags, images in posts, rich text, more reaction kinds, list of who loved, report button or reaction screen. A fork feature and the event log are not built in slice 6; both are named later items, like camera input. CONFIRMED (owner ruling). No store, desktop or mobile app.

---

# AugmentrART design, slice 8 (piece experience parity)

Sources: the owner's slice 8 rulings of Dec 16, 2026, and `docs/ISSUES.md`, "AugmentrART issues, slice 8". **Nothing here is built.** CONFIRMED marks an owner ruling; words, sizes and layouts are ASSUMPTION unless marked. The slice 6 rules for screens carry: phone under 700 pixels and desktop from 700, 44-pixel targets, keyboard reachable, nothing hover-only, reduced motion, plain words.

## Link spacing

"Back to the universe" and "Open on its own" start at least 16 pixels below the corner links, on the piece page and the artist page.

## Neutral tile and pictures

The tile is one flat, quiet dark grey-violet shape with no words, letters or piece colour, the same everywhere. It shows when a piece has no picture or its picture fails to load. A picture is cropped to fill its box. On a planet it is clipped round with the planet's shading over it; the title and artist stay under it. Cards show it across the top. Each picture carries the piece title for screen readers where the title is not already beside it.

## Control bar

One row directly under the piece: **Open on its own**, **Download** (owner only), **Fullscreen**, **Love** and its count, then the controls the piece declares (**Camera**, **Instrument**, **Move with your hand**), then **Immersive view**. A control that the piece does not declare, or the viewer may not use, is not shown. Scheme icon buttons have an accessible name and show a word on keyboard focus. Panel rows carry words. CONFIRMED (owner ruling, Dec 19, 2026).

| Phone | Desktop |
|---|---|
| Wraps to two columns under the piece. | One row, wrapping if needed. |

**Fullscreen** fills the screen with the piece and keeps the bar at the bottom; **Leave fullscreen** and Escape return. Where the browser cannot go fullscreen, the piece and bar fill the window instead.

## Editor: Controls group

Under the **Clicks** group, headed **Controls**: the plain lists from S8-04, each with a choice for immersive view only when the artist opens "Different in immersive view". Changes are kept with **Save** and undone with **Undo**. The group also holds **Piece kind**: **Auto** (default), **2D** or **3D**, with the line "Sets which immersive view opens. Auto decides from the piece." It has no immersive-view choice. CONFIRMED (owner ruling, Dec 17, 2026) for the three values; the words are ASSUMPTION.

## Standalone view

The piece fills the window below the site header, with the bar under it. Embedded and fullscreen views omit the header. The "Open on its own" place reads **Piece page**. CONFIRMED (S13-26.2).

## Immersive gallery view (2D pieces)

A dim room with a floor and walls; the running piece hangs framed on the facing wall. Drag looks around within a narrow range. Arrow keys and the movement cross take 12 unit steps every 90 ms while held. The top groups hold navigation and actions; the zoom slider scales the view. Reset view in the panel restores framing and zoom. Fullscreen applies to the room. With reduced motion there is no entry movement.

## Immersive world view (3D pieces)

The piece fills the view and the viewer moves inside it. Drag or swipe looks around; arrow keys and the movement cross steer the world. W A S D play piano notes. The top groups hold navigation and actions, with one settings panel and a slider for view scale. Reset view restores framing and zoom. There are no float controls. Fullscreen applies to the view.

## Camera and instruments

The camera never opens until the viewer presses a button, and a line says "Your camera stays on this device." **CONFIRMED:** The camera covers the whole piece in front of or behind it, according to the piece's placement. While it is on, the viewer can adjust **Camera opacity** from 0 to 100%, starting at 35% for overlay and 100% for background. The value is not stored. In the 2D gallery the artwork fills the room surface while the camera is on. The instrument is a small strip above the bar; it plays by touch, keys or hand. **Stop camera** is always visible while it is on. Refused or missing camera: "We could not use your camera. You can still play."

## Downloaded file

The piece with the same bar, less Download, Love and Open on its own, and a short **About this file** text: what is inside, what needs the internet, and a link to the piece's page. Before a download that can include sound and tracking: a choice, off by default, "Include sound and hand tracking (adds about N MB)".

---

# Future slices design scope

It was reconciled a fifth time on Dec 19, 2026 (pass 5, owner ruling): a new slice 13, Viewing surface redesign, was inserted, and personal spaces and design, sharing and AI, the platform shells proof and the store and standalone release moved whole to slices 14, 15, 16 and 17. Slice map after the Dec 19, 2026 pass 5 insert: slice 12 is Quality and defects; slice 13 is Viewing surface redesign; slice 14 is Personal spaces and design; slice 15 is Sharing and AI; slice 16 is the platform shells proof; slice 17 is the store and standalone release. It was reconciled a sixth time on Dec 22, 2026 (pass 6, owner ruling): a new slice 14, Media assets and editor insertion, was inserted, and personal spaces and design, sharing and AI, the platform shells proof and the store and standalone release moved whole to slices 15, 16, 17 and 18. Slice map after the Dec 22, 2026 pass 6 insert: slice 12 is Quality and defects; slice 13 is Viewing surface redesign; slice 14 is Media assets and editor insertion; slice 15 is Personal spaces and design; slice 16 is Sharing and AI; slice 17 is the platform shells proof; slice 18 is the store and standalone release. Sizing rule: a slice holds about eight entries at most, and a split happens at planning, not mid-build.

It was reconciled a seventh time on Dec 23, 2026 (pass 7, owner ruling): slice 14 is complete and live; a new slice 15, Placement and media library (working name), was inserted; and personal spaces and design moved from 15 to 16, sharing and AI from 16 to 17, the platform shells proof from 17 to 18 and the store and standalone release from 18 to 19. Slice map after the Dec 23, 2026 pass 7 insert: slice 12 is Quality and defects; slice 13 is Viewing surface redesign; slice 14 is Media assets and editor insertion; slice 15 is Placement and media library; slice 16 is Personal spaces and design; slice 17 is Sharing and AI; slice 18 is the platform shells proof; slice 19 is the store and standalone release. The admin and workspace parity program, on the Augment Humankind model, is its own later slice; its number is assigned at its own planning pass. Lines written before this pass that name old slices 15 to 18 as future work now mean slices 16 to 19.

It was reconciled an eighth time on Dec 24, 2026 (pass 8, owner ruling, Choice A): slice 15 is complete and live; a new slice 16, Core completion and hardening, was inserted; and personal spaces and design moved from 16 to 17, sharing and AI from 17 to 18, the platform shells proof from 18 to 19 and the store and standalone release from 19 to 20. Slice map after the Dec 24, 2026 pass 8 insert: slice 12 is Quality and defects; slice 13 is Viewing surface redesign; slice 14 is Media assets and editor insertion; slice 15 is Placement and media library; slice 16 is Core completion and hardening; slice 17 is Personal spaces and design; slice 18 is Sharing and AI; slice 19 is the platform shells proof; slice 20 is the store and standalone release. The admin and workspace parity program stays an unnumbered future slice. Lines written before this pass that name old slices 16 to 19 as future work now mean slices 17 to 20.

It was reconciled a ninth time on Dec 24, 2026 (pass 9, owner ruling, Choice A): a new slice 17, Photo pieces and AI image context, was inserted; and personal spaces and design moved from 17 to 18, sharing and AI from 18 to 19, the platform shells proof from 19 to 20 and the store and standalone release from 20 to 21. Slice 16 does not change. Slice map after the Dec 24, 2026 pass 9 insert: slice 12 is Quality and defects; slice 13 is Viewing surface redesign; slice 14 is Media assets and editor insertion; slice 15 is Placement and media library; slice 16 is Core completion and hardening; slice 17 is Photo pieces and AI image context; slice 18 is Personal spaces and design; slice 19 is Sharing and AI; slice 20 is the platform shells proof; slice 21 is the store and standalone release. The admin and workspace parity program stays an unnumbered future slice. Lines written before this pass that name old slices 17 to 20 as future work now mean slices 18 to 21.

Scope level only, from the owner's rulings of Dec 16, 2026. **Nothing in this section is built.** Screens, words and pass lines are set by each slice's own planning pass. CONFIRMED (owner rulings, Dec 16, 2026) unless marked. Source facts are from the Dec 16, 2026 reference study (repositories and tips in `docs/ISSUES.md`, "Future slices"), not re-read here.

## Slice 8: piece experience parity (not yet built)

| Area | Scope | Source |
|---|---|---|
| Link spacing | "Back to the universe" and "Open on its own" gain clear space from the nav. | None named. |
| Thumbnails | Each save captures the current version in the editor; a plain neutral tile when there is none; existing published pieces are backfilled. | PHP client capture pattern. No source renders on the server. |
| Universe planet | The planet wears the thumbnail as its texture. | New, original AugmentrART work. |
| Cards | Grid cards and artist page cards show the same capture. | None named. |
| Control bar, regular view | Open on its own, Download, Fullscreen, Love, plus controls the piece declares. | PHP piece-stage control set, as reference. |
| Standalone view | The same control bar. VR entry is a link to this view. | No source has a real WebXR session; parity means the link. |
| Download | The same controls; contents stated in plain words; the sound and tracking engine only when the piece declares a binding and the user opts in, with added size stated first. Shared runtime assets are served once online, never copied per piece. | None named. |
| Instruments and camera | Tone.js piano and theremin, shared by the platform, playable while the camera is open; hand tracking as a runtime signal; tracking on the device; the engine loads only when a piece declares a binding; Tone.js self-hosted, no CDN fallback. | PHP runtime pattern. The react-node copies are unreachable in its UI. |
| Control settings | Per piece, in the current settings registry; the manual and AI doors set the same value (slice 6 parity rule). | PHP per-piece flags and per-view immersive variants, as reference shape. |

## Slice 9: Parity — room system, sonic depth, gallery wall (not yet built)

Scope level only; the slice 9 planning pass sets screens and words. Rooms, sonic depth, the gesture grammar, the wall and the download engine parts are listed in `docs/ISSUES.md`, "Future slices".

- The wall's designed home on the artist gallery page is slice 18 work; slice 9 builds the wall itself.

**Slice 9 design scope notes (ruled Dec 17, 2026; full entries in `docs/ISSUES.md`, S9-00 to S9-08):**

- **Room surface (S9-02):** a gallery room reached by a plain link, with pieces on its walls, the piece nearest the viewer running and the rest resting as still thumbnails. Walking is by keys, buttons, touch or hand. Pieces open in a full-view overlay with previous and next. The visitor's camera shows on the back wall with the shared opacity control. A single image opens in an immersive image view with orbit, fullscreen and embed code. The room has one sound control, shared by wall and overlay. CONFIRMED: S9-02 provides the linked room and thumbnail image view. Real hand, camera and sound checks remain with the owner.
- **Wall surface (S9-03):** all of one artist's published pieces on one wall, the same slot and overlay behaviour as the room, one, two or three running pieces by screen width. It is reached by a plain link from the artist page for now; its designed home on the artist gallery page is slice 18. CONFIRMED: the linked wall scrolls horizontally and opens the shared full-view overlay.
- **Sound and microphone controls in the bar (S9-04, S9-05):** the microphone is a visitor-pressed control beside the sound controls, never on by itself, with a plain note about speaker feedback. Voice, scale, genre and mode are chosen by the artist in the settings; a visitor may pick their own voice for themselves, kept in their browser, with one control to clear it. No effects panel for visitors. Ruled, not yet built.
- **Download bundle choice (S9-06):** the choice of what a download includes (instruments, camera, hand movements) is built as data the download route accepts. The menu that asks it (a full download, or one checkbox per feature, shown only when download is permitted) is the slice 18 download menu. A downloaded file never carries the microphone; its contents statement names what is and is not included, and the added size is shown before download. Ruled, not yet built.

## Slice 10: room and gallery completion (not yet built)

Scope level only, inserted Dec 17, 2026 from the S9-08 deployed walk and the owner's words. The slice 10 planning pass sets screens and words. Items are listed in `docs/ISSUES.md`, "Future slices".

- **Exhibit view:** the expanded view of one piece in the room carries the full piece controls (camera, instruments, microphone, sound), each shown only when the artist allows it; the grammar hand checks run there.
- **Room movement:** hand navigation follows the hand; click or touch on a place moves the visitor there (as in Augment Humankind); direction-arrow placement is made clear.
- **Room look:** a flat, real-gallery room; the wall extends for as many pieces as exist, with wall, floor and ceiling edges only at the far ends plus a small margin; no thumbnail-less frames on live pieces.
- **Site chrome in the room:** the AugmentrART icon at the upper left, a hamburger at the upper right that toggles the menu, and no overlap of the room header with the site nav.
- **Piano and theremin:** keys render as keys; a user-set octave range and count, carrying to the theremin range. Scope to be confirmed by planning.
- **Downloads in the room:** planning first confirms whether a download control exists in the room view and why the owner could not find one.
- **Room customisation:** floor, ceiling and wall colours and frame choice, by the owner for the platform room (admin panel) and by each user for their collections and personal wall. The line against slice 18 is drawn by slice 10 planning: room geometry and platform-room settings here, the artist-layer design system in slice 18.
- **Inclusion notice:** whether an artist can allow or block inclusion of a public piece in a room or collection, and what notice stands, is a planning ruling.

**Slice 10 design scope notes (planning pass, Dec 17, 2026; full entries in `docs/ISSUES.md`, S10-00 to S10-13). Scope level only. Every part below is not yet built.**

- **Exhibit view controls (S10-01, S10-02):** the overlay shows the controls the piece's own page shows (camera, piano, theremin, hand steering, sound), each only when the piece declares it and the artist has not hidden it. S10-01 adds the declared camera, piano, theremin and hand controls to the overlay with artist visibility settings. The microphone remains S10-02. Module-only Three.js steering remains unavailable.
- **Room movement (S10-03, S10-04):** hand navigation follows the hand through a rate, a dead zone and smoothing. Click or tap on a place moves the visitor there; a click on the piece already in front still opens it. The direction arrows are one labelled cluster in one fixed place, clear of the camera picture and the exhibit bar (position is ASSUMPTION until the owner's check). Not yet built.
- **Room look (S10-05, S10-11):** the wall runs for the pieces that exist, with edges only at the far ends plus a small margin; floor and ceiling are flat. **CONFIRMED** S10-05 draws level planes and end walls and extends the room as pages arrive. **ASSUMPTION** The owner will confirm the gallery look. The owner sets the platform room's wall, floor and ceiling colours and one frame style in the admin panel, from hex values and a short fixed list. Per-piece frames and the colours and frames of users' collections and personal walls are slice 18, with the artist-layer design system. Customisation is not yet built.
- **Downloads in the room (S10-06):** **CONFIRMED** S10-06.2 places the piece download in the room overlay for its owner, the wall ZIP on the owner's wall, and the collection ZIP in the room for signed-in owners. Sizes appear beside the controls. Owners see a plain message for a download-off piece. The bundle menu is slice 18.
- **Thumbnails (S10-07):** every published piece can show its own picture on the home planet and the artist card, 2D and 3D. The neutral tile remains the failure fallback. The editor captures missing pictures on save or when opening a published piece. The admin backfill lists failed pieces by title and cause. **CONFIRMED** Local capture and presentation walks cover both widths. Production backfill awaits the owner at S10-13.
- **Inclusion in the platform room (S10-08):** the artist can keep a published piece out of /room, and is told before and after publishing. The exact scheme waits on six owner rulings. User-built collections stay parked. Not yet built.
- **Piano (S10-09):** **CONFIRMED** the artist sets a starting octave and count in piece settings. Visitors can change and clear their range for the current visit. White and black keys keep their size and scroll sideways on phones. The theremin spans the same range. **ASSUMPTION** the keys, range and audible theremin feel right until the owner’s S10-13 device check.
- **Site chrome (S10-10):** the AugmentrART icon at the upper left, a hamburger at the upper right that opens a full-width menu on a phone and a sized panel on a desktop, and no overlap of the room header with the site nav. Structure only; brand styling stays slice 18. CONFIRMED as built in S10-10: the home icon and menu share a header, and the room toolbar sits below it using the site header height variable. CONFIRMED (S13-18.2): at 860 px and above, boxed menu items appear inline at the right and the hamburger is hidden. Below 860 px the hamburger opens the dropdown, which spans the width at 600 px and below.

## Slice 11: piece experience findings (not yet built)

Scope level only; the slice 11 planning pass sets screens and words. The piece experience in the room and the overlay works as the PHP version did. Six findings from the S10-13 deployed walk: W1 #140 control surface, W2 #141 instruments, W3 #144 microphone, W4 #142 image view, W5 #143 hand movement, W6 #145 host script tag. Listed in `docs/ISSUES.md`, "Future slices". No design is set here.

**Slice 11 design scope notes (planning pass, Dec 18, 2026; full entries in `docs/ISSUES.md`, S11-00 to S11-08). Scope level only. Every part below is not yet built.**

- **Room control surface (S11-01, W1):** the direction and camera controls sit inside the piece view, in the room scene and in the overlay, as in the PHP Augment Humankind version, not in a separate bar. A held press by touch or cursor keeps moving until release. Keyboard arrows work without the room holding focus. Slice 13's control bar organisation items stay slice 13. Not yet built.
- **Take screenshot (S11-01, owner ruling Dec 18, 2026):** one named function of the control surface set. It stands on the regular piece page (S8-05) and is added to the room and the exhibit overlay on the same terms: a fresh capture from the piece frame, a PNG download, nothing stored, the thumbnail untouched, a plain note and no file for a piece with no drawable surface. Not yet built for the room and overlay.
- **Instruments in the room (S11-02, W2):** playable piano and theremin with the range control in the room and the overlay, for pieces that declare them and whose artist allows them, mounted in the slots the control surface defines. A recurring audio file per piece is a ruling question for the owner, not yet ruled. Not yet built.
- **Microphone in the room and exhibit views (S11-03, W3):** **CONFIRMED** Declaring pieces show one reachable control in the room or its overlay and in the artist wall overlay. A dark backing keeps the button and plain refusal words readable over light artwork and walls. Capture starts on a press, and closing, changing pieces or leaving releases it.
- **Image view (S11-04, W4):** the picture renders, orbits by drag and arrow keys, and leaves no loop running after the camera is off. The cause is recorded before the build. Not yet built.
- **Hand movement (S11-05, W5):** **CONFIRMED** The room keeps its turning clock and briefly retains the neutral after a lost sample. Movement stops immediately on loss. The shared tracker uses new camera frames and requests GPU inference with CPU fallback. Desktop performance varied across measured runs. The owner’s real-hand judgement remains for S11-08.

**Room hand readout (S12-01): CONFIRMED** While hand navigation is active, the room shows a plain text panel with delegate, frame rate, absent samples, wrist offset and implied turn rate. It refreshes at most four times per second, without live announcements. It disappears on stop or when the exhibit overlay opens. No download includes it.
- **Clean single-piece download (S11-06, W6):** the single piece file is the same bytes as its ZIP entry and carries no host script tag. Not yet built.

## Slice 12: quality and defects (not yet built)

No design scope. These are fixes to built behaviour; the design findings from the S11-08 walk sit in slices 13 and 18.

## Slice 13: viewing surface redesign (shell built, surfaces pending)

Scope level only. Rooms, immersive VR views and piece views (VR, fullscreen and regular) follow the PHP Augment Humankind scheme, adapted to AugmentrART, with AugmentrART's extra functions fitted inside it: the two top button groups, the movement cross with float up and float down, the zoom slider, the one black settings panel, the hand gesture guide dialog, the full-view overlay with Prev and Next, and embed buttons with the dark info card below the viewer. The design record stands in the planning files (`augment-humankind-immersive-scheme-map-2026-12-19.md`); screens, words and pass lines are set by the slice 13 planning pass, as set in `docs/ISSUES.md`, slice 13.

- **Control bar organisation (owner walk, Dec 17, 2026):** one organised pattern for the per-piece bar; the duplicate Stop problem (the camera button toggles, so a separate instrument Stop reads as needless); button overlays reviewed against the accessibility floor; the direction buttons stay reachable when the camera picture stands at full opacity.

### Adopted scheme (slice 13 planning pass, Dec 19, 2026)

Scope level plus what the plan settles. **ASSUMPTION** until built; the scheme facts are from the Dec 19, 2026 read of the PHP Augment Humankind site, adapted to AugmentrART. Pass lines are in `docs/ISSUES.md`, S13-07.

- **Chrome and groups.** Dark chrome around the scene. Overlay buttons are dark charcoal-grey rounded squares, about 48 pixels, with white icons, in two tight groups inset about 16 pixels from the viewer edges. Top left: view and download tools (gyroscope toggle left out, no function behind it; view slideshow or view piece full size; Take screenshot; Download ZIP or the download menu button, only where download is permitted). Top right: sound, piece controls (opens the panel), the hand gesture guide, expand. Expanded view hides the header and the lower page and keeps every overlay control; the expand position becomes return. Browser Fullscreen stays as its own function, reached as a panel row.
- **Movement cross.** Mid left: four round pale translucent buttons (forward, left, right, backward), with float up and float down below the cross where the surface has height. No turn buttons; turning is by drag and by hand. What a tap or a hold does is not set here (UNPROVEN in the source); the S13-02 record names it.
- **Zoom slider.** Mid right: a vertical thin pale track, a white round knob, a magnifier icon above it. A click on the track jumps to that point; scroll zooms in steps; Reset view restores the default zoom and the front framing. The value is view state and is not stored.
- **Settings panel.** One black opaque rounded panel under the top-right group. The room panel holds: sound switch, volume, the existing sonic settings, keyboard play-notes only if the keys collide, hand control, Reset view, Show camera, Fullscreen. The single piece panel holds hand control, Reset view and Show camera. AugmentrART's microphone and instrument controls are rows and sections of the panel, shown through the one exhibit rule (`src/core/exhibitControls.ts`); they are not stray pills.
- **Hand gesture guide.** A centred black rounded card, about 640 pixels wide, opened from the top-right group: a close button, five steps (Look, Move, Orbit, Zoom, Stop safely) with progress dots, Previous and Next. Each step names only a gesture the hand grammar has. It holds no camera button; a note says the camera is optional, off by default and on only while in use. A dark pill at the bottom centre shows the current hand action, ready, or NO HAND SEEN.
- **Full-view overlay.** A full-viewport black overlay: the piece title, a sound button, download pills where permitted and a close button on top; one dark Prev and Next pill at the bottom centre, stepping through the pieces in exhibits order. The single-piece full-size overlay is the same without Prev and Next.
- **Below the viewer.** Two outlined embed pills, each copying its code and showing a confirmation toast; then a dark info card with the title, description, labelled rows and, for a collection, the exhibits list with a View control per piece; the single-piece card carries its own rows and a versions region.
- **Adaptation rules.** AugmentrART's extra functions fit inside the scheme by the same group and panel logic; none is dropped and none is left as a stray pill. A scheme control with no AugmentrART function behind it is not built as a dead button: it is named, and either built as a function or left out with the reason. Every icon button has an accessible name and a word on focus; icon-only buttons replace the "a word, not an icon alone" rule for scheme controls. CONFIRMED (owner ruling, Dec 19, 2026). The 44-pixel and keyboard floor holds for every control. No VR or headset control is added. The piece format and the sandbox are unchanged.

**Shell and disposition (S13-01.2).** CONFIRMED: shared presentational controls live in `src/web/components/scheme/`. Surfaces adopt them in S13-02 to S13-05. Icon buttons show their words on keyboard focus and in tooltips. Expand and browser Fullscreen remain separate functions. The shell has no gyroscope, visitor Sound mode, WASD movement or play-notes switch. Tap versus hold remains UNPROVEN.

The S13-01.1 record corrects the planned placements. CONFIRMED from the record, with adoption pending

- View piece full size uses the existing 2D gallery dialog. The 3D overlay decision belongs to S13-04 (row 3).
- Single-piece downloads retain each surface's choices and size statement where available (row 6).
- The sound icon toggles the engine. Mute and Volume are panel rows (row 7).
- Visitor synth controls retain voice, Starting octave and Octave count. Piece sonic modes remain piece settings (row 11).
- Arrows remain the movement keys. WASD remains available for piano notes (row 12).
- Turn left and Turn right remain keyboard-reachable panel rows, with a 5-degree step and 90 ms hold repeat (row 16).
- The panel provides a host for the instrument controls' imperative DOM mount (row 18).

CONFIRMED (owner rulings, Dec 20, 2026): Love, Open on its own, VR link, Back, embed pills and the info card belong below or around the viewer as recorded. Image links belong in the full-view overlay and panel. The hand readout and live slots status belong in the panel. Float controls appear only where vertical movement is supported. Surface placement remains pending.

## Slice 14: media assets and editor insertion (complete and live)

**Complete and live (Dec 23, 2026).** Entries S14-00 to S14-09 are closed and GitHub issues #184 to #193 are closed. `main` is `52d53276`, with 547 status lines and slice 14 at 0 Open / 32 Closed. Migration `0017` is in production, and the media helper contract is live (`AugmentrMedia.loadTexture()` / `loadModel()`).

Scope level only; the slice 14 planning pass sets screens and words. The scope list is in `docs/ISSUES.md`, slice 14.

- **Standing rule:** users can insert 2D and 3D media assets into a piece. 3D pieces can host both 2D and 3D assets; 2D pieces can host only 2D assets. Augment Humankind enforces this with an engine gate (images into any engine; models only into the 3D engines); the planning pass maps that gate onto AugmentrART's piece kinds on evidence.
- **Upload and confirm:** a media upload and confirm flow, building on the upload path AugmentrART already holds. Images JPEG, PNG, GIF, WebP; 3D models GLB and glTF only. Audio and video are not insertable into piece code.
- **Media references on piece versions:** media ID, intent text (what the asset is for) and sort order. No position, scale or rotation fields; placement lives in the piece code.
- **Editor picker:** pick confirmed media, write the intent per asset, order the set.
- **Gate:** an incompatible pick is rejected before generation or save, with a message that names the asset and the reason.
- **AI support:** the media policy prompt (no selected refs means no media references in generated code) and per-kind capability prompts (how generated code loads an image or a GLB, including the auto-fit rule), so a piece with assets can be created by AI prompt under any model, service or AI profile.
- **Render helpers:** image refs wired as textures in 3D pieces, and the GLB auto-fit (recentre, rescale to a fixed bounding size) from the Augment Humankind runtime.
- **Proof pieces:** the five Augment Humankind types (a 3D piece with 2D and 3D assets; a second 3D piece of the same kind; a 2D piece with a 2D background asset; a second 2D piece of the same kind; a piece with no external assets), each created in the editor and by AI prompt.
- **Inventory first:** the slice opens with a read-only inventory of what AugmentrART already holds (upload path, file store, any existing media reference shape).

**Planned by S14-00 (Dec 22, 2026; not built).** Full entries are in `docs/ISSUES.md`, S14-00 to S14-07. These stay inside the built tokens, site chrome and accessibility floor.

- **Uploads screen:** a new picture or model reads "Draft" with one short form, Title and Alt text (required), and a Confirm button; then it reads "Ready". There is no preview before storing. Audio is unchanged.
- **Picker (S14-02.1, local build):** **CONFIRMED** One "Add media" control in the editor, in place of "Add a picture" and "Add a 3D model", and the same component on the create screen. It lists ready media by title, takes a plain "What is it for?" line per asset, and orders the set with Move up and Move down. A line says how many files wait for confirm, with a link. No layers panel, no numeric fields.
- **Gate message (S14-02.1, local build):** **CONFIRMED** One sentence beside the picker, announced to assistive technology, naming the asset and the reason: "<title> is a 3D model, and this piece is 2D. Set Piece kind to 3D, save, then add it." The editor's unsaved work is kept. Picking stages code and references until Save. Removing a reference leaves code unchanged. The server checks new references on save and returns 422 with the title and reason for an incompatible model. **CONFIRMED**

## Slice 15: placement and media library

Scope level only; the slice 15 planning pass sets screens and words. Editor placement (bring to front, send to back, and a position the user can specify) and the media library. Augment Humankind holds no placement controls; this capability is new design in AugmentrART's design language.

**Planning inputs:** the Augment Humankind feature inventory, `augment-humankind-feature-inventory-2026-12-23.md` (in the owner's files, not in this repository), and these findings from the slice 14 walk: status words (Ready, Draft) too quiet; the audio state gap; the runs-line wording; the thumbnail gap; the ZIP size estimate; the 2D crop; the duplicate piece title.

**Planned by S15-00 (Dec 23, 2026). CONFIRMED: built and deployed in slice 15.** Full entries are in `docs/ISSUES.md`, S15-00 to S15-07. These stay inside the built tokens, site chrome and accessibility floor (WCAG 2.2 AA as the bar; no conformance claim). The owner ruled the four planning questions on Dec 23, 2026; they are recorded in `docs/ISSUES.md`, slice 15.

**Terms.** One word for one thing, on every screen: **Media library** (the surface), **file** (an item in it), **Ready**, **Draft**, **Over the piece**, **Behind the piece**, **Background**, **Bring forward**, **Send back**, **runs**, **thumbnail**.

**Placement, in the editor's media list only.** No layers panel, no numeric field, no drag.

- Per item: "Over the piece", "Behind the piece" or "Background" (pictures only).
- Over and Behind: a 3×3 position grid and four small-step buttons.
- Background: "Show whole picture" (default) or "Fill the frame".
- "Bring forward" and "Send back" order the items. They replace "Move up" and "Move down".
- Nothing moves until the artist chooses. Defaults are the same for 2D and 3D pieces. Models have no Background, because they are not flat pictures.
- Plain lines where placement cannot act: "Placed by the piece code." for a picture used as a texture; a note that nothing shows from behind a solid canvas; a note that scene positions follow the scene's directions.
- Every control is keyboard-usable, at least 44 px, and names its file. The create screen has no placement control.
- No scale or rotation.

**S15-01 build record.** CONFIRMED on the build branch: the editor media list provides the placement controls and notes above. A clear action returns the item to its code placement. The create screen has no placement controls. The library remains a future entry.

**S15-02 build record.** CONFIRMED on the build branch: model placement uses the same Over and Behind controls and position grid. Scene directions govern position, so turning the camera changes how it looks. Behind moves the model back three scene units. Pictures used as textures remain placed by the piece code.

**Media library (`/workspace/uploads`).**

- Filters: All, Pictures, 3D models, Audio, and "Needs confirm". Search. Sort by date, name or size. Grid or list. 24 a page. The total comes with the page.
- Status: a bold badge of words and shape, never colour alone: "Ready", or "Draft: needs title and alt text". Audio reads "Ready" with "Audio needs no confirm step".
- Details: title and description for every file; alt text for pictures and models.
- Replace file: names the pieces using it, says visitors see the change at once, and shows the alt text to re-check. "Restore previous file" undoes.
- A same-name, same-size upload asks "Upload anyway?".
- The picker in the editor and on the create screen searches and pages the same list.

**S15-03.1 build record.** CONFIRMED in the implementation: the library page has kind and Needs confirm filters, search, sorting, grid/list and paging in the address. Ready and Draft have distinct shapes and words. Audio explains that it needs no confirm step. Picker paging and search remain S15-03.2. The signed-in browser walk remains unverified locally.

**S15-03.2 build record.** CONFIRMED in the implementation: editor and create pickers share search, kind filters, paging and the count of files waiting for confirm. Recurring audio shows the newest 100 and the current file, with Show more audio for later pages. The signed-in browser walk remains unverified locally.

**S15-04.1 build record.** CONFIRMED in the implementation: every file kind has editable title and description; pictures and models have alt text. Replace file shows its current alt text and the pieces using it, explains that visitors see the change at once, and leaves thumbnails unchanged. Restore swaps the previous content and remains undoable. Matching live file name and size prompts `Upload anyway?`. The owner-only APIs and revision-aware ETag keep piece references by file ID. The full suite, type check, build and repeat setup passed. NOT CHECKED: signed-in uploads e2e; Playwright skipped because local Clerk test credentials were absent.

**Other screens.**

- Create: "You have N of 10 runs left. Each run comes back 24 hours after you use it."
- Publishing: "Making the thumbnail", then "Thumbnail saved" or "Thumbnail could not be made. Open the editor to try again."
- Title refusal: "You already have a piece called <title>. Choose another title."

## Slice 16: core completion and hardening (not yet built)

**Planned by S16-00 (Dec 24, 2026; not built).** Full entries and rulings are in `docs/ISSUES.md`, slice 16. These stay inside the built tokens, site chrome and accessibility floor (WCAG 2.2 AA as the bar; no conformance claim).

- **Placement:** "Move on the piece", then tap or click the preview where the file should go. The 3×3 grid and step buttons stay for keyboard use. No layers panel, numeric field or drag.
- **Terms:** **Media library** is the one name, in the menu and the workspace. "Your files" goes.
- **Runs:** the editor shows how many runs are left; the limit becomes 50 per artist and 200 app-wide in 24 hours.
- **Thumbnails:** every published piece has one. When capture fails, a plain tile with the title is saved and the screen says so.

**S16-05.1 build.** CONFIRMED in the screens: the library returns focus after actions, announces duplicate warnings and names file actions. Search and detail fields have clearer borders. Run refusals describe the rolling 24-hour window. A failed ZIP size lookup offers a retry.

## Slice 17: photo pieces and AI image context (not yet built)

Scope level only: photo pieces with a public drawing surface, and an image reference for AI requests. The scope summary is in `docs/ISSUES.md`, slice 17. Planned by S17-00 (Dec 25, 2026); nothing is built. Items that wait on a ruling are named there.

**Photo pieces (planned).**

- **Making one:** "New photo piece" in the workspace picks one ready photo from the media library. The whole photo shows, never cropped.
- **Who can draw,** set by the owner per piece: "No one" (default), "Only me", "Signed-in people", "Anyone".
- **Tools:** pencil, paint, eraser and eight colours (black, white, red, orange, yellow, green, blue, purple). No size fields, layers or undo stack. The eraser never erases the photo.
- **Where tools show:** the piece page and `/view`. Embeds, rooms, the wall, thumbnails and the ZIP show the photo without tools. A saved drawing shows on the piece page, `/view` and the embed only.
- **Saving:** not saved by default. "Drawings are not saved unless you press Save" where Save shows; "Drawings are not saved" where it does not.
- **Screenshots** hold the photo and the drawing, saved or not.

**AI reference picture (S17-04.2).** "Add a picture for reference" and "Remove picture" beside the prompt on the create screen and in the editor. One picture, at most 2 MB, for a first request or one change. The editor's box accepts it too; the picture never becomes part of a piece. Errors: "That picture is over 2 MB. Choose a smaller one." and "That file is not a picture. Use PNG, JPEG, WebP or GIF."

**AI reference image (owner ruling, Dec 24, 2026).** The image is associated with a prompt to help the model understand the user's intent; that is its whole definition. It is stored as part of that run record, beside the prompt it served. It is private to that user and shows only in that user's run history. It is deleted when the record is deleted. It never enters the media library and never enters a piece. C2.js pieces and editor pieces use existing media, not references.

**Accessibility (planned).** WCAG 2.2 AA bar, no conformance claim: keyboard reach, visible focus, accessible names, 44 px tool targets, text contrast 4.5:1 and control edges 3:1. Freehand drawing needs a pointer.

## Slice 18: personal spaces and design (not yet built)

- **Site layer,** set by the owner: home, gallery, feed, posts, site chrome, default theme.
- **Artist layer,** set by each artist at the Creatrweb profile-customisation level: their profile page, gallery page, individual piece pages and blog (post) pages.
- **Site chrome** (nav, footer) keeps the site theme on artist pages, per the Creatrweb `UserThemeScope` pattern. Reaching gallery, piece and post pages is new work.
- **Tokens first:** colour, theme, palette, logo, page copy. Free custom CSS is a later, separate door and new work. Token storage is a slice 18 planning decision.
- **Saves and AI help:** design saves are versioned like pieces. AI design help follows the react-node generate, draft, snapshot, accept flow; artist scope is new work.
- **Accessibility floor:** contrast is checked on save; the platform focus order is unchanged; a design cannot hide safety or admin controls.
- **Walk-feedback design items:** artist-first home; visibility levels Public, Community and Private; real toggles; admin link; link styling; brand header; an editor button where publish implies save.
- **Download menu (owner walk, Dec 17, 2026):** Download opens a menu (a full download, or checkboxes per feature), shown only when download is permitted. The engine part is slice 9 work.
- **Artist gallery page:** the designed home of the gallery wall. The wall itself is built in slice 9.

## Slice 19: sharing and AI (not yet built)

Scope level only: AI profiles and BYOK, refine-with-AI, private publishing mode and group profiles, as set in `docs/ISSUES.md`, slice 19. No design is set here.

## Slice 20: platform shells proof (not yet built)

Scope level only. One mobile wrapper and one desktop wrapper around the same web app. The walk covers sign-in, piece view, upload, AI creation, both immersive forms, the gallery wall, the room, the artist wall and the exhibit view. No wrapper tool is chosen. No design is set here.

## Slice 21: store and standalone release (not yet built)

Scope level only. Store listings, signing, privacy text, moderation and report flow, update path and the standalone PC installer. Starts only after slice 20 passes. No design is set here.

### S10-02 room microphone

**CONFIRMED** The room and exhibit sound bars show a microphone control for
a piece that declares a microphone voice. Capture begins only after a press.
The visitor sees a feedback warning and explicitly unmutes the voice. Refusal,
missing device, dismissal and disconnection return the control to its off state
with a message. Switching pieces or closing the exhibit releases capture.

### S10-04 room movement

**CONFIRMED (S13-02.3)** The room uses the shared scheme: two top groups,
a movement cross on the left, a zoom slider on the right and one settings
panel. A tap steps once; holding repeats until release. Drag turns the view,
scroll changes zoom, and Reset view restores the front framing and zoom.
Turn left and Turn right remain keyboard reachable in the panel. The room
has no vertical movement range, so it has no float controls.

**CONFIRMED** Clicking a resting piece moves toward it. Clicking the focused piece opens its overlay. Floor and wall clicks move the visitor. Reduced motion jumps to the destination. Other input cancels a glide.

**ASSUMPTION** The owner will assess the movement against Augment Humankind and the clarity of control placement at the owner check.

### S10-08 platform room inclusion

**CONFIRMED** Published pieces enter the platform room by default. The publish
screen and editor explain how to turn off “Show in the platform room.”
Blocking leaves the gallery, artist page and wall in place. Existing artists
see a dismissible notice on sign-in; the browser remembers the notice per account.

### S10-11 platform room look

**CONFIRMED** The owner sets wall, floor and ceiling colours and chooses
classic, slim or dark frames in the admin panel. A plain preview shows the
selection before saving. Room controls now overlay the piece view. Collection and individual piece styling remain outside
this scope.

### S11-01 controls over the view

**CONFIRMED** Room controls sit over the view, including in fullscreen with
an exit button. The overlay carries Previous, Next, Close, sound, Fullscreen,
Reset view and Take screenshot. Buttons retain an opaque fill and 44-pixel
minimum targets. The control area scrolls within 35% of the viewport height.
At phone width the slots stack with movement at the bottom. At desktop width
camera, movement and sound share a row. Instrument and microphone mounts remain
available for their later builds.

**CONFIRMED** Outside an exhibit, a screenshot downloads the visible room scene
as room-view.png, including live pieces and scene labels, without page controls. The overlay downloads its
own frame. An unavailable scene or exhibit capture shows a plain note. Focused
range sliders retain their native arrow controls. The piece thumbnail stays
unchanged.

### S11-02 room instruments

**CONFIRMED** The focused piece’s instrument slot offers piano, theremin and
range when the artist allows them. The room and wall overlays use the same
controls. The artist can choose a recurring audio upload in the editor.
The visitor’s sound switch starts the loop, with shared mute and volume.
**ASSUMPTION** The owner’s audible play check remains in S11-08.

**CONFIRMED (S13-03.2)** The regular piece page and its fullscreen view use the shared top groups and a single piece controls panel. The full-size button opens the standalone view in a new tab. Fullscreen retains its exit button and Escape. The sound icon toggles the engine, with Mute and Volume in the panel. The download menu appears for eligible owners and retains the existing instrument choice and size. The dark card below the viewer shows the title, artist, description, kind, instrument, microphone and current version. Love and the immersive link sit with the card. Owners can read earlier versions and open the editor. The standalone bar, embedded view and downloaded file retain their existing forms. No explanation row is added. Reset view appears only in immersive forms. These are implementation claims, with simulated browser proof recorded in S13-03.2.

**CONFIRMED (S13-04.2, implementation):** The image view uses the shared groups, orbit cross, zoom and panel. Its image remains unchanged. The back link has a 44 px minimum target and is hidden in embeds. Embed code remains in the panel. The image view offers screenshot and fullscreen in the groups.

**CONFIRMED (S13-05.2, implementation):** The room and wall use one black full-view overlay, and the single gallery piece opens the same shell without exhibit navigation. Previous and Next stop at the ends of gallery order. The header carries the title, sound, permitted download and close. Existing microphone and instrument slots remain available. The dialog traps focus, closes with Escape and returns focus to its opener. The owner’s two outlined embed buttons copy the iframe code and the piece page link, with a toast on success and a plain note on clipboard refusal.

**CONFIRMED (S13-05.2, implementation):** The top-right group opens a five-step hand guide. Look and Move describe the existing gestures, Orbit describes their effect in a 3D model, Zoom describes palm size while locked, and Stop safely describes release or lowering the hand. The guide has no camera control. The room alone announces hand steering ready. Browser checks are simulated at 375 and 1280 pixels and make no real-user or WCAG claim.

### S13-10 hand navigation

**CONFIRMED (S13-21.2, simulated proof)** A persistent bottom-centre pill
shows one action name while it runs, HAND STEERING READY for a still hand,
or NO HAND SEEN when input is absent. The room camera fills the view behind
the pieces while the back wall is transparent. Floor, ceiling and side walls
remain solid. Opacity starts at 100%. The five guide steps each show an inline
hand illustration. Move uses hand up for forward, down for back and sideways
for strafe. Orbit circles the focused piece in the room and turns the view
in 3D pieces. Look turns with the hand's travel. Release stops steering.
The owner's real-hand check remains in S13-20.7.


**CONFIRMED (S13-11.2)** The viewing surfaces use a single dialog selection for settings, guide, camera and download. Turn, reset and supported float actions sit over the view. Fullscreen uses one toggle with in-page expansion as a fallback. Viewing errors offer no retry button. The hand status pill remains unchanged.


**CONFIRMED (S13-12.2)** Sound and mute use switches with switch semantics.
The controls panel opens Sound, Piano, Camera and Microphone dialogs for
supported controls. Camera opacity stays with Camera. The microphone starts
off and visitor effect selection is available after the artist enables it.
The focused piece supplies the room's instrument controls. View offers
Default, Save current view and Reset view where pose controls are available.
Visitor poses are stored in the browser.

**CONFIRMED (S13-24.2, local simulated microphone proof).** A piece that
offers a microphone shows a Microphone button on the piece page, standalone
view and exhibit overlay. Piece controls retains the same dialog. Capture
starts on a press and begins muted. Unmute routes the visitor's voice through
the piece's microphone effects even while Sound is off. Mute silences the
microphone immediately. Sound remains in its chosen state. The room
atmosphere uses the same microphone path as the room and wall overlays.
Pieces without a microphone have no microphone control. No voice signal is
sent into the piece's sandbox. Real-device listening remains the owner's
S13-20.7 retest.

### S13-13 download dialog

**CONFIRMED** Eligible owners open Download to choose keyboard/piano,
hand-tracking/camera theremin, AugmentrART voices and camera overlay. Full ZIP
uses the selected options. Non-Camera ZIP removes camera and theremin. Both
actions show an approximate size for the current surface. Controls retain the
44 px floor. The ZIP contains the piece, separate media and engine parts,
and a README listing excluded selections. Local file browsing uses a browser
fallback. Serve the extracted folder over local HTTP to view edited media.

### S13-14 camera in screenshots

**CONFIRMED by simulated browser checks:** Piece and room screenshots include the visible camera feed at its placement and opacity. Room controls and notifications remain above the camera wall. Real-device behavior awaits S13-20.

**CONFIRMED (S13-15.2):** The guide keeps Look, Move, Orbit, Zoom and Stop safely in that order. The regular interactive 2D view adds Interaction ownership and Return to interact after them. Immersive views, 3D views and undecidable profiles use the five steps.


**S13-16.2 viewing surfaces.** CONFIRMED in simulated browser fixtures:
A-Frame world views offer a gyroscope toggle when the device API exists.
Permission is requested on activation. Gallery artwork opens in the shared
full-view dialog with × and Escape. Interactive canvas fixtures use the
“Open interactive view” label. Room animations pause outside 800 CSS pixels
for supported animation callbacks and CSS. ASSUMPTION: physical device
orientation still needs a device walk.

### Embed controls and metadata
CONFIRMED: regular views offer one embed pill and immersive views offer the custom and CMS pair. A page link and selectable code are available alongside them. Metadata omits empty fields. The creator can enable public Creative Prompt visibility for each piece, with the default off.

### S13-19 room atmosphere

**CONFIRMED** Collection owners can upload, replace or remove a room sound file and configure optional microphone effects from Room atmosphere. Sound starts through the visitor's Sound control. The microphone remains off until the visitor starts it. Exhibit view takes over from the room loop and returns to the previous room sound setting on exit. Group administration is not available in the current room controls.

**CONFIRMED (S13-23.2):** Turn buttons step 5 degrees and repeat every
90 ms while held. Room yaw turns around the visitor's eye through a full
circle. The image view retains its 55-degree limit and the gallery form its
45-degree limit. Room direction movement retains its 40 ms cadence.
Camera controls uses a video-camera icon. Take screenshot retains its camera
icon. Exhibit header icons are centred in their buttons.

**CONFIRMED (S13-26.2)** The home icon and menu meet the screen edges. The header appears on standalone and image views and inside the exhibit dialog. Framed and fullscreen pages omit it. The 860 px menu breakpoint and 64 px header height remain. Sound, Mute, room atmosphere, account and download choices use the same slider switch. Atmosphere and admin spacing applies at widths of at least 761 px and heights of at least 600 px.


### S13-25 gyroscope

**CONFIRMED in simulated browser checks:** Rooms show Gyroscope first in the left button group. Image and exhibit views use an icon button, and the gallery and world forms use the text button. Motion starts off and asks permission on activation where required. Hand navigation and motion control turn each other off. The displayed view stays in place on release, and Reset view returns it to its default. Phone movement controls looking only, with a level horizon and each view's existing tilt limits.

**ASSUMPTION:** Physical motion feel and the iPhone permission prompt await the owner's S13-20.7 walk.

### S13-20.F16 scene labels in screenshots

**CONFIRMED (implementation):** Room screenshots retain the artwork and the
title and artist on each facing placard. The scene and camera fill the saved
view at its displayed size. Buttons, dialogs and status pills remain on the
page. The image view saves its artwork and surroundings. Physical iPhone
camera behavior awaits the owner’s deployed retest.

### Upload confirmation (S14-01)

**CONFIRMED** The uploads screen shows pictures and models as Draft until the artist saves a title and required alt text. Ready files offer Edit details. Existing pictures and models also start as drafts. Audio needs no confirmation. The form and file actions remain available at phone and desktop widths.

### S14-04 create with media

**CONFIRMED in simulated browser checks:** Make a piece opens the shared Media picker. Artists select ready pictures and models, write each intent, reorder the list and describe the piece in one prompt. Selecting a model requests a 3D piece without another control. The create screen was checked at 375 and 1280 pixels.

### S15-05 walk fixes

**CONFIRMED (S15-05.1 build):** the create screen says “You have N of 10 runs left. Each run comes back 24 hours after you use it.” The count comes from the AI status response; 10 comes from `AI_LIMITS`.

**CONFIRMED (S15-05.1 build):** publishing showed “Making the thumbnail”, followed by the capture result. S16-01.1 supersedes the result wording below.

**CONFIRMED:** download choices show sizes estimated from compressed ZIP payloads. When an artist types a title already in use, the editor says “You already have a piece called <title>. Choose another title.” Names supplied by the app are numbered instead. Comparisons trim surrounding spaces and ignore case.

### S16-01 thumbnail completion

**CONFIRMED (S16-01.1 build):** Publishing announces “Picture thumbnail saved.” or “Title tile saved.” with the publication sentence in one status region. Unpublishing clears the thumbnail message. A failed capture uses a title tile when storage succeeds. Publication continues if thumbnail storage fails.

**S16-03.1 build record.** CONFIRMED on the build branch: signed-in site menus and the workspace link use “Media library” for `/workspace/uploads`. The menu switches to inline at 860px. The signed-out route guard is unchanged.

## Celestial theme (THEME-01): current design state

**CONFIRMED (read in the source at `0f2ca62`).** The plan is `docs/celestial-theme-plan.md`; the walk record is in `docs/ISSUES.md`.

- **Sky layer:** a painted star field, measurement rings, three nebula washes, a turning astrolabe grid, a turning disc of twinkling stars and shooting stars, all behind the content. None on `/admin`, `/embed/:slug`, `?embed` or framed pages, `/room`, `/room/image/:slug`, `/view/:slug` or the artist wall. The sky holds still on piece pages, public and workspace.
- **Store and admin:** one stored theme for the whole site, set by the owner in the "Celestial sky" section of `/admin`, with a contained preview, "Save sky" and "Reset to AH defaults". `/admin` itself keeps the default look. A save that puts text on the sky below 4.5:1 is refused by the pair's name.
- **Fields:** sky on; sky background, three nebula colours, grid colour, five star colours; star density; star rotation, galaxy rotation and nebula drift speeds (each can be still); shooting stars; text, muted, panel and accent colours; heading, body and code fonts (closed lists, self-hosted).
- **Defaults:** sky on, background `#000000`, nebula `#00b4d2` `#d22d8c` `#d7912d`, grid `#c89b3c`, stars `#a5c3ff` `#ffffff` `#ffdc82` `#ffaa5a` `#ff6e50`, 28 stars, 60 s star turn, 300 s galaxy turn, 55 s drift, shooting stars on, text `#e8ddbf`, muted `#beaa86`, panel `#1c1a17`, accent `#cea660`, Pinyon Script headings, Lora body, Courier Prime code. Muted and accent are a step lighter than the Augment Humankind values (`#bba681`, `#c49440`), which give 4.35:1 and 3.75:1 on the worst-case default sky (owner ruling, T3).
- **Guards:** reduced motion stills everything and makes no shooting-star canvas; low power (including data saving, or 4 or fewer cores or gigabytes) stills washes, grid and disc, makes no canvas and keeps half the stars twinkling; high contrast dims stars and shooting stars; a hidden tab pauses; "Pause sky", last in the site menu and kept in the browser, stills the sky for that visitor.
- **Kept separate:** the platform room look and each artist's own settings (accent, room atmosphere) are not part of the theme. A sky save or reset does not touch them, and room, wall and piece surfaces keep their own colours.
- **With the sky off,** or if the theme cannot be read, the pages look as they did before the theme.

### S17-01 photo pieces

**CONFIRMED (build):** Your workspace offers “New photo piece” with a
keyboard-accessible picker for ready images. The editor offers “Change photo”
after outstanding edits are saved. A photo fills the available area with
contain sizing and its library alt text. “Who can draw” offers “No one”,
“Only me”, “Signed-in people” and “Anyone”. The control saves the setting.
Drawing tools remain S17-02.


### S17-02.1 photo drawing

**CONFIRMED (build):** The piece page and standalone view show icon buttons
inside the photo frame for Pencil, Paint, Eraser, Line, Rectangle and Circle
when the drawing setting permits. A colour button opens the platform colour
picker and a hex field for precise choice. Save and Clear appear when
permitted. Buttons have accessible names and tool groups support arrow
navigation. With no tool selected the canvas does not intercept swipes.
The surface states that freehand drawing needs a pointer and whether
drawings are saved.

### S17-02.2 photo screenshots

**CONFIRMED (build):** Take screenshot includes the current drawing at its
displayed position. Oversized photo screenshots may have reduced resolution.
The drawing remains unsaved.

### S17-03 saved photo drawings

**CONFIRMED (build):** Where drawing tools and save permission are available,
the signed-in visitor can press “Save drawing”. The line reads “Drawings are
not saved unless you press Save”. Otherwise it reads “Drawings are not saved”.
A stale save says “Someone saved a newer drawing. Reload to see it.”
The owner can confirm “Clear drawing” even when drawing is off. Off prevents all saves. Each photo retains its own drawing when the piece changes photos. Saved strokes appear on the piece page,
 /view and embed while the same photo is in use. Controls have visible focus
and results are announced. Freehand drawing needs a pointer.

## S17-11 photo drawing session

**CONFIRMED (S17-11.1 build):** Cursor stands first in the drawing tools.
Press a session shape or freehand stroke to select it. An animated dashed
border follows its bounds as it moves. Press empty space to clear the
selection. Loaded marks are part of the flat picture and cannot be selected.
Undo and Redo stand before Save and step through session actions, including
erase and clear. Disabled buttons mark the ends of history. The border
never appears in the saved picture.

**CONFIRMED (S17-11.2 build):** Cursor, Pencil, Paint, Eraser, Line,
Rectangle, Circle, the square colour swatch and Background colour stand
in the left group. Undo, Redo, Save and Clear when a drawing stands
align right. The centered banner names the active tool and gives the save
state on its second line. The background resets to white on reload and
appears around the photo in screenshots. A server-eligible user receives
the browser leave warning while the drawing differs from the saved picture.
Users without server save can save on this device, reload that picture and
clear it. A refused local save reports the failure in the notice area.


## S17-12 stored drawing layers

Decision record from S17-12.1 (Dec 28, 2026). The full plan is in `docs/ISSUES.md`, S17-12. **CONFIRMED (S17-12.2):** Marks remain selectable after reload, moves stay within bounds, and erase masks move with their marks. Background colour and opacity are stored; the server revision takes precedence over a local copy. **CONFIRMED (S17-12.3):** The panel, background controls and transient notices are built.

- **Layers:** each mark is a layer. A layers button opens a panel over the surface (right column; bottom sheet on a phone) with select, up and down, hide and delete. A drawing from before this model is one fixed bottom row, "Earlier drawing".
- **Selection:** any stored mark, after reload too. Shift+click, or a "Select multiple" toggle in the panel. A group moves together. A moved mark stays inside the canvas.
- **Accessibility, nudging (built):** a selection moves without dragging. Arrow keys move it 1 pixel, Shift with an arrow 10; nudge buttons in the layers panel make the same moves. Each nudge is one undo step and stays within the canvas bounds rule.
- **Eraser (built):** holes belong to the mark and move with it.
- **Background:** the surround colour and opacity are stored, default white and opaque, down to none. Behind none, the frame's dark backdrop shows; the screenshot keeps the transparency.
- **Banner:** only while a tool is active, tool name only. No default tool.
- **Notices:** 4 seconds, then gone. The not-saved sentence shows once, when the first unsaved mark lands. One device-only sentence: "Saved on this device only."
- **Local copy at sign-in (built):** a stored server drawing wins; where none was ever stored, the local copy loads as unsaved work.
- **Screenshots:** photo, visible layers and stored background only; never the banner, tools, panel or selection border.

## AI reference controls

**CONFIRMED (S17-04.2).** Both prompt screens offer “Add a picture for reference” and “Remove picture”. The screen checks the picture on selection and announces errors. The server checks it again before the run. The reference is used for one request and never becomes part of the piece. Screen checks at 375 and 1280 passed with simulated sign-in. Hosted sign-in was not checked.


## AI pictures you sent

**CONFIRMED (S17-05.1 build).** The workspace links to a signed-in history of runs that carried a reference picture. Each entry shows the date, prompt, picture, result and Delete. One confirmation precedes deletion. The entry disappears and focus moves to the next Delete or the heading. Pictures and Delete controls have distinct accessible names. The screen has visible keyboard focus and wraps at phone width. The 375 and 1280 checks used simulated sign-in with the real API.

## S17-13 surface controls

**CONFIRMED (S17-13.1):** Click selects a mark or the earlier drawing. Shift, Ctrl and Cmd toggle a shape. Drag empty space to select by box, or hold a modifier to add. Drag a selected shape to move the group. Corner handles resize the group, with Shift preserving proportions. Each drawing tool remembers its own size for the session. Alt draws a circle from its centre. The colour picker changes selected marks in one undo step. The earlier drawing keeps its colours. Screenshot backgrounds retain their opacity.

## S17-13 panel controls

**CONFIRMED (S17-13.2):** Each layer and the earlier drawing have a selection checkbox and an eye control. A slashed eye means hidden. Move buttons step one drawing pixel. Shift selects a row range and Ctrl and Cmd toggle rows. A mark's colour swatch opens its own picker. New folder groups rows, and dragging a row changes its position or folder. Pressing a folder selects its contents. Deleting it returns its layers to the top level.

## S17-14 panel controls

**CONFIRMED (S17-14.2):** Layer rows offer an opacity popup with a percentage, square colour swatches where colour is editable, and a trash icon. The folder button uses an icon. Drag a row name with mouse or touch to reorder or move into or out of a folder. Arrow keys on the focused row name reorder it. The Move cluster continues to nudge the surface selection. The earlier drawing supports opacity without recolouring.

**CONFIRMED (S17-15.1):** Photo layer and folder rows offer Rename. Enter or blur commits, Escape cancels, and the earlier drawing keeps its fixed name. The square layer chip matches the surface colour button size. Piece controls use the workspace dialog surface and shared button states. Drawing shortcuts appear in the canvas title and leave inputs untouched.

## S17-16 editor schemes (planned, not built)

Plan and open questions: `docs/ISSUES.md`, S17-16. **CONFIRMED (owner rulings, Dec 29 and 30, 2026):**

- 3D pieces and 2D pieces each have their own editor scheme, for the original artist and for visitors.
- In 3D, the directional pad moves and rotates the selection in editor mode, and moves the view outside it.
- Editor controls sit in a drawer on a phone. Position, size and rotation can also be typed as numbers. Typing is a second path, never the only one.
- The artist's additions are saved with the piece. A visitor's changes stay local until the piece is forked, and the surface says so plainly.
- The artist controls, per piece, editor activation, downloads and forking.
- The download is the whole piece as the viewer made it.

**CONFIRMED (owner rulings on OQ1 to OQ8, Dec 30, 2026):**

- A scene the platform cannot reach still takes placed objects, drawn on a layer over the piece, never hidden behind the piece's own shapes.
- 2D code pieces get the surface editor: shapes, drawing, and images on the surface, on the photo editor's model.
- Signed-in visitors keep saving over a photo drawing at the server until the fork build ships; from that build, visitor changes are local plus fork.
- A visitor may insert the piece's own files, plus their own media library files when signed in. No device-only files. Primitives are always available.
- Visitor downloads get a new piece setting, off by default. The existing `download` setting is not reused for visitors.
- Visitor editing and visitor forking both default off, until the artist turns them on per piece.
- When the artist turns editing off, the viewer's existing changes stay and stand read-only, with the fork offer where forking is allowed. Nothing is hidden or deleted.
- The download is the ZIP plus the PNG. No GLB scene file in this slice.

### Artist 3D editor (S17-16.4)

**CONFIRMED:** The artist inserts sphere, cube and box three units ahead of the view. The surface and layers share selection. The named marquee selects projected bounds, and dragging an object moves the selection across the camera plane. The cross names its target and moves the view when editing is off or no selection stands. The desktop panel becomes a partial bottom drawer on phones. Axis fields provide a second path for transforms.

### 3D model and image insertion (S17-16.5)

**CONFIRMED:** The artist's 3D panel offers Insert asset, with a paged ready library and an upload flow that confirms title and alt text. Images retain their aspect ratio on a flat plane and animated images show one frame. Models and images share the primitive controls. Unsupported compression is named before insertion.


### Visitor forks (S17-16.8)

**CONFIRMED:** The artist can enable forking per piece. Signed-in viewers can fork the artist's piece or their own saved local changes, including while editing is off. A fork opens as an unpublished workspace piece. The original local changes remain in the browser. Photo visitors save locally and artists retain their server save.


### 2D surface on code pieces (S17-16.9)

Plan, grades and rulings: `docs/ISSUES.md`, S17-16.9. **CONFIRMED (owner ruling, OQ2):** 2D code pieces get the surface editor: shapes, drawing and images on the surface, on the photo editor's model. **CONFIRMED (owner rulings on SQ1 to SQ7, Dec 31, 2026):**

- SQ1: the surface is saved in its own record beside the piece, not with the 3D additions. Settles where it lives.
- SQ2: the canvas is a fixed 4:3. Settles its shape on every screen.
- SQ3: the background is a colour wash over the whole piece, off by default. Settles what Background does.
- SQ4: a saved surface drawing shows in every view, rooms, wall and thumbnails included; photo drawings stay as they are. Settles where it is seen.
- SQ5: the piece keeps running under the drawing; no Pause button in this entry. Settles how a moving piece is treated.
- SQ6: "Visitor editing" is hidden on 2D code pieces; "Who can draw" governs their surface. Settles which setting they read.
- SQ7: a deleted image's pixels stay in the saved picture until the artist saves again, and the delete warning names the piece. Settles what deletion does.

The fork sign-in fault, then the 3D thumbnail fault, are fixed before any surface build starts (`docs/ISSUES.md`, S17-16.9 build order).

**CONFIRMED (S17-16.9.1):** Saved surfaces render on the piece page, view, immersive, embed, room, wall and render route. The contained canvas takes no clicks and the piece continues running. The wash starts off.

**CONFIRMED (S17-16.9.2):** The piece page and /view share the photo drawing tools with 2D code pieces. The canvas is 4:3. The running piece remains interactive when no tool is active or the Editor is off. The wash covers the canvas at its chosen strength and starts off. Code controls and layers sit below the canvas at phone and desktop widths. Who can draw governs the surface. Visitor editing is hidden for 2D code and continues to govern 3D additions. The artist saves to the server and visitors save locally. Screenshots include the live piece, wash and ink. Images and full ZIP and fork carry remain for the next entries.

The remaining design. **ASSUMPTION** except where it repeats a ruling above:

- **Canvas:** 4:3, contained and centred over the running piece. A mark keeps its place on the canvas at every width; it does not follow what the piece draws.
- **Editor:** the photo editor's tools, selection, layers, folders, sizes, colour, shortcuts and fullscreen. It appears on the piece page and `/view`, never on read views. The Editor toggle shows it; Controls and Editor work as on photo pieces.
- **Clicks:** reach the piece whenever no tool is active and whenever the editor is off.
- **A moving piece:** keeps running under the drawing. Nothing pauses it.
- **Background:** a wash over the whole frame under the drawing, default none. At full opacity it is a plain sheet.
- **Images:** "Insert image" places a picture at the centre with its own shape, selected. It behaves as a layer: move, resize, order, fold, fade, hide, erase, copy, rename, delete. A missing picture is named in a notice.
- **Saving:** the artist's Save writes to the piece. Visitors read "Your changes are local to this browser." Where drawing no longer permits them, their copy stays, read only, with the fork offer where forking is on.
- **Seen:** the saved drawing shows over the piece on every view, rooms, wall and thumbnails included. With the editor off it stays visible.
- **Screenshot:** the piece as it is at that moment, the wash, the drawing. Never tools, panel or selection.
- **Who can draw:** the piece's "Who can draw" setting, default no one, as on photo pieces. "Visitor editing" is not shown for a 2D code piece.
- **Phone:** the canvas is narrow (about 375 by 281); the layers panel is the photo editor's bottom sheet.
