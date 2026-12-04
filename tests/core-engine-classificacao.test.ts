import { describe, expect, it } from 'vitest'
import {
  classificar,
  classificarPerda,
  cpBrancas,
  cpDeLinha,
  precisaoLance,
  precisaoPartida,
  resumirLado,
  winPercent,
  winningChances,
} from '../src/core/engine/classificacao'
import type { LanceAnalisado, LinhaMotor } from '../src/core/types'

const linha = (avaliacao: number, pv: string[] = ['e4']): LinhaMotor => ({ avaliacao, pv })

describe('winningChances e winPercent', () => {
  it('é zero no empate', () => {
    expect(winningChances(0)).toBe(0)
    expect(winPercent(0)).toBe(50)
  })

  it('calcula a chance para 100 cp (≈ 0.18205, não 0.1838)', () => {
    expect(winningChances(100)).toBeCloseTo(0.18205179, 7)
    expect(winPercent(100)).toBeCloseTo(59.1025897, 5)
  })

  it('é simétrica e limita cp a ±1000', () => {
    expect(winningChances(-100)).toBeCloseTo(-winningChances(100), 12)
    expect(winningChances(2000)).toBe(winningChances(1000))
    expect(winningChances(-2000)).toBe(winningChances(-1000))
  })
})

describe('cpDeLinha', () => {
  it('converte mate positivo e negativo em ±1000', () => {
    expect(cpDeLinha({ mate: 3 })).toBe(1000)
    expect(cpDeLinha({ mate: -3 })).toBe(-1000)
  })

  it('trata mate 0 como derrota de quem joga', () => {
    expect(cpDeLinha({ mate: 0 })).toBe(-1000)
  })

  it('usa cp e limita a ±1000', () => {
    expect(cpDeLinha({ cp: -35 })).toBe(-35)
    expect(cpDeLinha({ cp: 2000 })).toBe(1000)
  })
})

describe('cpBrancas', () => {
  it('usa o ponto de vista das brancas, com mate em ±1000', () => {
    expect(cpBrancas(linha(0.35))).toBe(35)
    expect(cpBrancas({ avaliacao: 10, mate: 2 })).toBe(1000)
    expect(cpBrancas({ avaliacao: -10, mate: -2 })).toBe(-1000)
    expect(cpBrancas({ avaliacao: 10, mate: 0 })).toBe(1000)
    expect(cpBrancas({ avaliacao: -10, mate: 0 })).toBe(-1000)
  })
})

describe('precisaoLance', () => {
  it('vale 100 quando não há piora', () => {
    expect(precisaoLance(60, 60)).toBe(100)
    expect(precisaoLance(50, 60)).toBe(100)
  })

  it('segue a fórmula do lila (60 → 50)', () => {
    const esperado = 103.1668100711649 * Math.exp(-0.4354415386753951) - 3.166924740191411 + 1
    expect(precisaoLance(60, 50)).toBeCloseTo(esperado, 9)
    expect(precisaoLance(60, 50)).toBeCloseTo(64.5798284, 6)
  })

  it('fica entre 0 e 100', () => {
    expect(precisaoLance(100, 0)).toBeGreaterThanOrEqual(0)
    expect(precisaoLance(100, 0)).toBeLessThanOrEqual(100)
  })
})

describe('classificarPerda (limiares)', () => {
  it('imprecisão em 0.1, erro em 0.2 e erro grave em 0.3, inclusive', () => {
    expect(classificarPerda(0.1)).toBe('imp')
    expect(classificarPerda(0.2)).toBe('erro')
    expect(classificarPerda(0.3)).toBe('grave')
    expect(classificarPerda(0.5)).toBe('grave')
  })

  it('não classifica quedas menores que 0.1', () => {
    expect(classificarPerda(0.099)).toBeUndefined()
    expect(classificarPerda(0)).toBeUndefined()
  })
})

