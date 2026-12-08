# MVP

Escopo fechado antes de começar. Nada da versão 2 entra antes de o MVP estar publicado.

## Funcionalidades

- [x] Importar partidas
  - [x] Arquivo PGN
  - [x] Usuário do Lichess (API pública, exportação em PGN)
  - [x] Usuário do Chess.com (API pública de arquivos mensais)
  - [x] Por padrão, os últimos 12 meses, com barra de progresso e opção de ampliar o período
- [x] Identificação de abertura pela posição, com a base `lichess-org/chess-openings` (CC0), para
      que as três fontes usem os mesmos nomes
- [x] Biblioteca de partidas com filtros por cor, resultado, abertura, controle de tempo e período
- [x] Estatísticas de abertura: vitória, empate e derrota por abertura e por variante
- [x] Análise por engine no navegador
  - [x] Avaliação por lance (Stockfish em Web Worker, com fila e cancelamento)
  - [x] Gráfico de vantagem
  - [x] Critério de classificação (erro grave, erro, imprecisão, lance forte)
- [x] Tabuleiro interativo para rever a partida lance a lance
- [x] Cache das partidas importadas e das análises feitas, no IndexedDB
- [x] Interface em português e inglês

## Decisões de escopo

- **Análise sob demanda.** A engine analisa uma partida quando a pessoa a abre. Não há análise
  em lote da biblioteca no MVP. As estatísticas de abertura não dependem da engine.
- **Classificação pela chance de vitória.** A avaliação vira probabilidade de vitória e o lance é
  classificado pela queda nessa probabilidade, não por centipawns. Assim, perder 300 cp numa
  posição já ganha não conta como erro.
- **Lance forte com regra estreita.** É o único lance que mantém a avaliação quando as
  alternativas perdem muito. Não é o mesmo que "melhor lance da engine".
- **Controle de tempo.** As partidas das duas fontes caem nas mesmas categorias, calculadas pela
  duração estimada (base + 40 × incremento): bullet, blitz, rápida e clássica. Partidas diárias
  do Chess.com e por correspondência do Lichess formam uma categoria própria.
- **Cache simples.** O IndexedDB guarda o que já foi importado e analisado, para que recarregar a
  página não apague nada. Não há sincronização nem gestão de dados: isso é o modo offline da
  versão 2.
- **Tabuleiro com `chessground`** (GPL-3.0, do Lichess), com as peças cburnett.
- **Responsivo básico.** Funciona e é usável no celular, mas o layout é pensado primeiro para o
  desktop.
- **Português e inglês.** Os textos ficam em arquivos de tradução desde o início.
- **Hospedagem no GitHub Pages.**

## Critério de pronto

Um usuário digita o nome no Lichess e, em poucos minutos, vê suas aberturas, o gráfico de
vantagem e a análise de uma partida, tudo no ar, sem cadastro. README com GIF, link do site e
testes passando no CI.

## Versão 2 (fechada por enquanto)

- Padrões de erro recorrentes (peças sem defesa, finais perdidos)
- Evolução do rating, calendário de jogos e comparação entre períodos
- Resumo do ano exportável como imagem
- Modo offline completo, sem conta
- Análise em lote da biblioteca
