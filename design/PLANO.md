# Plano: codificação das telas

The screens are drawn in the canvas "lance a lance: identidade e telas"
(https://claude.ai/artifact/6bASbKNQVBStHsyaSd4WMJ), version 1796351904-5aea. They are copied into
`design/telas/`:

- `design/telas/*.dc.html` are the raw files.
- `design/telas/legivel/*.dc.html` are the same files formatted for reading. **Read these.**
- `design/telas/canvas.json` holds each artboard's size and page (desktop 1440 wide, mobile 390 wide).

## Scope of this phase

- Code the drawn screens, desktop and mobile, as one responsive React component per screen.
- Fill them with fixture data identical to the mockups: the same names, numbers, moves and dates.
- Include navigation between screens and the PT/EN toggle working.
- Leave real import (Lichess/Chess.com/PGN), Stockfish and IndexedDB for the next phase. Each screen
  receives its data through typed props, or a typed fixture, so the real data plugs in later.
- Do not invent screens or states that are not in the canvas.

## Fidelity rules (apply to every agent)

1. Translate the mockup 1:1. Keep every px, font size, weight, letter-spacing, line-height, color
   token, border, radius and block order. Do not "improve" or simplify anything.
2. `{{tema}}` is always `claro`, and `{{boardDark}}` is always `#4F7F63` (CSS var `--sq`).
3. Use no hex values outside `src/styles/tokens.css`. Use `var(--token)`, the same way the mockup
   does. If the mockup uses a literal rgba/hex inline, copy it exactly as written (that is the source).
4. Fonts: `'Newsreader', Georgia, serif` for titles, `'Geist', system-ui, sans-serif` for the UI, and
   `'Geist Mono', ui-monospace, monospace` for numbers and moves. The fonts load through the Google
   Fonts `<link>` in `index.html`.
5. Every `<img src="/_blob/...">` in the mockups is a cburnett chess piece. Never copy a `/_blob/`
   URL. Every board becomes `<Board>` from `src/ui/Board.tsx`.
6. Styling: use one CSS Module per component (`X.module.css`), with class names in camelCase. Move
   the inline styles of the mockup into classes. Avoid inline `style` except for dynamic values
   (widths from data, positions).
7. Responsive: use a single breakpoint, `@media (max-width: 720px)`, which shows the mobile mockup
   (`*Celular.dc.html`, 390 wide). Where the mobile structure differs, render both variants and toggle
   them with CSS. Do not use JS media queries.
8. Text: no string literal in JSX. Every text goes into the screen's i18n namespace in PT
   (exactly as in the mockup) and EN (a natural translation). `aria-label`s count too.
9. Motion: hover and active states as in the helmet CSS. Respect `prefers-reduced-motion`.
10. Do not touch `docs/`, `design/`, `.github/`, or `package.json`. Do not install anything. Do not
    commit. Edit only the files you own (see below).
11. Before finishing, run `npm run typecheck && npm run lint && npm test` and fix what breaks.
    Report the files you created and any deviation from the mockup that you could not avoid.

## Architecture

```
src/
  main.tsx               imports styles, renders <App/>
  App.tsx                shell + routing (owned by the orchestrator after phase 1)
  styles/tokens.css      the .lal variable block verbatim + resets + focus-visible
  styles/base.css        body, .lal root, fonts on body
  i18n/index.tsx         LocaleProvider, useLocale(), useT(ns)
  i18n/<ns>.ts           export default { pt: {...}, en: {...} } satisfies Messages
  app/router.ts          useRoute() + navigate(), hash based (#/biblioteca)
  ui/                    shared components (phase 1)
  screens/<Screen>/      Screen.tsx, Screen.module.css, fixtures.ts, parts
  fixtures/              shared fixture data, if more than one screen needs it
```

Routes (hash, because GitHub Pages under /lance-a-lance/ has no SPA fallback):

| Route                    | Screen                                             |
| ------------------------ | -------------------------------------------------- |
| `#/`                     | Início (and the "usuário não encontrado" state)    |
| `#/importando`           | Importando                                         |
| `#/biblioteca`           | Biblioteca (and the empty "filtro sem resultado")  |
| `#/aberturas`            | Aberturas                                          |
| `#/partida/:id`          | Análise (Analisando state while the engine runs)   |

How each fixture reaches its states:

- Início: submitting the username `naoexiste` shows the error state. Any other name goes to
  `#/importando`.
- Biblioteca: the filters really filter the fixture games, so a combination with no match shows the
  empty state from `BibliotecaVazia`.
- Análise: opening a game shows the Analisando state, with the progress advancing over about 6 s,
  and then switches to the finished Análise.

## Phases and file ownership

### Phase 1: foundation (one agent)

Owns: `index.html`, `src/main.tsx`, `src/App.tsx`, `src/styles/*`, `src/i18n/index.tsx`,
`src/i18n/common.ts`, `src/app/*`, `src/ui/*`, `tests/*`.

- Survey all `legivel` files. Extract every element that repeats across screens into `src/ui/`:
  Logo "casa a1", Header (the newer version with the user and the PT/EN switch, which every screen
  uses, Análise included), buttons, Board, and any chip, tab or segmented control that repeats.
- `src/ui/README.md` documents each component's props, and which mockup element it reproduces.
- Board: use chessground `viewOnly` with `chessground.base.css` and `chessground.cburnett.css`.
  Color the squares with `--sq-light`/`--sq`, highlight the last move with `--hl`, and follow the
  coordinates of the mockup. Call `destroy()` on unmount.
  - Props: `fen`, `orientation`, `lastMove?`, `coordinates?`, `className?`.
  - It also needs a way to animate a sequence for Importando: change `fen` and `lastMove`, and
    chessground animates.
- App shell with hash routing and placeholder screens, so phase 2 just fills them in.
- Fix `tests/app.test.tsx`.

### Phase 2: screens (agents in parallel)

| Agent      | Mockups                                                       | Owns                     |
| ---------- | ------------------------------------------------------------- | ------------------------ |
| Início     | Inicio, InicioCelular, InicioErro, InicioErroCelular          | `src/screens/Inicio/`, `src/i18n/inicio.ts`       |
| Importando | Importando, ImportandoCelular                                 | `src/screens/Importando/`, `src/i18n/importando.ts` |
| Biblioteca | Biblioteca, BibliotecaCelular, BibliotecaVazia, BibliotecaVaziaCelular | `src/screens/Biblioteca/`, `src/i18n/biblioteca.ts` |
| Aberturas  | Aberturas, AberturasCelular                                   | `src/screens/Aberturas/`, `src/i18n/aberturas.ts`   |
| Análise    | Analise, Celular, Analisando, AnalisandoCelular               | `src/screens/Analise/`, `src/i18n/analise.ts`       |

Importando is animated in the mockup: a 16 s CSS loop. Port the keyframes and timings, and drive
the Board with the same 11 plies (e4 c5 Cf3 d6 d4 cxd4 Cxd4 Cf6 Cc3 a6 Be3, seen from Black). Keep
the reduced-motion behavior, which shows the final state.

### Review

After each phase, a read-only Opus reviewer compares the code with the `.dc.html` files and lists
the deviations. The same Haiku agent fixes them.

### Phase 3 (later): real data

This phase wires in the Lichess, Chess.com and PGN import, the openings base, Stockfish in a worker,
and IndexedDB, as described in `docs/mvp.md`.

## Estado em 2026-12-04

Phases 1 and 2 are done. Typecheck, lint, 31 tests and build pass. Nothing is committed.

Visual check done on 2026-12-04: Playwright (installed only in the session scratchpad, not in the
project) took screenshots of every route at 1440 and 390, next to the rendered mockups. An Opus reviewer
found 12 deviations, Haiku agents fixed them, and the second review approved. Still known:

- Boards can be up to 7px narrower than their column (chessground floors its size to a multiple of 8;
  the board box snaps with `round(down, 100%, 8px)`).
- Analisando may show "— → —" for the current ply while the fake progress has not reached it.

Waiting for the user's decision:

- Committing (without `docs/mvp.md` and `docs/notas.md`), and whether `design/` is versioned.
- Approving each deviation from the canvas:
  1. Análise uses the new header.
  2. No hover except on table rows.
  3. Início: the PGN tab shows a file input, and the error shows the typed name.
  4. Biblioteca: an invented mobile filter panel. The library is generated (248 games, 5 of them marked
     analysed). The mobile list shows every game and scrolls.
  5. Aberturas: the Brancas data is invented, and both buttons go to an unfiltered Biblioteca.
  6. Analisando uses the Morphy game.
  7. Importando: "Ampliar para 24 meses" does nothing.
  8. "Parar" keeps a local 32px button.
  9. Pieces animate with chessground's easing, not the canvas cubic-bezier.