describe('classificar', () => {
  it('lance grave das brancas (queda de ~0.39)', () => {
    expect(
      classificar({
        antes: [linha(0.2), linha(0)],
        depois: -200,
        jogadoEhMelhor: false,
        cor: 'brancas',
        lancesLegais: 20,
      }),
    ).toBe('grave')
  })

  it('erro, imprecisão e nenhuma classe nas faixas intermediárias', () => {
    const base = { antes: [linha(0.2), linha(0)], jogadoEhMelhor: false, cor: 'brancas' as const }
    expect(classificar({ ...base, depois: -100, lancesLegais: 20 })).toBe('erro')
    expect(classificar({ ...base, depois: -60, lancesLegais: 20 })).toBe('imp')
    expect(classificar({ ...base, depois: 10, lancesLegais: 20 })).toBeUndefined()
  })

  it('mede a queda do ponto de vista das pretas', () => {
    expect(
      classificar({
        antes: [linha(0.2), linha(0)],
        depois: 200,
        jogadoEhMelhor: false,
        cor: 'pretas',
        lancesLegais: 20,
      }),
    ).toBe('grave')
  })

  it('forte: é o melhor lance e a segunda linha perde 0.2 ou mais', () => {
    expect(
      classificar({
        antes: [linha(0.2, ['e4']), linha(-2, ['d4'])],
        depois: 20,
        jogadoEhMelhor: true,
        cor: 'brancas',
        lancesLegais: 20,
      }),
    ).toBe('forte')
  })

  it('não é forte quando a segunda linha perde menos de 0.2', () => {
    expect(
      classificar({
        antes: [linha(0.2, ['e4']), linha(-0.6, ['d4'])],
        depois: 20,
        jogadoEhMelhor: true,
        cor: 'brancas',
        lancesLegais: 20,
      }),
    ).toBeUndefined()
  })

  it('não é forte com um só lance legal', () => {
    expect(
      classificar({
        antes: [linha(0.2, ['e4']), linha(-2, ['d4'])],
        depois: 20,
        jogadoEhMelhor: true,
        cor: 'brancas',
        lancesLegais: 1,
      }),
    ).toBeUndefined()
  })

  it('não é forte quando a posição anterior já estava decidida (winPercent ≥ 97)', () => {
    expect(
      classificar({
        antes: [linha(10, ['Qh5']), linha(-2, ['d4'])],
        depois: 1000,
        jogadoEhMelhor: true,
        cor: 'brancas',
        lancesLegais: 20,
      }),
    ).toBeUndefined()
  })

  it('sem linhas antes não classifica', () => {
    expect(
      classificar({ antes: [], depois: 0, jogadoEhMelhor: false, cor: 'brancas', lancesLegais: 1 }),
    ).toBeUndefined()
  })
})

