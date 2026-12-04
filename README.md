<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/banner-escuro.png" />
    <img src=".github/readme/banner-claro.png" alt="lance a lance" width="640" />
  </picture>
</p>

<p align="center">
  <strong>Where your chess games slip away.</strong><br />
  Import your games from Lichess, Chess.com or a PGN file and see how each opening scores,<br />
  the advantage graph and the moves that turned the game. The engine runs in your browser.
</p>

<p align="center">
  <a href="https://enzobreisc.github.io/lance-a-lance/"><strong>Open the site</strong></a>
  &nbsp;·&nbsp;
  <a href="README.pt-BR.md">Português</a>
  &nbsp;·&nbsp;
  <a href="https://github.com/enzobreisc/lance-a-lance/actions/workflows/ci.yml"><img src="https://github.com/enzobreisc/lance-a-lance/actions/workflows/ci.yml/badge.svg" alt="ci" align="center" /></a>
</p>

<p align="center">
  <img src=".github/readme/demo.gif" alt="Importing Paul Morphy's games from a PGN file, browsing the library and openings, then the engine analysing the Opera Game" width="860" />
</p>

## What it does

- **Imports your games.** Type a Lichess or Chess.com username, or drop a PGN file. By default it
  fetches the last 12 months, with a progress bar and the option to go further back.
- **Names every opening by its position**, using the
  [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) base, so games from
  the three sources share the same names.
- **Scores each opening** by color and by variation: wins, draws, losses and points.
- **Analyses a game when you open it.** Stockfish runs in a Web Worker on your machine and rates
  every move. You get the advantage graph, the engine's lines and each side's accuracy.
- **Keeps everything in the browser.** Games and analyses are cached in IndexedDB. There is no
  account and no server of ours: games go straight from the public APIs to your browser.

The interface is in Portuguese and English.

## Screens

<table>
  <tr>
    <td colspan="2"><img src=".github/readme/analise.png" alt="Analysis of the Opera Game at 16. Qb8+, with the engine line, move list and advantage graph" /></td>
  </tr>
  <tr>
    <td><img src=".github/readme/aberturas.png" alt="Openings played with white, with the score of each one and the selected opening on the board" /></td>
    <td><img src=".github/readme/biblioteca.png" alt="Game library with filters by color, result, time control, opening and period" /></td>
  </tr>
</table>

<p align="center">
  <img src=".github/readme/analise-celular.png" alt="Analysis on a phone" width="260" />
  &nbsp;&nbsp;
  <img src=".github/readme/aberturas-celular.png" alt="Openings on a phone" width="260" />
</p>

<sub>The screenshots use Paul Morphy's games (1848–1866, public domain), imported from a PGN
file.</sub>

## How moves are rated

The evaluation becomes a winning chance, and a move is rated by how much of that chance it
throws away, not by centipawns. Losing 3 pawns in a position that is still won is not a mistake.
The formulas are the ones Lichess uses.

| Mark | Meaning     | Rule                                                                      |
| ---- | ----------- | ------------------------------------------------------------------------- |
| `!`  | Strong move | The engine's best move, when the second-best line drops 10 points or more |
| `?!` | Inaccuracy  | Drops 5 points of winning chance or more                                  |
| `?`  | Mistake     | Drops 10 points or more                                                   |
| `??` | Blunder     | Drops 15 points or more                                                   |

A strong move also needs an undecided position and an evaluation that holds after the move.

The engine is Stockfish 19 lite, single-threaded, at depth 14 with two lines. A typical game takes
15 to 20 seconds.

## Running locally

Requires Node.js 22.13 or newer.

```bash
npm install
npm run dev
```

CI runs `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`, and publishes
`main` to GitHub Pages.

**Stack:** TypeScript, React, Vite and Vitest; [chess.js](https://github.com/jhlywa/chess.js)
for the rules and [chessground](https://github.com/lichess-org/chessground) for the board.
`src/core` has no React or DOM code, so it is tested on its own.

## License and credits

[GPL-3.0-or-later](LICENSE).

- [Stockfish](https://stockfishchess.org/) (GPLv3), shipped in `public/engine/`.
- [chessground](https://github.com/lichess-org/chessground) (GPLv3) and the cburnett pieces (GPLv2+).
- [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) (CC0).
- Fonts: Newsreader, Geist and Geist Mono (SIL Open Font License).
