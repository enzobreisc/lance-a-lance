import type { Abertura, ListaAberturas, Resultado } from './fixtures'

export function jogos(resultado: Resultado): number {
  return resultado.vitorias + resultado.empates + resultado.derrotas
}

/** Vitória vale 1 e empate vale ½. */
export function pontos(resultado: Resultado): number {
  return resultado.vitorias + resultado.empates / 2
}

/** Percentual de pontos, arredondado. */
export function percentual(resultado: Resultado): number {
  const total = jogos(resultado)
  return total === 0 ? 0 : Math.round((pontos(resultado) / total) * 100)
}

export function somar(resultados: readonly Resultado[]): Resultado {
  return resultados.reduce<Resultado>(
    (soma, r) => ({
      vitorias: soma.vitorias + r.vitorias,
      empates: soma.empates + r.empates,
      derrotas: soma.derrotas + r.derrotas,
    }),
    { vitorias: 0, empates: 0, derrotas: 0 },
  )
}

/** Resultado da abertura inteira: a soma das suas variantes. */
export function resultadoAbertura(abertura: Abertura): Resultado {
  return somar(abertura.variantes)
}

/** Total de partidas de uma cor (a contagem da aba Cor). */
export function totalCor(lista: ListaAberturas): number {
  return lista.reduce((total, abertura) => total + jogos(resultadoAbertura(abertura)), 0)
}

/** Pontos para exibir: inteiros como estão, meio ponto como "4½". */
export function formatarPontos(p: number): string {
  return Number.isInteger(p) ? String(p) : `${Math.floor(p)}½`
}
