import { useCallback, useEffect, useRef, useState } from 'react'
import { analisarPartida, MOTOR_NOME, type Avaliador } from '../core/engine/analisar'
import type { AnalisePartida, LanceAnalisado, Partida } from '../core/types'
import { lerAnalise, lerPartida, salvarAnalise } from './banco'
import { recarregarBiblioteca } from './biblioteca'
import { Motor } from './motor'

/** Profundidade do Stockfish nas análises salvas. */
export const PROFUNDIDADE_ANALISE = 14

export type ResultadoAnalise =
  { estado: 'nao-encontrada' } | { estado: 'pronta'; partida: Partida; analise: AnalisePartida }

export interface ProgressoAnalise {
  partida: Partida
  /** Lances analisados até agora (parcial). */
  lances: LanceAnalisado[]
  /** Média de segundos por meio-lance avaliado até agora. */
  segundosPorLance: number
}

/** Fonte do motor para a análise: pega o motor (criando se preciso) e descarta um motor quebrado. */
export interface MotorAnalise {
  obter(): Avaliador
  /** Encerra o motor atual; a próxima chamada a `obter` cria um novo. */
  descartar(): void
}

export interface OpcoesObterAnalise {
  /** Ignora a análise salva e refaz com a profundidade completa (a nova substitui a antiga). */
  refazer?: boolean
  motor: MotorAnalise
  signal?: AbortSignal
  aoProgredir?: (progresso: ProgressoAnalise) => void
}

/**
 * Lê a análise salva da partida ou, se não houver, analisa, salva e atualiza a biblioteca. Sem
 * React: `useAnalise` usa esta função. Cancelar lança AbortError e não salva nada. Outra falha
 * descarta o motor, para que a próxima tentativa use um Worker novo.
 */
export async function obterAnalise(
  id: string,
  opcoes: OpcoesObterAnalise,
): Promise<ResultadoAnalise> {
  const partida = await lerPartida(id)
  if (!partida) return { estado: 'nao-encontrada' }

  const salva = await lerAnalise(id, MOTOR_NOME)
  if (salva && !opcoes.refazer) return { estado: 'pronta', partida, analise: salva }

  if (opcoes.signal?.aborted) throw new DOMException('Análise cancelada', 'AbortError')
  // Aviso antes do motor responder: a tela mostra "0 de N" enquanto o Stockfish aquece.
  opcoes.aoProgredir?.({ partida, lances: [], segundosPorLance: 0 })

  const inicio = Date.now()
  let analise: AnalisePartida
  try {
    analise = await analisarPartida(partida, opcoes.motor.obter(), {
      profundidade: PROFUNDIDADE_ANALISE,
      signal: opcoes.signal,
      aoProgredir: (feitos, _total, lances) => {
        opcoes.aoProgredir?.({
          partida,
          lances,
          segundosPorLance: (Date.now() - inicio) / 1000 / Math.max(1, feitos),
        })
      },
    })
  } catch (erro: unknown) {
    if (!opcoes.signal?.aborted) opcoes.motor.descartar()
    throw erro
  }
  await salvarAnalise(analise)
  await recarregarBiblioteca()
  return { estado: 'pronta', partida, analise }
}

/** Um Motor para todas as partidas: criado na primeira análise, mantido vivo depois. */
let motorCompartilhado: Motor | undefined

const motorPartilhado: MotorAnalise = {
  obter() {
    motorCompartilhado ??= Motor.criar()
    return motorCompartilhado
  },
  descartar() {
    motorCompartilhado?.encerrar()
    motorCompartilhado = undefined
  },
}

export type FaseAnalise = 'carregando' | 'nao-encontrada' | 'analisando' | 'pronta' | 'erro'

export interface EstadoAnalise {
  fase: FaseAnalise
  partida?: Partida
  /** Lances analisados até agora: parcial em 'analisando', todos em 'pronta'. */
  lances: LanceAnalisado[]
  /** Análise completa, em 'pronta' (quando foi salva agora ou já existia). */
  analise?: AnalisePartida
  segundosPorLance: number
  /** Parar foi pedido: o parcial continua na tela e não é salvo. */
  parado: boolean
  parar: () => void
  /** Refaz a análise depois de um erro. */
  tentar: () => void
  /** Refaz com a profundidade completa uma análise rápida (do lote). */
  refazer: () => void
}

type EstadoInterno = Omit<EstadoAnalise, 'parar' | 'tentar' | 'refazer'> & { id: string }

const ESTADO_INICIAL: Omit<EstadoAnalise, 'parar' | 'tentar' | 'refazer'> = {
  fase: 'carregando',
  lances: [],
  segundosPorLance: 0,
  parado: false,
}

/**
 * Estado da análise de uma partida, reativo. Troca de id cancela a análise anterior. O estado guarda
 * o id a que pertence: ao trocar de partida, o anterior deixa de valer sem precisar zerá-lo.
 */
export function useAnalise(partidaId: string): EstadoAnalise {
  const [estado, setEstado] = useState<EstadoInterno | undefined>(undefined)
  const [tentativa, setTentativa] = useState(0)
  const pararRef = useRef<() => void>(() => undefined)
  const refazerRef = useRef(false)

  useEffect(() => {
    const controle = new AbortController()
    let ativo = true
    const publicar = (novo: Omit<EstadoAnalise, 'parar' | 'tentar' | 'refazer'>) =>
      setEstado({ ...novo, id: partidaId })

    pararRef.current = () => {
      if (controle.signal.aborted) return
      setEstado((atual) =>
        atual && atual.fase === 'analisando' ? { ...atual, parado: true } : atual,
      )
      controle.abort()
    }

    const refazer = refazerRef.current
    refazerRef.current = false
    obterAnalise(partidaId, {
      refazer,
      motor: motorPartilhado,
      signal: controle.signal,
      aoProgredir: (progresso) => {
        if (!ativo || controle.signal.aborted) return
        publicar({
          fase: 'analisando',
          partida: progresso.partida,
          lances: progresso.lances,
          segundosPorLance: progresso.segundosPorLance,
          parado: false,
        })
      },
    })
      .then((resultado) => {
        if (!ativo) return
        if (resultado.estado === 'nao-encontrada') {
          publicar({ ...ESTADO_INICIAL, fase: 'nao-encontrada' })
          return
        }
        publicar({
          fase: 'pronta',
          partida: resultado.partida,
          lances: resultado.analise.lances,
          analise: resultado.analise,
          segundosPorLance: 0,
          parado: false,
        })
      })
      .catch((erro: unknown) => {
        // Parar cancela com AbortError: o parcial já está na tela e continua lá.
        if (!ativo || controle.signal.aborted) return
        console.error('Falha ao analisar a partida.', erro)
        publicar({ ...ESTADO_INICIAL, fase: 'erro' })
      })

    return () => {
      ativo = false
      controle.abort()
    }
  }, [partidaId, tentativa])

  const parar = useCallback(() => pararRef.current(), [])
  const tentar = useCallback(() => {
    // Volta a "carregando" e roda a análise de novo.
    setEstado(undefined)
    setTentativa((n) => n + 1)
  }, [])
  const refazer = useCallback(() => {
    refazerRef.current = true
    setEstado(undefined)
    setTentativa((n) => n + 1)
  }, [])
  const { id: _id, ...visivel } =
    estado?.id === partidaId ? estado : { ...ESTADO_INICIAL, id: partidaId }
  return { ...visivel, parar, tentar, refazer }
}
