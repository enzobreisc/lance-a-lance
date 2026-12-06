import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { beforeEach, describe, expect, it } from 'vitest'
import type { LinhaMotor, Partida } from '../src/core/types'
import { apagarBiblioteca, lerAnalise, listarFila, salvarPartidas } from '../src/dados/banco'
import { criarLote, estimarSegundos, tamanhoDoPool } from '../src/dados/lote'
import { MOTOR_NOME } from '../src/core/engine/analisar'

function partida(id: string): Partida {
  return {
    id,
    fonte: 'lichess',
    inicio: 1,
    brancas: { nome: 'a' },
    pretas: { nome: 'b' },
    cor: 'brancas',
    placar: '1-0',
    resultado: 'vitoria',
    tempo: '5+3',
    ritmo: 'blitz',
    lances: ['e4', 'e5'],
  }
}

const linha: LinhaMotor = { avaliacao: 0.2, pv: ['Nf3'] }

function motorFalso(atraso = 0, falhas = 0) {
  let chamadas = 0
  let encerrado = false
  return {
    get encerrado() {
      return encerrado
    },
    encerrar: () => {
      encerrado = true
    },
    async avaliar(_fen: string, o: { signal?: AbortSignal }) {
      chamadas++
      if (chamadas <= falhas) throw new Error('falhou')
      if (atraso) {
        await new Promise((r) => setTimeout(r, atraso))
        if (o.signal?.aborted) throw new DOMException('cancelada', 'AbortError')
      }
      return [linha, linha]
    },
  }
}

async function esperar(condicao: () => boolean): Promise<void> {
  for (let i = 0; i < 200 && !condicao(); i++) await new Promise((r) => setTimeout(r, 5))
}

describe('lote', () => {
  // O banco guarda a conexão aberta: limpar os dados é mais simples que trocar a fábrica.
  beforeEach(async () => {
    globalThis.indexedDB = new IDBFactory()
    await apagarBiblioteca()
  })

  it('sizes the pool from the cores, between 1 and 4', () => {
    expect(tamanhoDoPool(1)).toBe(1)
    expect(tamanhoDoPool(4)).toBe(3)
    expect(tamanhoDoPool(16)).toBe(4)
  })

  it('estimates time from the games, the average and the workers', () => {
    expect(estimarSegundos(50, 2, 10)).toBe(250)
    expect(estimarSegundos(1, 4, 10)).toBe(3)
  })

  it('analyses every queued game, saves each analysis and clears the queue', async () => {
    await salvarPartidas([partida('a'), partida('b'), partida('c')])
    const lote = criarLote({ criarMotor: () => motorFalso(), workers: 2, profundidade: 10 })
    await lote.iniciar(['a', 'b', 'c'])
    for (const id of ['a', 'b', 'c']) expect(await lerAnalise(id, MOTOR_NOME)).toBeDefined()
    expect((await lerAnalise('a', MOTOR_NOME))?.profundidade).toBe(10)
    expect(await listarFila()).toEqual([])
    expect(lote.estado().fase).toBe('ociosa')
  })

  it('retries a failing game and then marks it as error without stopping the rest', async () => {
    await salvarPartidas([partida('a'), partida('b')])
    // As duas primeiras avaliações falham: as duas tentativas de 'a'. 'b' passa.
    const lote = criarLote({ criarMotor: () => motorFalso(0, 2), workers: 1 })
    await lote.iniciar(['a', 'b'])
    expect(lote.estado().erros).toBe(1)
    expect(await lerAnalise('b', MOTOR_NOME)).toBeDefined()
  })

  it('resumes a queue left behind: "analisando" goes back to pending and finishes', async () => {
    await salvarPartidas([partida('a'), partida('b')])
    const { enfileirar, salvarItemFila } = await import('../src/dados/banco')
    await enfileirar(['a', 'b'])
    await salvarItemFila({ partidaId: 'a', estado: 'analisando', tentativas: 0, ordem: 0 })
    const lote = criarLote({ criarMotor: () => motorFalso(), workers: 1 })
    await lote.retomar()
    expect(await lerAnalise('a', MOTOR_NOME)).toBeDefined()
    expect(await lerAnalise('b', MOTOR_NOME)).toBeDefined()
  })

  it('cancel stops the workers, empties the queue and keeps finished analyses', async () => {
    await salvarPartidas([partida('a'), partida('b'), partida('c')])
    const motores: ReturnType<typeof motorFalso>[] = []
    const lote = criarLote({
      criarMotor: () => {
        const m = motorFalso(30)
        motores.push(m)
        return m
      },
      workers: 1,
    })
    const rodando = lote.iniciar(['a', 'b', 'c'])
    await new Promise((r) => setTimeout(r, 100))
    await lote.cancelar()
    await rodando
    expect(motores.every((m) => m.encerrado)).toBe(true)
    expect(await listarFila()).toEqual([])
    expect(lote.estado().fase).toBe('ociosa')
  })

  it('pause keeps the queue and continue finishes it', async () => {
    await salvarPartidas([partida('a'), partida('b')])
    const lote = criarLote({ criarMotor: () => motorFalso(20), workers: 1 })
    const rodando = lote.iniciar(['a', 'b'])
    await esperar(() => lote.estado().fase === 'rodando')
    lote.pausar()
    await rodando
    expect(lote.estado().fase).toBe('pausada')
    expect((await listarFila()).length).toBe(2)
    await lote.continuar()
    expect(await lerAnalise('a', MOTOR_NOME)).toBeDefined()
    expect(await lerAnalise('b', MOTOR_NOME)).toBeDefined()
  })
})
