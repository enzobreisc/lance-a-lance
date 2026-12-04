import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  apagarBiblioteca,
  listarPartidas,
  lerPerfil,
  salvarPartidas,
  salvarPerfil,
} from '../src/dados/banco'
import { lerEstadoBiblioteca } from '../src/dados/biblioteca'
import {
  cancelarImportacao,
  importarPgn,
  iniciarImportacao,
  limparErroImportacao,
  lerImportacao,
} from '../src/dados/importar'
import { ErroFonte } from '../src/core/sources/erros'
import { buscarMesChesscom, listarMesesChesscom } from '../src/core/sources/chesscom'
import { buscarMesLichess } from '../src/core/sources/lichess'
import type { Partida, ProgressoImportacao } from '../src/core/types'

vi.mock('../src/core/sources/lichess', () => ({ buscarMesLichess: vi.fn() }))
vi.mock('../src/core/sources/chesscom', () => ({
  listarMesesChesscom: vi.fn(),
  buscarMesChesscom: vi.fn(),
}))
vi.mock('../src/core/aberturas/identificar', () => ({
  carregarBase: vi.fn(async () => ({})),
  identificar: vi.fn(() => undefined),
}))

const lichess = vi.mocked(buscarMesLichess)
const chesscom = vi.mocked(buscarMesChesscom)
const listarArquivo = vi.mocked(listarMesesChesscom)

/** Agora fixo: 2026-12, então a janela de 3 meses é 2026-12, 2026-11, 2026-10. */
const AGORA = new Date('2026-12-04T12:00:00Z')

function partida(id: string, mesInicio: string, usuario = 'ana'): Partida {
  return {
    id,
    fonte: 'lichess',
    inicio: Date.parse(`${mesInicio}-15T10:00:00Z`),
    brancas: { nome: usuario },
    pretas: { nome: 'oponente' },
    cor: 'brancas',
    placar: '1-0',
    resultado: 'vitoria',
    tempo: '5+3',
    ritmo: 'blitz',
    lances: ['e4', 'e5'],
  }
}

/** Espera o progresso chegar ao estado final. */
async function esperarConcluida(): Promise<ProgressoImportacao> {
  await vi.waitFor(() => {
    expect(lerImportacao()?.concluida).toBe(true)
  })
  const final = lerImportacao()
  if (!final) throw new Error('sem progresso')
  return final
}

/** Espera o banco refletir o que a importação gravou (depois do progresso concluído). */
async function esperarBanco(quantidade: number): Promise<void> {
  await vi.waitFor(async () => {
    expect(await listarPartidas()).toHaveLength(quantidade)
  })
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(AGORA)
  lichess.mockReset()
  chesscom.mockReset()
  listarArquivo.mockReset()
  cancelarImportacao()
  await apagarBiblioteca()
})

