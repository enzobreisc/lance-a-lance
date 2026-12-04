import { Chess } from 'chess.js'

/** Letras de peça em SAN inglês (a notação interna dos dados). */
export type LetraPeca = 'N' | 'B' | 'R' | 'Q' | 'K'

/** Nome da peça na língua da tela (ex.: 'C' para cavalo em português). */
export type NomePeca = (peca: LetraPeca) => string

/** Traduz a letra inicial de um lance SAN: Nf3 vira Cf3 em português. Roques e peões ficam. */
export function localizarLance(san: string, nomePeca: NomePeca): string {
  const match = /^([NBRQK])(.*)$/.exec(san)
  if (!match) return san
  return `${nomePeca(match[1] as LetraPeca)}${match[2] ?? ''}`
}

/**
 * Lance numerado. `indice` é a posição do lance na partida (0 = primeiro lance das brancas):
 * lances das brancas ganham "3.", lances das pretas ganham "3...".
 */
export function formatarLance(indice: number, san: string, nomePeca: NomePeca): string {
  const numero = Math.floor(indice / 2) + 1
  const lance = localizarLance(san, nomePeca)
  return indice % 2 === 0 ? `${numero}. ${lance}` : `${numero}... ${lance}`
}

/** Sequência de lances como no mockup: "1. e4 c5 2. Cf3 d6". */
export function formatarLinha(lances: readonly string[], nomePeca: NomePeca): string {
  return lances
    .map((san, indice) => {
      const lance = localizarLance(san, nomePeca)
      return indice % 2 === 0 ? `${Math.floor(indice / 2) + 1}. ${lance}` : lance
    })
    .join(' ')
}

export interface Posicao {
  fen: string
  /** Casas de origem e destino do último lance. */
  ultimo?: [string, string]
}

/** Posição depois de jogar a sequência de lances (SAN inglês) a partir do início. */
export function posicao(lances: readonly string[]): Posicao {
  const chess = new Chess()
  let ultimo: [string, string] | undefined
  for (const san of lances) {
    const lance = chess.move(san)
    ultimo = [lance.from, lance.to]
  }
  return { fen: chess.fen(), ultimo }
}
