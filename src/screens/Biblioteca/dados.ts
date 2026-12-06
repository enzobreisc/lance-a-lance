import type {
  AberturaIdentificada,
  AnalisePartida as AnaliseCompleta,
  Cor,
  Partida,
} from '../../core/types'
import type {
  Abertura,
  AnalisePartida,
  PartidaBiblioteca,
  PeriodoBiblioteca,
  PeriodoId,
} from './tipos'

/** Período que a tela abre (últimos 12 meses). */
export const PERIODO_PADRAO: PeriodoId = 'ultimos-12-meses'

const SEM_ABERTURA: Abertura = { eco: '', nome: '—', curto: '—', apelido: '—' }

/** Dia ISO (aaaa-mm-dd, UTC) de um instante em milissegundos ou de uma data. */
function diaIso(momento: number | Date): string {
  return new Date(momento).toISOString().slice(0, 10)
}

/** Dia ISO de `meses` meses antes de `agora`, limitado ao último dia do mês de destino. */
function diaAntesMeses(agora: Date, meses: number): string {
  const ano = agora.getUTCFullYear()
  const mes = agora.getUTCMonth() - meses
  const ultimoDoMes = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate()
  const dia = Math.min(agora.getUTCDate(), ultimoDoMes)
  return diaIso(Date.UTC(ano, mes, dia))
}

/** Dia ISO de `dias` dias antes de `agora`. */
function diaAntesDias(agora: Date, dias: number): string {
  return diaIso(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), agora.getUTCDate() - dias))
}

/** Os períodos do filtro, contados a partir de `agora` (dia UTC). */
export function periodosBiblioteca(agora: Date): PeriodoBiblioteca[] {
  const hoje = diaIso(agora)
  return [
    { id: 'ultimos-12-meses', inicio: diaAntesMeses(agora, 12), fim: hoje },
    { id: 'ultimos-3-meses', inicio: diaAntesMeses(agora, 3), fim: hoje },
    { id: 'ultimos-30-dias', inicio: diaAntesDias(agora, 30), fim: hoje },
    { id: 'tudo' },
  ]
}

/** Abertura da biblioteca no formato da tela. Sem identificação, o traço neutro. */
export function aberturaDaPartida(abertura: AberturaIdentificada | undefined): Abertura {
  if (!abertura) return SEM_ABERTURA
  const primeiraVariante = abertura.variante.split(',')[0]?.trim() ?? ''
  const curto = primeiraVariante ? `${abertura.familia}, ${primeiraVariante}` : abertura.familia
  return { eco: abertura.eco, nome: abertura.nome, curto, apelido: abertura.familia }
}

/** Análise da partida do ponto de vista do usuário (`cor`). */
export function analiseDoUsuario(analise: AnaliseCompleta | undefined, cor: Cor): AnalisePartida {
  if (!analise) return { estado: 'nao' }
  const resumo = cor === 'brancas' ? analise.brancas : analise.pretas
  const { errosGraves: graves, erros } = resumo
  if (graves + erros === 0) return { estado: 'sem-erros' }
  return { estado: 'com-erros', graves, erros }
}

/** Uma partida da biblioteca no formato da tabela. */
export function partidaBiblioteca(partida: Partida, analise?: AnaliseCompleta): PartidaBiblioteca {
  const adversario = partida.cor === 'brancas' ? partida.pretas : partida.brancas
  return {
    id: partida.id,
    data: partida.inicio === undefined ? '' : diaIso(partida.inicio),
    cor: partida.cor,
    adversario: adversario.nome,
    rating: adversario.rating,
    resultado: partida.resultado,
    placar: partida.placar === '1/2-1/2' ? '½-½' : partida.placar,
    abertura: aberturaDaPartida(partida.abertura),
    ritmo: partida.ritmo,
    tempo: partida.tempo,
    lances: Math.ceil(partida.lances.length / 2),
    analise: analiseDoUsuario(analise, partida.cor),
  }
}

/**
 * A biblioteca no formato da tela, da mais recente para a mais antiga. Partidas sem data vão
 * para o fim. `analises` vem do estado da biblioteca, pelo id da partida.
 */
export function partidasBiblioteca(
  partidas: Partida[],
  analises: Map<string, AnaliseCompleta>,
  fila: { analisando: readonly string[]; naFila: readonly string[] } = {
    analisando: [],
    naFila: [],
  },
): PartidaBiblioteca[] {
  const emCurso = new Set(fila.analisando)
  const esperando = new Set(fila.naFila)
  const ordenadas = [...partidas].sort((a, b) => {
    if (a.inicio === b.inicio) return 0
    if (a.inicio === undefined) return 1
    if (b.inicio === undefined) return -1
    return b.inicio - a.inicio
  })
  return ordenadas.map((partida) => {
    const linha = partidaBiblioteca(partida, analises.get(partida.id))
    if (emCurso.has(partida.id)) return { ...linha, lote: 'analisando' as const }
    if (esperando.has(partida.id)) return { ...linha, lote: 'fila' as const }
    return linha
  })
}

/**
 * Aberturas com pelo menos uma partida, uma por código ECO, da mais frequente para a menos.
 * O nome mostrado é o mais comum dentro do ECO. Partidas sem abertura identificada ficam de fora.
 */
export function aberturasDisponiveis(partidas: PartidaBiblioteca[]): Abertura[] {
  const grupos = new Map<
    string,
    { total: number; porCurto: Map<string, { n: number; abertura: Abertura }> }
  >()
  for (const partida of partidas) {
    const { abertura } = partida
    if (abertura.eco === '') continue
    const grupo = grupos.get(abertura.eco) ?? { total: 0, porCurto: new Map() }
    grupos.set(abertura.eco, grupo)
    grupo.total++
    const visto = grupo.porCurto.get(abertura.curto)
    if (visto) visto.n++
    else grupo.porCurto.set(abertura.curto, { n: 1, abertura })
  }
  return [...grupos]
    .map(([eco, grupo]) => {
      const escolhidas = [...grupo.porCurto.values()].sort((a, b) => b.n - a.n)
      return { eco, total: grupo.total, abertura: escolhidas[0]?.abertura ?? SEM_ABERTURA }
    })
    .sort((a, b) => b.total - a.total || a.eco.localeCompare(b.eco))
    .map((grupo) => grupo.abertura)
}
