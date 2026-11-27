# lance a lance

[![ci](https://github.com/enzobreisc/lance-a-lance/actions/workflows/ci.yml/badge.svg)](https://github.com/enzobreisc/lance-a-lance/actions/workflows/ci.yml)

[English](README.md) | **Português**

Um analisador de partidas de xadrez que roda inteiro no navegador. Vai importar as suas
partidas do Lichess, do Chess.com ou de arquivos PGN e mostrar os padrões entre elas: em que
abertura você mais erra, onde a vantagem escapa e como você evolui com o tempo.

## Situação

Começo do desenvolvimento. Só existe a estrutura do projeto: ainda não há funcionalidades,
interface nem demo no ar.

| Parte                                  | Estado   |
| -------------------------------------- | -------- |
| Estrutura do projeto e CI              | pronta   |
| Importação de PGN para um modelo único | pendente |
| Critério de classificação de lances    | pendente |
| Fontes Lichess e Chess.com             | pendente |
| Stockfish em Web Worker                | pendente |
| Biblioteca, estatísticas e tabuleiro   | pendente |

Escopo completo: [docs/mvp.md](docs/mvp.md).

## Decisões técnicas planejadas

- **Sem servidor.** As partidas virão direto das APIs públicas e a engine vai rodar na máquina
  de quem visita: sem custo de hospedagem, e nenhum dado vai para um backend nosso.
- **Núcleo sem navegador.** `src/core` não vai conhecer React nem DOM, para ser testado isolado.

## Stack

TypeScript, React, Vite e Vitest.

## Rodando localmente

Precisa de Node.js 22.13 ou mais novo.

```bash
npm install
npm run dev
```

Verificações que o CI roda: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

## Licença

[GPL-3.0-or-later](LICENSE). O projeto vai distribuir o
[Stockfish](https://stockfishchess.org/), licenciado sob GPLv3.
