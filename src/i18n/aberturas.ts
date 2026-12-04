import type { Messages } from './index'

/** Textos da tela Aberturas (desktop e celular). */
const pt = {
  titulo: 'Aberturas',
  cor: 'Cor',
  'cor.brancas': 'Brancas',
  'cor.pretas': 'Pretas',
  'resumo.pretas':
    'De pretas, a {curta} é a sua abertura mais jogada e a que menos rende: {pct} dos pontos em {jogos} partidas. Contra o {variante}, foram {pontos} pontos em {jogosVariante}.',
  'resumo.brancas':
    'Com as brancas, a {curta} é a sua abertura mais jogada e a que menos rende: {pct} dos pontos em {jogos} partidas. Contra a {variante}, foram {pontos} pontos em {jogosVariante}.',
  'celular.pretas':
    'De pretas, a {curta} é a mais jogada e a que menos rende: {pct} dos pontos em {jogos} partidas.',
  'celular.brancas':
    'Com as brancas, a {curta} é a mais jogada e a que menos rende: {pct} dos pontos em {jogos} partidas.',
  'legenda.vitoria': 'Vitória',
  'legenda.empate': 'Empate',
  'legenda.derrota': 'Derrota',
  'coluna.eco': 'ECO',
  'coluna.abertura': 'Abertura',
  'coluna.jogos': 'Jogos',
  'coluna.pontos': 'Pontos',
  resultado: '{v} vitórias, {e} empates e {d} derrotas em {n} partidas',
  nota: 'Pontos: vitória vale 1 e empate vale ½. Agrupado pela posição, com a base de aberturas do Lichess.',
  detalhe: '{eco} · {lado} · {jogos} partidas',
  'lado.pretas': 'de pretas',
  'lado.brancas': 'de brancas',
  'vista.pretas': 'pelas pretas',
  'vista.brancas': 'pelas brancas',
  'posicao.f': 'Posição da {curta} depois de {lance}, vista {vista}',
  'posicao.m': 'Posição do {curta} depois de {lance}, vista {vista}',
  posicao: 'Posição de {curta} depois de {lance}, vista {vista}',
  'posicao.base': 'Posição de {curta}, vista {vista}',
  'variante.outras': 'Outras',
  'variante.base': 'Posição base',
  'tabela.titulo': 'Por variante',
  'acao.verPartidas': 'Ver as {n} partidas',
  'acao.soDerrotas': 'Só as derrotas',
  'peca.N': 'C',
  'peca.B': 'B',
  'peca.R': 'T',
  'peca.Q': 'D',
  'peca.K': 'R',
}

const en: Record<keyof typeof pt, string> = {
  titulo: 'Openings',
  cor: 'Color',
  'cor.brancas': 'White',
  'cor.pretas': 'Black',
  'resumo.pretas':
    'As Black, the {curta} is your most played opening and the one that scores least: {pct} of the points in {jogos} games. Against the {variante}, you scored {pontos} points in {jogosVariante}.',
  'resumo.brancas':
    'As White, the {curta} is your most played opening and the one that scores least: {pct} of the points in {jogos} games. Against the {variante}, you scored {pontos} points in {jogosVariante}.',
  'celular.pretas':
    'As Black, the {curta} is the most played and the one that scores least: {pct} of the points in {jogos} games.',
  'celular.brancas':
    'As White, the {curta} is the most played and the one that scores least: {pct} of the points in {jogos} games.',
  'legenda.vitoria': 'Win',
  'legenda.empate': 'Draw',
  'legenda.derrota': 'Loss',
  'coluna.eco': 'ECO',
  'coluna.abertura': 'Opening',
  'coluna.jogos': 'Games',
  'coluna.pontos': 'Score',
  resultado: '{v} wins, {e} draws and {d} losses in {n} games',
  nota: 'Score: a win is worth 1 and a draw ½. Grouped by position, using the Lichess openings database.',
  detalhe: '{eco} · {lado} · {jogos} games',
  'lado.pretas': 'from Black',
  'lado.brancas': 'from White',
  'vista.pretas': 'Black',
  'vista.brancas': 'White',
  'posicao.f': 'Position of the {curta} after {lance}, seen from {vista}',
  'posicao.m': 'Position of the {curta} after {lance}, seen from {vista}',
  posicao: 'Position of {curta} after {lance}, seen from {vista}',
  'posicao.base': 'Position of {curta}, seen from {vista}',
  'variante.outras': 'Others',
  'variante.base': 'Base position',
  'tabela.titulo': 'By variation',
  'acao.verPartidas': 'See the {n} games',
  'acao.soDerrotas': 'Losses only',
  'peca.N': 'N',
  'peca.B': 'B',
  'peca.R': 'R',
  'peca.Q': 'Q',
  'peca.K': 'K',
}

export type AberturasKey = keyof typeof pt

const aberturas = { pt, en } satisfies Messages<AberturasKey>

export default aberturas
