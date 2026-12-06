# Produto

Especificação das funcionalidades e das regras de experiência. A ordem das entregas e as regras de
versão estão em [roadmap.md](roadmap.md).

## Princípio: completo, mas simples

Completo não pode virar pesado. Estas regras valem para toda tela nova:

1. **Uma ação principal por tela.** O resto fica atrás de "ver mais".
2. **Quatro áreas no menu, no máximo.** Hoje: Início, Partidas, Perfil. Depois: Treinar (2.0) e
   Jogar (3.0). O menu **cresce com as versões**, nunca nasce cheio.
3. **A Início responde "o que eu faço agora?"** com **um** cartão de próximo passo.
4. **Nada exige configuração.** Os padrões são bons e as opções ficam escondidas.
5. **O vazio convida.** Estado vazio mostra o que a tela vai virar e o botão que leva até lá.
6. **Dados nunca somem.** Qualquer atualização preserva o que o usuário tem (ver a promessa da
   1.0 no roadmap).

### Cartão de próximo passo

A Início escolhe o primeiro caso que se aplicar, nesta ordem:

| Situação                                   | Cartão                                   | Versão |
| ------------------------------------------ | ---------------------------------------- | ------ |
| Nenhuma partida importada                  | "Importe suas partidas"                  | 0.2    |
| Há partidas sem análise                    | "12 partidas esperam análise → Analisar" | 0.3    |
| Há análise e o Perfil ainda não foi aberto | "Veja onde você perde pontos"            | 0.4    |
| Há cartões ou puzzles vencidos             | "5 lances para revisar hoje"             | 2.0    |
| Nada pendente                              | "Jogue uma partida" (a partir da 3.0)    | 3.0    |

---

## Estética e marca

**O que existe:** verde de tabuleiro, logo "casa a1", PT e EN, tema com o canvas como referência
(ver `design/`).

**O que muda na 0.2**

- **Tom de voz.** Caloroso, curto, em segunda pessoa. "Vamos rever essa?" em vez de "Análise
  concluída". As frases ficam nos arquivos de tradução, nos dois idiomas.
- **Metáfora de caminho.** "Lance a lance" pede progresso em passos. A Início mostra uma trilha
  curta (importar, analisar, entender, treinar) e não um painel de números.
- **Movimento com propósito.** Peça deslizando, barra de avaliação respirando, gráfico que se
  desenha. Duração curta e `prefers-reduced-motion` desliga tudo que não for essencial.
- **Densidade respirável.** A Análise ganha dois modos:
  - **Leitura**: tabuleiro, lance atual, uma frase explicando e os controles. Para entender.
  - **Detalhe**: o que existe hoje (motor, lista de lances, gráfico, classificação). Para estudar.
- **Estados vazios e de erro** revisados: cada um explica o que aconteceu e diz o que fazer.
- **Tokens.** Se uma cor ou espaçamento novo for necessário, entra primeiro em
  `src/styles/tokens.css`, nunca como valor solto.

**Como medir:** o canvas aprovado é a referência. A revisão compara o código com ele nos dois
tamanhos (1440 e 390 de largura), como na fase 3.

---

## Análise em lote (0.3)

| Item         | Regra                                                                       |
| ------------ | --------------------------------------------------------------------------- |
| Escopo       | 20, 50 ou todas as mais recentes sem análise                                |
| Profundidade | 10 no lote, 14 aberta (a partida em lote leva o selo "análise rápida")      |
| Linhas       | 2, como hoje, para manter a regra do "lance forte"                          |
| Workers      | 2 a 4 (`hardwareConcurrency - 1`, no mínimo 1)                              |
| Persistência | Fila no IndexedDB, estados `pendente`, `analisando`, `feita`, `erro`        |
| Retomada     | Ao abrir o app, tudo que estava `analisando` volta para `pendente`          |
| Prioridade   | A partida aberta pelo usuário passa na frente e usa a profundidade completa |
| Cancelamento | Para os workers e mantém o que já terminou                                  |
| Tempo        | Sempre exibir a estimativa **antes** de começar                             |

