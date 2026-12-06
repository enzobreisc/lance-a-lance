# Roadmap

Do MVP publicado até o app completo. Este documento define **a ordem das entregas**, **o que cada
versão contém** e **quando o número da versão muda**. A especificação de cada funcionalidade está
em [produto.md](produto.md).

Ele substitui a seção "Versão 2" de [mvp.md](mvp.md), que era uma lista de intenções sem ordem.

## Direção

O MVP analisa o passado: importa, classifica e mostra. O próximo ciclo fecha o laço:

> **jogar, entender, treinar**

Cada pilar alimenta o seguinte. A análise em lote gera os dados do Perfil, os erros do Perfil viram
exercícios em Treinar, e as partidas jogadas em Jogar voltam para a biblioteca e a análise.

Restrições que não mudam: **sem servidor e sem conta**, GitHub Pages, motor no navegador, dados no
IndexedDB, interface em português e inglês. Qualquer recurso que as quebre fica fora ou é
opcional.

## Regras de versão

O projeto segue [SemVer](https://semver.org/lang/pt-BR/), adaptado a um app e não a uma biblioteca.

| Muda              | Quando                                                                                      | Exemplo                     |
| ----------------- | ------------------------------------------------------------------------------------------- | --------------------------- |
| **Major** (X.0)   | Entra um **pilar novo no menu** e o modelo de dados cresce (migração do IndexedDB).         | 1.0 → 2.0 com a aba Treinar |
| **Minor** (x.Y)   | Uma funcionalidade nova dentro de um pilar que já existe, sem mudar o que o usuário já faz. | 1.1 com o Resumo do ano     |
| **Patch** (x.y.Z) | Correção, ajuste visual, texto, desempenho. Nada de funcionalidade nova.                    | 1.0.1 corrige o gráfico     |

Regras de apoio:

- **Antes da 1.0 (`0.x`)** o menor muda a cada entrega grande, e o esquema de dados ainda pode
  mudar sem garantias. O site já está no ar, mas ainda é o MVP.
- **A 1.0 é uma promessa**: os dados guardados no navegador do usuário **nunca se perdem em uma
  atualização**. Por isso a 1.0 só sai com migrações de esquema testadas e backup exportável.
- **Toda mudança de esquema do IndexedDB** sobe o número de versão do banco, tem uma migração
  escrita e um teste que abre um banco da versão anterior.
- **Cada versão fecha com**: tag `vX.Y.Z`, entrada no `CHANGELOG.md`, GitHub Release com os GIFs
  novos e README atualizado.
- **Nada entra pela metade na `main`.** Recurso inacabado fica atrás de uma flag em
  `src/app/flags.ts`, desligada em produção.

## Como cada entrega é feita

O mesmo processo da fase 3:

1. **Canvas primeiro.** As telas novas são desenhadas no artifact (desktop e mobile lado a lado) e
   aprovadas **antes de qualquer código**.
2. **Plano por entrega**, como o `design/PLANO.md`: escopo, regras de fidelidade e checklist.
3. **Haiku escreve, Opus revisa**, com a verificação (`lint`, `typecheck`, `test`, `build`) a cada
   passo.
4. **Verificação no navegador** nos dois tamanhos antes de publicar.
5. **Tag, release e nota de estudo de caso** em `docs/notas.md` (o que foi difícil e por quê).

## Visão geral das versões

| Versão  | Nome            | Pilar novo | Em uma frase                                                              | Tamanho |
| ------- | --------------- | ---------- | ------------------------------------------------------------------------- | ------- |
| 0.1     | MVP             | Partidas   | **Publicado.** Importa, nomeia aberturas, analisa uma partida.            | —       |
| 0.2     | Base            | —          | Navegação, marca e modo Leitura. Prepara o terreno para tudo.             | M       |
| 0.3     | Lote            | —          | Análise de várias partidas em fila, retomável.                            | M       |
| 0.4     | Perfil          | Perfil     | Precisão por fase, padrões de erro e evolução.                            | G       |
| **1.0** | **Entender**    | —          | O ciclo "importar → entender" completo e confiável, com backup e offline. | M       |
| 1.1     | Resumo do ano   | —          | Imagem exportável e compartilhável.                                       | P       |
| 1.2     | Repertório      | —          | Árvore pessoal de aberturas e "onde você sai da teoria".                  | M       |
| **2.0** | **Treinar**     | Treinar    | Revisão espaçada do repertório e puzzles dos seus próprios erros.         | G       |
| 2.1     | Finais          | —          | Lições de final com tablebase.                                            | M       |
| **3.0** | **Jogar**       | Jogar      | Partidas contra o Stockfish, que voltam para a biblioteca.                | G       |
| 3.1     | Jogar, refinado | —          | Dicas, pré-movimento, som e ajustes de nível.                             | P       |
| 4.0     | Online (talvez) | —          | Login opcional com o Lichess e partidas reais. Só se valer a pena.        | G       |

Tamanhos: **P** poucos dias, **M** uma a duas semanas, **G** várias semanas. São ordens de grandeza
para ordenar o trabalho, não prazos.

### Dependências

```
0.2 Base ─┬─> 0.3 Lote ──> 0.4 Perfil ──> 1.0 Entender ──┬─> 1.1 Resumo do ano
          │                                              └─> 1.2 Repertório ──> 2.0 Treinar ──> 2.1 Finais
          └──────────────────────────────────────────────────────────────────────> 3.0 Jogar (independente de 2.x)
```

O **3.0 Jogar não depende do Treinar**: pode subir de ordem se o motor de jogo for mais
interessante para você do que o treino. A ordem acima é a recomendada, porque o treino alimenta o
produto de estudo e o jogar é o remate.

---

## 0.2 · Base

**Objetivo:** mudar a navegação e a marca **antes** de existirem as telas novas, para não refazer
nada depois.

**Entra**

- Navegação por pilares, começando com três: **Início, Partidas, Perfil**. O menu cresce com as
  versões (Treinar na 2.0, Jogar na 3.0). "Aberturas" deixa de ser uma tela solta e vira uma aba
  do Perfil.
- **Nova Início**: um cartão de **próximo passo** ("12 partidas sem análise → Analisar").
- **Análise com dois modos**: **Leitura** (tabuleiro, lance atual e uma frase) e **Detalhe** (o que
  existe hoje). O padrão é Leitura.
- **Revisão de marca**: tom de voz, estados vazios, movimento (respeita
  `prefers-reduced-motion`), tokens atualizados. Ver "Estética e marca" em
  [produto.md](produto.md).
- `src/app/flags.ts` e a infraestrutura de **migração do IndexedDB** (ainda sem migrações reais).

**Não entra:** nenhum dado novo, nenhuma funcionalidade nova de análise.

**Pronto quando:** as telas antigas funcionam sob a navegação nova, o canvas aprovado bate com o
código nos dois tamanhos e o teste de migração (banco vazio → versão atual) passa.

**Riscos:** mexer na navegação quebra links e o roteador (`src/app/router.ts`). Cobrir com testes.

---

## 0.3 · Lote

**Objetivo:** analisar várias partidas sem o usuário ficar olhando.

**Entra**

- Botão **"Analisar partidas"** na Biblioteca, com opções simples: as 20, 50 ou todas as
  mais recentes.
- **Fila persistente** no IndexedDB (partida, estado, tentativas, erro). Fechar a aba e voltar
  retoma de onde parou.
- **Pool de workers** (2 a 4, conforme `hardwareConcurrency`), com cancelamento e prioridade para a
  partida que o usuário abrir.
- **Profundidade menor no lote** (10, contra 14 na análise aberta). A partida analisada em lote
  mostra um selo "análise rápida" e pode ser refeita com a profundidade total quando aberta.
- **Barra de progresso global** no cabeçalho, com estimativa de tempo e pausa.
- Teste de multi-thread (`coi-serviceworker`) **medido**. Entra só se o ganho justificar a
  complexidade (a nota de 2026-11-26 em [notas.md](notas.md) explica por que o motor é single-thread).

**Pronto quando:** 50 partidas são analisadas sem travar a interface, fechar e reabrir a aba
retoma, e cancelar libera os workers.

**Riscos:** 500 partidas a 15 s são cerca de 2 horas. Por isso o padrão são as mais recentes, e o
tempo é sempre mostrado antes de começar.

---

## 0.4 · Perfil

**Objetivo:** transformar partidas analisadas em uma resposta: "onde eu perco pontos?".

**Entra**

- **Aba Perfil** com: resumo em uma frase, precisão por fase, padrões de erro, evolução do rating,
  calendário de jogos e a aba **Aberturas** (a tela atual).
- **Classificação de fases**: abertura (até sair da teoria), meio-jogo e final (por material).
- **Detector de padrões de erro**, com heurísticas sobre o `chess.js`. Detalhes e a tabela de
  regras em [produto.md](produto.md).
- Cada padrão tem um botão **"Treinar isso"**. Antes da 2.0 ele aparece desativado com a
  indicação "em breve", ou fica escondido atrás de uma flag.
- Gráficos em SVG próprio, com a mesma linguagem visual do gráfico de vantagem.

**Pronto quando:** o Perfil de um usuário com 50 partidas analisadas carrega em menos de 1 s, os
padrões têm testes com posições reais e a frase-resumo é coerente com os números.

**Riscos:** heurísticas erram. A regra é **preferir "outro" a uma etiqueta errada** e mostrar o
número de lances classificados para o usuário julgar.

---

## 1.0 · Entender

**Por que é a 1.0:** é a primeira versão que cumpre sozinha uma promessa completa (importar,
analisar tudo e entender onde se perde) e é **confiável com os dados do usuário**.

**Entra (o que separa a 0.4 da 1.0)**

- **Backup e restauração**: exportar tudo (partidas, análises, fila) para um arquivo e importar de
  volta. É também a base do "sem conta".
- **Migrações de esquema** com testes contra bancos antigos (da 0.1 em diante).
- **PWA offline**: instalável, funcionando sem rede com o que já foi importado. O motor e a base
  de aberturas ficam em cache.
- **Acessibilidade**: foco visível, rotas por teclado em todo o tabuleiro e na lista de lances,
  contraste conferido nos dois temas, leitor de tela nos resultados.
- **Desempenho**: orçamento definido (primeira tela interativa abaixo de 2 s em rede média; o
  Perfil abaixo de 1 s).
- **Documentação**: README e estudo de caso reescritos para a versão, GIF novo, página de
  "como funciona a classificação" mais completa.

**Pronto quando:** um usuário novo importa, analisa, vê o Perfil, instala o app, vai offline e
exporta o backup, tudo sem nenhum erro de console, e restaura esse backup em outro navegador.

---

## 1.1 · Resumo do ano

- Uma página que reúne os números do período (partidas, aberturas favoritas, melhor vitória, o
  erro que mais custou, evolução) em um cartão **1080×1350**, exportado como PNG.
- Renderização no próprio navegador (canvas ou SVG para PNG), sem servidor.
- Seleção de período: ano corrente, últimos 12 meses ou um intervalo.
- Texto no tom de voz da marca. É o recurso mais compartilhável: vira o GIF e o cartão do README.

## 1.2 · Repertório

- **Árvore pessoal de aberturas** por cor, interativa, com frequência e pontuação em cada nó.
- **"Você sai da teoria aqui"**: marca a primeira posição em que o jogador se desvia da base de
  aberturas, com o lance mais comum e o seu.
- Opcional: comparação com o Opening Explorer do Lichess. **Verificar limites e autenticação** antes
  de depender dele. O recurso deve funcionar sem ele.
- Já entrega valor sozinha e prepara os cartões da 2.0.

---

## 2.0 · Treinar

**Por que é a 2.0:** entra o segundo pilar no menu e o primeiro dado que **o usuário escreve**
(cartões e progresso). O esquema ganha as tabelas de cartões e sessões.

**Entra**

- **Aba Treinar** com três cartões: **Revisão do dia**, **Seus erros** e **Finais** (este fica
  desligado até a 2.1).
- **Repertório com repetição espaçada**: o usuário escolhe uma linha, o app pergunta o próximo
  lance e agenda as revisões (SM-2). Sessão curta por padrão: 5 cartões.
- **Puzzles dos seus erros**: cada `?` e `??` vira um exercício, com a solução já guardada na
  análise. Aceita qualquer lance que fique dentro de 5 pontos de vitória da melhor linha.
- Depois de resolver, o app mostra a **partida original** do erro.
- **Sequência diária** discreta e o cartão "Lance do dia" na Início.
- Os botões **"Treinar isso"** do Perfil passam a funcionar e filtram os exercícios por padrão.

**Pronto quando:** uma sessão completa (repertório e puzzles) funciona offline, o agendamento é
testado com datas simuladas e uma migração de 1.x para 2.0 preserva todos os dados.

**Riscos:** se a lista de exercícios for pequena (poucas partidas analisadas), a aba parece
vazia. O estado vazio deve levar de volta a "Analisar partidas".

## 2.1 · Finais

- **Lições de final** (de 15 a 20) em JSON estático: Rei e dama contra rei, Rei e torre, Rei e
  peão, Lucena, Philidor e outras.
- Resposta perfeita pela **API de tablebase do Lichess** (até 7 peças, com cache). Plano B para
  posições pequenas: o próprio Stockfish em profundidade alta.
- Progresso por lição (não feita, feita, dominada) e integração com o SRS.

---

## 3.0 · Jogar

**Por que é a 3.0:** o terceiro pilar. Pela primeira vez o app **cria** partidas, e a biblioteca
ganha uma terceira fonte, "Lance a lance".

**Entra**

- **Aba Jogar**, com escolha em três passos: nível (nomes, não números, mapeados em `UCI_Elo`),
  tempo e cor.
- **Partida contra o Stockfish** com relógio, lista de lances, desistir, empate e voltar lance.
- Ao terminar, a partida é **salva na biblioteca** e abre na análise.
- O nível padrão vem do rating médio do Perfil.
- Pensamento com tempo variável (0,5 a 3 s), promoção com seletor de peça e som desligável.

**Pronto quando:** uma partida completa (incluindo timeout, desistência e empate) é salva, aparece
na biblioteca e é analisada, no desktop e no celular.

**Riscos:** o relógio e o estado da partida são o ponto frágil. Testes de unidade para o relógio
e para o fim de partida (xeque-mate, afogamento, repetição, 50 lances, material insuficiente).

## 3.1 · Refinos de Jogar

Dica opcional (seta, marcada como "com ajuda"), pré-movimento, vibração no celular e ajuste fino
do nível.

## 4.0 · Online (decisão em aberto)

Login com o Lichess por **OAuth PKCE direto do navegador** (sem servidor) e partidas reais pela
Board API. É uma boa história técnica, mas **quebra a promessa "sem conta"**, então só entra se for
**opcional** e isolado em uma aba ou configuração. Decidir depois da 3.0.

---

## Fora do escopo (por enquanto)

- Servidor próprio, contas e sincronização entre dispositivos (o backup da 1.0 cobre a troca de
  aparelho).
- Comentários gerados por LLM. Se um dia entrar, será com **chave do próprio usuário** e como
  recurso opcional.
- Multijogador em tempo real, torneios, chat.
- Banco de puzzles genérico: o diferencial é treinar **os seus** erros.

## Decisões em aberto

| Decisão                                                             | Quando decidir       |
| ------------------------------------------------------------------- | -------------------- |
| Opening Explorer do Lichess exige login ou tem limite? (comparação) | Antes da 1.2         |
| Multi-thread com `coi-serviceworker` vale a complexidade?           | Medir na 0.3         |
| Árvore de aberturas: sunburst ou lista expansível?                  | Teste no canvas, 1.2 |
| Subir o 3.0 Jogar antes do 2.0 Treinar?                             | Fim da 1.0           |
| 4.0 Online: entra e como convive com o "sem conta"?                 | Depois da 3.0        |
