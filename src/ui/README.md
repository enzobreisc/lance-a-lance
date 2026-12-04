# Componentes compartilhados (`src/ui`)

Cada componente reproduz um elemento que aparece em duas ou mais telas dos mockups em
`design/telas/legivel/`. Os estilos são CSS Modules; as cores vêm dos tokens em
`src/styles/tokens.css`. Os textos vêm de `src/i18n/common.ts`.

## Logo (`Logo.tsx`)

- Props: `size?: 'md' | 'sm'` (padrão `md`, 24px; `sm` é a barra do celular, 21px), `className?`.
- Reproduz o logo "casa a1": `lance` + quadrado verde de 20px com o `a` + `lance`.
- Mockup: `Inicio.dc.html` linhas 95-131 (desktop). `InicioCelular.dc.html` linhas 88-120 (`sm`).
- `aria-label` traduzido ("lance a lance").

## Header (`Header.tsx`)

- Props:
  - `active?: 'biblioteca' | 'aberturas' | 'analise'`: item ativo da nav. Sem ele a nav não aparece.
  - `user?: { nome: string; fonte: string }`: mostra "nome · fonte" e o botão Importar partidas.
  - `analiseHref?: string`: destino do link Análise. Padrão: `#/partida/exemplo` (`PARTIDA_EXEMPLO_ID` em `src/fixtures/partida.ts`).
  - `mobileBar?: boolean`: padrão `true`. Com `false`, o cabeçalho inteiro some até 720px (a tela de Análise no celular tem barra própria).
  - `mobileEnd?: ReactNode`: lado direito da barra do celular. Sem prop mostra PT / EN; `null` esconde.
- A nav linka para `#/biblioteca`, `#/aberturas` e `#/partida/exemplo`. O botão Importar partidas vai para `#/` (o formulário).
- Não há variante de cabeçalho para Análise: o mesmo cabeçalho vale em todas as telas.
- Desktop: `Aberturas.dc.html` linhas 83-217 (com usuário e nav). `Inicio.dc.html` linhas 83-151 (sem nav e sem usuário, igual a `Importando.dc.html` linhas 741-809).
- Celular: `InicioCelular.dc.html` linhas 83-148 (logo + PT / EN).
  - `BibliotecaCelular.dc.html` linhas 83-163 e `BibliotecaVaziaCelular.dc.html`: logo + botão 44×44 "Buscar adversário" (`BibliotecaCelular.dc.html` linhas 133-161). A tela de Biblioteca passa esse botão em `mobileEnd`.
  - `AberturasCelular.dc.html` e `ImportandoCelular.dc.html`: só o logo. Use `mobileEnd={null}`.
- O PT / EN está em `LangToggle.tsx`, que chama `setLocale`.

## LangToggle (`LangToggle.tsx`)

- Props: `className?`.
- Botão "PT / EN" com o idioma ativo em cor de tinta. Mockup: `Inicio.dc.html` linhas 133-149.

## Button (`Button.tsx`)

- Props: `variant?: 'primary' | 'secondary' | 'link'` (padrão `primary`), `size?: 36 | 40 | 44 | 48` (padrão `40`, altura em px; use o número, sem strings antigas), `block?: boolean` (`width: 100%`), `className?`, além dos atributos de `<button>`.
- Todas as variantes: `font-size: 14px`, `font-weight: 600`, `border-radius: 6px`, `white-space: nowrap`.
- Padding: `0 18px`, exceto `primary` de 40px, que usa `0 16px`.
- `primary`: verde, sem borda (`--green`, `--on-green`).
  - 48px: `Inicio.dc.html` linhas 291-306 ("Importar partidas" do formulário).
  - 40px: `Analise.dc.html` linhas 161-176 (botão verde da barra) e `Aberturas.dc.html` linhas 1670-1685 quando for 44px.
  - 44px: "Ver as 34 partidas" em `Aberturas.dc.html` linha 1678. "Ver as 5 partidas de blitz" em `BibliotecaVazia.dc.html` (linha 540) tem padding `0 18px`, altura não confirmada.
- `secondary`: borda `--rule`, fundo `--surface`, texto `--ink`.
  - 40px: "Importar partidas" da barra, `Aberturas.dc.html` linhas 185-199 (no cabeçalho).
  - 44px: "Limpar filtros" em `BibliotecaVazia.dc.html` linha 565; "Abrir a biblioteca" e "Ampliar para 24 meses" em `Importando.dc.html` linhas 2368-2400.
- `link`: 36px, `padding: 0 6px`, sem borda e sem fundo, texto `--muted` sublinhado (`text-underline-offset: 3px`). Mockup: "Cancelar importação" em `Importando.dc.html` linhas 2402-2420.
- Sem estados de hover: os mockups só têm hover em `tbody tr`.

## Segmented (`Segmented.tsx`)

