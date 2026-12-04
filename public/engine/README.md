# Engine

`stockfish-19-lite-single.js` and `.wasm` come unchanged from the npm package `stockfish@19.0.1`
(https://github.com/nmrugg/stockfish.js, `bin/`), GPL-3.0 (`Copying.txt`). This is the lite,
single-threaded build: it runs without the COOP/COEP headers that GitHub Pages cannot set.

To update, run `npm pack stockfish@<version>` and copy the two `bin/*-lite-single.*` files and
`Copying.txt` here.
