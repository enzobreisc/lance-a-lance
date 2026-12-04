import { useCallback, useEffect, useState } from 'react'

const TICK_MS = 100

/**
 * Progresso falso da análise: avança do zero até `total` meio-lances em `duracaoMs`.
 * `parar` congela o progresso. O timer é cancelado na limpeza.
 */
export function useProgressoAnalise(total: number, duracaoMs: number) {
  const [decorrido, setDecorrido] = useState(0)
  const [parado, setParado] = useState(false)

  useEffect(() => {
    if (parado || decorrido >= duracaoMs) return
    const timer = setTimeout(() => {
      setDecorrido((atual) => Math.min(duracaoMs, atual + TICK_MS))
    }, TICK_MS)
    return () => clearTimeout(timer)
  }, [decorrido, parado, duracaoMs])

  const analisadas = Math.min(total, Math.floor((decorrido / duracaoMs) * total))
  const parar = useCallback(() => setParado(true), [])

  return { analisadas, emAnalise: analisadas < total, parado, parar }
}

function ehCampoEditavel(alvo: EventTarget | null): boolean {
  if (!(alvo instanceof HTMLElement)) return false
  return alvo.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(alvo.tagName)
}

/** Meio-lance atual, com as ações de navegação e as setas ← e → do teclado. */
export function useNavegacao(total: number, inicial: number) {
  const [ply, setPly] = useState(inicial)

  const irPara = useCallback(
    (destino: number) => setPly(Math.max(0, Math.min(total, destino))),
    [total],
  )

  useEffect(() => {
    function aoTecla(evento: KeyboardEvent) {
      if (evento.altKey || evento.ctrlKey || evento.metaKey || ehCampoEditavel(evento.target))
        return
      if (evento.key === 'ArrowLeft') setPly((atual) => Math.max(0, atual - 1))
      if (evento.key === 'ArrowRight') setPly((atual) => Math.min(total, atual + 1))
    }
    window.addEventListener('keydown', aoTecla)
    return () => window.removeEventListener('keydown', aoTecla)
  }, [total])

  return {
    ply,
    primeiro: () => irPara(0),
    anterior: () => irPara(ply - 1),
    proximo: () => irPara(ply + 1),
    ultimo: () => irPara(total),
    irPara,
  }
}
