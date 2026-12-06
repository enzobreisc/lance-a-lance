import { useCallback, useState } from 'react'

export type ModoAnalise = 'leitura' | 'detalhe'

const CHAVE = 'lal-modo-analise'

function lerModo(): ModoAnalise {
  try {
    return globalThis.localStorage?.getItem(CHAVE) === 'detalhe' ? 'detalhe' : 'leitura'
  } catch {
    return 'leitura'
  }
}

/** Modo da Análise (Leitura é o padrão), lembrado entre visitas. */
export function useModoAnalise(): [ModoAnalise, (modo: ModoAnalise) => void] {
  const [modo, setModoEstado] = useState<ModoAnalise>(lerModo)
  const setModo = useCallback((proximo: ModoAnalise) => {
    setModoEstado(proximo)
    try {
      globalThis.localStorage?.setItem(CHAVE, proximo)
    } catch {
      // Sem armazenamento, o modo vale só nesta visita.
    }
  }, [])
  return [modo, setModo]
}