describe('precisaoPartida', () => {
  it('partida sem queda de chance dá 100', () => {
    expect(precisaoPartida([50, 50, 50, 50, 50], 'brancas')).toBeCloseTo(100, 9)
    expect(precisaoPartida([50, 50, 50, 50, 50], 'pretas')).toBeCloseTo(100, 9)
  })

  it('com um único lance, a precisão é a do lance', () => {
    expect(precisaoPartida([50, 40], 'brancas')).toBeCloseTo(precisaoLance(50, 40), 9)
  })

  it('lance de preto usa a chance do preto', () => {
    // Lance 0 é das brancas (50 → 40). Lance 1 é do preto: 60 → 40 na visão dele.
    expect(precisaoPartida([50, 40, 60], 'pretas')).toBeCloseTo(precisaoLance(60, 40), 9)
  })

  it('aceita precisão 0 de um lance com piso 1 na média harmônica', () => {
    // Um único lance com precisão 0: média ponderada 0, harmônica 1/max(1, 0) = 1; resultado 0.5.
    expect(precisaoPartida([100, 0], 'brancas')).toBeCloseTo(0.5, 9)
  })

  it('janelas seguem o lila: as primeiras são cópias de wp.take(janela)', () => {
    // 30 valores → janela 2 (sem padding). 101 valores → janela 8: a referência abaixo monta
    // as janelas como List.fill(6)(wp.take(8)) ::: wp.sliding(8) e aplica o mesmo peso.
    const wp = Array.from({ length: 101 }, (_, i) => 50 + 40 * Math.sin(i / 3))
    const janela = 8
    const janelas: number[][] = [
      ...Array.from({ length: janela - 2 }, () => wp.slice(0, janela)),
      ...Array.from({ length: wp.length - janela + 1 }, (_, k) => wp.slice(k, k + janela)),
    ]
    const dp = (v: number[]): number => {
      const m = v.reduce((a, b) => a + b, 0) / v.length
      return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length)
    }
    let somaPeso = 0
    let somaPonderada = 0
    let somaInversos = 0
    let quantidade = 0
    janelas.forEach((j, i) => {
      if (i % 2 !== 0) return
      const peso = Math.max(0.5, Math.min(12, dp(j)))
      const acc = precisaoLance(wp[i] ?? 0, wp[i + 1] ?? 0)
      somaPeso += peso
      somaPonderada += peso * acc
      somaInversos += 1 / Math.max(1, acc)
      quantidade++
    })
    const esperado = (somaPonderada / somaPeso + quantidade / somaInversos) / 2
    expect(janelas).toHaveLength(wp.length - 1)
    expect(precisaoPartida(wp, 'brancas')).toBeCloseTo(esperado, 9)
  })

  it('cor sem lances tem precisão 0', () => {
    expect(precisaoPartida([50], 'brancas')).toBe(0)
  })

  it('aceita precisão 0 de um lance sem divisão por zero', () => {
    const valor = precisaoPartida([100, 0, 0], 'brancas')
    expect(Number.isFinite(valor)).toBe(true)
  })
})

describe('resumirLado', () => {
  it('conta classes e calcula a perda média do lado', () => {
    const lances: LanceAnalisado[] = [
      {
        ply: 0,
        san: 'f3',
        avaliacao: -2,
        chanceBrancas: 17,
        classe: 'grave',
        melhor: 'e4',
        linhas: [linha(0.2, ['e4'])],
      },
      {
        ply: 1,
        san: 'e5',
        avaliacao: -2,
        chanceBrancas: 17,
        linhas: [linha(-2, ['e5'])],
      },
      {
        ply: 2,
        san: 'Nc3',
        avaliacao: -2,
        chanceBrancas: 17,
        classe: 'forte',
        linhas: [linha(-2, ['Nc3'])],
      },
    ]
    const resumo = resumirLado(lances, 'brancas', [50, 17, 17, 17])
    expect(resumo.errosGraves).toBe(1)
    expect(resumo.fortes).toBe(1)
    expect(resumo.erros).toBe(0)
    expect(resumo.imprecisoes).toBe(0)
    // Só os lances das brancas (ply 0 e 2) entram: (20 − (−200)) = 220 e 0, média 110.
    expect(resumo.perdaMedia).toBeCloseTo((220 + 0) / 2, 9)
  })

  it('perda média é zero sem lances da cor', () => {
    expect(resumirLado([], 'pretas', [50])).toEqual({
      precisao: 0,
      perdaMedia: 0,
      fortes: 0,
      imprecisoes: 0,
      erros: 0,
      errosGraves: 0,
    })
  })
})

describe('forte exige que a avaliação se mantenha', () => {
  it('não marca forte quando a posição seguinte revela um mate contra quem jogou', () => {
    const classe = classificar({
      antes: [
        { avaliacao: 2.44, pv: ['Nxd7'] },
        { avaliacao: 11.09, pv: ['Qxd7'] },
      ],
      depois: 1000,
      jogadoEhMelhor: true,
      cor: 'pretas',
      lancesLegais: 2,
    })
    expect(classe).not.toBe('forte')
  })
})
