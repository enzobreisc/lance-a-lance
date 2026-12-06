# Plano: 0.3 Lote

Escopo em [roadmap.md](../docs/roadmap.md#03--lote) e [produto.md](../docs/produto.md#análise-em-lote-03).
Telas do canvas: `design/telas-0.2/LoteEscolher*.dc.html` e `LoteProgresso*.dc.html`.

## O que entrou

- **Fila persistente** (loja `fila`, banco v2, migração em `src/dados/migracoes.ts`): estados
  `pendente`, `analisando`, `feita` e `erro`, com tentativas (2) e ordem. Ao abrir o app, `analisando`
  volta a `pendente` e o lote segue sozinho (`src/App.tsx`).
- **Controlador** `src/dados/lote.ts`: pool de 1 a 4 workers (`hardwareConcurrency - 1`), profundidade
  10, pausar, continuar e cancelar. Cancelar encerra os workers e mantém o que já terminou.
- **Telas**: botão "Analisar partidas" (Biblioteca) e cartão da Início com escolha de 20, 50 ou todas
  e a estimativa antes de começar; faixa de progresso; pílula no cabeçalho; "Na fila" e "Analisando"
  na tabela.
- **Selo "análise rápida"** na Análise, com "Refazer com profundidade total" (sobrescreve a análise).
- **Estimativa**: segundos por partida medidos e guardados no navegador; antes da primeira medida,
  10 s por worker.

## Decisões e desvios

1. **Prioridade da partida aberta**: a Análise tem o seu próprio motor (profundidade 14), então a
   partida aberta não espera o lote. Se ela estiver na fila, o lote a pula quando a análise já existe.
2. **Multi-thread (`coi-serviceworker`) não foi medido.** Segue como decisão em aberto no roadmap.
3. A pausa não sobrevive a fechar a aba: ao reabrir, o lote retoma sozinho.
4. O selo "rápida" aparece na Análise, não na coluna da tabela do canvas.
5. Cartão de próximo passo: com mais de uma partida sem análise vira "Analisar N partidas".

## Verificação

Typecheck, lint, testes e build. No navegador, com o Stockfish de verdade: 60 partidas semeadas, lote
de 50 iniciado pela Início, progresso na Biblioteca e na pílula, análises salvas e abertas em Leitura.
