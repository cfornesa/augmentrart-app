Guidance for Claude Code in this repo.

## What this is

AugmentrART: a universe gallery for showcasing interactive, AI-assisted art. Your assets. Your world.

A small web app, hosted on Replit, served in time at augmentrart.com.
Four functions only:
1. A gallery of art pieces.
2. The gallery shown as a universe. A piece is a world or a planet in that universe.
3. A showcase flow. A user publishes their own art.
4. Simple AI creation. One plain prompt, one run, one piece out.

## Stack and shape

- TypeScript across all layers. React for the interface. One small Node server. Postgres on Replit.
- One repo, one Replit app, one deploy path. No second host. No second backend. No micro-services.
- Three layers only:
  - Interface: screens only, no business rules.
  - Core: plain TypeScript, no web-only code. It holds what a piece is, how versions work, and how publish works.
  - Data and AI: the server, the database in one data access place, and one AI call path.
- From slice 2, new work is a feature module under `src/server/features/<name>/` and `src/web/features/<name>/`, with tables in numbered migrations. Features never import each other; `tests/boundaries.test.ts` enforces layer and feature imports. Slice 1 files are not moved.
- All screens work at phone width and desktop width.
- No browser-only tricks that a web view cannot do. Desktop and mobile apps come later, on this same shape.

## The piece format

- A piece is HTML, CSS, and JS, plus metadata: title, description, artist, status, current version.
- A piece is not a large custom JSON scene document.
- Code and preview share one source. The preview is a sandboxed iframe (srcDoc) built from the piece code fields.
- Bad code in one piece must not break the app. A failed piece shows a plain error and a way back to the last good version.
- Save shape: a piece row with a current_version_id pointer, and one version row per save. Publish is a status change: draft, active, archived.
- The AI target list is exactly: background, visual-object, audio, overlay, settings, html, css, js.

## Design rules

- The design model is the original Augment Humankind app, not a Photoshop or photo editor clone.
- No layers panel as the main flow. No dense tool bars. No numeric inspector as the main edit path.
- The editor pattern is: the piece large in the centre, one plain prompt box, one plain target picker, and a small set of plain controls (title, description, save, publish, undo).
- A user prompt is plain human language. Never ask a user to write JSON or machine syntax.
- First creation is wide and imaginative. Edits are small and specific: the user names the target part and the change, and only that part changes.

## Hard rules

- No Appwrite. No Hostinger serving path. The Appwrite plan is closed.
- Minimal features and minimal gates, with maximum benefit to the user. A gate enters only if it names the real harm it stops.
- Simplicity first. Smallest solution that meets the requirement. No speculative complexity.
- Surgical changes. Touch only the files a task names. No unrelated edits.
- Never delete anything until all checks for the task have passed.
- Keys and secrets live in .env, never in code, never in a commit. The .gitignore Node template stays in place.
- Sign-in, when it comes, uses a token the server checks. It must not depend on one browser only.

## Who does what

- Claude Code: planning, design, architecture, documentation, issue creation.
- Codex: implementation, and all merges after owner sign-off.
- Extra tools (Antigravity, Mistral Vibe, OpenCode Go) work by proof, on bounded tasks, on their own branches. They never merge.
- Every prompt or task states its tool, its exact model, and its mode at the top. A planning conversation records rulings in documents. A ruling is never an implementation go.

## Working method

- Think before coding: state assumptions, ask when unsure, do not guess silently.
- Define the success test first, then prove it passes.
- Grade load-bearing claims in documents as CONFIRMED, LIKELY, or ASSUMPTION, at the claim.
- `docs/ISSUES.md` is kept in three levels: slice, issue, prompt. Every prompt that served an issue (planning, build, merge, review, deploy, continuation, proof, documentation) is a sub-entry under its issue and carries five parts in this order: Deliverables, Functionalities, Data structures and algorithms, Testing, Criteria and pass test. Merge prompts carry the same five parts in short form.
- Each issue's work updates the relevant markdown as part of its close-out: the issue's own entry in `docs/ISSUES.md` gains its status, the prompt sub-entries that served it gain their result and any framing correction the built result needs, and `docs/ARCHITECTURE.md` or `docs/DESIGN.md` are amended in the same pass when the work changes what they state. A merge is not complete until the documents match the built result.
- Hosted sign-in is proven by a deployed walk on the live site; a local `@clerk/testing` sign-in proves the test path only. An issue that touches sign-in names its deployed-walk proof.
- A build task ends with: commit, push the named branch, verify the remote tip with git ls-remote, report all three.
- Verify with the project checks: npm test and npm run check, once they exist.
