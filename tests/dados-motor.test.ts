import { describe, expect, it, vi } from 'vitest'
import { Motor } from '../src/dados/motor'

const INICIO = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
const APOS_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1'
/** Xeque-mate do mate do pastor (preto perdeu). */
const MATE_PASTOR = 'r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4'

type Roteiro = (comando: string, falso: FalsoWorker) => void

/** Worker falso: registra os comandos e responde pelo roteiro. */
class FalsoWorker {
  enviados: string[] = []
  terminado = false
  onmessage: ((evento: { data: unknown }) => void) | null = null
  onerror: (() => void) | null = null

  constructor(private readonly roteiro: Roteiro) {}

  postMessage(comando: string): void {
    this.enviados.push(comando)
    this.roteiro(comando, this)
  }

  emitir(...linhas: string[]): void {
    this.onmessage?.({ data: linhas.join('\n') })
  }

  terminate(): void {
    this.terminado = true
  }
}

const esperarTurno = (): Promise<void> => new Promise((resolver) => setTimeout(resolver, 0))

/** Roteiro: responde o handshake e, em `go`, emite as linhas dadas. */
function roteiroCom(...linhasGo: string[]): Roteiro {
  return (comando, falso) => {
    if (comando === 'uci') falso.emitir('id name Fake', 'uciok')
    if (comando === 'isready') falso.emitir('readyok')
    if (comando.startsWith('go')) falso.emitir(...linhasGo)
  }
}

const roteiroPadrao = roteiroCom(
  'info depth 13 multipv 1 score cp 99 pv g1f3',
  'info depth 14 seldepth 20 multipv 1 score cp 35 nodes 1000 pv e2e4 e7e5 g1f3',
  'info depth 14 seldepth 20 multipv 2 score cp -10 nodes 1000 pv d2d4 d7d5',
  'bestmove e2e4 ponder e7e5',
)

function criarMotor(roteiro: Roteiro = roteiroPadrao): { motor: Motor; falso: FalsoWorker } {
  const falso = new FalsoWorker(roteiro)
  const motor = new Motor(() => falso as unknown as Worker)
  return { motor, falso }
}

describe('Motor.avaliar', () => {
  it('faz o handshake, envia a posição e devolve as linhas em SAN, de brancas', async () => {
    const { motor, falso } = criarMotor()
    const linhas = await motor.avaliar(INICIO, { profundidade: 14, multipv: 2 })

    expect(falso.enviados).toEqual([
      'uci',
      'isready',
      'setoption name MultiPV value 2',
      `position fen ${INICIO}`,
      'go depth 14',
    ])
    expect(linhas).toHaveLength(2)
    expect(linhas[0]?.avaliacao).toBeCloseTo(0.35, 9)
    expect(linhas[0]?.pv).toEqual(['e4', 'e5', 'Nf3'])
    expect(linhas[1]?.avaliacao).toBeCloseTo(-0.1, 9)
    expect(linhas[1]?.pv).toEqual(['d4', 'd5'])
    motor.encerrar()
  })

  it('converte a pontuação para o ponto de vista das brancas quando é a vez das pretas', async () => {
    const { motor } = criarMotor(
      roteiroCom('info depth 14 multipv 1 score cp 20 pv c7c5 g1f3', 'bestmove c7c5'),
    )
    const linhas = await motor.avaliar(APOS_E4, { profundidade: 14, multipv: 1 })
    expect(linhas[0]?.avaliacao).toBeCloseTo(-0.2, 9)
    expect(linhas[0]?.pv).toEqual(['c5', 'Nf3'])
    motor.encerrar()
  })

  it('mate: ±10 e o número em mate, do ponto de vista das brancas', async () => {
    const { motor } = criarMotor(
      roteiroCom('info depth 20 multipv 1 score mate 2 pv e2e4', 'bestmove e2e4'),
    )
    const [linha] = await motor.avaliar(INICIO, { profundidade: 20, multipv: 1 })
    expect(linha).toEqual({ avaliacao: 10, mate: 2, pv: ['e4'] })

    const { motor: outro } = criarMotor(
      roteiroCom('info depth 20 multipv 1 score mate 2 pv c7c5', 'bestmove c7c5'),
    )
    const [mateContra] = await outro.avaliar(APOS_E4, { profundidade: 20, multipv: 1 })
    expect(mateContra).toEqual({ avaliacao: -10, mate: -2, pv: ['c5'] })
    motor.encerrar()
    outro.encerrar()
  })

  it('para a variante no primeiro lance ilegal', async () => {
    const { motor } = criarMotor(
      roteiroCom('info depth 14 multipv 1 score cp 10 pv e2e4 e2e4 g1f3', 'bestmove e2e4'),
    )
    const [linha] = await motor.avaliar(INICIO, { profundidade: 14, multipv: 1 })
    expect(linha?.pv).toEqual(['e4'])
    motor.encerrar()
  })

  it('posição sem lances legais devolve [] sem falar com o motor', async () => {
    const { motor, falso } = criarMotor()
    await expect(motor.avaliar(MATE_PASTOR, { profundidade: 14, multipv: 2 })).resolves.toEqual([])
    expect(falso.enviados).toEqual([])
    motor.encerrar()
  })

  it('uma análise por vez, na ordem de chegada', async () => {
    const { motor, falso } = criarMotor((comando, f) => {
      if (comando === 'uci') f.emitir('uciok')
      if (comando === 'isready') f.emitir('readyok')
    })

    const primeira = motor.avaliar(INICIO, { profundidade: 5, multipv: 1 })
    const segunda = motor.avaliar(APOS_E4, { profundidade: 5, multipv: 1 })
    await esperarTurno()
    expect(falso.enviados.filter((c) => c.startsWith('go'))).toEqual(['go depth 5'])

    falso.emitir('info depth 5 multipv 1 score cp 10 pv e2e4', 'bestmove e2e4')
    await expect(primeira).resolves.toHaveLength(1)
    await esperarTurno()
    expect(falso.enviados.filter((c) => c.startsWith('go'))).toHaveLength(2)

    falso.emitir('info depth 5 multipv 1 score cp -10 pv c7c5', 'bestmove c7c5')
    await expect(segunda).resolves.toHaveLength(1)
    motor.encerrar()
  })

  it('cancelar manda stop, espera o bestmove e rejeita com AbortError', async () => {
    const { motor, falso } = criarMotor((comando, f) => {
      if (comando === 'uci') f.emitir('uciok')
      if (comando === 'isready') f.emitir('readyok')
      if (comando === 'stop') f.emitir('bestmove e2e4')
    })
    const controle = new AbortController()
    const pendente = motor.avaliar(INICIO, {
      profundidade: 14,
      multipv: 1,
      signal: controle.signal,
    })
    await esperarTurno()
    controle.abort()

    const erro: unknown = await pendente.catch((e: unknown) => e)
    expect(erro).toBeInstanceOf(DOMException)
    expect((erro as DOMException).name).toBe('AbortError')
    expect(falso.enviados).toContain('stop')
    motor.encerrar()
  })

  it('sinal já cancelado rejeita sem enviar nada', async () => {
    const { motor, falso } = criarMotor()
    const controle = new AbortController()
    controle.abort()
    await expect(
      motor.avaliar(INICIO, { profundidade: 14, multipv: 1, signal: controle.signal }),
    ).rejects.toMatchObject({ name: 'AbortError' })
    expect(falso.enviados).toEqual([])
    motor.encerrar()
  })

  it('encerrar termina o Worker e recusa novas análises', async () => {
    const { motor, falso } = criarMotor()
    motor.encerrar()
    expect(falso.terminado).toBe(true)
    await expect(motor.avaliar(INICIO, { profundidade: 14, multipv: 1 })).rejects.toThrow(
      'Motor encerrado',
    )
  })
})

