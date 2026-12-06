/** Última partida aberta na Análise, para o bloco "Continue de onde parou" da Início. */
export interface Continuar {
  partidaId: string
  /** Meio-lance em que o usuário parou. */
  ply: number
  /** Momentos da Leitura que ele já viu, e quantos existem. */
  vistos: number
  total: number
}

const CHAVE = 'lal-continuar'

export function lerContinuar(): Continuar | undefined {
  try {
    const texto = globalThis.localStorage?.getItem(CHAVE)
    if (!texto) return undefined
    const bruto: unknown = JSON.parse(texto)
    if (typeof bruto !== 'object' || bruto === null) return undefined
    const { partidaId, ply, vistos, total } = bruto as Record<string, unknown>
    if (typeof partidaId !== 'string' || partidaId === '') return undefined
    if (![ply, vistos, total].every((n) => typeof n === 'number' && Number.isInteger(n) && n >= 0))
      return undefined
    return { partidaId, ply: ply as number, vistos: vistos as number, total: total as number }
  } catch {
    return undefined
  }
}

export function gravarContinuar(valor: Continuar): void {
  try {
    globalThis.localStorage?.setItem(CHAVE, JSON.stringify(valor))
  } catch {
    // Sem armazenamento, o bloco só deixa de aparecer.
  }
}
