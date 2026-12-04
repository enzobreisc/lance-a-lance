import 'fake-indexeddb/auto'
import { Chess } from 'chess.js'
import { beforeEach, describe, expect, it } from 'vitest'
import { MOTOR_NOME, type Avaliador } from '../src/core/engine/analisar'
import type { LinhaMotor, Partida } from '../src/core/types'
import { obterAnalise, type ProgressoAnalise } from '../src/dados/analise'
import { apagarBiblioteca, lerAnalise, salvarPartidas } from '../src/dados/banco'

const PARTIDA: Partida = {
  id: 'lichess:teste',
  fonte: 'lichess',
  inicio: Date.UTC(2026, 0, 2),
  brancas: { nome: 'tabiya_rio' },
  pretas: { nome: 'Ana Lima' },
  cor: 'brancas',
  placar: '1-0',
  resultado: 'vitoria',
  tempo: '5+3',
  ritmo: 'blitz',
  lances: ['e4', 'e5', 'Nf3'],
}

/** Motor falso: sempre avalia 0.2 e sugere o primeiro lance legal. Conta as chamadas. */
function motorFalso(aoAvaliar?: (chamada: number) => void): Avaliador & { chamadas: string[] } {
  const chamadas: string[] = []
  return {
    chamadas,
    async avaliar(fen: string): Promise<LinhaMotor[]> {
      chamadas.push(fen)
      aoAvaliar?.(chamadas.length)
      const primeiro = new Chess(fen).moves()[0] ?? ''
      return [
        { avaliacao: 0.2, pv: [primeiro] },
        { avaliacao: 0.1, pv: [] },
      ]
    },
  }
}

describe('obterAnalise', () => {
  beforeEach(async () => {
    await apagarBiblioteca()
    await salvarPartidas([PARTIDA])
  })

  it('responde nao-encontrada para um id que não está no banco', async () => {
    const motor = motorFalso()
    const resultado = await obterAnalise('lichess:nada', { motor: () => motor })
    expect(resultado).toEqual({ estado: 'nao-encontrada' })
    expect(motor.chamadas).toHaveLength(0)
  })

  it('analisa a partida, avisa o progresso, salva e reutiliza a análise', async () => {
    const motor = motorFalso()
    const progresso: ProgressoAnalise[] = []

    const primeira = await obterAnalise(PARTIDA.id, {
      motor: () => motor,
      aoProgredir: (p) => progresso.push(p),
    })

    // Quatro posições: a inicial e depois de cada um dos três lances.
    expect(motor.chamadas).toHaveLength(4)
    expect(progresso.map((p) => p.lances.length)).toEqual([0, 1, 2, 3])
    expect(progresso.at(-1)?.partida.id).toBe(PARTIDA.id)
    expect(primeira.estado).toBe('pronta')
    if (primeira.estado !== 'pronta') return
    expect(primeira.analise.lances).toHaveLength(3)
    expect(primeira.analise.motor).toBe(MOTOR_NOME)

    const salva = await lerAnalise(PARTIDA.id, MOTOR_NOME)
    expect(salva?.concluidaEm).toBe(primeira.analise.concluidaEm)

    // Segunda vez: a análise salva é devolvida sem chamar o motor.
    const segunda = await obterAnalise(PARTIDA.id, { motor: () => motor })
    expect(segunda.estado).toBe('pronta')
    expect(motor.chamadas).toHaveLength(4)
  })

  it('cancelado no meio, lança AbortError e não salva a análise parcial', async () => {
    const controle = new AbortController()
    const motor = motorFalso((chamada) => {
      if (chamada === 2) controle.abort()
    })
    const progresso: ProgressoAnalise[] = []

    await expect(
      obterAnalise(PARTIDA.id, {
        motor: () => motor,
        signal: controle.signal,
        aoProgredir: (p) => progresso.push(p),
      }),
    ).rejects.toMatchObject({ name: 'AbortError' })

    expect(progresso.length).toBeGreaterThan(0)
    expect(progresso.at(-1)?.lances.length).toBeLessThan(3)
    expect(await lerAnalise(PARTIDA.id, MOTOR_NOME)).toBeUndefined()
  })

  it('já cancelado antes de começar, não cria motor', async () => {
    const controle = new AbortController()
    controle.abort()
    let criou = false

    await expect(
      obterAnalise(PARTIDA.id, {
        motor: () => {
          criou = true
          return motorFalso()
        },
        signal: controle.signal,
      }),
    ).rejects.toMatchObject({ name: 'AbortError' })
    expect(criou).toBe(false)
  })
})
