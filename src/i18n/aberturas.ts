import type { Messages } from './index'

/** Textos da tela Aberturas (desktop e celular). */
const pt = {
  titulo: 'Aberturas',
  cor: 'Cor',
  'cor.brancas': 'Brancas',
  'cor.pretas': 'Pretas',
  'resumo.pretas':
    'De pretas, a {curta} é a sua abertura mais jogada e a que menos rende: {pct} dos pontos em {jogos}. Contra o {variante}, foram {pontos} {palavraPontos} em {jogosVariante}.',
  'resumo.pretas.outra':
    'De pretas, a {curta} é a sua abertura mais jogada: {pct} dos pontos em {jogos}. A que menos rende: {piorCurta}, com {pctPior} dos pontos em {jogosPior}. Contra o {variante}, foram {pontos} {palavraPontos} em {jogosVariante}.',
  'resumo.pretas.simples':
    'De pretas, a {curta} é a sua abertura mais jogada: {pct} dos pontos em {jogos}. Contra o {variante}, foram {pontos} {palavraPontos} em {jogosVariante}.',
  'resumo.brancas':
    'Com as brancas, a {curta} é a sua abertura mais jogada e a que menos rende: {pct} dos pontos em {jogos}. Contra a {variante}, foram {pontos} {palavraPontos} em {jogosVariante}.',
  'resumo.brancas.outra':
    'Com as brancas, a {curta} é a sua abertura mais jogada: {pct} dos pontos em {jogos}. A que menos rende: {piorCurta}, com {pctPior} dos pontos em {jogosPior}. Contra a {variante}, foram {pontos} {palavraPontos} em {jogosVariante}.',
  'resumo.brancas.simples':
    'Com as brancas, a {curta} é a sua abertura mais jogada: {pct} dos pontos em {jogos}. Contra a {variante}, foram {pontos} {palavraPontos} em {jogosVariante}.',
  'celular.pretas':
    'De pretas, a {curta} é a mais jogada e a que menos rende: {pct} dos pontos em {jogos}.',
  'celular.pretas.outra':
    'De pretas, a {curta} é a mais jogada: {pct} dos pontos em {jogos}. A que menos rende: {piorCurta}, com {pctPior} dos pontos.',
  'celular.pretas.simples': 'De pretas, a {curta} é a mais jogada: {pct} dos pontos em {jogos}.',
  'celular.brancas':
    'Com as brancas, a {curta} é a mais jogada e a que menos rende: {pct} dos pontos em {jogos}.',
  'celular.brancas.outra':
    'Com as brancas, a {curta} é a mais jogada: {pct} dos pontos em {jogos}. A que menos rende: {piorCurta}, com {pctPior} dos pontos.',
  'celular.brancas.simples':
    'Com as brancas, a {curta} é a mais jogada: {pct} dos pontos em {jogos}.',
  'legenda.vitoria': 'Vitória',
  'legenda.empate': 'Empate',
  'legenda.derrota': 'Derrota',
  'coluna.eco': 'ECO',
  'coluna.abertura': 'Abertura',
  'coluna.jogos': 'Jogos',
  'coluna.pontos': 'Pontos',
  resultado: '{vitorias}, {empates} e {derrotas} em {partidas}',
  'vitorias.1': '{n} vitória',
  'vitorias.n': '{n} vitórias',
  'empates.1': '{n} empate',
  'empates.n': '{n} empates',
  'derrotas.1': '{n} derrota',
  'derrotas.n': '{n} derrotas',
  nota: 'Pontos: vitória vale 1 e empate vale ½. Agrupado pela posição, com a base de aberturas do Lichess.',
  detalhe: '{eco} · {lado} · {jogos}',
  'partidas.1': '{n} partida',
  'partidas.n': '{n} partidas',
  'pontos.1': 'ponto',
  'pontos.n': 'pontos',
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
  'acao.verPartidas.1': 'Ver a partida',
  'acao.verPartidas.n': 'Ver as {n} partidas',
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
    'As Black, the {curta} is your most played opening and the one that scores least: {pct} of the points in {jogos}. Against the {variante}, you scored {pontos} {palavraPontos} in {jogosVariante}.',
  'resumo.pretas.outra':
    'As Black, the {curta} is your most played opening: {pct} of the points in {jogos}. The one that scores least: {piorCurta}, with {pctPior} of the points in {jogosPior}. Against the {variante}, you scored {pontos} {palavraPontos} in {jogosVariante}.',
  'resumo.pretas.simples':
    'As Black, the {curta} is your most played opening: {pct} of the points in {jogos}. Against the {variante}, you scored {pontos} {palavraPontos} in {jogosVariante}.',
  'resumo.brancas':
    'As White, the {curta} is your most played opening and the one that scores least: {pct} of the points in {jogos}. Against the {variante}, you scored {pontos} {palavraPontos} in {jogosVariante}.',
  'resumo.brancas.outra':
    'As White, the {curta} is your most played opening: {pct} of the points in {jogos}. The one that scores least: {piorCurta}, with {pctPior} of the points in {jogosPior}. Against the {variante}, you scored {pontos} {palavraPontos} in {jogosVariante}.',
  'resumo.brancas.simples':
    'As White, the {curta} is your most played opening: {pct} of the points in {jogos}. Against the {variante}, you scored {pontos} {palavraPontos} in {jogosVariante}.',
  'celular.pretas':
    'As Black, the {curta} is the most played and the one that scores least: {pct} of the points in {jogos}.',
  'celular.pretas.outra':
    'As Black, the {curta} is the most played: {pct} of the points in {jogos}. The one that scores least: {piorCurta}, with {pctPior} of the points.',
  'celular.pretas.simples':
    'As Black, the {curta} is the most played: {pct} of the points in {jogos}.',
  'celular.brancas':
    'As White, the {curta} is the most played and the one that scores least: {pct} of the points in {jogos}.',
  'celular.brancas.outra':
    'As White, the {curta} is the most played: {pct} of the points in {jogos}. The one that scores least: {piorCurta}, with {pctPior} of the points.',
  'celular.brancas.simples':
    'As White, the {curta} is the most played: {pct} of the points in {jogos}.',
  'legenda.vitoria': 'Win',
  'legenda.empate': 'Draw',
  'legenda.derrota': 'Loss',
  'coluna.eco': 'ECO',
  'coluna.abertura': 'Opening',
  'coluna.jogos': 'Games',
  'coluna.pontos': 'Score',
  resultado: '{vitorias}, {empates} and {derrotas} in {partidas}',
  'vitorias.1': '{n} win',
  'vitorias.n': '{n} wins',
  'empates.1': '{n} draw',
  'empates.n': '{n} draws',
  'derrotas.1': '{n} loss',
  'derrotas.n': '{n} losses',
  nota: 'Score: a win is worth 1 and a draw ½. Grouped by position, using the Lichess openings database.',
  detalhe: '{eco} · {lado} · {jogos}',
  'partidas.1': '{n} game',
  'partidas.n': '{n} games',
  'pontos.1': 'point',
  'pontos.n': 'points',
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
  'acao.verPartidas.1': 'See the game',
  'acao.verPartidas.n': 'See the {n} games',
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
