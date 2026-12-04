import { ErroFonte } from './erros'

/** Opções de rede das fontes: cancelamento e `fetch` injetável (testes). */
export interface OpcoesRede {
  signal?: AbortSignal
  fetch?: typeof fetch
}

/**
 * GET que devolve o corpo como texto. Status e falhas de rede viram `ErroFonte`; `AbortError` passa
 * como está, sem embrulho.
 */
export async function obterTexto(
  url: string,
  opcoes: OpcoesRede | undefined,
  accept: string,
): Promise<string> {
  const buscar = opcoes?.fetch ?? globalThis.fetch
  let resposta: Response
  try {
    resposta = await buscar(url, { headers: { Accept: accept }, signal: opcoes?.signal })
  } catch (erro) {
    throw traduzirFalha(erro)
  }
  if (!resposta.ok) throw erroDeStatus(resposta.status)
  try {
    return await resposta.text()
  } catch (erro) {
    throw traduzirFalha(erro)
  }
}

/** JSON da resposta; corpo inválido vira `desconhecido`. */
export function lerJson(texto: string): unknown {
  try {
    return JSON.parse(texto)
  } catch {
    throw new ErroFonte('desconhecido', 'Resposta inválida da fonte')
  }
}

function nomeDe(erro: unknown): string | undefined {
  return typeof erro === 'object' &&
    erro !== null &&
    'name' in erro &&
    typeof erro.name === 'string'
    ? erro.name
    : undefined
}

function traduzirFalha(erro: unknown): unknown {
  if (nomeDe(erro) === 'AbortError') return erro
  if (erro instanceof TypeError) return new ErroFonte('rede', 'Falha de rede')
  return new ErroFonte('desconhecido', 'Erro inesperado ao buscar partidas')
}

function erroDeStatus(status: number): ErroFonte {
  if (status === 404) return new ErroFonte('usuario-inexistente', 'Usuário não encontrado')
  if (status === 429) return new ErroFonte('limite', 'Muitas requisições; tente mais tarde')
  return new ErroFonte('desconhecido', `HTTP ${status}`)
}
