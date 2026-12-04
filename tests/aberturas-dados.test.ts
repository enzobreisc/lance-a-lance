import { describe, expect, it } from 'vitest'
import type { AberturaIdentificada, Cor, Partida, Resultado } from '../src/core/types'
import { agregarAberturas, MAXIMO_VARIANTES, piorAbertura } from '../src/screens/Aberturas/dados'
import type { Abertura } from '../src/screens/Aberturas/fixtures'
import { jogos, resultadoAbertura } from '../src/screens/Aberturas/calculos'

const ROTULOS = { outras: 'Outras', posicaoBase: 'Posição base' }

function aberturaDe(nome: string, profundidade: number, eco: string): AberturaIdentificada {
  const separador = nome.indexOf(': ')
  return {
    eco,
    nome,
    familia: separador < 0 ? nome : nome.slice(0, separador),
    variante: separador < 0 ? '' : nome.slice(separador + 2),
    profundidade,
  }
}

let sequencia = 0

interface Opcoes {
  cor?: Cor
  resultado: Resultado
  lances: string[]
  /** Nome da base (`familia` ou `familia: variante`). Sem ele, a partida não está identificada. */
  nome?: string
  profundidade?: number
  eco?: string
}

function partida(opcoes: Opcoes): Partida {
  sequencia++
  const { nome } = opcoes
  return {
    id: `lichess:${sequencia}`,
    fonte: 'lichess',
    brancas: { nome: opcoes.cor === 'brancas' ? 'eu' : 'outro' },
    pretas: { nome: opcoes.cor === 'pretas' || opcoes.cor === undefined ? 'eu' : 'outro' },
    cor: opcoes.cor ?? 'pretas',
    placar: '1-0',
    resultado: opcoes.resultado,
    tempo: '5+3',
    ritmo: 'blitz',
    lances: opcoes.lances,
    abertura:
      nome === undefined
        ? undefined
        : aberturaDe(nome, opcoes.profundidade ?? opcoes.lances.length, opcoes.eco ?? 'B90'),
  }
}

const NAJDORF = ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6']
const SICILIANA = 'Sicilian Defense'
const NAJDORF_NOME = 'Sicilian Defense: Najdorf Variation'
const ALAPIN_NOME = 'Sicilian Defense: Alapin Variation'

/** Siciliana das pretas: Najdorf 3 (1-1-1, lance Nf3 em 2 e Nc3 em 1), Alapin 2 (vitórias), base 2. */
function sicilianasPretas(): Partida[] {
  return [
    partida({ resultado: 'vitoria', lances: NAJDORF, nome: NAJDORF_NOME, profundidade: 10 }),
    partida({ resultado: 'empate', lances: NAJDORF, nome: NAJDORF_NOME, profundidade: 10 }),
    partida({
      resultado: 'derrota',
      lances: ['e4', 'c5', 'Nc3', 'Nc6', 'g3', 'g6', 'Bg2', 'Bg7'],
      nome: NAJDORF_NOME,
      profundidade: 8,
    }),
    partida({
      resultado: 'vitoria',
      lances: ['e4', 'c5', 'c3', 'Nf6'],
      nome: ALAPIN_NOME,
      profundidade: 4,
    }),
    partida({
      resultado: 'vitoria',
      lances: ['e4', 'c5', 'c3', 'd5'],
      nome: ALAPIN_NOME,
      profundidade: 4,
    }),
    // Base da família: a mais curta (2 meios-lances) é a que vale.
    partida({
      resultado: 'derrota',
      lances: ['e4', 'c5', 'Nf3', 'Nc6'],
      nome: SICILIANA,
      profundidade: 4,
    }),
    partida({
      resultado: 'vitoria',
      lances: ['e4', 'c5', 'd4', 'cxd4'],
      nome: SICILIANA,
      profundidade: 2,
    }),
  ]
}

