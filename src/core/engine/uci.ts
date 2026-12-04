/** Linha `info` do Stockfish (UCI), já lida. Pontuação do ponto de vista de quem joga. */
export interface InfoUci {
  profundidade: number
  /** Número da linha (multipv); 1 quando o motor não envia o campo. */
  multipv: number
  /** Pontuação em centipeões, quando não é mate. */
  cp?: number
  /** Mate em N (negativo: quem joga está sendo mateado). */
  mate?: number
  /** Variante principal em UCI (ex.: 'e2e4'). */
  pv: string[]
}

/** Linha `bestmove` do Stockfish. */
export interface BestmoveUci {
  /** Lance em UCI. */
  lance: string
  ponder?: string
}

function inteiro(texto: string | undefined): number | undefined {
  if (texto === undefined || !/^-?\d+$/.test(texto)) return undefined
  return Number(texto)
}

/**
 * Lê uma linha `info` do Stockfish. Retorna undefined para linhas sem profundidade, sem pontuação
 * ou sem variante (ex.: `info string`), e para limites (`lowerbound`/`upperbound`), que não são
 * avaliações finais.
 */
export function lerInfo(linha: string): InfoUci | undefined {
  const tokens = linha.trim().split(/\s+/)
  if (tokens[0] !== 'info') return undefined

  let profundidade: number | undefined
  let multipv = 1
  let cp: number | undefined
  let mate: number | undefined
  let pv: string[] | undefined

  for (let i = 1; i < tokens.length; i++) {
    const token = tokens[i]
    switch (token) {
      case 'string':
        return undefined
      case 'lowerbound':
      case 'upperbound':
        return undefined
      case 'depth':
        profundidade = inteiro(tokens[i + 1])
        i++
        break
      case 'multipv':
        multipv = inteiro(tokens[i + 1]) ?? 1
        i++
        break
      case 'score': {
        const tipo = tokens[i + 1]
        const valor = inteiro(tokens[i + 2])
        if (tipo === 'cp') cp = valor
        else if (tipo === 'mate') mate = valor
        i += 2
        break
      }
      case 'pv':
        pv = tokens.slice(i + 1)
        i = tokens.length
        break
      default:
        // Outros campos (seldepth, nodes, nps, time...) trazem um valor numérico que é ignorado.
        break
    }
  }

  if (profundidade === undefined || (cp === undefined && mate === undefined)) return undefined
  if (pv === undefined || pv.length === 0) return undefined

  const info: InfoUci = { profundidade, multipv, pv }
  if (cp !== undefined) info.cp = cp
  if (mate !== undefined) info.mate = mate
  return info
}

/** Lê a linha `bestmove`. Retorna undefined quando o motor não tem lance (`(none)`). */
export function lerBestmove(linha: string): BestmoveUci | undefined {
  const tokens = linha.trim().split(/\s+/)
  if (tokens[0] !== 'bestmove') return undefined
  const lance = tokens[1]
  if (!lance || lance === '(none)') return undefined
  const resultado: BestmoveUci = { lance }
  if (tokens[2] === 'ponder' && tokens[3]) resultado.ponder = tokens[3]
  return resultado
}
