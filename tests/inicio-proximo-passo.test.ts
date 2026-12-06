import { describe, expect, it } from 'vitest'
import type { AnalisePartida, Partida } from '../src/core/types'
import { MINIMO_PARA_ENTENDER, proximoPasso, trilha } from '../src/screens/Inicio/proximoPasso'

function partida(id: string): Partida {
  return {
    id,
    fonte: 'lichess',
    brancas: { nome: 'a' },
    pretas: { nome: 'b' },
    cor: 'brancas',
    placar: '1-0',
    resultado: 'vitoria',
    tempo: '5+3',
    ritmo: 'blitz',
    lances: [],
  }
}

const analise = (partidaId: string) => ({ partidaId }) as AnalisePartida

describe('proximoPasso', () => {
  it('has no card without games', () => {
    expect(proximoPasso([], new Map())).toBeUndefined()
  })

  it('offers the most recent game without analysis', () => {
    const jogos = [partida('a'), partida('b'), partida('c')]
    const analises = new Map([['a', analise('a')]])
    expect(proximoPasso(jogos, analises)).toEqual({ tipo: 'analisar', partidaId: 'b' })
  })

  it('offers a review of the latest game when everything is analysed', () => {
    const jogos = [partida('a'), partida('b')]
    const analises = new Map([
      ['a', analise('a')],
      ['b', analise('b')],
    ])
    expect(proximoPasso(jogos, analises)).toEqual({ tipo: 'rever', partidaId: 'a' })
  })
})

describe('trilha', () => {
  it('locks Entender until enough games are analysed', () => {
    const etapas = trilha(248, MINIMO_PARA_ENTENDER - 1, false)
    expect(etapas.map((e) => e.estado)).toEqual(['feito', 'agora', 'travado', 'travado'])
  })

  it('moves the current step to Entender when everything is analysed', () => {
    const etapas = trilha(30, 30, false)
    expect(etapas.map((e) => e.estado)).toEqual(['feito', 'feito', 'agora', 'travado'])
  })

  it('unlocks Entender while analysis is still pending', () => {
    const etapas = trilha(100, 25, false)
    expect(etapas.map((e) => e.estado)).toEqual(['feito', 'agora', 'pendente', 'travado'])
  })

  it('opens Treinar only when the flag is on', () => {
    expect(trilha(30, 30, true)[3]?.estado).toBe('pendente')
  })
})
