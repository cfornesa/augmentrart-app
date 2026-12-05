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
