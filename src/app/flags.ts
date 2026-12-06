/**
 * Flags de funcionalidade por versão. Uma tela ou bloco que ainda não existe fica atrás da flag e
 * só é ligado quando a versão chega. Para experimentar no navegador, grave em
 * `localStorage['lal-flags']` um JSON como `{"lote":true}`.
 */
export const FLAGS_PADRAO = {
  /** 0.3: análise em lote (já lançada). */
  lote: true,
  /** 0.4: Perfil completo (fases, padrões de erro, evolução). */
  perfil: false,
  /** 2.0: Treinar. */
  treinar: false,
  /** 3.0: Jogar. */
  jogar: false,
} as const

export type Flag = keyof typeof FLAGS_PADRAO

const CHAVE = 'lal-flags'

/** Lê os ajustes locais. Qualquer erro ou valor que não seja booleano é ignorado. */
export function lerAjustes(texto: string | null | undefined): Partial<Record<Flag, boolean>> {
  if (!texto) return {}
  try {
    const bruto: unknown = JSON.parse(texto)
    if (typeof bruto !== 'object' || bruto === null) return {}
    const ajustes: Partial<Record<Flag, boolean>> = {}
    for (const flag of Object.keys(FLAGS_PADRAO) as Flag[]) {
      const valor = (bruto as Record<string, unknown>)[flag]
      if (typeof valor === 'boolean') ajustes[flag] = valor
    }
    return ajustes
  } catch {
    return {}
  }
}

/** A funcionalidade está ligada? O ajuste local vale mais que o padrão da versão. */
export function ativa(flag: Flag): boolean {
  let texto: string | null = null
  try {
    texto = globalThis.localStorage?.getItem(CHAVE) ?? null
  } catch {
    // Armazenamento indisponível: vale o padrão.
  }
  return lerAjustes(texto)[flag] ?? FLAGS_PADRAO[flag]
}
