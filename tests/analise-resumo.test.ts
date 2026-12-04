import { describe, expect, it } from 'vitest'
import type { AnalisePartida, Partida, Ritmo } from '../src/core/types'
import { interpolate } from '../src/i18n'
import analise from '../src/i18n/analise'
import {
  formatarPv,
  montarDados,
  visaoDeAnalise,
  type Traduzir,
} from '../src/screens/Analise/dados'

const tPt: Traduzir = (chave, vars) => interpolate(analise.pt[chave], vars)
const tEn: Traduzir = (chave, vars) => interpolate(analise.en[chave], vars)

function partida(ritmo: Ritmo): Partida {
  return {
    id: 'lichess:r',
    fonte: 'lichess',
    brancas: { nome: 'tabiya_rio' },
    pretas: { nome: 'Ana Lima' },
    cor: 'brancas',
    placar: '1-0',
    resultado: 'vitoria',
    tempo: '5+3',
    ritmo,
    lances: ['e4', 'e5'],
  }
}

const ESTAT = {
  precisao: 83.0905446,
  perdaMedia: 60.647,
  fortes: 1,
  imprecisoes: 0,
  erros: 2,
  errosGraves: 1,
}

function analisePronta(linhas: string[] = ['e4']): AnalisePartida {
  return {
    partidaId: 'lichess:r',
    motor: 'Stockfish 19 lite',
    profundidade: 14,
    avaliacaoInicial: 0,
    lances: [
      {
        ply: 0,
        san: 'e4',
        avaliacao: 0.2,
        chanceBrancas: 55,
        linhas: [{ avaliacao: 0.2, pv: linhas }],
      },
      { ply: 1, san: 'e5', avaliacao: 0.2, chanceBrancas: 55, linhas: [] },
    ],
    brancas: ESTAT,
    pretas: ESTAT,
    concluidaEm: 1,
  }
}

describe('estatísticas da partida real', () => {
  it('arredonda precisão e perda média para inteiros, como a fixture', () => {
    const dados = montarDados(partida('blitz'), visaoDeAnalise(analisePronta()), tPt)
    expect(dados.estatisticas.brancas.precisao).toBe(83)
    expect(dados.estatisticas.brancas.perdaMedia).toBe(61)
    expect(dados.estatisticas.pretas.erros).toBe(2)
  })
})

describe('trilha por ritmo', () => {
  const casos: [Ritmo, string, string][] = [
    ['bullet', 'Biblioteca / Partidas de bullet', 'Library / Bullet games'],
    ['blitz', 'Biblioteca / Partidas de blitz', 'Library / Blitz games'],
    ['rapida', 'Biblioteca / Partidas rápidas', 'Library / Rapid games'],
    ['classica', 'Biblioteca / Partidas clássicas', 'Library / Classical games'],
    ['diaria', 'Biblioteca / Partidas diárias', 'Library / Daily games'],
  ]
  for (const [ritmo, pt, en] of casos) {
    it(`${ritmo} tem a trilha em PT e EN`, () => {
      const visao = visaoDeAnalise(analisePronta())
      expect(montarDados(partida(ritmo), visao, tPt).trilha).toBe(pt)
      expect(montarDados(partida(ritmo), visao, tEn).trilha).toBe(en)
    })
  }
})

describe('linhas do motor', () => {
  it('cortam a variante em no máximo 6 meios-lances', () => {
    const longa = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7']
    expect(formatarPv(longa.slice(0, 6), 0)).toBe('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6')

    const dados = montarDados(partida('blitz'), visaoDeAnalise(analisePronta(longa)), tPt)
    expect(dados.posicoes?.[0]?.linhas[0]?.pv).toBe('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6')
  })
})
