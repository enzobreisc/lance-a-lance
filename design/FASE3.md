# Fase 3: dados reais

The screens exist (phase 2) and run on fixtures. Phase 3 replaces the fixtures with real data:
import from Lichess, Chess.com and PGN, opening identification, IndexedDB cache, and Stockfish in the
browser. Scope comes from `docs/mvp.md` (read it; do not edit it).

## Shared rules (every agent)

1. The data contract is `src/core/types.ts`. **Do not edit it.** If it needs a change, say so in your
   report.
2. Edit only the files you own (tables below). Other agents work at the same time.
3. Do not install anything, do not touch `package.json`, `package-lock.json`, `docs/`, `.github/` or
   `design/`. Do not commit.
4. Tests: vitest, files `tests/<your-prefix>-*.test.ts`. **No real network in tests**: pass a fake
   `fetch` and use recorded responses saved under `tests/fixtures/<your-prefix>/`. `fake-indexeddb`
   is installed (`import 'fake-indexeddb/auto'`).
5. Code and comments follow the existing style: TypeScript strict, no `any`, Portuguese names for
   domain things (`partida`, `lances`, `abertura`), short JSDoc on exported functions.
6. Network code takes `{ signal?: AbortSignal; fetch?: typeof fetch }` so it can be cancelled and
   tested. Never send personal data in headers. Requests run one at a time (sequential), never in
   parallel against the same API.
7. Finish with `npx prettier --write <your files> && npm run typecheck && npx eslint <your files> &&
   npm test`. Fix only errors in your files.
8. Report (under 250 words): files created, public functions, decisions you made, anything left open.

## Decisions already taken (do not reopen)

- Only standard chess. Drop variants (Chess960, etc.), games from a custom position (PGN tag `FEN` or
  `SetUp "1"`), and unfinished or aborted games.
- Time control category by estimated duration `base + 40 × increment` (seconds): `< 180` bullet,
  `< 480` blitz, `< 1500` rápida, otherwise clássica. Daily or correspondence games are `diaria`.
  `tempo` text: `'5+3'` (minutes+seconds; base under a minute as `'½+0'` or `'0.25+0'`, use
  `base/60` trimmed), daily `'1d'`, `'3d'`.
- Opening names stay in English, as they come from `lichess-org/chess-openings` (CC0). They are data,
  not i18n.
