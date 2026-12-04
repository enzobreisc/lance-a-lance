/**
 * Identificação de aberturas pela base do Lichess (`base.json`, gerado por
 * `scripts/gerar-aberturas.mjs`). Fonte: lichess-org/chess-openings, licença CC0 1.0.
 */
import { Chess } from 'chess.js'
import type { AberturaIdentificada } from '../types'

/** EPD (quatro primeiros campos do FEN) → [eco, nome]. */
export type BaseAberturas = Record<string, [string, string]>

/** Limite de meio-lances percorridos na identificação. */
const LIMITE_MEIO_LANCES = 40

let base: Promise<BaseAberturas> | undefined

/** Carrega a base de aberturas uma vez e reaproveita a mesma promessa. */
export function carregarBase(): Promise<BaseAberturas> {
  // O JSON importado é inferido com arrays (string[]), não tuplas: a conversão passa por unknown.
  base ??= import('./base.json').then((modulo) => modulo.default as unknown as BaseAberturas)
  return base
}

/** EPD de um FEN: os quatro primeiros campos (peças, vez, roque, en passant). */
export function epd(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ')
}

/**
 * Percorre os lances (SAN) e devolve a posição mais profunda que está na base. Um lance inválido
 * interrompe a leitura. Sem nenhuma posição reconhecida, devolve undefined.
 */
export function identificar(
  base: BaseAberturas,
  lances: string[],
): AberturaIdentificada | undefined {
  const partida = new Chess()
  let achada: AberturaIdentificada | undefined

  const limite = Math.min(lances.length, LIMITE_MEIO_LANCES)
  for (let i = 0; i < limite; i++) {
    try {
      partida.move(lances[i] ?? '')
    } catch {
      break
    }
    const entrada = base[epd(partida.fen())]
    if (entrada) {
      const [eco, nome] = entrada
      const corte = nome.indexOf(': ')
      achada = {
        eco,
        nome,
        familia: corte === -1 ? nome : nome.slice(0, corte),
        variante: corte === -1 ? '' : nome.slice(corte + 2),
        profundidade: i + 1,
      }
    }
  }

  return achada
}
