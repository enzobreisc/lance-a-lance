import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buscarMesLichess } from '../src/core/sources/lichess'
import { ErroFonte } from '../src/core/sources/erros'

const ndjson = readFileSync(
  new URL('./fixtures/core-sources/lichess-2026-11.ndjson', import.meta.url),
  'utf8',
)

interface Chamada {
  url: string
  cabecalhos: Headers
  sinal: AbortSignal | null | undefined
}

/** `fetch` falso que grava as chamadas e responde com o corpo dado. */
function fetchFalso(corpo: string, status = 200): { buscar: typeof fetch; chamadas: Chamada[] } {
  const chamadas: Chamada[] = []
  const buscar: typeof fetch = async (input, init) => {
    chamadas.push({
      url: String(input),
      cabecalhos: new Headers(init?.headers),
      sinal: init?.signal,
    })
    return new Response(corpo, { status })
  }
  return { buscar, chamadas }
}

describe('buscarMesLichess', () => {
  it('pede o mês em milissegundos UTC com os parâmetros certos', async () => {
    const { buscar, chamadas } = fetchFalso('')
    await buscarMesLichess('xadrezista', '2026-11', { fetch: buscar })
    expect(chamadas).toHaveLength(1)
    const url = new URL(chamadas[0]!.url)
    expect(url.origin + url.pathname).toBe('https://lichess.org/api/games/user/xadrezista')
    expect(url.searchParams.get('since')).toBe(String(Date.UTC(2026, 10, 1)))
    expect(url.searchParams.get('until')).toBe(String(Date.UTC(2026, 11, 1) - 1))
    expect(url.searchParams.get('finished')).toBe('true')
    expect(url.searchParams.get('moves')).toBe('true')
    expect(chamadas[0]!.cabecalhos.get('Accept')).toBe('application/x-ndjson')
  })

  it('o mês de dezembro vai até o fim do ano', async () => {
    const { buscar, chamadas } = fetchFalso('')
    await buscarMesLichess('xadrezista', '2026-12', { fetch: buscar })
    const url = new URL(chamadas[0]!.url)
    expect(url.searchParams.get('until')).toBe(String(Date.UTC(2027, 0, 1) - 1))
  })

  it('codifica o nome do usuário na URL', async () => {
    const { buscar, chamadas } = fetchFalso('')
    await buscarMesLichess('x/y', '2026-11', { fetch: buscar })
    expect(chamadas[0]!.url).toContain('/api/games/user/x%2Fy?')
  })

  it('converte as partidas válidas e descarta variante, abortada e rejeitadas', async () => {
    const { buscar } = fetchFalso(ndjson)
    const partidas = await buscarMesLichess('xadrezista', '2026-11', { fetch: buscar })

    expect(partidas.map((p) => p.id)).toEqual(['lichess:Lq8fTz1A', 'lichess:Dv3nW8hq'])
  })

  it('partida de blitz ganha pelo usuário (com grafia diferente do nome)', async () => {
    const { buscar } = fetchFalso(ndjson)
    const [blitz] = await buscarMesLichess('xadrezista', '2026-11', { fetch: buscar })
    expect(blitz).toMatchObject({
      id: 'lichess:Lq8fTz1A',
      fonte: 'lichess',
      url: 'https://lichess.org/Lq8fTz1A',
      inicio: Date.UTC(2026, 10, 3, 19, 30),
      brancas: { nome: 'Xadrezista', rating: 1512 },
      pretas: { nome: 'RivalDoLichess', rating: 1498 },
      cor: 'brancas',
      placar: '1-0',
      resultado: 'vitoria',
      tempo: '3+2',
      ritmo: 'blitz',
      lances: ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'],
    })
    expect(blitz?.abertura).toBeUndefined()
  })

  it('partida por correspondência é diária e o usuário perde como pretas', async () => {
    const { buscar } = fetchFalso(ndjson)
    const partidas = await buscarMesLichess('xadrezista', '2026-11', { fetch: buscar })
    const diaria = partidas.find((p) => p.id === 'lichess:Dv3nW8hq')
    expect(diaria).toMatchObject({
      cor: 'pretas',
      placar: '1-0',
      resultado: 'derrota',
      tempo: '3d',
      ritmo: 'diaria',
      inicio: Date.UTC(2026, 10, 5, 10),
    })
    expect(diaria?.lances).toHaveLength(10)
  })

  it('nomes de IA e jogador anônimo, empate, e sem distinção de maiúsculas', async () => {
    const corpo = [
      '{"id":"Ai5kLp2n","variant":"standard","createdAt":1793734200000,"status":"resign","players":{"white":{"aiLevel":3},"black":{"user":{"name":"XADREZISTA"},"rating":1500}},"winner":"black","moves":"e4 e5 Nf3 Nc6","clock":{"initial":600,"increment":0}}',
      '{"id":"An0nimo1","variant":"standard","createdAt":1793734200000,"status":"stalemate","players":{"white":{"user":{"name":"xadrezista"}},"black":{}},"moves":"e4 e5","clock":{"initial":60,"increment":1}}',
      '',
    ].join('\n')
    const { buscar } = fetchFalso(corpo)
    const [ia, anonimo] = await buscarMesLichess('Xadrezista', '2026-11', { fetch: buscar })

    expect(ia).toMatchObject({
      brancas: { nome: 'Stockfish nível 3' },
      pretas: { nome: 'XADREZISTA', rating: 1500 },
      cor: 'pretas',
      resultado: 'vitoria',
      tempo: '10+0',
      ritmo: 'rapida',
    })
    expect(anonimo).toMatchObject({
      pretas: { nome: 'Anônimo' },
      cor: 'brancas',
      placar: '1/2-1/2',
      resultado: 'empate',
      tempo: '1+1',
      ritmo: 'bullet',
    })
    expect(anonimo?.brancas).toEqual({ nome: 'xadrezista' })
  })

  it('descarta lances ilegais e jogos em que o usuário não joga', async () => {
    const corpo = [
      '{"id":"Ilegal01","variant":"standard","status":"mate","players":{"white":{"user":{"name":"xadrezista"}},"black":{"user":{"name":"Outro"}}},"winner":"white","moves":"e4 e5 e9"}',
      '{"id":"Alheia01","variant":"standard","status":"mate","players":{"white":{"user":{"name":"Outro"}},"black":{"user":{"name":"Outro2"}}},"winner":"white","moves":"e4 e5"}',
      '',
    ].join('\n')
    const { buscar } = fetchFalso(corpo)
    await expect(buscarMesLichess('xadrezista', '2026-11', { fetch: buscar })).resolves.toEqual([])
  })

  it('repassa o sinal de cancelamento', async () => {
    const controle = new AbortController()
    const { buscar, chamadas } = fetchFalso('')
    await buscarMesLichess('xadrezista', '2026-11', { fetch: buscar, signal: controle.signal })
    expect(chamadas[0]!.sinal).toBe(controle.signal)
  })

  it('404 vira usuário inexistente e 429 vira limite', async () => {
    const naoExiste = fetchFalso('', 404)
    await expect(
      buscarMesLichess('ninguem', '2026-11', { fetch: naoExiste.buscar }),
    ).rejects.toMatchObject({ tipo: 'usuario-inexistente' })

    const limitado = fetchFalso('', 429)
    const erro = await buscarMesLichess('xadrezista', '2026-11', { fetch: limitado.buscar }).catch(
      (e: unknown) => e,
    )
    expect(erro).toBeInstanceOf(ErroFonte)
    expect((erro as ErroFonte).tipo).toBe('limite')
  })

  it('AbortError chega ao chamador sem embrulho', async () => {
    const original = new DOMException('cancelado', 'AbortError')
    const buscar: typeof fetch = async () => {
      throw original
    }
    const erro = await buscarMesLichess('xadrezista', '2026-11', { fetch: buscar }).catch(
      (e: unknown) => e,
    )
    expect(erro).toBe(original)
  })

  it('mês inválido é recusado antes da rede', async () => {
    const { buscar, chamadas } = fetchFalso('')
    await expect(buscarMesLichess('xadrezista', '2026-13', { fetch: buscar })).rejects.toThrow(
      RangeError,
    )
    expect(chamadas).toHaveLength(0)
  })
})
