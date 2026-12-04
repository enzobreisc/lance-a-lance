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

export interface OpcoesObterAnalise {
  /** Chamado só quando falta análise: o motor é criado nesse momento. */
  motor: () => Avaliador
  signal?: AbortSignal
  aoProgredir?: (progresso: ProgressoAnalise) => void
}

/**
 * Lê a análise salva da partida ou, se não houver, analisa, salva e atualiza a biblioteca. Sem
 * React: `useAnalise` usa esta função. Cancelar lança AbortError e não salva nada.
 */
export async function obterAnalise(
  id: string,
  opcoes: OpcoesObterAnalise,
): Promise<ResultadoAnalise> {
  const partida = await lerPartida(id)
  if (!partida) return { estado: 'nao-encontrada' }

  const salva = await lerAnalise(id, MOTOR_NOME)
  if (salva) return { estado: 'pronta', partida, analise: salva }

  if (opcoes.signal?.aborted) throw new DOMException('Análise cancelada', 'AbortError')
  const inicio = Date.now()
  const analise = await analisarPartida(partida, opcoes.motor(), {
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
  await salvarAnalise(analise)
  await recarregarBiblioteca()
  return { estado: 'pronta', partida, analise }
}

/** Um Motor para todas as partidas: criado na primeira análise, mantido vivo depois. */
let motorCompartilhado: Motor | undefined

function motorPadrao(): Avaliador {
  motorCompartilhado ??= Motor.criar()
  return motorCompartilhado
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
}

type EstadoInterno = Omit<EstadoAnalise, 'parar'> & { id: string }

const ESTADO_INICIAL: Omit<EstadoAnalise, 'parar'> = {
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
  const pararRef = useRef<() => void>(() => undefined)

  useEffect(() => {
    const controle = new AbortController()
    let ativo = true
    const publicar = (novo: Omit<EstadoAnalise, 'parar'>) => setEstado({ ...novo, id: partidaId })

    pararRef.current = () => {
      if (controle.signal.aborted) return
      setEstado((atual) =>
        atual && atual.fase === 'analisando' ? { ...atual, parado: true } : atual,
      )
      controle.abort()
    }

    obterAnalise(partidaId, {
      motor: motorPadrao,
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
  }, [partidaId])

  const parar = useCallback(() => pararRef.current(), [])
  const { id: _id, ...visivel } =
    estado?.id === partidaId ? estado : { ...ESTADO_INICIAL, id: partidaId }
  return { ...visivel, parar }
}
