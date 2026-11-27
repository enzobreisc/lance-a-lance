# lance a lance

[![ci](https://github.com/enzobreisc/lance-a-lance/actions/workflows/ci.yml/badge.svg)](https://github.com/enzobreisc/lance-a-lance/actions/workflows/ci.yml)

**English** | [Português](README.pt-BR.md)

A chess game analyzer that runs entirely in the browser. It will import your games from
Lichess, Chess.com or PGN files and show the patterns across them: which openings cost you the
most, where your advantage slips away, and how you improve over time.

## Status

Early development. Only the project structure exists: no features, interface or live demo yet.

| Part                           | State   |
| ------------------------------ | ------- |
| Project structure and CI       | done    |
| PGN import into a common model | pending |
| Move classification criteria   | pending |
| Lichess and Chess.com sources  | pending |
| Stockfish in a Web Worker      | pending |
| Library, statistics and board  | pending |

Full scope (in Portuguese): [docs/mvp.md](docs/mvp.md).

## Planned technical decisions

- **No server.** Games will be fetched straight from the public APIs and the engine will run on
  the visitor's machine: no hosting cost, and no data leaves for a backend of ours.
- **Browser-free core.** `src/core` will not touch React or the DOM, so it can be tested in
  isolation.

## Stack

TypeScript, React, Vite and Vitest.

## Running locally

Requires Node.js 22.13 or newer.

```bash
npm install
npm run dev
```

Checks run by CI: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

## License

[GPL-3.0-or-later](LICENSE). The project is going to distribute
[Stockfish](https://stockfishchess.org/), which is licensed under GPLv3.
