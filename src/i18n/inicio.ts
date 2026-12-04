import type { Messages } from './index'

/** Textos da tela de Início: formulário de importação, estado de erro e exemplo. */
const pt = {
  titulo: 'Onde as suas partidas escapam',
  'intro.desk':
    'Importe as partidas do Lichess ou do Chess.com e veja o resultado de cada abertura, o gráfico de vantagem e os lances que mudaram o jogo. A engine roda no seu navegador, sem cadastro.',
  'intro.mob':
    'Resultado por abertura, gráfico de vantagem e os lances que mudaram o jogo. Sem cadastro.',
  'fonte.label': 'Fonte das partidas',
  'fonte.lichess': 'Lichess',
  'fonte.chesscom': 'Chess.com',
  'fonte.pgn': 'Arquivo PGN',
  'campo.lichess': 'Usuário no Lichess',
  'campo.chesscom': 'Usuário no Chess.com',
  'campo.pgn': 'Arquivo PGN',
  periodo: 'Período',
  'periodo.12m': 'Últimos 12 meses',
  'periodo.24m': 'Últimos 24 meses',
  'periodo.tudo': 'Tudo',
  importar: 'Importar partidas',
  'nota.lichess':
    'Usa a API pública do Lichess. As partidas e as análises ficam salvas só neste navegador.',
  'nota.chesscom':
    'Usa a API pública do Chess.com. As partidas e as análises ficam salvas só neste navegador.',
  'erro.naoExiste': 'Não existe',
  'erro.noFonte':
    'no {fonte}. Confira a grafia: o {fonte} não diferencia maiúsculas, mas o sublinhado conta.',
  'erro.rede': 'Sem conexão com a fonte das partidas. Confira a internet e tente de novo.',
  'erro.limite':
    'A fonte pediu uma pausa por excesso de pedidos. Espere um minuto e tente de novo.',
  'erro.desconhecido': 'Algo deu errado na importação. Tente de novo.',
  'erro.pgn': 'Nenhuma partida de xadrez padrão foi encontrada neste arquivo.',
  'tabuleiro.desk': 'Tabuleiro da Abertura Italiana depois de 3. Bc4',
  'tabuleiro.mob': 'Abertura Italiana',
  'exemplo.lances': '1. e4 e5 2. Cf3 Cc6 3. Bc4',
  'exemplo.abertura': 'Abertura Italiana',
  'exemplo.rotulo': 'Exemplo · {n} partidas',
  'exemplo.resumo': '{v} vitórias, {e} empates e {d} derrotas em {n} partidas',
  'exemplo.mobNota': 'Exemplo de como cada abertura aparece depois da importação.',
}

const en: Record<keyof typeof pt, string> = {
  titulo: 'Where your games slip away',
  'intro.desk':
    'Import your games from Lichess or Chess.com and see the result of each opening, the advantage chart and the moves that changed the game. The engine runs in your browser, no sign-up needed.',
  'intro.mob':
    'Results by opening, advantage chart and the moves that changed the game. No sign-up.',
  'fonte.label': 'Game source',
  'fonte.lichess': 'Lichess',
  'fonte.chesscom': 'Chess.com',
  'fonte.pgn': 'PGN file',
  'campo.lichess': 'Lichess username',
  'campo.chesscom': 'Chess.com username',
  'campo.pgn': 'PGN file',
  periodo: 'Period',
  'periodo.12m': 'Last 12 months',
  'periodo.24m': 'Last 24 months',
  'periodo.tudo': 'All',
  importar: 'Import games',
  'nota.lichess':
    'Uses the public Lichess API. Games and analyses are stored only in this browser.',
  'nota.chesscom':
    'Uses the public Chess.com API. Games and analyses are stored only in this browser.',
  'erro.naoExiste': 'There is no',
  'erro.noFonte':
    'on {fonte}. Check the spelling: {fonte} is not case-sensitive, but the underscore counts.',
  'erro.rede': 'No connection to the game source. Check your internet and try again.',
  'erro.limite':
    'The source asked us to slow down after too many requests. Wait a minute and try again.',
  'erro.desconhecido': 'Something went wrong during the import. Try again.',
  'erro.pgn': 'No standard chess game was found in this file.',
  'tabuleiro.desk': 'Board of the Italian Game after 3. Bc4',
  'tabuleiro.mob': 'Italian Game',
  'exemplo.lances': '1. e4 e5 2. Nf3 Nc6 3. Bc4',
  'exemplo.abertura': 'Italian Game',
  'exemplo.rotulo': 'Example · {n} games',
  'exemplo.resumo': '{v} wins, {e} draws and {d} losses in {n} games',
  'exemplo.mobNota': 'Example of how each opening appears after the import.',
}

export type InicioKey = keyof typeof pt

const inicio = { pt, en } satisfies Messages<InicioKey>

export default inicio
