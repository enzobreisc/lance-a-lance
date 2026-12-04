import type { Jogador, Partida, Ritmo } from '../types'
import {
  corDoUsuario,
  intervaloDoMes,
  type Placar,
  replayarLances,
  resultadoDoPlacar,
} from './comum'
import { obterTexto, type OpcoesRede } from './rede'
import { classificarRitmo, textoDiaria, textoTempo } from './ritmo'

interface JogadorLichess {
  user?: { name: string }
  rating?: number
  aiLevel?: number
}

/** Forma de um jogo do NDJSON de `/api/games/user` (só os campos usados). */
interface JogoLichess {
  id: string
  variant?: string
  createdAt?: number
  status: string
  players: { white: JogadorLichess; black: JogadorLichess }
  winner?: 'white' | 'black'
  moves?: string
  initialFen?: string
  clock?: { initial: number; increment: number }
  daysPerTurn?: number
}

/** Estados que não viram partida: não começaram, foram abortadas ou não terminaram. */
const STATUS_DESCARTADOS = new Set(['aborted', 'noStart', 'created', 'started', 'unknownFinish'])

/**
 * Partidas de um mês do Lichess (`aaaa-mm`, UTC), só xadrez padrão terminado. Faz uma requisição e
 * lê o NDJSON linha a linha. Jogos com erro de formato ou lances ilegais são descartados.
 */
export async function buscarMesLichess(
  usuario: string,
  mes: string,
  opcoes?: OpcoesRede,
): Promise<Partida[]> {
  const { desde, ate } = intervaloDoMes(mes)
  const parametros = new URLSearchParams({
    since: String(desde),
    until: String(ate),
    perfType: 'ultraBullet,bullet,blitz,rapid,classical,correspondence',
    finished: 'true',
    moves: 'true',
    clocks: 'false',
    evals: 'false',
    opening: 'false',
  })
  const url = `https://lichess.org/api/games/user/${encodeURIComponent(usuario)}?${parametros}`
  const texto = await obterTexto(url, opcoes, 'application/x-ndjson')

  const partidas: Partida[] = []
  for (const linha of texto.split('\n')) {
    if (linha.trim() === '') continue
    const jogo = lerLinha(linha)
    if (!jogo) continue
    const partida = converterJogo(jogo, usuario)
    if (partida) partidas.push(partida)
  }
  return partidas
}

function lerLinha(linha: string): JogoLichess | undefined {
  try {
    const dados: unknown = JSON.parse(linha)
    return typeof dados === 'object' && dados !== null && 'id' in dados
      ? (dados as JogoLichess)
      : undefined
  } catch {
    return undefined
  }
}

function converterJogo(jogo: JogoLichess, usuario: string): Partida | undefined {
  if (jogo.variant !== 'standard' || jogo.initialFen !== undefined) return undefined
  if (STATUS_DESCARTADOS.has(jogo.status)) return undefined

  const cor = corDoUsuario(
    jogo.players.white.user?.name,
    jogo.players.black.user?.name ?? '',
    usuario,
  )
  if (!cor) return undefined
  const lances = replayarLances((jogo.moves ?? '').split(' ').filter(Boolean))
  if (!lances || lances.length === 0) return undefined

  const placar: Placar =
    jogo.winner === 'white' ? '1-0' : jogo.winner === 'black' ? '0-1' : '1/2-1/2'
  const { tempo, ritmo } = ritmoDoJogo(jogo)
  return {
    id: `lichess:${jogo.id}`,
    fonte: 'lichess',
    url: `https://lichess.org/${jogo.id}`,
    inicio: jogo.createdAt,
    brancas: jogadorDoLichess(jogo.players.white),
    pretas: jogadorDoLichess(jogo.players.black),
    cor,
    placar,
    resultado: resultadoDoPlacar(placar, cor),
    tempo,
    ritmo,
    lances,
  }
}

function ritmoDoJogo(jogo: JogoLichess): { tempo: string; ritmo: Ritmo } {
  if (jogo.clock) {
    const { initial, increment } = jogo.clock
    return { tempo: textoTempo(initial, increment), ritmo: classificarRitmo(initial, increment) }
  }
  // Sem relógio é correspondência: diária, com a duração em dias quando a API informa.
  if (typeof jogo.daysPerTurn === 'number') {
    return { tempo: textoDiaria(jogo.daysPerTurn), ritmo: 'diaria' }
  }
  return { tempo: '?', ritmo: 'diaria' }
}

function jogadorDoLichess(jogador: JogadorLichess): Jogador {
  const nome =
    jogador.user?.name ??
    (jogador.aiLevel !== undefined ? `Stockfish nível ${jogador.aiLevel}` : 'Anônimo')
  return jogador.rating === undefined ? { nome } : { nome, rating: jogador.rating }
}