describe('Motor quebrado', () => {
  it('erro antes do primeiro job rejeita o job e os seguintes sem falar com o motor', async () => {
    const { motor, falso } = criarMotor((comando, f) => {
      if (comando === 'uci') f.emitir('uciok')
      if (comando === 'isready') f.emitir('readyok')
    })
    falso.onerror?.()
    await expect(motor.avaliar(INICIO, { profundidade: 14, multipv: 1 })).rejects.toThrow(
      'Falha no motor de análise',
    )
    await expect(motor.avaliar(APOS_E4, { profundidade: 14, multipv: 1 })).rejects.toThrow(
      'Falha no motor de análise',
    )
    expect(falso.enviados).toEqual([])
    motor.encerrar()
  })

  it('erro durante um job rejeita o job, e um job novo é rejeitado sem novo go', async () => {
    const { motor, falso } = criarMotor((comando, f) => {
      if (comando === 'uci') f.emitir('uciok')
      if (comando === 'isready') f.emitir('readyok')
    })
    const primeiro = motor.avaliar(INICIO, { profundidade: 14, multipv: 1 })
    await new Promise((r) => setTimeout(r, 0))
    expect(falso.enviados.filter((c) => c.startsWith('go'))).toHaveLength(1)

    falso.onerror?.()
    await expect(primeiro).rejects.toThrow('Falha no motor de análise')

    await expect(motor.avaliar(APOS_E4, { profundidade: 14, multipv: 1 })).rejects.toThrow(
      'Falha no motor de análise',
    )
    expect(falso.enviados.filter((c) => c.startsWith('go'))).toHaveLength(1)
    motor.encerrar()
  })

  it('handshake sem resposta rejeita após 60 s e deixa o motor quebrado', async () => {
    vi.useFakeTimers()
    try {
      const { motor, falso } = criarMotor(() => undefined)
      const pendente = motor.avaliar(INICIO, { profundidade: 14, multipv: 1 })
      const erro = pendente.catch((e: unknown) => e)
      await vi.advanceTimersByTimeAsync(60000)
      expect(await erro).toMatchObject({ message: 'O motor não respondeu a tempo' })

      await expect(motor.avaliar(APOS_E4, { profundidade: 14, multipv: 1 })).rejects.toThrow(
        'O motor não respondeu a tempo',
      )
      expect(falso.enviados).toEqual(['uci'])
      motor.encerrar()
    } finally {
      vi.useRealTimers()
    }
  })
})
