import { describe, expect, it } from 'vitest'
import { escolherMomentos, MAX_MOMENTOS } from '../src/screens/Analise/momentos'
import type { PartidaMontada } from '../src/screens/Analise/game'
import type { Classe } from '../src/screens/Analise/fixtures'

/** Partida sintética: só as avaliações e as classes importam para os momentos. */
function partida(avaliacoes: number[], classes: Record<number, Classe> = {}): PartidaMontada {
  const total = avaliacoes.length - 1
  return {
    total,
    avaliacoes,
    classes: avaliacoes.map((_, i) => classes[i]),
  } as unknown as PartidaMontada
}

const plana = (n: number) => Array.from({ length: n + 1 }, () => 0.2)

describe('escolherMomentos', () => {
  it('returns nothing when the analysis has no moves yet', () => {
    expect(escolherMomentos(partida([0.2]), 0)).toEqual([])
  })

  it('picks the biggest swings, in chronological order, up to the maximum', () => {
    const av = plana(30)
    av[10] = 3 // lance 10: grande salto
    for (let i = 11; i <= 30; i++) av[i] = 3
    av[14] = -2 // queda
    for (let i = 15; i <= 30; i++) av[i] = -2
    av[20] = 4 // salto
    for (let i = 21; i <= 30; i++) av[i] = 4
    av[26] = 0
    for (let i = 27; i <= 30; i++) av[i] = 0
    av[28] = 5
    for (let i = 29; i <= 30; i++) av[i] = 5
    const momentos = escolherMomentos(partida(av), 30)
    expect(momentos.length).toBeLessThanOrEqual(MAX_MOMENTOS)
    expect(momentos).toEqual([...momentos].sort((a, b) => a - b))
    expect(momentos).toContain(14)
  })

  it('ignores opening plies in a long game', () => {
    const av = plana(30)
    av[3] = 2.5
    for (let i = 4; i <= 30; i++) av[i] = 2.5
    av[18] = 6
    for (let i = 19; i <= 30; i++) av[i] = 6
    expect(escolherMomentos(partida(av), 30)).toEqual([18])
  })

  it('counts a classified move even when the swing is small', () => {
    const av = plana(30)
    expect(escolherMomentos(partida(av, { 12: 'forte' }), 30)).toEqual([12])
  })

  it('does not look past the plies analysed so far', () => {
    const av = plana(30)
    av[25] = 5
    for (let i = 26; i <= 30; i++) av[i] = 5
    expect(escolherMomentos(partida(av), 20)).toEqual([])
  })

  it('keeps the best candidate in a quiet game', () => {
    const av = plana(30)
    av[16] = 0.6
    for (let i = 17; i <= 30; i++) av[i] = 0.6
    expect(escolherMomentos(partida(av), 30)).toEqual([16])
  })
})