describe('iniciarImportacao', () => {
  it('importa 3 meses em ordem, do mais recente, e mostra o progresso de cada um', async () => {
    const instantaneos: ProgressoImportacao['meses'][] = []
    lichess.mockImplementation(async (_usuario, mes) => {
      instantaneos.push(lerImportacao()?.meses ?? [])
      const quantidade = mes === '2026-12' ? 3 : 2
      return Array.from({ length: quantidade }, (_, i) => partida(`lichess:${mes}-${i}`, mes))
    })

    iniciarImportacao('lichess', 'Ana', 3)
    const final = await esperarConcluida()
    await esperarBanco(7)

    expect(lichess.mock.calls.map((c) => c[1])).toEqual(['2026-12', '2026-11', '2026-10'])
    expect(lichess.mock.calls[0]?.[0]).toBe('Ana')

    // Quando cada mês é buscado, ele está 'agora' e os anteriores já estão 'importado'.
    expect(instantaneos[0]?.map((m) => m.situacao)).toEqual(['agora', 'fila', 'fila'])
    expect(instantaneos[1]?.map((m) => m.situacao)).toEqual(['importado', 'agora', 'fila'])
    expect(instantaneos[2]?.map((m) => m.situacao)).toEqual(['importado', 'importado', 'agora'])

    expect(final.meses).toEqual([
      { mes: '2026-12', situacao: 'importado', partidas: 3 },
      { mes: '2026-11', situacao: 'importado', partidas: 2 },
      { mes: '2026-10', situacao: 'importado', partidas: 2 },
    ])
    expect(final.total).toBe(7)
    expect(final.recentes).toHaveLength(7)
    // As recentes vêm do mês mais novo para o mais antigo; o mais antigo (2026-10) fica no fim.
    const inicios = final.recentes.map((p) => p.inicio ?? 0)
    expect(inicios).toEqual([...inicios].sort((a, b) => b - a))
    expect(final.recentes.at(-1)?.id).toContain('2026-10')
    expect(final.ultima).toBeDefined()
    expect(final.erro).toBeUndefined()

    const perfil = await lerPerfil()
    expect(perfil).toMatchObject({ fonte: 'lichess', usuario: 'Ana' })
    expect(perfil?.importadoEm).toBeTypeOf('number')
  })

  it('limita as partidas recentes a 8', async () => {
    lichess.mockImplementation(async (_u, mes) =>
      Array.from({ length: 4 }, (_, i) => partida(`lichess:${mes}-${i}`, mes)),
    )
    iniciarImportacao('lichess', 'ana', 3)
    const final = await esperarConcluida()
    expect(final.total).toBe(12)
    expect(final.recentes).toHaveLength(8)
  })

  it('usuario-inexistente na primeira busca: erro, nada gravado, perfil intacto', async () => {
    await listarPartidas()
    lichess.mockRejectedValue(new ErroFonte('usuario-inexistente'))

    iniciarImportacao('lichess', 'ninguem', 3)
    const final = await esperarConcluida()

    expect(final.erro).toBe('usuario-inexistente')
    expect(final.concluida).toBe(true)
    expect(lichess).toHaveBeenCalledTimes(1)
    expect(await listarPartidas()).toEqual([])
    expect(await lerPerfil()).toBeUndefined()
  })

  it('outro erro marca o mês como erro e para', async () => {
    lichess
      .mockResolvedValueOnce([partida('lichess:1', '2026-12')])
      .mockRejectedValueOnce(new ErroFonte('limite'))

    iniciarImportacao('lichess', 'ana', 3)
    const final = await esperarConcluida()

    expect(final.erro).toBe('limite')
    expect(final.meses.map((m) => m.situacao)).toEqual(['importado', 'erro', 'fila'])
    expect(lichess).toHaveBeenCalledTimes(2)
    expect(await listarPartidas()).toHaveLength(1)
    expect((await lerPerfil())?.usuario).toBe('ana')
  })

  it('trocar de usuário apaga a biblioteca anterior; o mesmo usuário (outra caixa) mescla', async () => {
    lichess.mockResolvedValue([partida('lichess:velha', '2026-12', 'ana')])
    iniciarImportacao('lichess', 'ana', 1)
    await esperarConcluida()
    await esperarBanco(1)

    lichess.mockResolvedValue([partida('lichess:nova', '2026-12', 'bia')])
    iniciarImportacao('lichess', 'bia', 1)
    await esperarConcluida()
    await esperarBanco(1)
    expect((await listarPartidas())[0]?.id).toBe('lichess:nova')
    expect((await lerPerfil())?.usuario).toBe('bia')

    lichess.mockResolvedValue([partida('lichess:mais', '2026-12', 'BIA')])
    iniciarImportacao('lichess', 'BIA', 1)
    await esperarConcluida()
    await esperarBanco(2)
    expect((await lerPerfil())?.usuario).toBe('BIA')
  })

  it('Chess.com: meses fora do arquivo ficam importado com 0 e não são buscados', async () => {
    listarArquivo.mockResolvedValue(['2026-12', '2026-10'])
    chesscom.mockImplementation(async (_u, mes) => [partida(`chesscom:${mes}`, mes)])

    iniciarImportacao('chesscom', 'ana', 3)
    const final = await esperarConcluida()

    expect(chesscom.mock.calls.map((c) => c[1])).toEqual(['2026-12', '2026-10'])
    expect(final.meses).toEqual([
      { mes: '2026-12', situacao: 'importado', partidas: 1 },
      { mes: '2026-11', situacao: 'importado', partidas: 0 },
      { mes: '2026-10', situacao: 'importado', partidas: 1 },
    ])
    expect(final.total).toBe(2)
  })

  it('cancelar no meio mantém o que já foi gravado', async () => {
    lichess
      .mockResolvedValueOnce([partida('lichess:1', '2026-12'), partida('lichess:2', '2026-12')])
      .mockImplementationOnce(
        () =>
          new Promise((_resolve, rejeitar) => {
            // A busca do segundo mês fica pendurada até o cancelamento.
            queueMicrotask(() => {
              cancelarImportacao()
              rejeitar(new DOMException('cancelada', 'AbortError'))
            })
          }),
      )

    iniciarImportacao('lichess', 'ana', 3)
    await esperarConcluida()
    await esperarBanco(2)

    const final = lerImportacao()
    expect(final?.erro).toBeUndefined()
    expect(final?.meses.map((m) => m.situacao)).toEqual(['importado', 'fila', 'fila'])
    expect(lichess).toHaveBeenCalledTimes(2)
    expect((await lerPerfil())?.usuario).toBe('ana')
  })
})

