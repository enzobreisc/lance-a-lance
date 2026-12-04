import { Chess } from 'chess.js'
import type { AnalisePartida, Cor, LanceAnalisado, LinhaMotor, Partida } from '../types'
import { classificar, cpBrancas, resumirLado, winPercent } from './classificacao'

/** O que a análise precisa de um motor: avaliar uma posição. `src/dados/motor.ts` implementa. */
export interface Avaliador {
  avaliar(
    fen: string,
    opcoes: { profundidade: number; multipv: number; signal?: AbortSignal },
  ): Promise<LinhaMotor[]>
}

export const MOTOR_NOME = 'Stockfish 19 lite'
const PROFUNDIDADE_PADRAO = 14
/** Duas linhas por posição: a melhor, para classificar, e a segunda, para o lance forte. */
const MULTIPV = 2

export interface OpcoesAnalise {
  /** Profundidade da busca (padrão 14). */
  profundidade?: number
  signal?: AbortSignal
  /** Chamado depois de cada posição avaliada, com o total de posições e os lances prontos. */
  aoProgredir?: (feitos: number, total: number, parcial: LanceAnalisado[]) => void
}

function cancelamento(): DOMException {
  return new DOMException('Análise cancelada', 'AbortError')
}

function checarCancelamento(signal?: AbortSignal): void {
  if (signal?.aborted) throw cancelamento()
}

/** Posição final sem lances legais: mate dá ±10 com `mate: 0`; afogamento dá 0. */
function linhaDeFimDePartida(fen: string): LinhaMotor {
  const tabuleiro = new Chess(fen)
  if (!tabuleiro.isCheckmate()) return { avaliacao: 0, pv: [] }
  // Quem tem a vez está mateado: o vencedor é o outro lado.
  return { avaliacao: tabuleiro.turn() === 'w' ? -10 : 10, mate: 0, pv: [] }
}

/** Repete a partida com chess.js: FEN de cada posição, SAN, cor e número de lances legais. */
function preparar(partida: Partida): {
  fens: string[]
  sans: string[]
  cores: Cor[]
  legais: number[]
} {
  const tabuleiro = new Chess()
  const fens = [tabuleiro.fen()]
  const sans: string[] = []
  const cores: Cor[] = []
  const legais = [tabuleiro.moves().length]

  partida.lances.forEach((lance, indice) => {
    const cor: Cor = tabuleiro.turn() === 'w' ? 'brancas' : 'pretas'
    let san: string
    try {
      san = tabuleiro.move(lance).san
    } catch {
      throw new Error(`Lance ilegal na partida ${partida.id}: ${lance} (lance ${indice + 1})`)
    }
    sans.push(san)
    cores.push(cor)
    fens.push(tabuleiro.fen())
    legais.push(tabuleiro.moves().length)
  })

  return { fens, sans, cores, legais }
}

/**
 * Analisa uma partida posição a posição. Cada posição é avaliada uma vez: a melhor linha de uma
 * posição é a avaliação "depois" do lance anterior e a referência para classificar o lance seguinte.
 */
export async function analisarPartida(
  partida: Partida,
  motor: Avaliador,
  opcoes: OpcoesAnalise,
): Promise<AnalisePartida> {
  const profundidade = opcoes.profundidade ?? PROFUNDIDADE_PADRAO
  const { fens, sans, cores, legais } = preparar(partida)
  const n = partida.lances.length

  const linhasPorPosicao: LinhaMotor[][] = []
  const principais: LinhaMotor[] = []
  const lances: LanceAnalisado[] = []

  for (let k = 0; k <= n; k++) {
    checarCancelamento(opcoes.signal)
    const fim = legais[k] === 0
    const fen = fens[k] ?? ''

    const linhas = fim
      ? []
      : await motor.avaliar(fen, { profundidade, multipv: MULTIPV, signal: opcoes.signal })
    const principal = fim ? linhaDeFimDePartida(fen) : linhas[0]
    if (!principal) throw new Error(`O motor não devolveu linhas para a posição ${k}`)
    linhasPorPosicao[k] = linhas
    principais[k] = principal

    if (k >= 1) {
      const ply = k - 1
      const antes = linhasPorPosicao[ply] ?? []
      const san = sans[ply] ?? ''
      // Se o lance jogado é a primeira linha da posição anterior, a busca daquela linha já viu o
      // resultado do lance. A busca da posição seguinte pode perder um mate (horizonte). Por isso
      // a avaliação do lance vem da linha anterior. Posição final (sem lances) usa a estática.
      const naLinha = fim ? undefined : antes.find((linha) => linha.pv[0] === san)
      // Exceção: se a posição seguinte tem mate achado, vale mais que a linha anterior (busca rasa).
      const apos = naLinha && principal.mate === undefined ? naLinha : principal
      const depois = cpBrancas(apos)
      const melhor = antes[0]?.pv[0]

      const classe = classificar({
        antes,
        depois,
        jogadoEhMelhor: melhor === san,
        cor: cores[ply] ?? 'brancas',
        lancesLegais: legais[ply] ?? 0,
      })

      const lance: LanceAnalisado = {
        ply,
        san,
        avaliacao: apos.avaliacao,
        chanceBrancas: winPercent(depois),
        linhas: antes,
      }
      if (apos.mate !== undefined) lance.mate = apos.mate
      if (classe) lance.classe = classe
      if (melhor !== undefined && melhor !== san) lance.melhor = melhor
      lances.push(lance)
    }

    opcoes.aoProgredir?.(k + 1, n + 1, [...lances])
  }

  const inicial = principais[0]
  const winPercents = [
    winPercent(cpBrancas(inicial ?? { avaliacao: 0 })),
    ...lances.map((lance) => lance.chanceBrancas),
  ]

  return {
    partidaId: partida.id,
    motor: MOTOR_NOME,
    profundidade,
    avaliacaoInicial: inicial?.avaliacao ?? 0,
    lances,
    brancas: resumirLado(lances, 'brancas', winPercents),
    pretas: resumirLado(lances, 'pretas', winPercents),
    concluidaEm: Date.now(),
  }
}
