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
- Plain words on every button. Visitors read "piece", "artist", "universe" and "grid".

## Rules for every screen

- Works at phone width and desktop width. CONFIRMED. "Phone" below means narrower than 700 pixels; "desktop" means 700 and wider. ASSUMPTION.
- Everything that can be clicked can be tapped (at least 44 pixels) and reached by keyboard. Nothing depends on hovering, pinching or special browser features, so a web view can do it all later. CONFIRMED as a requirement for web views; the sizes are ASSUMPTION.
- Motion is gentle, and stops when the device asks for reduced motion. ASSUMPTION.
- While loading: a short "Loading" line. If loading fails: "We could not load this. Try again." with a button. If nothing exists: "No pieces yet." ASSUMPTION.
- An address that leads nowhere shows "We could not find that." with a link home.

## Home: universe view

The universe is the home screen. CONFIRMED. It is new work: the reference app has only a card grid. CONFIRMED.

- A header with the name "AugmentrART", the line "Your assets. Your world.", and a two-way switch: **Universe** (selected) and **Grid**.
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

- Top: "Back to the universe". If the visitor came from the grid, the browser's back button returns to the grid.
- The piece, large and central.
- Title, artist name (a link to the artist page), description.
- "Open on its own": shows only the piece, filling the window. ASSUMPTION.
- No editing controls of any kind in slice 1.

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

**Owner ruling:** slice 1 shows this plain error only. The way back to the last good version arrives with the editor slice. Visitors cannot choose versions in slice 1.

A piece that loops forever may freeze the page in some browsers or web views. This is a known risk, recorded in `docs/ARCHITECTURE.md`.

## Artist page

- "Back to the universe".
- Artist name and short bio.
- "Pieces by this artist": the same cards as the grid view, each opening its piece page. ASSUMPTION that cards suit this page better than planets.
- No follower counts, contact forms or other profile features. If the bio is empty it is left out.

| Phone | Desktop |
|---|---|
| Name, bio, then cards one per row. | Name and bio across the top in a readable column; cards two to four per row below. |

## Not in slice 1

Sign-in, publishing your own art, AI creation, editing, likes, comments and search. CONFIRMED for sign-in, AI and upload; the others are simply not planned here.

When editing arrives later it will be the piece large in the centre, one plain prompt box and one plain target picker. CONFIRMED. It is not designed here.

---

# AugmentrART design, slice 2 (identity and accounts)

Grades as above. Sources: the owner's slice 2 planning brief of Dec 6, 2026 (CONFIRMED where stated) and `docs/ARCHITECTURE.md`, "Slice 2 amendments".

Slice 2 serves four people. It is built for the last three to get a name, and for the first to notice nothing.

| Profile | What slice 2 gives them |
|---|---|
| **Curious Visitor** | Nothing changes. The universe, grid, piece page and artist page work with no account. The only addition is one small "Sign in" link. |
| **Tinkerer** | Can sign up in a minute, return, and see that the app knows them. There is nothing to build yet; the account is the first step toward trying things in slice 3. |
| **Aspiring Creator** | Signs up and gets an artist page of their own, with their name and a short bio, at an address they can share. |
| **Independent Interactive Artist** | Owns a stable address (`/artist/<slug>`), chooses its slug, name and bio, and manages sign-in details in one familiar place. |

## Sign-in placement

- One small text link in the top corner of every screen: **Sign in** when signed out; **Account** and the person's avatar menu when signed in. It sits over the corner of the header, so the universe, the planets, the Universe/Grid switch and every layout in slice 1 stay as they are. ASSUMPTION; the owner can overrule. If overruled, there is no link and `/sign-in` is reached by address only.
- The link is plain text at least 44 pixels tall to tap, reachable by keyboard, and does not move when the page scrolls. ASSUMPTION.
- If sign-in is not configured on the server (no keys), the link is not shown and nothing else changes. ASSUMPTION.
- Addresses (ASSUMPTION): `/sign-in`, `/sign-up`, `/account`, `/account/security`.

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
- Changing the address changes the artist page link; a note under the field says so, because the old link will stop working. ASSUMPTION.

| Phone | Desktop |
|---|---|
| One column. Fields full width, Save below the fields. "Sign-in and security" is a link under Save. | One column no wider than about 600 pixels, centred, with "Sign-in and security" as a link beside the page title. |

Rules that apply as everywhere: 44-pixel touch targets, keyboard reachable, no hover-only controls, no JSON or machine syntax asked of anyone. CONFIRMED [rules].

## What the account panel does not do in slice 2

No publishing, no workspace, no pieces list, no editing or creating pieces, no uploads, no AI, no avatar upload, no followers, notifications, comments or reactions. Those arrive in slices 3 to 6. CONFIRMED [rulings]. The account panel shows the artist's name, address and bio only. Whether Clerk's profile component lets a person delete their account is a Clerk dashboard setting; slice 2 builds nothing for it. ASSUMPTION.
