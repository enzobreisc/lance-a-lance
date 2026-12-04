# Brief for the screen agents (phase 2)

You build ONE screen of the React app "lance a lance" (an in-browser chess analyzer: React 19,
Vite, TypeScript strict). The repo is at /Users/enzobreisc/Developer/lance-a-lance.

## Read first, in this order

1. `design/PLANO.md`. Its fidelity rules 1–11 are mandatory.
2. `src/ui/README.md`. These are the shared components; **use them and do not re-create them**:
   Header, Logo, Button, Segmented, ResultBar, ResultMark, PieceSwatch, BottomNav and Board.
3. `src/i18n/index.tsx` and `src/i18n/common.ts`, to see how `useT` and the namespaces work.
4. Your placeholder at `src/screens/<Screen>/<Screen>.tsx`. **Keep its export name and props**;
   `src/App.tsx` imports it.
5. Your mockups, in `design/telas/legivel/`, read completely: the desktop one, the `*Celular` one,
   and the state variants.

## How to translate a mockup

- Go top to bottom through the mockup body (`<div class="lal" ...>`), skipping the header (use
  `<Header>`). Reproduce each element in order, using the same tag semantics (`<main>`, `<h1>`,
  `<table>`, `<nav>`, `<button>`, `role`, `aria-*`).
- Turn the inline styles into classes in `<Screen>.module.css` with **identical values**. Copy them;
  do not round or "clean up".
- The desktop mockup is 1440 wide, the mobile one 390 wide. Write the desktop CSS first, then
  `@media (max-width: 720px)` with the mobile values. Where the mobile structure differs (different
  blocks, order or content), render both subtrees and hide one with CSS (`.desk` / `.mob` classes).
- Every board (`<img src="/_blob/...">` pieces placed on squares) becomes
  `<Board fen=... orientation=... label=... />`. Derive the FEN from the piece `alt` texts
  ("Peão branco em e4" means a white pawn on e4). For a position after a known move list, compute it
  with `chess.js`, which is installed: `new Chess(); chess.move('e4')...; chess.fen()`. Set the board
  size through its container width, and `--board-coord` / `--board-radius` as the README says.
- Fixture data: put the exact names, numbers, dates and moves of the mockup in
  `src/screens/<Screen>/fixtures.ts`, typed with interfaces that describe what the real data will
  look like later. The component receives data from there. Do not hardcode data in JSX.
- Text: every visible string and aria-label goes in `src/i18n/<ns>.ts` with `pt` (exactly as the
  mockup) and `en` (a natural English translation).
- Navigation: use `navigate()` from `src/app/router.ts`, or `href="#/..."`.
- If the mockup has an SVG, copy it, keeping its attributes and using `var(--token)` colors.

## Rules

- Edit ONLY your own files: `src/screens/<Screen>/**` and `src/i18n/<ns>.ts`. If you think a
  shared component needs a change, do not make it: describe it in your report. Work around it
  locally with a className, if possible.
- No new hex colors. If the mockup uses a literal color inline, look for the token in
  `src/styles/tokens.css` first. If there is none, copy the literal into your module CSS and
  report it.
- No hover or transition beyond what the mockup's `<helmet>` CSS has.
- No installs, no commits, no edits to `docs/`, `design/`, `package.json` or `src/ui/`.
- Other agents are editing other screens at the same time. When you run the checks, **only fix
  errors in your own files**, and ignore errors that come from other screens' folders.
- Format only your files: `npx prettier --write src/screens/<Screen> src/i18n/<ns>.ts`.
- Finish with `npm run typecheck`, `npx eslint src/screens/<Screen> src/i18n/<ns>.ts` and
  `npm test`. Add one test, `tests/<ns>.test.tsx`, that renders the screen with
  `renderToStaticMarkup` (wrapped in `LocaleProvider`) and checks 2–3 key texts.

## Report (under 250 words)

List:
- the files you created
- how each mockup state is reached
- every deviation from the mockup you could not avoid
- every change you think a shared component needs
