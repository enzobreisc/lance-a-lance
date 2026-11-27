# Notas de desenvolvimento

Bugs difíceis e decisões, anotados na hora. Viram o estudo de caso.

## 2026-11-26: decisões iniciais

- **React + Vite**: o produto é um app interativo, não um site de conteúdo.
- **GPL-3.0**: o site vai distribuir o Stockfish, que é GPLv3.
- **`chess.js` para regras e PGN** (ainda não instalado): o problema central é a análise, não reescrever a geração de
  lances.
- **Engine**: o GitHub Pages não permite configurar os cabeçalhos COOP/COEP, necessários para
  `SharedArrayBuffer`. O plano é a build `lite-single` do pacote `stockfish` (cerca de 1,7 MB).
  Paralelismo, se vier, será com vários workers.
- **CORS**: as APIs públicas do Lichess e do Chess.com responderam com
  `Access-Control-Allow-Origin: *`, então não é preciso um proxy.
