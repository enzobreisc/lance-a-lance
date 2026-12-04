import { describe, expect, it } from 'vitest'
import type { AnalisePartida, LanceAnalisado, Partida, ResumoLado } from '../src/core/types'
import { interpolate } from '../src/i18n'
import analise from '../src/i18n/analise'
import { montarPartida } from '../src/screens/Analise/game'
import {
  formatarPv,
  infoPosicao,
  montarDados,
  visaoDeAnalise,
  visaoParcial,
  type Traduzir,
} from '../src/screens/Analise/dados'
import type { PartidaDados } from '../src/screens/Analise/fixtures'

const tPt: Traduzir = (chave, vars) => interpolate(analise.pt[chave], vars)

function partida(overrides: Partial<Partida> = {}): Partida {
  return {
    id: 'lichess:abc',
    fonte: 'lichess',
    inicio: Date.UTC(2026, 2, 14, 12),
    brancas: { nome: 'tabiya_rio', rating: 1800 },
    pretas: { nome: 'Ana Lima' },
    cor: 'brancas',
    placar: '1-0',
    resultado: 'vitoria',
    tempo: '5+3',
    ritmo: 'blitz',
    lances: ['e4', 'e5', 'Nf3'],
    abertura: {
      eco: 'C44',
      nome: "King's Pawn Game",
      familia: "King's Pawn Game",
      variante: '',
      profundidade: 3,
    },
    ...overrides,
  }
}

const RESUMO: ResumoLado = {
  precisao: 90,
  perdaMedia: 12,
  fortes: 1,
  imprecisoes: 0,
  erros: 0,
  errosGraves: 0,
}

/** Análise de 'e4 e5 Nf3': o lance e5 é um erro e o melhor era Nf3. */
function analisePronta(): AnalisePartida {
  const lances: LanceAnalisado[] = [
    {
      ply: 0,
      san: 'e4',
      avaliacao: 0.3,
      chanceBrancas: 55,
      linhas: [
        { avaliacao: 0.3, pv: ['e4', 'e5'] },
        { avaliacao: 0.1, pv: ['d4'] },
      ],
    },
    {
      ply: 1,
      san: 'e5',
      avaliacao: 0.9,
      chanceBrancas: 65,
      classe: 'erro',
      melhor: 'Nf3',
      linhas: [
        { avaliacao: 0.1, pv: ['Nf3', 'Nc6'] },
        { avaliacao: -0.2, pv: ['d4'] },
      ],
    },
    {
      ply: 2,
      san: 'Nf3',
      avaliacao: 0.9,
      chanceBrancas: 65,
      linhas: [{ avaliacao: 0.9, pv: ['Nc6', 'Bb5'] }],
    },
  ]
  return {
    partidaId: 'lichess:abc',
    motor: 'Stockfish 19 lite',
    profundidade: 14,
    avaliacaoInicial: 0.2,
    lances,
    brancas: RESUMO,
    pretas: { ...RESUMO, perdaMedia: 60, erros: 1 },
    concluidaEm: 1,
  }
}

describe('formatarPv', () => {
  it('numera a partir das brancas e repete o número antes de cada lance branco', () => {
    expect(formatarPv(['Nxb5', 'cxb5', 'Bxb5+'], 18)).toBe('10. Nxb5 cxb5 11. Bxb5+')
  })

  it('começa com reticências quando as pretas jogam primeiro', () => {
    expect(formatarPv(['cxb5', 'Bxb5+'], 17)).toBe('9... cxb5 10. Bxb5+')
  })

  it('devolve vazio para uma variante vazia', () => {
    expect(formatarPv([], 4)).toBe('')
  })
})

