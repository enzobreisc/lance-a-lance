# Plano: 0.2 Base

Referência aprovada: página "Novas telas · 0.2 a 0.4" do canvas
(https://claude.ai/artifact/6bASbKNQVBStHsyaSd4WMJ). Os arquivos estão copiados em
`design/telas-0.2/` (`*.dc.html`, desktop 1440 e celular 390, mais `canvas.json`). Escopo e motivos:
[roadmap.md](../docs/roadmap.md#02--base) e [produto.md](../docs/produto.md).

Da 0.2 entram só **Início** e **Análise modo Leitura**. As telas de Lote e Perfil do canvas são das
versões 0.3 e 0.4 e **não** são codificadas aqui.

## Escopo

1. **Navegação em três áreas**: Início, Partidas, Perfil (desktop e barra inferior do celular).
   - Partidas = a Biblioteca de hoje. Perfil = a tela Aberturas de hoje (até a 0.4 trazer o resto).
   - Importar sai do menu: vira a rota `#/importar` (o formulário de hoje) e o botão "Importar
     partidas" do cabeçalho leva até ela.
   - Rotas antigas continuam valendo: `#/aberturas` abre o Perfil.
2. **Nova Início** (`#/`): com biblioteca, mostra o cartão de **próximo passo**, a trilha
   (Importar, Analisar, Entender, Treinar) e "Continue de onde parou". Sem biblioteca, mostra o
   formulário de importação, como hoje.
3. **Análise com dois modos**: Leitura (padrão) e Detalhe (a tela de hoje, intacta). A escolha fica
   no `localStorage`.
4. **Revisão de marca**: tom de voz nos textos das telas que mudam, estados vazios, movimento com
   `prefers-reduced-motion`, tokens novos só em `src/styles/tokens.css`.
5. **`src/app/flags.ts`**: flags por versão, tudo desligado por padrão para o que ainda não existe.
6. **Migração do IndexedDB**: lista ordenada de migrações em `src/dados/migracoes.ts`, `banco.ts`
   passa a usá-la. Sem migração real nova, a versão do banco continua 1.

## Regras de fidelidade

As mesmas da fase 3 (`design/PLANO.md`): traduzir o canvas 1:1, tokens do `tokens.css`, CSS Module
por componente, ponto de quebra único em 720px, nenhum texto fixo em JSX (PT e EN), foco visível e
`prefers-reduced-motion`. Telas não desenhadas não são inventadas.

Regras novas:

- **Dados reais, nunca os do canvas.** Os números do canvas (248 partidas, "9 de 248", `tabiya_rio`)
  são ilustração; o código lê o banco.
- **Momentos da Leitura** vêm só da análise guardada, sem motor novo (ver abaixo).
- **Nenhuma funcionalidade nova de análise** (não entra na 0.2).

## Próximo passo da Início

Primeiro caso que bater, usando só o que existe na 0.2:

| Situação                              | Cartão                                    | Botão                      |
| ------------------------------------- | ----------------------------------------- | -------------------------- |
| Nenhuma partida                       | formulário de importação (tela de hoje)   | Importar                   |
| Há partidas sem análise               | "Analise a sua partida mais recente"      | Analisar (abre a Análise)  |
| Todas as partidas têm análise         | "Reveja uma partida"                      | Abrir a mais recente       |

A análise em lote é da 0.3: aqui o cartão leva a **uma** partida. A trilha mostra "Entender" travado
até 20 partidas analisadas e "Treinar" como "Chega numa próxima versão". O bloco "Continue de onde
parou" mostra a última partida aberta (guardada em `localStorage`); sem ela, o bloco some.

## Momentos da Leitura

Até 4 meios-lances, escolhidos a partir da `AnalisePartida`:

1. Ignora os 6 primeiros meios-lances em partidas com mais de 14 (abertura).
2. Pontua cada lance **dos dois lados** pela variação de vantagem em pontos de vitória, mais um
   bônus pela classe do lance (a tela de Análise não conhece a cor do usuário).
3. Pega os 4 de maior pontuação, em ordem cronológica. Menos de 4 candidatos: mostra os que há.
4. A frase é um **template** por classe do lance (forte, melhor, imprecisão, erro, erro grave) com a
   avaliação antes e depois. Sem tradução de comentário livre.

Análise ainda em andamento ou parcial: a Leitura mostra o aviso de análise em curso e o modo Detalhe
continua acessível.

## Arquivos

| Área       | Arquivos                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------ |
| Rotas      | `src/app/router.ts`, `src/App.tsx`, `tests/router.test.ts`                                       |
| Menu       | `src/ui/Header.tsx`, `src/ui/BottomNav.tsx`, `src/i18n/common.ts`                                |
| Início     | `src/screens/Inicio/` (novo `Inicio`, formulário vira `Importar`), `src/i18n/inicio.ts`          |
| Análise    | `src/screens/Analise/Leitura*.tsx`, `momentos.ts`, `Analise.tsx`, `src/i18n/analise.ts`          |
| Infra      | `src/app/flags.ts`, `src/dados/migracoes.ts`, `src/dados/banco.ts`                               |
| Testes     | um por regra nova: rotas, próximo passo, momentos, migrações, flags                              |

## Checklist

- [x] Rotas novas e antigas com teste (`#/`, `#/importar`, `#/biblioteca`, `#/perfil`, `#/aberturas`).
- [x] Menu de três áreas no desktop e no celular, item ativo correto em cada tela.
- [x] Início com biblioteca (próximo passo, trilha, continuar) e sem biblioteca (formulário).
- [x] Análise em Leitura e Detalhe, desktop e celular, modo lembrado.
- [x] Textos novos em PT e EN; nenhum hex fora de `tokens.css`.
- [x] `src/app/flags.ts` e infraestrutura de migração com teste "banco vazio → versão atual".
- [x] `npm run typecheck && npm run lint && npm test && npm run build` passam.
- [x] Conferência no navegador contra o canvas, 1440 e 390 de largura (capturas de Início, Leitura, Detalhe e Perfil).
- [x] `package.json` em 0.2.0; commit e tag só quando o usuário pedir.

## Fora da 0.2

Lote, Perfil novo, aba Aberturas dentro do Perfil, Treinar e Jogar. O `Perfil` da 0.2 é a tela
Aberturas atual sob o novo nome.

## Estado em 2026-12-06

Código da 0.2 pronto e verificado (typecheck, lint, testes e build). Nada commitado.

Desvios do canvas, para aprovar:

1. A Leitura começa no **primeiro** momento (o canvas mostra o último), ou onde o usuário parou.
2. Os círculos de momento do gráfico não existem: o gráfico é o de sempre, com uma linha no momento
   atual.
3. A precisão aparece por cor ("das brancas / das pretas"), não "sua / adversários".
4. O cartão de próximo passo leva a **uma** partida (lote só na 0.3), com o texto sem "pode fechar a
   aba" porque a retomada é da 0.3.
5. "Continue de onde parou" some quando não há partida aberta recentemente.
6. Enquanto a análise roda, só o modo Detalhe aparece (é lá que está o progresso).

`package.json` já está em 0.2.0. Falta só o commit e a tag (quando você pedir).
