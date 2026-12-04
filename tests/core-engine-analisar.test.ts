import { describe, expect, it, vi } from 'vitest'
import { analisarPartida } from '../src/core/engine/analisar'
import { winPercent } from '../src/core/engine/classificacao'
import type { LinhaMotor, Partida } from '../src/core/types'

const INICIO = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

function partida(lances: string[]): Partida {
  return {
    id: 'lichess:teste',
    fonte: 'lichess',
    brancas: { nome: 'Ana' },
    pretas: { nome: 'Bia' },
    cor: 'brancas',
    placar: '1-0',
    resultado: 'vitoria',
    tempo: '5+3',
    ritmo: 'blitz',
    lances,
  }
}

/** Scholar's mate: 1.e4 e5 2.Qh5 Nc6 3.Bc4 Nf6 4.Qxf7#. */
const SCHOLAR = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#']

/** Motor falso com avaliação fixa: 0.2 para a posição inicial e 0.3 para as demais. */
function motorFalso(linhasPorFen: Record<string, LinhaMotor[]>, padrao: LinhaMotor[]) {
  return {
    avaliar: vi.fn(async (fen: string) => linhasPorFen[fen] ?? padrao),
  }
}

describe('analisarPartida', () => {
  it('analisa a partida de Scholar com mate no fim (sem chamar o motor na posição final)', async () => {
    const motor = motorFalso({}, [
      { avaliacao: 0.3, pv: ['e4'] },
      { avaliacao: 0.1, pv: ['d4'] },
    ])
    const progresso: Array<[number, number]> = []

    const analise = await analisarPartida(partida(SCHOLAR), motor, {
      profundidade: 12,
      aoProgredir: (feitos, total) => progresso.push([feitos, total]),
    })

    expect(motor.avaliar).toHaveBeenCalledTimes(7)
    expect(analise.partidaId).toBe('lichess:teste')
    expect(analise.motor).toBe('Stockfish 19 lite')
    expect(analise.profundidade).toBe(12)
    expect(analise.avaliacaoInicial).toBe(0.3)
    expect(analise.lances.map((l) => l.san)).toEqual(SCHOLAR)

    const ultimo = analise.lances[6]
    expect(ultimo?.ply).toBe(6)
    expect(ultimo?.san).toBe('Qxf7#')
    expect(ultimo?.avaliacao).toBe(10)
    expect(ultimo?.mate).toBe(0)
    expect(ultimo?.chanceBrancas).toBeCloseTo(97.54, 1)
    expect(ultimo?.classe).toBeUndefined()

    expect(progresso).toHaveLength(8)
    expect(progresso[0]).toEqual([1, 8])
    expect(progresso[7]).toEqual([8, 8])
  })

  it('classifica um lance grave das brancas e indica o melhor lance', async () => {
    const inicio = INICIO
    const depoisF3 = 'rnbqkbnr/pppppppp/8/8/8/5P2/PPPPP1PP/RNBQKBNR b KQkq - 0 1'
    const motor = motorFalso(
      {
        [inicio]: [
          { avaliacao: 0.2, pv: ['e4'] },
          { avaliacao: 0.1, pv: ['d4'] },
        ],
        [depoisF3]: [
          { avaliacao: -2, pv: ['e5'] },
          { avaliacao: -2.5, pv: ['d5'] },
        ],
      },
      [
        { avaliacao: -2, pv: ['e5'] },
        { avaliacao: -2.5, pv: ['d5'] },
      ],
    )

    const analise = await analisarPartida(partida(['f3', 'e5']), motor, {})

    const [f3, e5] = analise.lances
    expect(f3?.san).toBe('f3')
    expect(f3?.classe).toBe('grave')
    expect(f3?.melhor).toBe('e4')
    expect(f3?.linhas).toHaveLength(2)
    expect(e5?.classe).toBeUndefined()
    expect(analise.brancas.errosGraves).toBe(1)
    expect(analise.brancas.precisao).toBeLessThan(100)
    expect(analise.pretas.errosGraves).toBe(0)
  })

  it('lance melhor não vira grave quando a busca seguinte perde o mate (horizonte)', async () => {
    // Antes de f3, a melhor linha é f3 com +11.15 (mate visto). Depois de f3, a busca só acha +2.44.
    const depoisF3 = 'rnbqkbnr/pppppppp/8/8/8/5P2/PPPPP1PP/RNBQKBNR b KQkq - 0 1'
    const motor = motorFalso(
      {
        [INICIO]: [
          { avaliacao: 11.15, pv: ['f3', 'e5'] },
          { avaliacao: 0.1, pv: ['e4'] },
        ],
        [depoisF3]: [
          { avaliacao: 2.44, pv: ['e5'] },
          { avaliacao: 2, pv: ['Nc6'] },
        ],
      },
      [{ avaliacao: 0, pv: [] }],
    )

    const analise = await analisarPartida(partida(['f3', 'e5']), motor, {})

    const [f3, e5] = analise.lances
    expect(f3?.classe).toBeUndefined()
    expect(f3?.avaliacao).toBe(11.15)
    expect(f3?.chanceBrancas).toBeCloseTo(winPercent(1115), 9)
    expect(e5?.classe).toBeUndefined()
    expect(analise.brancas.errosGraves).toBe(0)
  })

  it('mate achado na posição seguinte vale mais que a linha anterior (caso Nxd7)', async () => {
    // Antes de e5, a linha e5 vale +2.44 (sem o mate). Depois de e5, a busca acha mate em 2.
    const motor = {
      avaliar: vi.fn(async (fen: string) => {
        if (fen.startsWith('rnbqkbnr/pppppppp/8/8/8/5P2')) {
          return [
            { avaliacao: 0, pv: ['Nc6'] },
            { avaliacao: 2.44, pv: ['e5'] },
          ]
        }
        if (fen.startsWith('rnbqkbnr/pppp1ppp/8/4p3/8/5P2')) {
          return [{ avaliacao: 10, mate: 2, pv: ['Qh5'] }]
        }
        return [
          { avaliacao: 0.2, pv: ['e4'] },
          { avaliacao: 0.1, pv: ['d4'] },
        ]
      }),
    }

    const analise = await analisarPartida(partida(['f3', 'e5']), motor, {})

    const e5 = analise.lances[1]
    expect(e5?.san).toBe('e5')
    expect(e5?.avaliacao).toBe(10)
    expect(e5?.mate).toBe(2)
    expect(e5?.chanceBrancas).toBeCloseTo(winPercent(1000), 9)
  })

  it('cancelado antes de começar não chama o motor', async () => {
    const motor = motorFalso({}, [{ avaliacao: 0, pv: [] }])
    const controle = new AbortController()
    controle.abort()
    await expect(
      analisarPartida(partida(SCHOLAR), motor, { signal: controle.signal }),
    ).rejects.toMatchObject({ name: 'AbortError' })
    expect(motor.avaliar).not.toHaveBeenCalled()
  })

  it('lance ilegal na partida é erro', async () => {
    const motor = motorFalso({}, [{ avaliacao: 0, pv: [] }])
    await expect(analisarPartida(partida(['e5']), motor, {})).rejects.toThrow('Lance ilegal')
  })
})
