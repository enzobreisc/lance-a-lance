import {
  PARTIDAS,
  PERIODOS,
  PERIODO_PADRAO,
  type CorPartida,
  type PartidaBiblioteca,
  type ResultadoPartida,
  type Ritmo,
} from './fixtures'

/** Quantas partidas a tabela mostra por página. */
export const POR_PAGINA = 12

export const RITMOS: Ritmo[] = ['bullet', 'blitz', 'rapida', 'classica', 'diaria']
export const RESULTADOS: ResultadoPartida[] = ['vitoria', 'empate', 'derrota']

export interface Filtros {
  /** `todas` ou a cor do usuário na partida. */
  cor: 'todas' | CorPartida
  resultados: ResultadoPartida[]
  ritmos: Ritmo[]
  /** `todas` ou o código ECO da abertura. */
  abertura: 'todas' | string
  /** Id de um período de `PERIODOS`. */
  periodo: string
}

export interface EstadoBiblioteca {
  filtros: Filtros
  busca: string
}

/** Estado inicial da tela, igual ao desenhado em `Biblioteca.dc.html`. */
export const FILTROS_PADRAO: Filtros = {
  cor: 'todas',
  resultados: [...RESULTADOS],
  ritmos: ['blitz', 'rapida', 'classica', 'diaria'],
  abertura: 'todas',
  periodo: PERIODO_PADRAO,
}

export const ESTADO_PADRAO: EstadoBiblioteca = { filtros: FILTROS_PADRAO, busca: '' }

/** Partidas que passam em todos os filtros e na busca por adversário. */
export function filtrar(
  partidas: PartidaBiblioteca[],
  { filtros, busca }: EstadoBiblioteca,
): PartidaBiblioteca[] {
  const periodo = PERIODOS.find((item) => item.id === filtros.periodo)
  const termo = busca.trim().toLocaleLowerCase('pt-BR')
  return partidas.filter((partida) => {
    if (filtros.cor !== 'todas' && partida.cor !== filtros.cor) return false
    if (!filtros.resultados.includes(partida.resultado)) return false
    if (!filtros.ritmos.includes(partida.ritmo)) return false
    if (filtros.abertura !== 'todas' && partida.abertura.eco !== filtros.abertura) return false
    if (periodo && (partida.data < periodo.inicio || partida.data > periodo.fim)) return false
    if (termo && !partida.adversario.toLocaleLowerCase('pt-BR').includes(termo)) return false
    return true
  })
}

/** Quantas partidas têm análise entre as que passam no filtro. */
export function analisadas(partidas: PartidaBiblioteca[]): number {
  return partidas.filter((partida) => partida.analise.estado !== 'nao').length
}

/** Aberturas distintas da biblioteca, ordenadas pelo código ECO. */
export function aberturasDisponiveis(): PartidaBiblioteca['abertura'][] {
  const porEco = new Map<string, PartidaBiblioteca['abertura']>()
  for (const partida of PARTIDAS) porEco.set(partida.abertura.eco, partida.abertura)
  return [...porEco.values()].sort((a, b) => a.eco.localeCompare(b.eco))
}

/**
 * Sugestão do estado sem resultado: as partidas da mesma cor e abertura, em outro ritmo.
 * Só existe quando todas essas partidas têm o mesmo ritmo.
 */
export function sugestaoSemResultado(
  partidas: PartidaBiblioteca[],
  { filtros }: EstadoBiblioteca,
): { n: number; ritmo: Ritmo } | null {
  if (filtros.cor === 'todas' || filtros.abertura === 'todas') return null
  const iguais = partidas.filter(
    (partida) => partida.cor === filtros.cor && partida.abertura.eco === filtros.abertura,
  )
  const [primeiro] = iguais
  if (!primeiro) return null
  if (!iguais.every((partida) => partida.ritmo === primeiro.ritmo)) return null
  if (filtros.ritmos.length === 1 && filtros.ritmos[0] === primeiro.ritmo) return null
  return { n: iguais.length, ritmo: primeiro.ritmo }
}

export type Contagens = ReturnType<typeof contagens>

/** Contagens de cada opção dos filtros, sobre a biblioteca inteira (não muda com o filtro). */
export function contagens(partidas: PartidaBiblioteca[]) {
  const conta = <T extends string>(valores: T[], chave: (p: PartidaBiblioteca) => T) =>
    Object.fromEntries(
      valores.map((valor) => [valor, partidas.filter((p) => chave(p) === valor).length]),
    ) as Record<T, number>
  return {
    cor: { todas: partidas.length, ...conta<CorPartida>(['brancas', 'pretas'], (p) => p.cor) },
    resultado: conta<ResultadoPartida>(RESULTADOS, (p) => p.resultado),
    ritmo: conta<Ritmo>(RITMOS, (p) => p.ritmo),
  }
}

/** Número de páginas para `total` partidas (pelo menos uma, para a tabela não ficar sem página). */
export function totalDePaginas(total: number): number {
  return Math.max(1, Math.ceil(total / POR_PAGINA))
}