describe('agregarAberturas', () => {
  it('counts wins, draws and losses from the user point of view', () => {
    const [siciliana] = agregarAberturas(sicilianasPretas(), ROTULOS).pretas
    expect(siciliana?.nome).toBe(SICILIANA)
    expect(resultadoAbertura(siciliana!)).toEqual({ vitorias: 4, empates: 1, derrotas: 2 })
    expect(jogos(resultadoAbertura(siciliana!))).toBe(7)
  })

  it('ignores games without an identified opening', () => {
    const partidas = [
      ...sicilianasPretas(),
      partida({ resultado: 'vitoria', lances: ['h4', 'h5'] }),
    ]
    const pretas = agregarAberturas(partidas, ROTULOS).pretas
    expect(pretas.reduce((total, a) => total + jogos(resultadoAbertura(a)), 0)).toBe(7)
  })

  it('sorts variants by games, most played first', () => {
    const [siciliana] = agregarAberturas(sicilianasPretas(), ROTULOS).pretas
    // Empate de partidas (2) entre a base e a Alapin: a base vem primeiro (chave vazia).
    expect(siciliana?.variantes.map((v) => v.nome)).toEqual([
      'Najdorf Variation',
      'Posição base',
      'Alapin Variation',
    ])
    expect(siciliana?.variantes.map((v) => jogos(v))).toEqual([3, 2, 2])
  })

  it('uses the base moves of the shortest identified game of the family', () => {
    const [siciliana] = agregarAberturas(sicilianasPretas(), ROTULOS).pretas
    expect(siciliana?.lances).toEqual(['e4', 'c5'])
    expect(siciliana?.eco).toBe('B90')
  })

  it('takes the variant move as the most common move after the base', () => {
    const [siciliana] = agregarAberturas(sicilianasPretas(), ROTULOS).pretas
    const najdorf = siciliana?.variantes.find((v) => v.nome === 'Najdorf Variation')
    const alapin = siciliana?.variantes.find((v) => v.nome === 'Alapin Variation')
    expect(najdorf?.lance).toBe('Nf3')
    expect(alapin?.lance).toBe('c3')
  })

  it('leaves the base position row without a move', () => {
    const [siciliana] = agregarAberturas(sicilianasPretas(), ROTULOS).pretas
    const base = siciliana?.variantes.find((v) => v.nome === 'Posição base')
    expect(base).toEqual({ nome: 'Posição base', vitorias: 1, empates: 0, derrotas: 1 })
  })

  it('separates the colors and keeps each color only with its own games', () => {
    const partidas = [
      ...sicilianasPretas(),
      partida({
        cor: 'brancas',
        resultado: 'empate',
        lances: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'],
        nome: 'Italian Game: Giuoco Piano',
        profundidade: 6,
      }),
      partida({
        cor: 'brancas',
        resultado: 'empate',
        lances: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'],
        nome: 'Italian Game',
        profundidade: 5,
      }),
    ]
    const { brancas, pretas } = agregarAberturas(partidas, ROTULOS)
    expect(brancas.map((a) => a.nome)).toEqual(['Italian Game'])
    expect(resultadoAbertura(brancas[0]!)).toEqual({ vitorias: 0, empates: 2, derrotas: 0 })
    expect(pretas.map((a) => a.nome)).toEqual([SICILIANA])
  })

  it('returns an empty list for a color without identified games', () => {
    const { brancas, pretas } = agregarAberturas(sicilianasPretas(), ROTULOS)
    expect(brancas).toEqual([])
    expect(pretas).toHaveLength(1)
  })

  it('groups the variants beyond the limit into "Outras"', () => {
    const partidas: Partida[] = [
      partida({
        resultado: 'vitoria',
        lances: ['e4', 'c6'],
        nome: 'Caro-Kann Defense',
        profundidade: 2,
      }),
    ]
    // Nove variantes, a linha k com k partidas: as duas menos jogadas vão para "Outras".
    for (let k = 1; k <= 9; k++) {
      for (let i = 0; i < k; i++) {
        partidas.push(
          partida({
            resultado: 'empate',
            lances: ['e4', 'c6', 'd4', 'd5'],
            nome: `Caro-Kann Defense: Line ${k}`,
            profundidade: 4,
          }),
        )
      }
    }
    const [caro] = agregarAberturas(partidas, ROTULOS).pretas
    expect(MAXIMO_VARIANTES).toBe(8)
    expect(caro?.variantes).toHaveLength(MAXIMO_VARIANTES)
    expect(caro?.variantes.slice(0, 7).map((v) => v.nome)).toEqual([
      'Line 9',
      'Line 8',
      'Line 7',
      'Line 6',
      'Line 5',
      'Line 4',
      'Line 3',
    ])
    const outras = caro?.variantes[MAXIMO_VARIANTES - 1]
    // Linhas 2 (2 empates), 1 (1 empate) e a base (1 vitória): 4 partidas. Lance da linha mais comum.
    expect(outras).toEqual({
      nome: 'Outras',
      lance: 'd4',
      vitorias: 1,
      empates: 2 + 1,
      derrotas: 0,
    })
  })

  it('falls back to the common prefix when no game stops at the family base', () => {
    const partidas = [
      partida({
        resultado: 'vitoria',
        lances: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6'],
        nome: "King's Indian Defense: Classical",
        profundidade: 8,
      }),
      partida({
        resultado: 'derrota',
        lances: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'Be2', 'O-O'],
        nome: "King's Indian Defense: Averbakh",
        profundidade: 8,
      }),
    ]
    const [kid] = agregarAberturas(partidas, ROTULOS).pretas
    expect(kid?.lances).toEqual(['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7'])
    expect(kid?.variantes.map((v) => [v.nome, v.lance])).toEqual([
      ['Averbakh', 'Be2'],
      ['Classical', 'e4'],
    ])
  })
})

describe('piorAbertura', () => {
  const abertura = (
    nome: string,
    vitorias: number,
    empates: number,
    derrotas: number,
  ): Abertura => ({
    eco: 'A00',
    nome,
    curta: nome,
    lances: [],
    variantes: [{ nome: 'x', vitorias, empates, derrotas }],
  })

  it('ignores openings with fewer than 2 games', () => {
    const lista = [
      abertura('Pouco', 0, 0, 1),
      abertura('Muito', 1, 0, 3),
      abertura('Meio', 1, 0, 1),
    ]
    expect(piorAbertura(lista)?.nome).toBe('Muito')
  })

  it('returns undefined when no opening has 2 games', () => {
    expect(piorAbertura([abertura('Um', 1, 0, 0)])).toBeUndefined()
    expect(piorAbertura([])).toBeUndefined()
  })

  it('compares points per game, not raw points, and keeps the first on ties', () => {
    const lista = [
      abertura('Primeira', 2, 0, 0),
      abertura('Segunda', 1, 0, 1),
      abertura('Terceira', 0, 2, 0),
    ]
    // Primeira 100%, Segunda 50%, Terceira 50%: empate fica com a Segunda (vem antes).
    expect(piorAbertura(lista)?.nome).toBe('Segunda')
  })
})
