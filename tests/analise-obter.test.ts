import 'fake-indexeddb/auto'
import { Chess } from 'chess.js'
import { beforeEach, describe, expect, it } from 'vitest'
import { MOTOR_NOME, type Avaliador } from '../src/core/engine/analisar'
import type { LinhaMotor, Partida } from '../src/core/types'
import { obterAnalise, type MotorAnalise, type ProgressoAnalise } from '../src/dados/analise'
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
function motorFalso(
  aoAvaliar?: (chamada: number) => void,
  registro: string[] = [],
): Avaliador & { chamadas: string[] } {
  const chamadas: string[] = []
  return {
    chamadas,
    async avaliar(fen: string): Promise<LinhaMotor[]> {
      chamadas.push(fen)
      registro.push('avaliar')
      aoAvaliar?.(chamadas.length)
      const primeiro = new Chess(fen).moves()[0] ?? ''
      return [
        { avaliacao: 0.2, pv: [primeiro] },
        { avaliacao: 0, pv: [] },
      ]
    },
  }
}

/** Fonte de motor de teste: entrega o motor dado e conta os descartes. */
function fonteDe(motor: Avaliador): MotorAnalise & { readonly descartes: number } {
  let descartes = 0
  return {
    get descartes() {
      return descartes
    },
    obter: () => motor,
    descartar() {
      descartes++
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
    const resultado = await obterAnalise('lichess:nada', { motor: fonteDe(motor) })
    expect(resultado).toEqual({ estado: 'nao-encontrada' })
    expect(motor.chamadas).toHaveLength(0)
  })

  it('analisa a partida, avisa o progresso, salva e reutiliza a análise', async () => {
    const motor = motorFalso()
    const progresso: ProgressoAnalise[] = []

    const primeira = await obterAnalise(PARTIDA.id, {
      motor: fonteDe(motor),
      aoProgredir: (p) => progresso.push(p),
    })

    // Quatro posições: a inicial e depois de cada um dos três lances.
    expect(motor.chamadas).toHaveLength(4)
    // Um aviso inicial sem lances (motor aquecendo), depois um por posição avaliada.
    expect(progresso.map((p) => p.lances.length)).toEqual([0, 0, 1, 2, 3])
    expect(progresso.at(-1)?.partida.id).toBe(PARTIDA.id)
    expect(primeira.estado).toBe('pronta')
    if (primeira.estado !== 'pronta') return
    expect(primeira.analise.lances).toHaveLength(3)
    expect(primeira.analise.motor).toBe(MOTOR_NOME)

    const salva = await lerAnalise(PARTIDA.id, MOTOR_NOME)
    expect(salva?.concluidaEm).toBe(primeira.analise.concluidaEm)

    // Segunda vez: a análise salva é devolvida sem chamar o motor.
    const segunda = await obterAnalise(PARTIDA.id, { motor: fonteDe(motor) })
    expect(segunda.estado).toBe('pronta')
    expect(motor.chamadas).toHaveLength(4)
  })

  it('avisa o progresso com lances vazios antes de o motor responder', async () => {
    const registro: string[] = []
    const motor = motorFalso(undefined, registro)

    await obterAnalise(PARTIDA.id, {
      motor: fonteDe(motor),
      aoProgredir: (p) => registro.push(`progresso:${p.lances.length}`),
    })

    expect(registro.slice(0, 2)).toEqual(['progresso:0', 'avaliar'])
  })

  it('cancelado no meio, lança AbortError e não salva a análise parcial', async () => {
    const controle = new AbortController()
    const motor = motorFalso((chamada) => {
      if (chamada === 2) controle.abort()
    })
    const progresso: ProgressoAnalise[] = []
    const fonte = fonteDe(motor)

    await expect(
      obterAnalise(PARTIDA.id, {
        motor: fonte,
        signal: controle.signal,
        aoProgredir: (p) => progresso.push(p),
      }),
    ).rejects.toMatchObject({ name: 'AbortError' })

    expect(progresso.length).toBeGreaterThan(0)
    expect(progresso.at(-1)?.lances.length).toBeLessThan(3)
    expect(await lerAnalise(PARTIDA.id, MOTOR_NOME)).toBeUndefined()
    // Parar não quebra o motor: ele continua o mesmo.
    expect(fonte.descartes).toBe(0)
  })

  it('já cancelado antes de começar, não pega o motor', async () => {
    const controle = new AbortController()
    controle.abort()
    let pegou = false
    const motor = motorFalso()

    await expect(
      obterAnalise(PARTIDA.id, {
        motor: {
          obter: () => {
            pegou = true
            return motor
          },
          descartar: () => undefined,
        },
        signal: controle.signal,
      }),
    ).rejects.toMatchObject({ name: 'AbortError' })
    expect(pegou).toBe(false)
  })

  it('falha do motor descarta o motor e deixa a próxima tentativa funcionar', async () => {
    const quebrado: Avaliador = {
      async avaliar() {
        throw new Error('Falha no motor de análise')
      },
    }
    const fonte = fonteDe(quebrado)

    await expect(obterAnalise(PARTIDA.id, { motor: fonte })).rejects.toThrow(
      'Falha no motor de análise',
    )
    expect(fonte.descartes).toBe(1)
    expect(await lerAnalise(PARTIDA.id, MOTOR_NOME)).toBeUndefined()

    // "Tentar de novo": com um motor saudável, a análise termina e é salva.
    const saudavel = motorFalso()
    const retomada = await obterAnalise(PARTIDA.id, { motor: fonteDe(saudavel) })
    expect(retomada.estado).toBe('pronta')
    expect(saudavel.chamadas).toHaveLength(4)
  })
})
