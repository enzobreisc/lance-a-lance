import { Chess } from 'chess.js'
import type { Cor, Partida, Resultado } from '../types'

export type Placar = Partida['placar']

const MES = /^(\d{4})-(\d{2})$/

/** Intervalo UTC de um mês 'aaaa-mm': `desde` é o primeiro ms, `ate` é o último ms (inclusive). */
export function intervaloDoMes(mes: string): { desde: number; ate: number } {
  const m = MES.exec(mes)
  const numero = Number(m?.[2])
  if (!m || numero < 1 || numero > 12) throw new RangeError(`Mês inválido: ${mes}`)
  const ano = Number(m[1])
  return { desde: Date.UTC(ano, numero - 1, 1), ate: Date.UTC(ano, numero, 1) - 1 }
}

/** Nomes de usuário comparam sem diferença de maiúsculas. Nome vazio nunca confere. */
export function mesmoUsuario(nome: string | undefined, usuario: string): boolean {
  const alvo = usuario.trim().toLowerCase()
  return alvo !== '' && nome !== undefined && nome.trim().toLowerCase() === alvo
}

/** Cor do usuário na partida, ou `undefined` quando ele não jogou. */
export function corDoUsuario(
  brancas: string | undefined,
  pretas: string | undefined,
  usuario: string,
): Cor | undefined {
  if (mesmoUsuario(brancas, usuario)) return 'brancas'
  if (mesmoUsuario(pretas, usuario)) return 'pretas'
  return undefined
}

/** Resultado do ponto de vista de `cor`, a partir do placar. Empate para qualquer outro valor. */
export function resultadoDoPlacar(placar: Placar, cor: Cor): Resultado {
  if (placar !== '1-0' && placar !== '0-1') return 'empate'
  return (placar === '1-0') === (cor === 'brancas') ? 'vitoria' : 'derrota'
}

/**
 * Reproduz os lances com chess.js. Devolve a lista em SAN canônico, ou `undefined` se algum lance
 * for ilegal.
 */
export function replayarLances(lances: readonly string[]): string[] | undefined {
  const xadrez = new Chess()
  try {
    for (const san of lances) xadrez.move(san)
  } catch {
    return undefined
  }
  return xadrez.history()
}

/** Valor de tag PGN, descartando vazio e `?`. */
export function valorUtil(valor: string | undefined): string | undefined {
  const limpo = valor?.trim()
  return limpo && limpo !== '?' ? limpo : undefined
}

/** Rating de tag PGN (`WhiteElo` etc.), quando for número. */
export function ratingDe(valor: string | undefined): number | undefined {
  return valor !== undefined && /^\d+$/.test(valor) ? Number(valor) : undefined
}

/**
 * Início a partir das tags UTCDate e UTCTime ('aaaa.mm.dd', 'hh:mm:ss'). Sem as duas, `undefined`.
 */
export function inicioUtc(data: string | undefined, hora: string | undefined): number | undefined {
  const d = /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(data ?? '')
  const h = /^(\d{2}):(\d{2}):(\d{2})$/.exec(hora ?? '')
  if (!d || !h) return undefined
  return Date.UTC(
    Number(d[1]),
    Number(d[2]) - 1,
    Number(d[3]),
    Number(h[1]),
    Number(h[2]),
    Number(h[3]),
  )
}

/** Hash estável de um texto: duas passadas de FNV-1a de 32 bits, com bases diferentes (64 bits). */
export function hashTexto(texto: string): string {
  return fnv1a(texto, 0x811c9dc5) + fnv1a(texto, 0x9747b28c)
}

function fnv1a(texto: string, semente: number): string {
  let hash = semente
  for (let i = 0; i < texto.length; i++) {
    hash ^= texto.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}