describe('importarPgn', () => {
  it('grava as partidas do PGN e o perfil', async () => {
    const pgn = [
      '[Event "Teste"]',
      '[Date "2026.01.10"]',
      '[White "Ana"]',
      '[Black "Bia"]',
      '[Result "1-0"]',
      '',
      '1. e4 e5 2. Nf3 Nc6 1-0',
      '',
    ].join('\n')

    const resultado = await importarPgn(pgn)

    expect(resultado).toEqual({ total: 1, ignoradas: 0, usuario: 'Ana' })
    expect(await listarPartidas()).toHaveLength(1)
    expect(await lerPerfil()).toMatchObject({ fonte: 'pgn', usuario: 'Ana' })
  })
})

/** Deixa a importação em curso terminar as últimas escritas. */
async function assentar(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 20))
}

describe('regras de troca de usuário e biblioteca', () => {
  it('importarPgn sem partidas não toca no banco nem no perfil', async () => {
    await salvarPartidas([partida('lichess:velha', '2026-12', 'ana')])
    await salvarPerfil({ fonte: 'lichess', usuario: 'ana' })

    const resultado = await importarPgn('')

    expect(resultado).toEqual({ total: 0, ignoradas: 0, usuario: '' })
    expect((await listarPartidas()).map((p) => p.id)).toEqual(['lichess:velha'])
    expect(await lerPerfil()).toMatchObject({ fonte: 'lichess', usuario: 'ana' })
  })

  it('Chess.com com o usuário existindo e sem partidas no período: biblioteca vazia e perfil gravado', async () => {
    await salvarPartidas([partida('lichess:velha', '2026-12', 'ana')])
    await salvarPerfil({ fonte: 'lichess', usuario: 'ana' })
    listarArquivo.mockResolvedValue([])

    iniciarImportacao('chesscom', 'bia', 3)
    const final = await esperarConcluida()

    expect(final.erro).toBeUndefined()
    expect(chesscom).not.toHaveBeenCalled()
    expect(await listarPartidas()).toEqual([])
    expect(await lerPerfil()).toMatchObject({ fonte: 'chesscom', usuario: 'bia' })
  })

  it('banco com partidas e sem perfil é apagado antes de gravar', async () => {
    await salvarPartidas([partida('lichess:orfa', '2026-12', 'ninguem')])
    lichess.mockResolvedValue([partida('lichess:nova', '2026-12', 'ana')])

    iniciarImportacao('lichess', 'ana', 1)
    await esperarConcluida()
    await esperarBanco(1)

    expect((await listarPartidas()).map((p) => p.id)).toEqual(['lichess:nova'])
  })

  it('o perfil é gravado já no primeiro sucesso, antes do fim da importação', async () => {
    let perfilNoSegundoMes: unknown
    lichess.mockImplementation(async (_u, mes) => {
      if (mes === '2026-11') perfilNoSegundoMes = await lerPerfil()
      return [partida(`lichess:${mes}`, mes)]
    })

    iniciarImportacao('lichess', 'ana', 2)
    await esperarConcluida()

    expect(perfilNoSegundoMes).toMatchObject({ fonte: 'lichess', usuario: 'ana' })
  })

  it('a biblioteca é recarregada depois de cada mês gravado', async () => {
    const tamanhos: number[] = []
    lichess.mockImplementation(async (_u, mes) => {
      tamanhos.push(lerEstadoBiblioteca().partidas.length)
      return [partida(`lichess:${mes}`, mes)]
    })

    iniciarImportacao('lichess', 'ana', 3)
    await esperarConcluida()
    await esperarBanco(3)
    await assentar()

    // Antes do 2º e do 3º mês, a biblioteca já tem o que foi gravado antes.
    expect(tamanhos.slice(1)).toEqual([1, 2])
    expect(lerEstadoBiblioteca().partidas).toHaveLength(3)
  })

  it('cancelar depois da busca não grava nada nem o perfil', async () => {
    lichess.mockImplementation(
      (_u, mes) =>
        new Promise((resolver) => {
          queueMicrotask(() => {
            cancelarImportacao()
            resolver([partida(`lichess:${mes}`, mes)])
          })
        }),
    )

    iniciarImportacao('lichess', 'ana', 3)
    await esperarConcluida()
    await assentar()

    expect(await listarPartidas()).toEqual([])
    expect(await lerPerfil()).toBeUndefined()
  })

  it('uma nova importação espera a anterior assentar antes de tocar no banco', async () => {
    let liberar: (value: Partida[]) => void = () => undefined
    lichess.mockImplementationOnce(
      () =>
        new Promise<Partida[]>((resolver) => {
          liberar = resolver
        }),
    )
    lichess.mockResolvedValue([partida('lichess:nova', '2026-12', 'bia')])

    iniciarImportacao('lichess', 'ana', 1)
    await assentar()
    // A primeira está presa na busca do Lichess.
    iniciarImportacao('lichess', 'bia', 1)
    await assentar()
    // A segunda não começou a buscar enquanto a primeira não assentou.
    expect(lichess).toHaveBeenCalledTimes(1)

    liberar([partida('lichess:velha', '2026-12', 'ana')])
    await esperarConcluida()
    await assentar()
    await esperarBanco(1)

    expect(lichess).toHaveBeenCalledTimes(2)
    expect((await listarPartidas()).map((p) => p.id)).toEqual(['lichess:nova'])
    expect(await lerPerfil()).toMatchObject({ usuario: 'bia' })
  })

  it('limparErroImportacao limpa o erro de uma importação encerrada', async () => {
    lichess.mockRejectedValue(new ErroFonte('usuario-inexistente'))
    iniciarImportacao('lichess', 'ninguem', 1)
    expect((await esperarConcluida()).erro).toBe('usuario-inexistente')

    limparErroImportacao()
    expect(lerImportacao()).toBeUndefined()
  })

  it('limparErroImportacao não mexe em importação sem erro ou em curso', async () => {
    lichess.mockResolvedValue([])
    iniciarImportacao('lichess', 'ana', 1)
    await esperarConcluida()
    const antes = lerImportacao()

    limparErroImportacao()
    expect(lerImportacao()).toBe(antes)
  })
})
