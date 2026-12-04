import { useEffect, useState } from 'react'
import { Chess } from 'chess.js'

/** Duração do ciclo do mockup: a animação repete a cada 16 s. */
export const CICLO_MS = 16_000
/** Instante do primeiro lance (k = 0). */
export const PRIMEIRO_LANCE_MS = 1_200
/** Intervalo entre o começo de um lance e o seguinte. */
export const PASSO_LANCE_MS = 1_050

export interface Posicao {
  fen: string
  /** Casas de origem e destino do último lance, em `[origem, destino]`. */
  lastMove?: [string, string]
}

/** Instante, em ms dentro do ciclo, em que o lance k começa. */
export function instanteDoLance(k: number): number {
  return PRIMEIRO_LANCE_MS + k * PASSO_LANCE_MS
}

/** Posição inicial seguida da posição após cada lance. Posição n = n lances aplicados. */
export function montarPosicoes(lances: readonly string[]): Posicao[] {
  const chess = new Chess()
  const posicoes: Posicao[] = [{ fen: chess.fen() }]
  for (const san of lances) {
    const lance = chess.move(san)
    posicoes.push({ fen: chess.fen(), lastMove: [lance.from, lance.to] })
  }
  return posicoes
}

export function posicaoEm(posicoes: readonly Posicao[], aplicados: number): Posicao {
  const posicao = posicoes[aplicados]
  if (!posicao) throw new RangeError(`posição ${aplicados} fora da partida`)
  return posicao
}

function mediaReduzida(): MediaQueryList | undefined {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
  return window.matchMedia('(prefers-reduced-motion: reduce)')
}

export function useReduzirMovimento(): boolean {
  const [reduzir, setReduzir] = useState(() => mediaReduzida()?.matches === true)

  useEffect(() => {
    const media = mediaReduzida()
    if (!media) return
    const aoMudar = () => setReduzir(media.matches)
    media.addEventListener('change', aoMudar)
    return () => media.removeEventListener('change', aoMudar)
  }, [])

  return reduzir
}

/**
 * Dirige a reprodução: `aplicados` conta os lances já feitos no ciclo atual e `ciclo` sobe
 * a cada 16 s. Com movimento reduzido, mostra a posição final, sem timers.
 */
export function useReplay(totalLances: number): { ciclo: number; aplicados: number } {
  const reduzir = useReduzirMovimento()
  const [estado, setEstado] = useState({ ciclo: 0, aplicados: 0 })
  const { ciclo } = estado

  useEffect(() => {
    if (reduzir) return
    const timers: number[] = []
    for (let k = 0; k < totalLances; k++) {
      timers.push(
        window.setTimeout(() => setEstado((e) => ({ ...e, aplicados: k + 1 })), instanteDoLance(k)),
      )
    }
    timers.push(
      window.setTimeout(() => setEstado((e) => ({ ciclo: e.ciclo + 1, aplicados: 0 })), CICLO_MS),
    )
    return () => timers.forEach((id) => window.clearTimeout(id))
  }, [reduzir, totalLances, ciclo])

  // Aba em segundo plano pausa os timers; ao voltar, recomeça o ciclo para não mostrar lances atrasados.
  useEffect(() => {
    const aoVoltar = () => {
      if (document.visibilityState === 'visible') {
        setEstado((e) => ({ ciclo: e.ciclo + 1, aplicados: 0 }))
      }
    }
    document.addEventListener('visibilitychange', aoVoltar)
    return () => document.removeEventListener('visibilitychange', aoVoltar)
  }, [])

  return reduzir ? { ciclo, aplicados: totalLances } : estado
}
