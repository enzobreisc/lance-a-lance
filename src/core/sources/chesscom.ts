import type { Jogador, Partida } from '../types'
import { corDoUsuario, inicioUtc, intervaloDoMes, resultadoDoPlacar } from './comum'
import { ErroFonte } from './erros'
import { analisarJogo } from './pgn'
import { lerJson, obterTexto, type OpcoesRede } from './rede'
import { interpretarControle } from './ritmo'

const API = 'https://api.chess.com/pub/player'

/** Posição inicial do xadrez padrão, sem os contadores de lances (quatro primeiros campos da FEN). */
const INICIO_PADRAO = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -'

interface RespostaArquivos {
  archives?: unknown
}

interface RespostaMes {
  games?: unknown
}

/** Forma de um jogo da API de arquivos mensais (só os campos usados). */
interface JogoChesscom {
  url?: string
  pgn?: string
  time_control?: string
  end_time?: number
  rules?: string
  initial_setup?: string
  white?: { username?: string; rating?: number }
  black?: { username?: string; rating?: number }
}

/**
 * Meses com partidas do usuário, como 'aaaa-mm', na ordem em que a API devolve (cronológica,
 * do mais antigo ao mais recente). Quem quiser os mais recentes primeiro inverte a lista.
 */
export async function listarMesesChesscom(usuario: string, opcoes?: OpcoesRede): Promise<string[]> {
  const url = `${API}/${encodeURIComponent(usuario)}/games/archives`
  const texto = await obterTexto(url, opcoes, 'application/json')
  const dados = lerJson(texto) as RespostaArquivos
  if (!Array.isArray(dados.archives)) throw new ErroFonte('desconhecido', 'Lista de meses inválida')
  const meses: string[] = []
  for (const endereco of dados.archives) {
    const m = typeof endereco === 'string' ? /\/(\d{4})\/(\d{2})\/?$/.exec(endereco) : null
    if (m) meses.push(`${m[1]}-${m[2]}`)
  }
  return meses
}

/**
 * Partidas de um mês do Chess.com (`aaaa-mm`), só xadrez padrão terminado. Uma requisição por mês.
 * Partidas com posição inicial não padrão, variantes, abortadas e sem lances ficam de fora.
 */
export async function buscarMesChesscom(
  usuario: string,
  mes: string,
  opcoes?: OpcoesRede,
): Promise<Partida[]> {
  intervaloDoMes(mes)
  const [ano, numero] = mes.split('-')
  const url = `${API}/${encodeURIComponent(usuario)}/games/${ano}/${numero}`
  const texto = await obterTexto(url, opcoes, 'application/json')
  const dados = lerJson(texto) as RespostaMes
  if (!Array.isArray(dados.games)) throw new ErroFonte('desconhecido', 'Partidas do mês inválidas')

  const partidas: Partida[] = []
  for (const jogo of dados.games as JogoChesscom[]) {
    const partida = converterJogo(jogo, usuario)
    if (partida) partidas.push(partida)
  }
  return partidas
}

function converterJogo(jogo: JogoChesscom, usuario: string): Partida | undefined {
  if (jogo.rules !== 'chess' || !jogo.pgn || !jogo.url) return undefined
  if (jogo.initial_setup !== undefined && !ehInicioPadrao(jogo.initial_setup)) return undefined

  const lido = analisarJogo(jogo.pgn)
  if (!lido || lido.placar === '*' || lido.lances.length === 0) return undefined

  const cabecalhos = lido.cabecalhos
  const cor = corDoUsuario(jogo.white?.username, jogo.black?.username ?? '', usuario)
  if (!cor) return undefined

  const { tempo, ritmo } = interpretarControle(jogo.time_control)
  const idDaFonte = jogo.url.split('/').filter(Boolean).pop() ?? jogo.url
  const inicio =
    inicioUtc(cabecalhos.UTCDate, cabecalhos.UTCTime) ??
    (typeof jogo.end_time === 'number' ? jogo.end_time * 1000 : undefined)

  return {
    id: `chesscom:${idDaFonte}`,
    fonte: 'chesscom',
    url: jogo.url,
    inicio,
    brancas: jogadorDoChesscom(jogo.white),
    pretas: jogadorDoChesscom(jogo.black),
    cor,
    placar: lido.placar,
    resultado: resultadoDoPlacar(lido.placar, cor),
    tempo,
    ritmo,
    lances: lido.lances,
  }
}

function ehInicioPadrao(fen: string): boolean {
  return fen.trim().split(/\s+/).slice(0, 4).join(' ') === INICIO_PADRAO
}

function jogadorDoChesscom(jogador: { username?: string; rating?: number } | undefined): Jogador {
  const nome = jogador?.username ?? '?'
  return typeof jogador?.rating === 'number' ? { nome, rating: jogador.rating } : { nome }
}