---

## Perfil (0.4)

### Blocos, de cima para baixo

1. **Resumo em uma frase**, por template. Ex.: "Você abre bem e perde vantagem nos finais." A
   frase só aparece com no mínimo 20 partidas analisadas.
2. **Precisão por fase**: abertura, meio-jogo e final, cada uma comparada à sua média geral.
3. **Padrões de erro**: os três que mais custam pontos, com contagem e botão "Treinar isso".
4. **Evolução**: rating ao longo do tempo (por controle de tempo) e calendário de jogos.
5. **Aberturas**: a tela atual, e a árvore na 1.2.

### Fases

| Fase      | Regra                                                                      |
| --------- | -------------------------------------------------------------------------- |
| Abertura  | Até o último lance reconhecido pela base de aberturas, no máximo 20 lances |
| Final     | Quando o material não-peão total (ambos os lados) é de 13 pontos ou menos  |
| Meio-jogo | O que sobra                                                                |

### Padrões de erro

Aplicados só aos lances marcados `?` e `??`. Um lance recebe **no máximo um** padrão, o primeiro da
lista que bater. Se nenhum bater, é **"outro"**.

| Ordem | Padrão                | Como detectar                                                                        |
| ----- | --------------------- | ------------------------------------------------------------------------------------ |
| 1     | Mate sofrido          | A melhor resposta do adversário leva a xeque-mate em até 3 lances                    |
| 2     | Peça sem defesa       | Após o lance, uma peça sua fica atacada, sem defensor, e a melhor resposta a captura |
| 3     | Garfo ou ataque duplo | A melhor resposta ataca duas ou mais peças suas de valor maior que o atacante        |
| 4     | Tática perdida        | Seu lance anterior-ótimo ganharia material de imediato e você não o jogou            |
| 5     | Final desperdiçado    | Posição na fase de final e a avaliação cai de "ganha" para "empate" ou pior          |
| 6     | Tempo                 | Tempo restante abaixo de 10% do tempo inicial (só quando a fonte traz os relógios)   |
| 7     | Outro                 | Nenhum dos anteriores                                                                |

Regras de qualidade: cada detector tem testes com posições reais (um caso certo e um quase-caso
que **não** deve bater). O Perfil mostra quantos lances foram classificados, para o usuário julgar
a confiança.

### Evolução e calendário

- Rating por controle de tempo, lido dos cabeçalhos das partidas. Partidas sem rating são
  ignoradas no gráfico.
- Calendário de jogos estilo "contribuições", com a intensidade pelo número de partidas.
- Comparação entre períodos: "últimos 3 meses contra os 3 anteriores" para precisão e resultado.

---

## Repertório (1.2)

- **Árvore** por cor, construída das posições das partidas do usuário (trie por posição, não por
  sequência de lances, para juntar transposições).
- Cada nó mostra: lance, vezes jogado, pontuação (vitória 1, empate 0,5), última vez.
- **Saída da teoria**: o primeiro lance do usuário, em cada linha, que não está entre os da base
  de aberturas ou que o Explorer mostra como raro. Aparece como um selo no nó.
- **Botão fixo "Treinar esta linha"** (ativo a partir da 2.0).
- Visualização: lista expansível por padrão. O sunburst só entra se o teste no canvas mostrar que
  é mais legível.

---

## Treinar (2.0)

### Cartões e repetição espaçada

- Um **cartão** é uma posição e o lance esperado. Origem: linha do repertório ou erro de partida.
- Algoritmo **SM-2**, com três notas: errei, acertei com dúvida, acertei.
- Esquema (IndexedDB): `cartoes { id, origem, fen, solucao, facilidade, intervalo, proximaRevisao,
acertosSeguidos }` e `sessoes { data, cartoes, acertos }`.
- Sessão curta: **5 cartões** por padrão, "mais 5" opcional.
- **Sequência diária**: conta dias com ao menos uma sessão. É discreta, sem punição em tela.

