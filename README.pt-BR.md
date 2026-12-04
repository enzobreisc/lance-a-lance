<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/banner-escuro.png" />
    <img src=".github/readme/banner-claro.png" alt="lance a lance" width="640" />
  </picture>
</p>

<p align="center">
  <strong>Onde as suas partidas escapam.</strong><br />
  Importe as partidas do Lichess, do Chess.com ou de um arquivo PGN e veja o resultado de cada<br />
  abertura, o gráfico de vantagem e os lances que mudaram o jogo. A engine roda no seu navegador.
</p>

<p align="center">
  <a href="https://enzobreisc.github.io/lance-a-lance/"><strong>Abrir o site</strong></a>
  &nbsp;·&nbsp;
  <a href="README.md">English</a>
  &nbsp;·&nbsp;
  <a href="https://github.com/enzobreisc/lance-a-lance/actions/workflows/ci.yml"><img src="https://github.com/enzobreisc/lance-a-lance/actions/workflows/ci.yml/badge.svg" alt="ci" align="center" /></a>
</p>

<p align="center">
  <img src=".github/readme/demo.gif" alt="Importação das partidas de Paul Morphy por arquivo PGN, a biblioteca, as aberturas e a engine analisando a Partida da Ópera" width="860" />
</p>

## O que faz

- **Importa as suas partidas.** Digite o usuário do Lichess ou do Chess.com, ou envie um arquivo
  PGN. Por padrão, busca os últimos 12 meses, com barra de progresso e a opção de ir mais longe.
- **Identifica a abertura pela posição**, com a base
  [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings), para que as três
  fontes usem os mesmos nomes.
- **Mostra o resultado de cada abertura** por cor e por variante: vitórias, empates, derrotas e
  pontos.
- **Analisa a partida quando você a abre.** O Stockfish roda num Web Worker na sua máquina e
  classifica cada lance. Você vê o gráfico de vantagem, as linhas da engine e a precisão de cada
  lado.
- **Guarda tudo no navegador.** Partidas e análises ficam no IndexedDB. Não há cadastro nem
  servidor nosso: as partidas vão direto das APIs públicas para o seu navegador.

A interface está em português e inglês.

## Telas

<table>
  <tr>
    <td colspan="2"><img src=".github/readme/analise.png" alt="Análise da Partida da Ópera em 16. Db8+, com a linha da engine, a lista de lances e o gráfico de vantagem" /></td>
  </tr>
  <tr>
    <td><img src=".github/readme/aberturas.png" alt="Aberturas jogadas de brancas, com o resultado de cada uma e a abertura selecionada no tabuleiro" /></td>
    <td><img src=".github/readme/biblioteca.png" alt="Biblioteca de partidas com filtros de cor, resultado, ritmo, abertura e período" /></td>
  </tr>
</table>

<p align="center">
  <img src=".github/readme/analise-celular.png" alt="Análise no celular" width="260" />
  &nbsp;&nbsp;
  <img src=".github/readme/aberturas-celular.png" alt="Aberturas no celular" width="260" />
</p>

<sub>As telas usam as partidas de Paul Morphy (1848–1866, domínio público), importadas de um
arquivo PGN.</sub>

## Como os lances são classificados

A avaliação vira chance de vitória, e o lance é classificado por quanto dessa chance ele joga
fora, não por centipeões. Perder 3 peões numa posição que continua ganha não é erro. As fórmulas
são as do Lichess.

| Marca | Significado | Regra                                                                           |
| ----- | ----------- | ------------------------------------------------------------------------------- |
| `!`   | Lance forte | O melhor lance da engine, quando a segunda melhor linha perde 10 pontos ou mais |
| `?!`  | Imprecisão  | Perde 5 pontos de chance de vitória ou mais                                     |
| `?`   | Erro        | Perde 10 pontos ou mais                                                         |
| `??`  | Erro grave  | Perde 15 pontos ou mais                                                         |

O lance forte também exige uma posição ainda indefinida e uma avaliação que se mantém depois do
lance.

A engine é o Stockfish 19 lite, com uma thread, profundidade 14 e duas linhas. Uma partida comum
leva de 15 a 20 segundos.

## Rodar localmente

Requer Node.js 22.13 ou mais novo.

```bash
npm install
npm run dev
```

O CI roda `npm run lint`, `npm run typecheck`, `npm test` e `npm run build`, e publica a `main` no
GitHub Pages.

**Stack:** TypeScript, React, Vite e Vitest; [chess.js](https://github.com/jhlywa/chess.js) para
as regras e [chessground](https://github.com/lichess-org/chessground) para o tabuleiro. O
`src/core` não tem React nem DOM, então é testado isoladamente.

## Licença e créditos

[GPL-3.0-or-later](LICENSE).

- [Stockfish](https://stockfishchess.org/) (GPLv3), distribuído em `public/engine/`.
- [chessground](https://github.com/lichess-org/chessground) (GPLv3) e as peças cburnett (GPLv2+).
- [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) (CC0).
- Fontes: Newsreader, Geist e Geist Mono (SIL Open Font License).
