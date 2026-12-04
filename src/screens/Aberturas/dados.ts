import type { AberturaIdentificada, Partida } from '../../core/types'
import { jogos, pontos, resultadoAbertura } from './calculos'
import type { Abertura, Cor, Resultado, Variante } from './fixtures'

/** Textos que a agregação precisa e que vêm da tela (i18n), para este módulo continuar puro. */
export interface RotulosAberturas {
  /** Linha que soma as variantes além do limite. */
  outras: string
  /** Linha das partidas que param na posição-base da família. */
  posicaoBase: string
}

/**
 * Abertura que menos rende (menor proporção de pontos) entre as com pelo menos 2 partidas. Sem
 * nenhuma, `undefined`. Empate: a primeira da lista (a mais jogada).
 */
export function piorAbertura(lista: readonly Abertura[]): Abertura | undefined {
  return lista.reduce<Abertura | undefined>((pior, abertura) => {
    const r = resultadoAbertura(abertura)
    if (jogos(r) < 2) return pior
    if (!pior) return abertura
    const p = resultadoAbertura(pior)
    // Compara pontos/partidas por produto cruzado, sem arredondar.
    return pontos(r) * jogos(p) < pontos(p) * jogos(r) ? abertura : pior
  }, undefined)
}

/** Máximo de linhas de variante por abertura; as restantes somam em "Outras". */
export const MAXIMO_VARIANTES = 8

type Identificada = Partida & { abertura: AberturaIdentificada }

/**
 * Partidas da biblioteca → aberturas por cor, para a tela. Partidas sem abertura identificada ficam
 * de fora. Cada cor vem ordenada por partidas (desc.), e cada abertura tem as variantes por partidas.
 * Lista vazia quando a cor não tem partidas identificadas.
 */
export function agregarAberturas(
  partidas: readonly Partida[],
  rotulos: RotulosAberturas,
): Record<Cor, Abertura[]> {
  return {
    brancas: agregarCor(partidas, 'brancas', rotulos),
    pretas: agregarCor(partidas, 'pretas', rotulos),
  }
}

function agregarCor(partidas: readonly Partida[], cor: Cor, rotulos: RotulosAberturas): Abertura[] {
  const identificadas = partidas.filter(
    (p): p is Identificada => p.cor === cor && p.abertura !== undefined,
  )
  const familias = agrupar(identificadas, (p) => p.abertura.familia)
  return [...familias]
    .flatMap(([familia, grupo]) => {
      const abertura = montarAbertura(familia, grupo, rotulos)
      return abertura ? [abertura] : []
    })
    .sort((a, b) => totalDe(b) - totalDe(a) || a.nome.localeCompare(b.nome))
}

function montarAbertura(
  familia: string,
  partidas: Identificada[],
  rotulos: RotulosAberturas,
): Abertura | undefined {
  const base = posicaoBase(familia, partidas)
  const grupos = [...agrupar(partidas, (p) => p.abertura.variante)].sort(
    ([va, ga], [vb, gb]) => gb.length - ga.length || va.localeCompare(vb),
  )
  const excede = grupos.length > MAXIMO_VARIANTES
  const visiveis = excede ? grupos.slice(0, MAXIMO_VARIANTES - 1) : grupos
  const variantes: Variante[] = visiveis.map(([chave, grupo]) =>
    montarVariante(chave === '' ? rotulos.posicaoBase : chave, grupo, base),
  )
  if (excede) {
    const restantes = grupos.slice(MAXIMO_VARIANTES - 1).flatMap(([, grupo]) => grupo)
    variantes.push(montarVariante(rotulos.outras, restantes, base))
  }
  const [primeira, ...demais] = variantes
  if (!primeira) return undefined
  return {
    eco: maisComum(contar(partidas.map((p) => p.abertura.eco))) ?? '',
    nome: familia,
    curta: familia,
    lances: base,
    variantes: [primeira, ...demais],
  }
}

function montarVariante(nome: string, partidas: Identificada[], base: string[]): Variante {
  const { vitorias, empates, derrotas } = somarResultados(partidas)
  // A variante "posição-base" não tem lance depois da base; as demais usam a linha mais comum.
  const lance = lanceDaVariante(
    base,
    partidas.filter((p) => p.abertura.variante !== ''),
  )
  return { nome, vitorias, empates, derrotas, ...(lance !== undefined && { lance }) }
}

/**
 * Lances até a posição-base da família: os da partida mais curta que para exatamente nela. Sem
 * nenhuma, o prefixo comum das partidas da família até a menor profundidade.
 */
function posicaoBase(familia: string, partidas: Identificada[]): string[] {
  const naBase = partidas.filter((p) => p.abertura.nome === familia)
  const menor = naBase.reduce<Identificada | undefined>(
    (melhor, p) => (melhor && melhor.abertura.profundidade <= p.abertura.profundidade ? melhor : p),
    undefined,
  )
  if (menor) return menor.lances.slice(0, menor.abertura.profundidade)
  const rasa = Math.min(...partidas.map((p) => p.abertura.profundidade))
  return prefixoComum(partidas.map((p) => p.lances.slice(0, rasa)))
}

/** Lance logo depois da base na linha mais comum das partidas que passam por ela. */
function lanceDaVariante(base: string[], partidas: Identificada[]): string | undefined {
  const candidatos: string[] = []
  for (const p of partidas) {
    if (p.abertura.profundidade <= base.length) continue
    if (!base.every((lance, indice) => p.lances[indice] === lance)) continue
    const lance = p.lances[base.length]
    if (lance !== undefined) candidatos.push(lance)
  }
  return maisComum(contar(candidatos))
}

function prefixoComum(listas: string[][]): string[] {
  const [primeira = [], ...demais] = listas
  let tamanho = 0
  while (
    tamanho < primeira.length &&
    demais.every((lista) => lista[tamanho] === primeira[tamanho])
  ) {
    tamanho++
  }
  return primeira.slice(0, tamanho)
}

function somarResultados(partidas: Partida[]): Resultado {
  return partidas.reduce<Resultado>(
    (soma, p) => ({
      vitorias: soma.vitorias + (p.resultado === 'vitoria' ? 1 : 0),
      empates: soma.empates + (p.resultado === 'empate' ? 1 : 0),
      derrotas: soma.derrotas + (p.resultado === 'derrota' ? 1 : 0),
    }),
    { vitorias: 0, empates: 0, derrotas: 0 },
  )
}

function totalDe(abertura: Abertura): number {
  return jogos(resultadoAbertura(abertura))
}

function agrupar<T>(itens: readonly T[], chave: (item: T) => string): Map<string, T[]> {
  const mapa = new Map<string, T[]>()
  for (const item of itens) {
    const k = chave(item)
    const grupo = mapa.get(k)
    if (grupo) grupo.push(item)
    else mapa.set(k, [item])
  }
  return mapa
}

function contar(valores: string[]): Map<string, number> {
  const contagem = new Map<string, number>()
  for (const valor of valores) contagem.set(valor, (contagem.get(valor) ?? 0) + 1)
  return contagem
}

/** Valor mais frequente; empate pelo texto (ordem alfabética), para o resultado ser estável. */
function maisComum(contagem: Map<string, number>): string | undefined {
  let melhor: [string, number] | undefined
  for (const [valor, n] of contagem) {
    if (!melhor || n > melhor[1] || (n === melhor[1] && valor < melhor[0])) melhor = [valor, n]
  }
  return melhor?.[0]
}
