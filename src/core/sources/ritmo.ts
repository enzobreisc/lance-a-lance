import type { Ritmo } from '../types'

/** Duração estimada do controle: base + 40 × incremento, em segundos (docs/mvp.md). */
function duracaoEstimada(baseSegundos: number, incrementoSegundos: number): number {
  return baseSegundos + 40 * incrementoSegundos
}

/**
 * Categoria de ritmo pela duração estimada: `< 180` bullet, `< 480` blitz, `< 1500` rápida, o resto
 * clássica. Partidas diárias não passam por aqui (ver `interpretarControle`).
 */
export function classificarRitmo(baseSegundos: number, incrementoSegundos: number): Ritmo {
  const duracao = duracaoEstimada(baseSegundos, incrementoSegundos)
  if (duracao < 180) return 'bullet'
  if (duracao < 480) return 'blitz'
  if (duracao < 1500) return 'rapida'
  return 'classica'
}

/** Texto do controle, em minutos + segundos de incremento: `'3+2'`, `'15+10'`, `'½+0'` (30 s). */
export function textoTempo(baseSegundos: number, incrementoSegundos: number): string {
  return `${textoMinutos(baseSegundos)}+${incrementoSegundos}`
}

/** Texto de partida diária, em dias por lance: `'1d'`, `'3d'`. */
export function textoDiaria(dias: number): string {
  return `${Number(dias.toFixed(2))}d`
}

/**
 * Interpreta o controle de tempo de um PGN ou da API do Chess.com.
 * - `'300+2'` → 5+2, blitz; `'600'` → 10+0, rápida.
 * - `'1/86400'` (um lance por dia) → diária, `'1d'`.
 * - `'40/7200:1800'` (lances por período) → usa o primeiro período como base, sem incremento.
 * - ausente, `'-'` ou ilegível → tempo `'?'` e ritmo clássica (decisão do MVP para o PGN).
 */
export function interpretarControle(controle: string | undefined): { tempo: string; ritmo: Ritmo } {
  const texto = controle?.trim() ?? ''
  const diaria = /^1\/(\d+)$/.exec(texto)
  if (diaria?.[1] !== undefined) {
    return { tempo: textoDiaria(Number(diaria[1]) / 86400), ritmo: 'diaria' }
  }
  const simples = /^(\d+)(?:\+(\d+))?$/.exec(texto)
  if (simples?.[1] !== undefined) {
    const base = Number(simples[1])
    const incremento = Number(simples[2] ?? 0)
    return { tempo: textoTempo(base, incremento), ritmo: classificarRitmo(base, incremento) }
  }
  const periodo = /^\d+\/(\d+)/.exec(texto)
  if (periodo?.[1] !== undefined) {
    const base = Number(periodo[1])
    return { tempo: textoTempo(base, 0), ritmo: classificarRitmo(base, 0) }
  }
  return { tempo: '?', ritmo: 'classica' }
}

function textoMinutos(segundos: number): string {
  const minutos = segundos / 60
  if (minutos === 0.5) return '½'
  return String(Number(minutos.toFixed(2)))
}