- Classification, verified against the Lichess source (lila `modules/tree/src/main/Advice.scala`,
  scalachess `eval.scala`, lila `modules/analyse/src/main/AccuracyPercent.scala`):
  - `winningChances(cp) = 2 / (1 + exp(-0.00368208 × cp)) − 1`, with cp clamped to ±1000. Range
    [−1, 1].
  - `winPercent(cp) = 50 + 50 × winningChances(cp)`. Range 0–100. Mate counts as ±1000 cp.
  - The mover's loss `Δ = winningChances(before) − winningChances(after)`, from the mover's point of
    view: Δ ≥ 0.3 is `grave`, ≥ 0.2 `erro`, ≥ 0.1 `imp`.
  - `forte`, the narrow rule in mvp.md: the played move is the engine's best (multipv 1) **and** the
    second-best line loses Δ ≥ 0.2 for the mover compared with the best. Never `forte` with one legal
    move, or when the position before was already decided (the mover's winPercent ≥ 97 or ≤ 3).
  - Move accuracy (lila): if after ≥ before then 100, else
    `103.1668100711649 × exp(−0.04354415386753951 × (before − after)) − 3.166924740191411 + 1`,
    clamped to [0, 100] (winPercents of the mover).
  - Game accuracy per color (lila `gameAccuracy`): window size `clamp(floor((n−1)/10), 2, 8)` over the
    list of winPercents (starting position included). Pad the start with `windowSize − 2` copies of
    the first window, then the sliding windows. Each window's weight is its standard deviation
    clamped to [0.5, 12]. The result is `(weightedMean + harmonicMean) / 2` over that color's move
    accuracies.
  - `perdaMedia`: the mean centipawn loss of the mover, cp clamped ±1000, floor 0.
- Without an imported library, `#/biblioteca` and `#/aberturas` redirect to `#/`. There is no "empty
  library" screen in the canvas, so none gets invented. `#/partida/exemplo` keeps the fixture game.
- Engine: `public/engine/stockfish-19-lite-single.js` (+ `.wasm`, same name, same folder; the script
  finds it alone). Worker URL: `` `${import.meta.env.BASE_URL}engine/stockfish-19-lite-single.js` ``.
  Analysis on demand, when a game is opened.

## Wave 1: core (no UI), four agents in parallel

### A. Sources: `src/core/sources/`, tests prefix `core-sources`

```ts
// src/core/sources/erros.ts
export class ErroFonte extends Error {
  constructor(readonly tipo: 'usuario-inexistente' | 'rede' | 'limite' | 'desconhecido', message?: string)
}
// src/core/sources/ritmo.ts
export function classificarRitmo(baseSegundos: number, incrementoSegundos: number): Ritmo
export function textoTempo(baseSegundos: number, incrementoSegundos: number): string
// src/core/sources/lichess.ts   (GET https://lichess.org/api/games/user/{user}, Accept: application/x-ndjson,
//   since/until in ms, perfType=ultraBullet,bullet,blitz,rapid,classical,correspondence, finished=true,
//   moves=true, clocks=false, evals=false, opening=false; 404 → usuario-inexistente, 429 → limite)
export async function buscarMesLichess(usuario: string, mes: string /* 'aaaa-mm' */, opcoes?: OpcoesRede): Promise<Partida[]>
// src/core/sources/chesscom.ts  (GET https://api.chess.com/pub/player/{user}/games/archives, then each month
//   https://api.chess.com/pub/player/{user}/games/{aaaa}/{mm}; keep rules === 'chess'; 404 → usuario-inexistente)
export async function listarMesesChesscom(usuario: string, opcoes?: OpcoesRede): Promise<string[]>
export async function buscarMesChesscom(usuario: string, mes: string, opcoes?: OpcoesRede): Promise<Partida[]>
// src/core/sources/pgn.ts  (split a multi-game file, parse with chess.js, skip FEN/SetUp games;
//   usuario omitted → the name that appears in most games; id = 'pgn:' + stable hash of the game text)
export function lerPgn(texto: string, usuario?: string): { partidas: Partida[]; usuario: string; ignoradas: number }
// src/core/sources/rede.ts
export interface OpcoesRede { signal?: AbortSignal; fetch?: typeof fetch }
```

Partidas leave the sources with `abertura` undefined (wave 1 B fills it in). Usernames compare
case-insensitively. `resultado` and `cor` are from the user's point of view.

### B. Openings: `scripts/gerar-aberturas.mjs`, `src/core/aberturas/`, tests prefix `core-aberturas`

- `scripts/gerar-aberturas.mjs` downloads `a.tsv`…`e.tsv` from
  `https://raw.githubusercontent.com/lichess-org/chess-openings/master/`, replays each line with chess.js
  and writes `src/core/aberturas/base.json`: `{ [epd: string]: [eco: string, nome: string] }`, where the
  EPD is the first four FEN fields. Run it once and commit the output. Note the source and license (CC0)
  in a comment at the top of the script.
- `src/core/aberturas/identificar.ts`:

```ts
export type BaseAberturas = Record<string, [string, string]>
export function carregarBase(): Promise<BaseAberturas>   // dynamic import('./base.json'), cached
export function identificar(base: BaseAberturas, lances: string[]): AberturaIdentificada | undefined
// walk the moves, keep the DEEPEST position found in the base (stop after 40 plies);
// split nome at the first ': ' into familia / variante
export function epd(fen: string): string
```

### C. Database and import: `src/core/db/`, `src/core/importacao/`, tests prefix `core-db`

```ts
// src/core/db/banco.ts — IndexedDB 'lance-a-lance', version 1, stores:
//   partidas (keyPath 'id', index 'inicio'), analises (keyPath ['partidaId','motor']), meta (key string)
export async function salvarPartidas(partidas: Partida[]): Promise<void>
export async function listarPartidas(): Promise<Partida[]>     // most recent first
export async function lerPartida(id: string): Promise<Partida | undefined>
export async function salvarAnalise(analise: AnalisePartida): Promise<void>
export async function lerAnalise(partidaId: string, motor: string): Promise<AnalisePartida | undefined>
export async function listarAnalises(): Promise<AnalisePartida[]>
export async function lerPerfil(): Promise<Perfil | undefined>
export async function salvarPerfil(perfil: Perfil): Promise<void>
export async function apagarBiblioteca(): Promise<void>         // a new user replaces the old library
// src/core/db/biblioteca.ts — React store over the DB (useSyncExternalStore):
export function useBiblioteca(): { estado: 'carregando' | 'pronta'; perfil?: Perfil; partidas: Partida[]; analises: Map<string, AnalisePartida> }
export function recarregarBiblioteca(): Promise<void>
// src/core/importacao/importar.ts — orchestrates one import, emits progress, saves month by month:
export function iniciarImportacao(fonte: 'lichess' | 'chesscom', usuario: string, meses?: number /* 12 */): void
export function cancelarImportacao(): void
export function useImportacao(): ProgressoImportacao | undefined
export async function importarPgn(texto: string): Promise<{ total: number; ignoradas: number; usuario: string }>
```

`importar.ts` calls the wave A functions and `carregarBase` + `identificar` from B, imported from
their paths above. In tests, mock those modules with `vi.mock`. Months are processed newest first,
one request at a time. The first request's `usuario-inexistente` ends the import with that error. A
new user (other name or source) calls `apagarBiblioteca()` first; the same user merges by id.

### D. Engine: `src/core/engine/`, tests prefix `core-engine`

```ts
// src/core/engine/uci.ts — pure parsing
export interface InfoUci { profundidade: number; multipv: number; cp?: number; mate?: number; pv: string[] /* uci */ }
export function lerInfo(linha: string): InfoUci | undefined
// src/core/engine/classificacao.ts — pure, the formulas in "Decisions"
export function winningChances(cp: number): number
export function winPercent(cp: number): number
export function cpDeLinha(linha: { cp?: number; mate?: number }): number   // mate → ±1000
export function classificar(...)  // you design the signature; covers grave/erro/imp/forte
export function precisaoLance(antes: number, depois: number): number
export function precisaoPartida(winPercents: number[], cor: Cor): number
// src/core/engine/motor.ts — wraps the Worker; one engine, one job at a time, cancellable
export class Motor {
  static criar(url?: string): Motor
  avaliar(fen: string, opcoes: { profundidade: number; multipv: number; signal?: AbortSignal }): Promise<LinhaMotor[]>
  encerrar(): void
}
// src/core/engine/analisar.ts — analyses a whole game, position by position
export async function analisarPartida(partida: Partida, motor: Pick<Motor, 'avaliar'>,
  opcoes: { profundidade?: number /* 14 */; signal?: AbortSignal; aoProgredir?: (feitos: number, total: number, parcial: LanceAnalisado[]) => void }): Promise<AnalisePartida>
```

Scores from UCI are from the side to move; convert to White's point of view. PV in UCI becomes SAN
with chess.js. Test `analisarPartida` with a fake `avaliar`. The real worker is checked in the
browser by the orchestrator, not in vitest.

## Wave 2: screens

Wave 1 moved: browser-dependent code lives in `src/dados/` (IndexedDB `banco.ts`, the React store
`biblioteca.ts`, the import `importar.ts`, the Stockfish worker `motor.ts`, and `sessao.ts`). The pure
core stays in `src/core/` (eslint forbids React, window and indexedDB there).

### Shared rules for wave 2

1. Visual fidelity rules from `design/PLANO.md` and `design/BRIEF-TELAS.md` still apply: do not
   change the look. Same markup, same CSS. Real data goes into the same slots the fixtures filled.
2. Each screen gets an adapter `src/screens/<Tela>/dados.ts`: pure functions from core types
   (`Partida`, `AnalisePartida`, `Perfil`, `ProgressoImportacao`) to the props/types the screen already
   uses. Unit-test the adapter in `tests/<ns>-dados.test.ts` with hand-made `Partida` objects.
3. Keep the fixtures: the existing screen tests render with them, and `#/partida/exemplo` keeps
   showing the Morphy game. Split each screen into a view that takes data as props (some already are,
   e.g. `BibliotecaView`) and a container that reads `src/dados/`. Existing tests should keep passing;
   update them only if the export they use moves.
4. Header user: `useUsuarioCabecalho()` from `src/dados/sessao.ts` instead of `usuarioAtual`.
   Biblioteca and Aberturas call `useExigirBiblioteca()` (redirects to `#/` without a library) and
   render nothing while `estado === 'carregando'`.
5. New text goes into the screen's i18n namespace, PT and EN. Opening names from the base are English
   data: show them as they come.
6. You own `src/screens/<Tela>/**`, `src/i18n/<ns>.ts`, `tests/<ns>*.test.ts`, plus the files named
   in your section. Do not edit `src/core/**`, other `src/dados/**`, `src/ui/**` or `src/App.tsx`;
   describe needed changes in your report.

### W2-1. Início + Importando (one agent)

- Início: Lichess/Chess.com submit → `iniciarImportacao(fonte, usuario)` then `navigate('/importando')`.
  The "usuário não encontrado" state now comes from `useImportacao()`: when it ends with
  `erro === 'usuario-inexistente'`, Importando sends the user back to `#/`, and Início shows the error
  state for `progresso.usuario` (remove the `USUARIOS_INEXISTENTES` fake). Other errors (`rede`,
  `limite`, `desconhecido`): show the same error block with a different message (new i18n strings:
  network, rate limit), keeping the same layout. Editing the input or switching tab clears the error.
- PGN tab: reading the chosen file (`File.text()`) and `importarPgn(texto)` on submit, then
  `navigate('/biblioteca')`. If 0 games were imported, show the error block with a PGN message.
- The input starts empty when there is no profile, or with the saved `perfil.usuario`/`perfil.fonte`.
  The example board and numbers on Início stay as they are (they illustrate the product).
- Importando: driven by `useImportacao()`. Without a running/finished import → `navigate('/')`.
  Month list from `progresso.meses` (month labels from 'aaaa-mm'; PT abbreviations as the fixture,
  EN in the EN namespace), counts, total, recent games from `progresso.recentes` (day, month, color,
  opponent, opening `familia`, result). Progress bar = months done / total.
  The board replays the opening of `progresso.ultima` (its first `abertura.profundidade` plies, at
  least 6 and at most 12), from the user's side, looping as today; when `ultima` changes, the next
  loop uses the new game. Caption: eco + opening name + "até o lance N".
  When `concluida` without error → `navigate('/biblioteca')`. "Cancelar" → `cancelarImportacao()` then
  `navigate('/')`. "Ver biblioteca" stays. "Ampliar para 24 meses" → `iniciarImportacao(fonte, usuario, 24)`.
  Keep `prefers-reduced-motion` behaviour.

### W2-2. Biblioteca

- `useExigirBiblioteca()`; `partidas` → `PartidaBiblioteca[]` in `dados.ts`: `data` from `inicio`
  (ISO day, '' when absent), `adversario`/`rating` = the other player, `placar`, `ritmo`, `tempo`,
  `lances` = full moves (ceil(plies/2)), `abertura`: `{ eco, nome: abertura.nome, curto: familia (+ ', ' +
  first part of variante before ',' when present), apelido: familia }` or a neutral "—" entry when
  unidentified; `analise` from `biblioteca.analises` (no analysis → `nao`; zero erros+graves of the
  user's color → `sem-erros`; else `com-erros` with the user's counts).
- Filters, counts, opening select (all ECOs present, sorted by frequency) and periods computed from the
  real data. Periods: "Últimos 12 meses" (default), "Últimos 3 meses", "Últimos 30 dias", "Tudo".
  Make the filter code take the period list and the "now" date as parameters.
- Row click → `#/partida/<id>` (encodeURIComponent of the id).

### W2-3. Aberturas

- `useExigirBiblioteca()`; aggregate in `dados.ts` by color → familia → variante, with W/D/L from the
  user's point of view. Openings sorted by games, variants by games, at most 8 variants (rest summed
  into "Outras"/"Others" from i18n). Use `eco` of the most common ECO in the family.
