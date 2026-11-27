# MVP

Escopo fechado antes de começar. Nada da versão 2 entra antes de o MVP estar publicado.

## Funcionalidades

- [ ] Importar partidas
  - [ ] Arquivo PGN
  - [ ] Usuário do Lichess (API pública, exportação em PGN)
  - [ ] Usuário do Chess.com (API pública de arquivos mensais)
- [ ] Biblioteca de partidas com filtros por cor, resultado, abertura, controle de tempo e período
- [ ] Estatísticas de abertura: vitória, empate e derrota por abertura e por variante
- [ ] Análise por engine no navegador
  - [ ] Avaliação por lance (Stockfish em Web Worker, com fila e cancelamento)
  - [ ] Gráfico de vantagem
  - [ ] Critério de classificação (erro grave, erro, imprecisão, lance forte)
- [ ] Tabuleiro interativo para rever a partida lance a lance

## Critério de pronto

Um usuário digita o nome no Lichess e, em poucos minutos, vê suas aberturas, seu gráfico de
evolução e a análise de uma partida, tudo no ar, sem cadastro. README com GIF, link do site e
testes passando no CI.

O gráfico de evolução aparece aqui, mas a evolução do rating está listada na versão 2. Falta
decidir se uma versão simples dele entra no MVP.

## Versão 2 (fechada por enquanto)

- Padrões de erro recorrentes (peças sem defesa, finais perdidos)
- Evolução do rating, calendário de jogos e comparação entre períodos
- Resumo do ano exportável como imagem
- Modo offline: tudo em IndexedDB, sem conta