### Puzzles dos seus erros

- Geração: cada lance `?` ou `??` com análise guardada vira um puzzle. A posição é a de **antes**
  do lance; a pergunta é "qual era o melhor lance?".
- **Aceita** qualquer lance até 5 pontos de vitória abaixo da melhor linha.
- **Filtros**: por padrão de erro (vindo do Perfil), por abertura e por fase.
- **Evitar repetição**: no máximo um puzzle por partida por sessão e nada de posições quase
  iguais.
- Depois de resolver: a partida original (adversário, data, número do lance) com link para a
  análise.

---

## Finais (2.1)

- **Lições** em `src/core/finais/licoes.json`: `{ id, titulo, texto, fen, objetivo }`, com
  objetivo "vencer" ou "empatar".
- **Tablebase**: o lance do usuário é validado consultando a posição resultante. Se o resultado
  teórico piorou (de vitória para empate, ou de empate para derrota), o lance é desfeito e o app
  mostra o que mantinha o resultado.
- **Oponente perfeito**: responde com o lance de menor distância para o mate (vencer) ou o que
  segura o empate.
- **Cache** de consultas no IndexedDB. Plano B offline para posições com poucas peças: Stockfish
  em profundidade alta.
- **Progresso**: não feita, feita, dominada (três acertos seguidos em dias diferentes).

---

## Jogar (3.0)

### Escolha da partida

Três passos, sem formulário:

1. **Nível**: um controle com nomes (Iniciante, Casual, Clube, Forte, Mestre) mapeados em
   `UCI_Elo` de 1320 a 2850, com `UCI_LimitStrength`. Padrão: o rating médio do Perfil.
2. **Tempo**: 3+2, 5+3, 10+0, 15+10 e "sem relógio".
3. **Cor**: branca, preta ou aleatória.

### A partida

- Tabuleiro (`Board.tsx`), relógio, lista de lances e os botões desistir, oferecer empate e
  voltar lance (este último marca a partida como "com takeback").
- **Fim de partida**: xeque-mate, afogamento, repetição tripla, regra dos 50 lances, material
  insuficiente, tempo esgotado, desistência e empate combinado.
- **Pensamento do motor** de 0,5 a 3 s, para não parecer instantâneo.
- **Promoção** com seletor de peça. Pré-movimento a partir da 3.1.
- **Som** desligável e **vibração** no celular.

### Salvando e analisando

- Ao terminar, a partida vai para a biblioteca com `fonte: "lance-a-lance"`, o nível do oponente
  no cabeçalho e o PGN completo (inclusive os relógios).
- Abre direto na análise, com o convite "ver onde decidiu".
- Partidas com dica ou takeback levam um selo e **ficam fora** das estatísticas de rating do
  Perfil.

---

## Modelo de dados

| Versão do banco | Versão do app | Muda                                                        |
| --------------- | ------------- | ----------------------------------------------------------- |
| 1               | 0.1           | `partidas`, `analises`                                      |
| 2               | 0.3           | `fila` (estado da análise em lote), `analises.profundidade` |
| 3               | 0.4           | `padroes` (erros classificados por lance), `fases`          |
| 4               | 1.0           | `meta` (versão do app, data do último backup)               |
| 5               | 2.0           | `cartoes`, `sessoes`                                        |
| 6               | 2.1           | `licoes` (progresso), `tablebase` (cache)                   |
| 7               | 3.0           | `partidas.fonte` ganha `"lance-a-lance"`, `partidas.ajuda`  |

Cada linha tem uma migração escrita e um teste que parte do banco anterior. As tabelas derivadas
(`padroes`, `fases`) **podem ser recalculadas** a partir de `partidas` e `analises`, então perder
essa informação nunca perde dados do usuário.

## Fora do produto

Contas, sincronização, servidor próprio, chat, multijogador, comentários gerados por LLM sem chave
do usuário e banco de puzzles genérico.
