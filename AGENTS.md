# AGENTS.md

Working rules for every agent in this repo. Project background is in `CLAUDE.md`; the plan is in `docs/ARCHITECTURE.md`, `docs/DESIGN.md` and `docs/ISSUES.md`.

## Every prompt and task

- States its tool, its exact model and its mode at the top.
- Names the files it may create or change. Touch no others.
- Defines its success test first, then proves it passes.
- Uses one service per issue.
- A planning conversation records rulings in documents. A ruling is not a go to implement.

## Who does what

| Tool | Work | Merges |
|---|---|---|
| Claude Code | planning, design, architecture, documentation, issue creation | no |
| Codex | implementation | yes, only after owner sign-off |
| Antigravity | bounded proofs on its own branch | never |
| Mistral Vibe | bounded tasks by proof, on its own branch | never |
| OpenCode Go | bounded tasks by proof, on its own branch; a review run is read and report, with no edits | never |

## Product constraints

- One repo, one Replit app, one deploy path, one Postgres database. No second host, no second backend, no micro-services.
- No Appwrite. No Hostinger serving path.
- TypeScript everywhere. React interface. One small Node server.
- Three layers: interface (screens only), core (plain TypeScript, no web-only code), data and AI (server, one data access place, one AI call path).
- From slice 2, new work is a feature module: `src/server/features/<name>/` and `src/web/features/<name>/`, its tables in numbered migrations, its SQL in `src/server/db/`, its rules in `src/core/`. Features never import each other. `tests/boundaries.test.ts` enforces layer and feature imports. Slice 1 files are not moved.
- A piece is HTML, CSS and JavaScript plus metadata, not a large custom JSON scene document. It runs in a sandboxed frame.
- All screens work at phone and desktop width. No browser-only tricks a web view cannot do.
- The editor, when it comes, is the piece large, one plain prompt box and one plain target picker. No layers panel as the main flow, no dense tool bars, no numeric inspector as the main edit path.
- A user writes plain language, never JSON or machine syntax.
- The AI target list is exactly: background, visual-object, audio, overlay, settings, html, css, js.
- Sign-in, when it comes, uses a token the server checks and does not depend on one browser.

## How to work

- Think before coding. State assumptions, ask when unsure, do not guess silently.
- Simplicity first. The smallest solution that meets the requirement. No speculative complexity.
- Surgical changes. No unrelated edits.
- A new gate is added only if it names the real harm it stops.
- In documents, grade load-bearing claims CONFIRMED, LIKELY or ASSUMPTION, at the claim.
- `docs/ISSUES.md` has three levels: slice, issue, prompt. Each prompt that served an issue (planning, build, merge, review, deploy, continuation, proof, documentation) is one sub-entry under its issue, with five parts in this order: Deliverables, Functionalities, Data structures and algorithms, Testing, Criteria and pass test. Merge prompts carry the same five parts in short form.
- Each issue's work updates the relevant markdown at close-out: the issue's entry in `docs/ISSUES.md` gains its status, its prompt sub-entries gain their result and any framing correction, and `docs/ARCHITECTURE.md` or `docs/DESIGN.md` are amended in the same pass when the work changes what they state. A merge is not complete until the documents match the built result.
- Hosted sign-in is proven by a deployed walk on the live site. A local `@clerk/testing` sign-in proves the test path only. An issue that touches sign-in names its deployed-walk proof.

## Safety

- Delete nothing until all checks for the task have passed.
- Keys and secrets live in `.env` or the host's secret store, never in code or a commit. Keep the Node `.gitignore`.
- Database tests run only against a disposable database. One fresh database per test run, named uniquely for that run. A database an earlier run used is never reused, and a failed run spends its database too. Tests never run against the production database, and no command uses the production DATABASE_URL.

## Finishing a build task

1. Run `npm test` and `npm run check`. Both must pass. A running dev server is not proof; the test suite and the type check are the proof path.
2. Commit.
3. Push the named branch.
4. Verify the remote tip with `git ls-remote`.
5. Report the commit, the push and the remote tip.