- Props: `label: string` (aria-label do tablist), `options: { value, label: ReactNode }[]`, `value`, `onChange(value)`, `dense?` (padding 14px), `className?`.
- Controle de abas (role tablist). Mockups: `Inicio.dc.html` linhas 187-249 ("Fonte das partidas": Lichess, Chess.com, Arquivo PGN); `Aberturas.dc.html` linha 243 ("Cor", use `dense`).
- Em Início ele precisa de `align-self: flex-start`, que se passa por `className`.

## ResultBar (`ResultBar.tsx`)

- Props: `wins`, `draws`, `losses` (contagens), `label` (texto acessível já traduzido), `size?: 'md' | 'sm'` (padrão `md`, 10px; `sm` tem 8px), `className?`.
- Barra de vitórias, empates e derrotas com segmentos proporcionais. O valor percentual fica na tela.
- Mockups: `Inicio.dc.html` linhas 804-827 ("Exemplo · 41 partidas", 19/6/16, `md`); `Aberturas.dc.html` linhas 455-470 (`md`, uma linha por abertura); `Aberturas.dc.html` linha 1648 e `AberturasCelular.dc.html` linha 323 (`sm`).

## ResultMark (`ResultMark.tsx`)

- Props: `result: 'win' | 'draw' | 'loss'`, `children` (o texto ao lado, já traduzido), `className?`.
- Marcador de 8×8 com cantos levemente arredondados (`--win`, `--draw`, `--loss`) e borda interna `--result-edge`, seguido do texto. O marcador é `aria-hidden`.
- Mockup: `Biblioteca.dc.html` linhas 850-860 ("Vitória").

## PieceSwatch (`PieceSwatch.tsx`)

- Props: `color: 'white' | 'black'`, `label` (aria-label e tooltip já traduzidos, ex.: "Brancas"), `className?`.
- Quadrado de 12×12 com borda interna `--piece-edge`. Branca usa `--piece-light` (#f2f4f0), preta usa `--piece-dark` (#1a221e).
- Mockups: `Biblioteca.dc.html` linhas 643-656 (preta) e 818-832 (branca); há 32 usos no total, em Biblioteca, Aberturas, Importando e os celulares.

## BottomNav (`BottomNav.tsx`)

- Props: `active: 'biblioteca' | 'aberturas' | 'importar'`.
- Navegação inferior do celular, com ícones e 60px de altura. Só aparece até 720px. "Importar" vai para `#/`.
- Mockup: `BibliotecaCelular.dc.html` linhas 1115-1200 ("Principal": Biblioteca, Aberturas, Importar); `AberturasCelular.dc.html` linhas 774-885.

## Board (`Board.tsx`)

- Props:
  - `fen: string`, `orientation: 'white' | 'black'`, `lastMove?: [string, string]`.
  - `coordinates?: boolean` (padrão `true`); `coordinates={false}` esconde as coordenadas via CSS.
  - `animationMs?: number` (padrão `250`). Importando usa `350`.
  - `label: string` (obrigatório): nome acessível do tabuleiro, já traduzido. O contêiner tem `role="img"`.
  - `children?: ReactNode`: sobreposições por cima do tabuleiro, como a seta SVG de `Analise.dc.html` linha 701.
  - `className?`.
- Estrutura: um `div` externo (`role="img"`) com o aspect-ratio, o raio e o xadrez 8x8 em `conic-gradient` (`--sq` e `--sq-light`). Dentro dele, um `div` `aria-hidden` com o chessground ocupando tudo, e depois os `children`. O xadrez fica no contêiner e não no `cg-board`, porque o chessground arredonda o tamanho para múltiplos de 8px.
- Criação única: `fen`, `orientation` e `lastMove` iniciais vão no construtor do chessground. Mudanças depois passam por `api.set()`, que anima. `destroy()` roda na limpeza (StrictMode). Com `prefers-reduced-motion` a animação fica desligada.
- O último lance usa `--hl`. Com `orientation="black"`, as cores das coordenadas invertem.

### Tamanhos por tabuleiro

Os valores vêm de variáveis CSS, que a tela define no contêiner do tabuleiro:

- `--board-coord`: tamanho das coordenadas. Padrão 11px.
  - 11px: Início, Aberturas, Análise e Analisando.
  - 10px: Importando.
  - 9px: Celular e AnalisandoCelular.
  - 8px: ImportandoCelular.
  - 7px: o mini tabuleiro de 88px em InicioCelular.
- `--board-radius`: raio do tabuleiro. Padrão 4px. Em InicioCelular e ImportandoCelular, 3px.

Exemplo: `style={{ '--board-coord': '9px' }}` ou uma classe da tela com `--board-coord: 9px`.

## Auxiliares

- `cx.ts`: junta classes, ignorando valores falsos.
