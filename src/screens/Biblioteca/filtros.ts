import { PERIODO_PADRAO } from './dados'
import type {
  CorPartida,
  PartidaBiblioteca,
  PeriodoBiblioteca,
  PeriodoId,
  ResultadoPartida,
  Ritmo,
} from './tipos'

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
  /** Id de um dos períodos de `periodosBiblioteca`. */
  periodo: PeriodoId
}

export interface EstadoBiblioteca {
  filtros: Filtros
  busca: string
}

/** Estado inicial da tela: todas as cores, resultados e ritmos, no período padrão. */
export const FILTROS_PADRAO: Filtros = {
  cor: 'todas',
  resultados: [...RESULTADOS],
  ritmos: [...RITMOS],
  abertura: 'todas',
  periodo: PERIODO_PADRAO,
}

export const ESTADO_PADRAO: EstadoBiblioteca = { filtros: FILTROS_PADRAO, busca: '' }

/**
 * Partidas que passam em todos os filtros e na busca por adversário. `periodos` é a lista de
 * `periodosBiblioteca(agora)`. Período sem `inicio` não tem limite inferior (partidas sem data entram).
 */
export function filtrar(
  partidas: PartidaBiblioteca[],
  { filtros, busca }: EstadoBiblioteca,
  periodos: PeriodoBiblioteca[],
): PartidaBiblioteca[] {
  const periodo = periodos.find((item) => item.id === filtros.periodo)
  const termo = busca.trim().toLocaleLowerCase('pt-BR')
  return partidas.filter((partida) => {
    if (filtros.cor !== 'todas' && partida.cor !== filtros.cor) return false
    if (!filtros.resultados.includes(partida.resultado)) return false
    if (!filtros.ritmos.includes(partida.ritmo)) return false
    if (filtros.abertura !== 'todas' && partida.abertura.eco !== filtros.abertura) return false
    if (periodo?.inicio !== undefined && partida.data < periodo.inicio) return false
    if (periodo?.fim !== undefined && partida.data > periodo.fim) return false
    if (termo && !partida.adversario.toLocaleLowerCase('pt-BR').includes(termo)) return false
    return true
  })
}

/**
 * Período que a tela abre: "Últimos 12 meses", ou "Tudo" quando essa janela não tem nenhuma
 * partida da biblioteca (ex.: partidas antigas ou sem data importadas por PGN).
 */
export function periodoInicial(
  partidas: PartidaBiblioteca[],
  periodos: PeriodoBiblioteca[],
): PeriodoId {
  const janela: EstadoBiblioteca = {
    filtros: { ...FILTROS_PADRAO, periodo: 'ultimos-12-meses' },
    busca: '',
  }
  return filtrar(partidas, janela, periodos).length > 0 ? 'ultimos-12-meses' : 'tudo'
}

/** Estado inicial e o de "Limpar filtros": filtros padrão no período de `periodoInicial`. */
export function estadoInicial(
  partidas: PartidaBiblioteca[],
  periodos: PeriodoBiblioteca[],
): EstadoBiblioteca {
  return {
    filtros: { ...FILTROS_PADRAO, periodo: periodoInicial(partidas, periodos) },
    busca: '',
  }
}

/** Quantas partidas têm análise entre as que passam no filtro. */
export function analisadas(partidas: PartidaBiblioteca[]): number {
  return partidas.filter((partida) => partida.analise.estado !== 'nao').length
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
