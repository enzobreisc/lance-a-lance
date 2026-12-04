import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  apagarBiblioteca,
  listarAnalises,
  listarPartidas,
  lerAnalise,
  lerPartida,
  lerPerfil,
  salvarAnalise,
  salvarPartidas,
  salvarPerfil,
} from '../src/dados/banco'
import type { AnalisePartida, Partida } from '../src/core/types'

function partida(id: string, inicio?: number, nome = 'ana'): Partida {
  return {
    id,
    fonte: 'lichess',
    inicio,
    brancas: { nome, rating: 1500 },
    pretas: { nome: 'bia' },
    cor: 'brancas',
    placar: '1-0',
    resultado: 'vitoria',
    tempo: '5+3',
    ritmo: 'blitz',
    lances: ['e4', 'e5'],
  }
}

function analise(partidaId: string, motor = 'Stockfish 19 lite', concluidaEm = 1): AnalisePartida {
  const lado = { precisao: 90, perdaMedia: 10, fortes: 1, imprecisoes: 1, erros: 0, errosGraves: 0 }
  return {
    partidaId,
    motor,
    profundidade: 14,
    avaliacaoInicial: 0.2,
    lances: [],
    brancas: lado,
    pretas: lado,
    concluidaEm,
  }
}

beforeEach(async () => {
  await apagarBiblioteca()
})

describe('banco IndexedDB', () => {
  it('salva e lê uma partida pelo id', async () => {
    await salvarPartidas([partida('lichess:1', 1000)])
    expect(await lerPartida('lichess:1')).toEqual(partida('lichess:1', 1000))
    expect(await lerPartida('nao-existe')).toBeUndefined()
  })

  it('faz merge por id: a mesma partida substitui a anterior', async () => {
    await salvarPartidas([partida('lichess:1', 1000)])
    await salvarPartidas([
      { ...partida('lichess:1', 1000), tempo: '10+0' },
      partida('lichess:2', 2000),
    ])
    const todas = await listarPartidas()
    expect(todas).toHaveLength(2)
    expect((await lerPartida('lichess:1'))?.tempo).toBe('10+0')
  })

  it('lista as partidas da mais recente para a mais antiga, sem data por último', async () => {
    await salvarPartidas([
      partida('a', 1000),
      partida('semData'),
      partida('c', 3000),
      partida('b', 2000),
    ])
    const ids = (await listarPartidas()).map((p) => p.id)
    expect(ids).toEqual(['c', 'b', 'a', 'semData'])
  })

  it('salvar lista vazia não quebra', async () => {
    await expect(salvarPartidas([])).resolves.toBeUndefined()
    expect(await listarPartidas()).toEqual([])
  })

  it('round-trip de análise por partida e motor', async () => {
    await salvarAnalise(analise('lichess:1', 'Stockfish 19 lite', 5))
    await salvarAnalise(analise('lichess:1', 'outro', 6))
    expect((await lerAnalise('lichess:1', 'Stockfish 19 lite'))?.concluidaEm).toBe(5)
    expect(await lerAnalise('lichess:1', 'nenhum')).toBeUndefined()
    expect(await listarAnalises()).toHaveLength(2)
  })

  it('round-trip do perfil', async () => {
    expect(await lerPerfil()).toBeUndefined()
    await salvarPerfil({ fonte: 'chesscom', usuario: 'Ana', importadoEm: 10 })
    expect(await lerPerfil()).toEqual({ fonte: 'chesscom', usuario: 'Ana', importadoEm: 10 })
  })

  it('apagarBiblioteca limpa partidas, análises e perfil', async () => {
    await salvarPartidas([partida('lichess:1', 1000)])
    await salvarAnalise(analise('lichess:1'))
    await salvarPerfil({ fonte: 'lichess', usuario: 'ana' })

    await apagarBiblioteca()

    expect(await listarPartidas()).toEqual([])
    expect(await listarAnalises()).toEqual([])
    expect(await lerPerfil()).toBeUndefined()
  })
})

describe('biblioteca com erro de leitura', () => {
  it('publica estado pronto e vazio, em vez de ficar carregando', async () => {
    const { recarregarBiblioteca, lerEstadoBiblioteca } = await import('../src/dados/biblioteca')
    const espiao = vi.spyOn(IDBObjectStore.prototype, 'getAll').mockImplementation(() => {
      throw new Error('leitura quebrada')
    })
    const erro = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    try {
      await recarregarBiblioteca()
      const estado = lerEstadoBiblioteca()
      expect(estado.estado).toBe('pronta')
      expect(estado.partidas).toEqual([])
      expect(estado.analises.size).toBe(0)
      expect(erro).toHaveBeenCalled()
    } finally {
      espiao.mockRestore()
      erro.mockRestore()
    }
  })
})