describe('montarDados, análise completa', () => {
  it('mapeia cabeçalho, lances, classes e estatísticas da partida real', () => {
    const dados = montarDados(partida(), visaoDeAnalise(analisePronta()), tPt)

    expect(dados.brancas).toBe('tabiya_rio')
    expect(dados.pretas).toBe('Ana Lima')
    expect(dados.pretasCurto).toBe('Ana')
    expect(dados.eco).toBe('C44')
    expect(dados.abertura).toBe("King's Pawn Game")
    expect(dados.local).toBe('Lichess')
    expect(dados.evento).toBe('')
    expect(dados.ano).toBe(2026)
    expect(dados.resultado).toBe('1-0')
    expect(dados.avaliacaoInicial).toBe(0.2)
    expect(dados.lanceInicial).toBe(0)
    expect(dados.motor.nome).toBe('Stockfish 19 lite')
    expect(dados.motor.profundidade).toBe(14)
    expect(dados.estatisticas.brancas).toEqual(RESUMO)
    expect(dados.lances.map((l) => l.san)).toEqual(['e4', 'e5', 'Nf3'])
    expect(dados.lances[1]).toEqual({
      san: 'e5',
      avaliacao: 0.9,
      classe: 'erro',
      comentario: 'Melhor era Cf3.',
    })
    expect(dados.lances[0]).toEqual({ san: 'e4', avaliacao: 0.3 })
  })

  it('traduz a letra da peça no comentário conforme o idioma', () => {
    const tEn: Traduzir = (chave, vars) => interpolate(analise.en[chave], vars)
    const dados = montarDados(
      partida({ lances: ['e4', 'e5', 'Nf3'] }),
      visaoDeAnalise(analisePronta()),
      tEn,
    )
    expect(dados.lances[1]?.comentario).toBe('Best was Nf3.')
  })

  it('usa o local e a abertura da partida quando existem', () => {
    const dados = montarDados(
      partida({ local: 'Paris', evento: 'Ópera Italiana', abertura: undefined }),
      visaoDeAnalise(analisePronta()),
      tPt,
    )
    expect(dados.local).toBe('Paris')
    expect(dados.evento).toBe('Ópera Italiana')
    expect(dados.eco).toBe('—')
    expect(dados.abertura).toBe('—')
  })

  it('deixa o ano vazio quando a partida não tem data', () => {
    const dados = montarDados(partida({ inicio: undefined }), visaoDeAnalise(analisePronta()), tPt)
    expect(dados.ano).toBeUndefined()
  })

  it('dá a cada posição o melhor lance e as linhas formatadas com números de lance', () => {
    const dados = montarDados(partida(), visaoDeAnalise(analisePronta()), tPt)
    const posicoes = dados.posicoes ?? []

    expect(posicoes).toHaveLength(4)
    expect(posicoes[0]).toEqual({
      melhor: 'e4',
      linhas: [
        { avaliacao: 0.3, pv: '1. e4 e5' },
        { avaliacao: 0.1, pv: '1. d4' },
      ],
    })
    // Posição 1 (as pretas jogam): melhor é Nf3 e as linhas começam com "1... ".
    expect(posicoes[1]?.melhor).toBe('Nf3')
    expect(posicoes[1]?.linhas[0]).toEqual({ avaliacao: 0.1, pv: '1... Nf3 2. Nc6' })
    expect(posicoes[1]?.linhas[1]?.pv).toBe('1... d4')
  })

  it('na posição final, mostra as últimas linhas disponíveis e nenhum melhor lance', () => {
    const dados = montarDados(partida(), visaoDeAnalise(analisePronta()), tPt)
    const final = dados.posicoes?.[3]
    expect(final?.melhor).toBeUndefined()
    // Sem lance seguinte, as linhas são as da posição anterior (Nf3), numeradas a partir dela.
    expect(final?.linhas[0]?.pv).toBe('2. Nc6 Bb5')
  })

  it('produz uma partida que o montador de tabuleiro aceita', () => {
    const dados = montarDados(partida(), visaoDeAnalise(analisePronta()), tPt)
    const montada = montarPartida(dados)
    expect(montada.total).toBe(3)
    expect(montada.posicoes[3]?.san).toBe('Nf3')
  })
})

describe('montarDados, análise parcial', () => {
  it('deixa os lances ainda não analisados sem avaliação visível e sem resumo', () => {
    const completa = analisePronta()
    const visao = visaoParcial('Stockfish 19 lite', 14, completa.lances.slice(0, 1), 1.5)
    const dados = montarDados(partida(), visao, tPt)

    expect(dados.lances[0]).toEqual({ san: 'e4', avaliacao: 0.3 })
    expect(dados.lances[1]).toEqual({ san: 'e5', avaliacao: 0 })
    expect(dados.estatisticas.brancas.precisao).toBe(0)
    expect(dados.motor.progresso).toEqual({ profundidade: 14, segundosPorLance: 1.5 })
    // Posições ainda não analisadas não têm linhas nem melhor lance.
    expect(dados.posicoes?.[2]).toEqual({ linhas: [] })
    expect(dados.posicoes?.[0]?.melhor).toBe('e4')
  })

  it('tira a avaliação inicial da melhor linha da posição 0', () => {
    const visao = visaoParcial('Stockfish 19 lite', 14, analisePronta().lances.slice(0, 1))
    expect(visao.avaliacaoInicial).toBe(0.3)
    expect(visaoParcial('Stockfish 19 lite', 14, []).avaliacaoInicial).toBe(0)
  })
})

describe('infoPosicao', () => {
  it('na partida de exemplo, usa as linhas da fixture e o melhor lance dela', () => {
    const dadosExemplo: PartidaDados = {
      brancas: 'A',
      pretas: 'B',
      pretasCurto: 'B',
      eco: 'C41',
      abertura: 'x',
      local: 'y',
      ano: 1858,
      evento: 'z',
      resultado: '1-0',
      avaliacaoInicial: 0,
      lanceInicial: 0,
      lances: [],
      motor: {
        profundidade: 18,
        linhas: [{ avaliacao: 3.9, pv: '10. Nxb5' }],
        progresso: { profundidade: 16, segundosPorLance: 2 },
      },
      melhor: { ply: 18, lance: 'Nxb5' },
      estatisticas: {
        brancas: {
          precisao: 1,
          perdaMedia: 1,
          fortes: 0,
          imprecisoes: 0,
          erros: 0,
          errosGraves: 0,
        },
        pretas: { precisao: 1, perdaMedia: 1, fortes: 0, imprecisoes: 0, erros: 0, errosGraves: 0 },
      },
    }
    expect(infoPosicao(dadosExemplo, 3)).toEqual({
      linhas: [{ avaliacao: 3.9, pv: '10. Nxb5' }],
      melhor: 'Nxb5',
    })
  })

  it('nas partidas reais, usa as linhas e o melhor lance da posição pedida', () => {
    const dados = montarDados(partida(), visaoDeAnalise(analisePronta()), tPt)
    expect(infoPosicao(dados, 1).melhor).toBe('Nf3')
    expect(infoPosicao(dados, 3).melhor).toBeUndefined()
    expect(infoPosicao(dados, 99)).toEqual({ linhas: [] })
  })
})
