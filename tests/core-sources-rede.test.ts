import { describe, expect, it } from 'vitest'
import { ErroFonte } from '../src/core/sources/erros'
import { lerJson, obterTexto } from '../src/core/sources/rede'

function fetchComResposta(resposta: () => Response): typeof fetch {
  return async () => resposta()
}

describe('obterTexto', () => {
  it('devolve o corpo e manda o cabeçalho Accept', async () => {
    let cabecalho: string | null = null
    const buscar: typeof fetch = async (_url, init) => {
      cabecalho = new Headers(init?.headers).get('Accept')
      return new Response('ok')
    }
    await expect(
      obterTexto('https://exemplo.test/x', { fetch: buscar }, 'application/json'),
    ).resolves.toBe('ok')
    expect(cabecalho).toBe('application/json')
  })

  it('repassa o sinal de cancelamento ao fetch', async () => {
    const controle = new AbortController()
    let recebido: AbortSignal | null | undefined
    const buscar: typeof fetch = async (_url, init) => {
      recebido = init?.signal
      return new Response('')
    }
    await obterTexto(
      'https://exemplo.test/x',
      { fetch: buscar, signal: controle.signal },
      'text/plain',
    )
    expect(recebido).toBe(controle.signal)
  })

  it.each([
    [404, 'usuario-inexistente'],
    [429, 'limite'],
    [500, 'desconhecido'],
    [403, 'desconhecido'],
  ])('status %i vira %s', async (status, tipo) => {
    const erro = await obterTexto(
      'https://exemplo.test/x',
      { fetch: fetchComResposta(() => new Response('', { status })) },
      'text/plain',
    ).catch((e: unknown) => e)
    expect(erro).toBeInstanceOf(ErroFonte)
    expect((erro as ErroFonte).tipo).toBe(tipo)
  })

  it('falha de rede (TypeError do fetch) vira rede', async () => {
    const buscar: typeof fetch = async () => {
      throw new TypeError('fetch failed')
    }
    const erro = await obterTexto('https://exemplo.test/x', { fetch: buscar }, 'text/plain').catch(
      (e: unknown) => e,
    )
    expect(erro).toBeInstanceOf(ErroFonte)
    expect((erro as ErroFonte).tipo).toBe('rede')
  })

  it('AbortError passa como está, sem embrulho', async () => {
    const original = new DOMException('cancelado', 'AbortError')
    const buscar: typeof fetch = async () => {
      throw original
    }
    const erro = await obterTexto('https://exemplo.test/x', { fetch: buscar }, 'text/plain').catch(
      (e: unknown) => e,
    )
    expect(erro).toBe(original)
    expect(erro).not.toBeInstanceOf(ErroFonte)
  })
})

describe('lerJson', () => {
  it('lê JSON válido', () => {
    expect(lerJson('{"a":1}')).toEqual({ a: 1 })
  })

  it('JSON inválido vira desconhecido', () => {
    expect(() => lerJson('<html>')).toThrow(ErroFonte)
  })
})
