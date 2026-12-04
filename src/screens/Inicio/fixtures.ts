import { Chess } from 'chess.js'

/** Posição de uma abertura: lances em SAN (notação inglesa) e a casa do último lance. */
export interface PosicaoAbertura {
  codigoEco: string
  lances: readonly string[]
  /** Casas de origem e destino do último lance, ex.: ['f1', 'c4']. */
  ultimoLance?: [string, string]
}

/** Contagem de resultados de uma abertura, com o aproveitamento em porcentagem. */
export interface ResultadosAbertura {
  vitorias: number
  empates: number
  derrotas: number
  aproveitamento: number
}

export interface ExemploInicio {
  posicao: PosicaoAbertura
  resultados: ResultadosAbertura
}

/** Calcula o FEN depois de uma lista de lances em SAN. */
export function fenDeLances(lances: readonly string[]): string {
  const jogo = new Chess()
  for (const lance of lances) jogo.move(lance)
  return jogo.fen()
}

export const exemploInicio: ExemploInicio = {
  posicao: {
    codigoEco: 'C50',
    lances: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'],
    ultimoLance: ['f1', 'c4'],
  },
  resultados: { vitorias: 19, empates: 6, derrotas: 16, aproveitamento: 53 },
}

/** Usuários que o estado de erro reconhece como inexistentes (já normalizados). */
export const USUARIOS_INEXISTENTES = ['naoexiste', 'tabiyario'] as const

/** Confere se o nome digitado é um dos inexistentes, ignorando espaços e maiúsculas. */
export function usuarioInexistente(nome: string): boolean {
  return (USUARIOS_INEXISTENTES as readonly string[]).includes(nome.trim().toLowerCase())
}

/** Sugestão de grafia mostrada no estado de erro. */
export const USUARIO_SUGERIDO = 'tabiya_rio'
