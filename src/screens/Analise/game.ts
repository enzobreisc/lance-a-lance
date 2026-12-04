import { Chess } from 'chess.js'
import type { Locale } from '../../i18n'
import type { AnaliseKey } from '../../i18n/analise'
import type { Classe, PartidaDados } from './fixtures'

export type Orientacao = 'white' | 'black'

export interface Posicao {
  fen: string
  /** Casas do lance que levou a esta posição (ausente no lance 0). */
  de?: string
  para?: string
  /** Número do lance (1 para os dois primeiros meio-lances). */
  numero: number
  /** Cor que jogou o lance que levou a esta posição. */
  cor: 'w' | 'b'
  san?: string
}

export interface PartidaMontada {
  dados: PartidaDados
  /** Meio-lances (plies) da partida. */
  total: number
  /** Lances completos. */
  lancesTotal: number
  /** Índice = meio-lance. posicoes[0] é a posição inicial. */
  posicoes: Posicao[]
  /** Índice = meio-lance. avaliacoes[0] é a posição inicial. */
  avaliacoes: number[]
  /** Índice = meio-lance. Para o lance 0 fica indefinido. */
  classes: (Classe | undefined)[]
}

/** Calcula todas as posições da partida com chess.js. Lança erro se um lance for ilegal. */
export function montarPartida(dados: PartidaDados): PartidaMontada {
  const chess = new Chess()
  const posicoes: Posicao[] = [{ fen: chess.fen(), numero: 1, cor: 'w' }]
  const avaliacoes: number[] = [dados.avaliacaoInicial]
  const classes: (Classe | undefined)[] = [undefined]

  dados.lances.forEach((lance, indice) => {
    const movimento = chess.move(lance.san)
    posicoes.push({
      fen: chess.fen(),
      de: movimento.from,
      para: movimento.to,
      numero: Math.ceil((indice + 1) / 2),
      cor: movimento.color,
      san: movimento.san,
    })
    avaliacoes.push(lance.avaliacao)
    classes.push(lance.classe)
  })

  return {
    dados,
    total: dados.lances.length,
    lancesTotal: Math.ceil(dados.lances.length / 2),
    posicoes,
    avaliacoes,
    classes,
  }
}

/** Converte as letras de peça do SAN inglês para a notação do idioma (Cf3 em pt). */
export function sanLocal(san: string, t: (key: AnaliseKey) => string): string {
  const letra = san.charAt(0)
  if ('KQRBN'.includes(letra) && letra !== '') {
    return t(`peca.${letra}` as AnaliseKey) + san.slice(1)
  }
  return san
}

/** Rótulo do lance com número: "9... b5" para as pretas, "10. Cxb5" para as brancas. */
export function rotuloLance(posicao: Posicao, t: (key: AnaliseKey) => string): string {
  if (!posicao.san) return ''
  const lance = sanLocal(posicao.san, t)
  return posicao.cor === 'w' ? `${posicao.numero}. ${lance}` : `${posicao.numero}... ${lance}`
}

/**
 * Avaliação em peões com sinal, ex.: "+3.9" ou "−1.2". Nulo quando ainda não foi analisada. Com
 * `mate` (mate em N, das brancas), mostra "M3" ou "−M3" no lugar do valor de ±10 peões.
 */
export function formatarAvaliacao(valor: number | null, mate?: number): string {
  if (valor === null) return '—'
  if (mate !== undefined) {
    const negativo = mate < 0 || (mate === 0 && valor < 0)
    return `${negativo ? '−' : ''}M${Math.abs(mate)}`
  }
  if (valor > 0) return `+${valor.toFixed(1)}`
  if (valor < 0) return `−${Math.abs(valor).toFixed(1)}`
  return '0.0'
}

/** Avaliação para leitura de tela: vírgula decimal em português, ponto em inglês. */
export function formatarAvaliacaoAria(valor: number | null, locale: Locale, mate?: number): string {
  const texto = formatarAvaliacao(valor, mate)
  return locale === 'pt' ? texto.replace('.', ',') : texto
}

/** Mate da posição `ply` (só depois de analisada). A posição inicial nunca tem mate. */
export function mateEm(
  partida: PartidaMontada,
  ply: number,
  analisadas: number,
): number | undefined {
  return ply >= 1 && ply <= analisadas ? partida.dados.lances[ply - 1]?.mate : undefined
}

/** Percentual de branco na barra de avaliação (sigmoide, calibrada com os mockups). */
export function percentualBrancas(valor: number): number {
  return 100 / (1 + Math.exp(-0.465 * valor))
}

/** Limita a avaliação a ±5 peões, como no gráfico. */
export function limitarAvaliacao(valor: number): number {
  return Math.max(-5, Math.min(5, valor))
}

/** Avaliação do meio-lance, ou nulo enquanto ele não foi analisado. */
export function avaliacaoEm(
  partida: PartidaMontada,
  ply: number,
  analisadas: number,
): number | null {
  return ply <= analisadas ? (partida.avaliacoes[ply] ?? null) : null
}

/** Classe do meio-lance, só depois que ele foi analisado. */
export function classeEm(
  partida: PartidaMontada,
  ply: number,
  analisadas: number,
): Classe | undefined {
  return ply >= 1 && ply <= analisadas ? partida.classes[ply] : undefined
}

/** Casas de origem e destino de um lance legal a partir de uma posição (usado pela seta). */
export function casasDoLance(fen: string, san: string): { de: string; para: string } | null {
  try {
    const movimento = new Chess(fen).move(san)
    return { de: movimento.from, para: movimento.to }
  } catch {
    // chess.js lança erro para SAN ilegal: a seta simplesmente não aparece.
    return null
  }
}

/** Posição de um meio-lance. Fora da partida é erro de programação. */
export function posicaoEm(partida: PartidaMontada, ply: number): Posicao {
  const posicao = partida.posicoes[ply]
  if (!posicao) throw new Error(`meio-lance fora da partida: ${ply}`)
  return posicao
}
