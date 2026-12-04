import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ErroFonte } from '../src/core/sources/erros'
import { buscarMesChesscom, listarMesesChesscom } from '../src/core/sources/chesscom'

const arquivos = readFileSync(
  new URL('./fixtures/core-sources/chesscom-arquivos.json', import.meta.url),
  'utf8',
)
const mesNovembro = readFileSync(
  new URL('./fixtures/core-sources/chesscom-2026-11.json', import.meta.url),
  'utf8',
)

/** `fetch` falso: responde por URL e grava as chamadas. */
function fetchFalso(responder: (url: string) => { corpo: string; status?: number }): {
  buscar: typeof fetch
  chamadas: string[]
} {
  const chamadas: string[] = []
  const buscar: typeof fetch = async (input) => {
    const url = String(input)
    chamadas.push(url)
    const { corpo, status } = responder(url)
    return new Response(corpo, { status: status ?? 200 })
  }
  return { buscar, chamadas }
}

describe('listarMesesChesscom', () => {
  it('converte os arquivos em aaaa-mm, na ordem da API', async () => {
    const { buscar, chamadas } = fetchFalso(() => ({ corpo: arquivos }))
    const meses = await listarMesesChesscom('xadrezista', { fetch: buscar })
    expect(meses).toEqual(['2026-09', '2026-10', '2026-11'])
    expect(chamadas).toEqual(['https://api.chess.com/pub/player/xadrezista/games/archives'])
  })

  it('usuário inexistente vira usuario-inexistente', async () => {
    const { buscar } = fetchFalso(() => ({ corpo: '{}', status: 404 }))
    await expect(listarMesesChesscom('ninguem', { fetch: buscar })).rejects.toMatchObject({
      tipo: 'usuario-inexistente',
    })
  })

  it('resposta sem a lista vira desconhecido', async () => {
    const { buscar } = fetchFalso(() => ({ corpo: '{"outra":1}' }))
    await expect(listarMesesChesscom('xadrezista', { fetch: buscar })).rejects.toBeInstanceOf(
      ErroFonte,
    )
  })
})

describe('buscarMesChesscom', () => {
  it('pede o arquivo do mês', async () => {
    const { buscar, chamadas } = fetchFalso(() => ({ corpo: '{"games":[]}' }))
    await buscarMesChesscom('xadrezista', '2026-11', { fetch: buscar })
    expect(chamadas).toEqual(['https://api.chess.com/pub/player/xadrezista/games/2026/11'])
  })

  it('mantém as partidas de xadrez padrão terminadas, com nomes e ritmos certos', async () => {
    const { buscar } = fetchFalso(() => ({ corpo: mesNovembro }))
    const partidas = await buscarMesChesscom('xadrezista', '2026-11', { fetch: buscar })

    expect(partidas.map((p) => p.id)).toEqual(['chesscom:123456789', 'chesscom:987654321'])
  })

  it('partida de blitz ganha pelo usuário, com início da tag UTC', async () => {
    const { buscar } = fetchFalso(() => ({ corpo: mesNovembro }))
    const [blitz] = await buscarMesChesscom('xadrezista', '2026-11', { fetch: buscar })
    expect(blitz).toMatchObject({
      id: 'chesscom:123456789',
      fonte: 'chesscom',
      url: 'https://www.chess.com/game/live/123456789',
      inicio: Date.UTC(2026, 10, 2, 19, 30, 15),
      brancas: { nome: 'xadrezista', rating: 1510 },
      pretas: { nome: 'rival2', rating: 1490 },
      cor: 'brancas',
      placar: '1-0',
      resultado: 'vitoria',
      tempo: '5+2',
      ritmo: 'blitz',
    })
    expect(blitz?.lances).toEqual(['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'])
  })

  it('partida diária sem tag UTC usa end_time e perde o usuário como pretas, com 0-1', async () => {
    const { buscar } = fetchFalso(() => ({ corpo: mesNovembro }))
    const partidas = await buscarMesChesscom('xadrezista', '2026-11', { fetch: buscar })
    const diaria = partidas.find((p) => p.id === 'chesscom:987654321')
    expect(diaria).toMatchObject({
      inicio: 1795176000 * 1000,
      cor: 'pretas',
      placar: '0-1',
      resultado: 'vitoria',
      tempo: '3d',
      ritmo: 'diaria',
    })
  })

  it('compara o usuário sem diferença de maiúsculas e aceita controle sem "+"', async () => {
    const corpo = JSON.stringify({
      games: [
        {
          url: 'https://www.chess.com/game/live/5',
          pgn: '[Event "Live"]\n[Result "0-1"]\n[TimeControl "600"]\n\n1. e4 e5 2. Nf3 Nc6 0-1\n',
          time_control: '600',
          end_time: 1794000000,
          rules: 'chess',
          white: { username: 'Rival', rating: 1400 },
          black: { username: 'XadreZista', rating: 1390 },
        },
      ],
    })
    const { buscar } = fetchFalso(() => ({ corpo }))
    const [partida] = await buscarMesChesscom('xadrezista', '2026-11', { fetch: buscar })
    expect(partida).toMatchObject({
      id: 'chesscom:5',
      inicio: 1794000000 * 1000,
      cor: 'pretas',
      resultado: 'vitoria',
      tempo: '10+0',
      ritmo: 'rapida',
    })
    expect(partida?.pretas).toEqual({ nome: 'XadreZista', rating: 1390 })
  })

  it('posição inicial não padrão (initial_setup) fica de fora', async () => {
    const corpo = JSON.stringify({
      games: [
        {
          url: 'https://www.chess.com/game/live/6',
          pgn: '[Event "Live"]\n[Result "1-0"]\n\n1. e4 e5 1-0\n',
          time_control: '300+0',
          end_time: 1794000000,
          rules: 'chess',
          initial_setup: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
          white: { username: 'xadrezista', rating: 1400 },
          black: { username: 'Rival', rating: 1390 },
        },
      ],
    })
    const { buscar } = fetchFalso(() => ({ corpo }))
    await expect(buscarMesChesscom('xadrezista', '2026-11', { fetch: buscar })).resolves.toEqual([])
  })

  it('usuário inexistente, limite de requisições e rede', async () => {
    const naoExiste = fetchFalso(() => ({ corpo: '{}', status: 404 }))
    await expect(
      buscarMesChesscom('ninguem', '2026-11', { fetch: naoExiste.buscar }),
    ).rejects.toMatchObject({ tipo: 'usuario-inexistente' })

    const limitado = fetchFalso(() => ({ corpo: '{}', status: 429 }))
    await expect(
      buscarMesChesscom('xadrezista', '2026-11', { fetch: limitado.buscar }),
    ).rejects.toMatchObject({ tipo: 'limite' })

    const semRede: typeof fetch = async () => {
      throw new TypeError('fetch failed')
    }
    await expect(
      buscarMesChesscom('xadrezista', '2026-11', { fetch: semRede }),
    ).rejects.toMatchObject({ tipo: 'rede' })
  })

  it('AbortError chega ao chamador sem embrulho', async () => {
    const original = new DOMException('cancelado', 'AbortError')
    const buscar: typeof fetch = async () => {
      throw original
    }
    const erro = await buscarMesChesscom('xadrezista', '2026-11', { fetch: buscar }).catch(
      (e: unknown) => e,
    )
    expect(erro).toBe(original)
  })
})
