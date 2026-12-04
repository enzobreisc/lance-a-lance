import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { carregarBase, epd, identificar } from '../src/core/aberturas/identificar'

const NAJDORF = ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6']

/** Primeiros `n` lances legais, sempre o primeiro da lista (determinístico). */
function lancesLegais(n: number): string[] {
  const partida = new Chess()
  const lances: string[] = []
  for (let i = 0; i < n && !partida.isGameOver(); i++) {
    const [primeiro] = partida.moves()
    if (!primeiro) break
    partida.move(primeiro)
    lances.push(primeiro)
  }
  return lances
}

describe('carregarBase', () => {
  it('carrega a base real e reaproveita a mesma promessa', async () => {
    const a = carregarBase()
    expect(carregarBase()).toBe(a)
    const base = await a
    expect(Object.keys(base).length).toBeGreaterThan(3000)
  })
})

describe('epd', () => {
  it('mantém só os quatro primeiros campos do FEN', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1'
    expect(epd(fen)).toBe('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3')
  })
})

describe('identificar', () => {
  it('reconhece a Najdorf e separa família e variante', async () => {
    const base = await carregarBase()
    expect(identificar(base, NAJDORF)).toEqual({
      eco: 'B90',
      nome: 'Sicilian Defense: Najdorf Variation',
      familia: 'Sicilian Defense',
      variante: 'Najdorf Variation',
      profundidade: 10,
    })
  })

  it('reconhece a posição por transposição (1.Nf3 d5 2.d4 chega à Zukertort de 1.d4)', async () => {
    const base = await carregarBase()
    expect(identificar(base, ['Nf3', 'd5', 'd4'])).toEqual({
      eco: 'D02',
      nome: "Queen's Pawn Game: Zukertort Variation",
      familia: "Queen's Pawn Game",
      variante: 'Zukertort Variation',
      profundidade: 3,
    })
  })

  it('usa a posição mais profunda da base e não a primeira', async () => {
    const base = await carregarBase()
    const so = identificar(base, ['e4'])
    const completo = identificar(base, NAJDORF)
    expect(so?.nome).toBe("King's Pawn Game")
    expect(so?.familia).toBe("King's Pawn Game")
    expect(so?.variante).toBe('')
    expect(so?.profundidade).toBe(1)
    expect(completo?.profundidade).toBeGreaterThan(so?.profundidade ?? 0)
  })

  it('para no primeiro lance inválido', async () => {
    const base = await carregarBase()
    expect(identificar(base, [...NAJDORF, 'Zz9', 'e4'])).toEqual(identificar(base, NAJDORF))
  })

  it('lê no máximo 40 meio-lances', async () => {
    const base = await carregarBase()
    const longa = lancesLegais(60)
    expect(longa).toHaveLength(60)
    const achada = identificar(base, longa)
    expect(identificar(base, longa.slice(0, 40))).toEqual(achada)
    expect(achada?.profundidade ?? 0).toBeLessThanOrEqual(40)
  })

  it('lista vazia não identifica nada', async () => {
    const base = await carregarBase()
    expect(identificar(base, [])).toBeUndefined()
  })
})