- `lances` (moves to the family's base position): the moves of the shortest identified game prefix
  whose `abertura.nome === familia`; if none, the common prefix of the family's games up to the
  shallowest `profundidade`. Variant `lance`: the move right after that base in the variant's most
  common line. `genero`: real names are English, so use a neutral PT phrasing for both (new i18n key,
  e.g. "Posição de {nome}") instead of the 'f'/'m' forms; keep the 'f'/'m' keys for the fixture.
- The two buttons go to `#/biblioteca` as today.
- If one color has no games, its tab still works and shows the empty-variants case: pick the simplest
  layout already in the screen (do not invent a new block); report what you did.

### W2-4. Análise (also owns `src/dados/analise.ts`)

- `src/dados/analise.ts`: `useAnalise(partidaId)`: loads `lerPartida(id)` and `lerAnalise(id, MOTOR_NOME)`;
  if there is no analysis, runs `analisarPartida` with one shared `Motor` (create lazily, keep it alive
  between games, `encerrar` never needed), publishing partial progress (`feitos/total`, partial lances),
  saves with `salvarAnalise`, then `recarregarBiblioteca()`. Cancel when the id changes or the screen
  unmounts (AbortController). States: `carregando` | `nao-encontrada` | `analisando` (with partial) |
  `pronta` | `erro`. "Parar" aborts and keeps the partial analysis visible (not saved).
- `id === 'exemplo'` keeps today's fixture behaviour exactly.
- Adapter: `Partida` + `AnalisePartida` (partial or full) → `PartidaDados` (the fixture type):
  brancas/pretas names, `pretasCurto` (first word), eco/abertura (`abertura.nome`, or '—'), local/evento
  (from `evento`/`local` or the source name), ano from `inicio`, resultado = placar, avaliacaoInicial,
  `lanceInicial` = 0, lances with `san`, `avaliacao`, `classe`. Comments: real games have no i18n
  comments; for a classified move show a generated sentence via i18n, e.g. "Melhor era {melhor}." /
  "Best was {melhor}." Motor panel: `linhas` of the current position (the position before the next
  move; at the last position, the lines stored for it — add nothing to the contract; if unavailable,
  show the last available lines) formatted with move numbers in the existing format. Resumo from
  `ResumoLado`. Disclaimer text: for real games use a new i18n string that does not claim the numbers
  are illustrative (e.g. "Análise do Stockfish 19 lite, profundidade {n}, feita no seu navegador.").
- Header "Análise" link: keep `#/partida/exemplo` default.
- Not found (`nao-encontrada`): navigate to `#/biblioteca`.

## Estado em 2026-12-04 (noite)

Done and committed locally (not pushed): waves 1 and 2, the Opus review of wave 1 with its fixes, and
an end-to-end browser test (PGN import → Biblioteca → Aberturas → Análise with the real engine).

Measured: Stockfish 19 lite single-thread, depth 14, multipv 2, analyses Morphy's Opera game
(33 plies) in about 6 s in Chromium. A typical game should take 15–20 s, so `coi-serviceworker` is not
needed for now.

Decisions taken while the user was away (review them):
- Browser code lives in `src/dados/`; `src/core/` stays free of React, window and IndexedDB.
- A move the engine already listed in the lines of the previous position keeps that line's evaluation
  (fixes horizon effects at depth 14, e.g. 15. Bxd7+ in the Opera game was classified 'grave').
- Biblioteca shows every time control by default (the mockup's example state hid bullet).
- The Aberturas sentence names the most-played and the worst-scoring opening separately when they
  differ; the example data keeps the canvas sentence.
- Removed from Início the fake "Você quis dizer" suggestion; Importando's count-up animation is gone
  (it would freeze at 0 on real data).
- Opening names stay in English, as they come from the Lichess base.

Not verified:
- Live import from Lichess and Chess.com in a real browser. Both APIs reject headless browsers by user
  agent, so only the unit tests (recorded responses) cover them. Check by hand: `npm run dev`, import a
  real account on each source.
- Publication (enable `DEPLOY_PAGES`, README with GIF and link) was left for the user.

How the browser checks were run (scripts live outside the repo, in the session scratchpad, and may be
gone): Playwright installed in a scratch folder (not a project dependency), `npx vite --port 5199`, then
a script that picks the PGN tab, uploads a test PGN (Morphy's Opera game plus three short games), and
screenshots Biblioteca, Aberturas and Análise at 1440 and 390. The same against `vite preview` checks the
production build under `/lance-a-lance/`.

Next: the user checks a real Lichess and Chess.com import by hand; then publication (DEPLOY_PAGES,
push, README with GIF and link), which needs the user's go-ahead.
