import type { Locale } from '../../i18n'
import type { Cor, MesProgresso, Partida, ProgressoImportacao, Resultado } from '../../core/types'

/** Abreviações de mês usadas pelas chaves `mes.*` do i18n, na ordem do calendário. */
export const MESES_ABREV = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
] as const

export type MesAbrev = (typeof MESES_ABREV)[number]

export interface MesImportacao {
  mes: MesAbrev
  ano: number
  situacao: MesProgresso['situacao']
  /** Partidas vindas do mês. Só existe quando `situacao` é `importado`. */
  partidas?: number
  /** Atrasos (em segundos) das animações de entrada do mês. */
  animacao?: { subida: number; numero: number }
}

export interface PartidaRecente {
  dia: number
  mes: MesAbrev
  cor: Cor
  jogador: string
  /** Família da abertura, como vem da base (dado, não texto de interface). */
  abertura: string
  resultado: Resultado
}

/** Último lance repassado no tabuleiro, para a legenda e o texto do tabuleiro. */
export interface LanceUltimo {
  /** Número do lance (1 = primeiro lance das brancas). */
  numero: number
  /** SAN em inglês. */
  san: string
  brancas: boolean
}

/** Partida que está sendo lida: o que a tela mostra enquanto o tabuleiro repassa a abertura. */
export interface PartidaLida {
  id: string
  dia: number
  mes: MesAbrev
  jogadores: readonly [string, string]
  /** Código ECO, ou '—' quando a abertura não foi identificada. */
  eco: string
  /** Nome completo da abertura (dado da base, em inglês), ou '—'. */
  nome: string
  /** Lances repassados (SAN inglês), a partir da posição inicial. */
  lances: readonly string[]
  /** Lado do usuário: o tabuleiro é mostrado desse lado. */
  orientacao: 'white' | 'black'
  ultimo?: LanceUltimo
}

/** Tudo o que a tela Importando mostra. Dados reais saem de `montarImportacao`. */
export interface Importacao {
  fonte: string
  jogador: string
  mesesTotal: number
  mesesFeitos: number
  partidasImportadas: number
  meses: readonly MesImportacao[]
  recentes: readonly PartidaRecente[]
  lendo?: PartidaLida
  /** Nome completo do mês em importação, usado em "agora lendo …". */
  mesAtualNome?: string
}

const NOME_FONTE: Record<ProgressoImportacao['fonte'], string> = {
  lichess: 'Lichess',
  chesscom: 'Chess.com',
}

/** Meio-lances mínimo e máximo repassados no tabuleiro. */
export const PLIES_MINIMO = 6
export const PLIES_MAXIMO = 12

/** Quantos meios-lances repassar: a abertura identificada, entre 6 e 12. */
export function pliesDaAbertura(partida: Partida): number {
  const profundidade = partida.abertura?.profundidade ?? PLIES_MINIMO
  return Math.min(PLIES_MAXIMO, Math.max(PLIES_MINIMO, profundidade))
}

function mesAbrevDoIndice(indice: number): MesAbrev {
  const abrev = MESES_ABREV[indice]
  if (abrev === undefined) throw new RangeError(`mês fora do calendário: ${indice}`)
  return abrev
}

/** Ano de um mês 'aaaa-mm'. */
export function anoDoMes(mes: string): number {
  return Number(mes.slice(0, 4))
}

/** Abreviação do mês de 'aaaa-mm' ('2026-06' → 'jun'). */
export function rotuloMes(mes: string): MesAbrev {
  return mesAbrevDoIndice(Number(mes.slice(5, 7)) - 1)
}

/** Nome completo do mês de 'aaaa-mm' no idioma da tela ('2026-06', 'pt' → 'junho'). */
export function nomeMes(mes: string, locale: Locale): string {
  const data = new Date(Date.UTC(anoDoMes(mes), Number(mes.slice(5, 7)) - 1, 1))
  return new Intl.DateTimeFormat(locale === 'pt' ? 'pt-BR' : 'en-US', {
    month: 'long',
    timeZone: 'UTC',
  }).format(data)
}

const TRACO = '—'

/** Arredonda para duas casas, para os atrasos de animação ficarem legíveis. */
function duasCasas(valor: number): number {
  return Math.round(valor * 100) / 100
}

/** Partida recente da lista: dia e mês locais, adversário e família da abertura. */
export function recenteDe(partida: Partida): PartidaRecente | undefined {
  if (partida.inicio === undefined) return undefined
  const quando = new Date(partida.inicio)
  const adversario = partida.cor === 'brancas' ? partida.pretas : partida.brancas
  return {
    dia: quando.getDate(),
    mes: mesAbrevDoIndice(quando.getMonth()),
    cor: partida.cor,
    jogador: adversario.nome,
    abertura: partida.abertura?.familia ?? TRACO,
    resultado: partida.resultado,
  }
}

/** Partida lida no tabuleiro: os primeiros lances da abertura e o último deles. */
export function partidaLida(partida: Partida): PartidaLida | undefined {
  if (partida.inicio === undefined) return undefined
  const quando = new Date(partida.inicio)
  const lances = partida.lances.slice(0, pliesDaAbertura(partida))
  const indiceUltimo = lances.length - 1
  const san = lances[indiceUltimo]
  return {
    id: partida.id,
    dia: quando.getDate(),
    mes: mesAbrevDoIndice(quando.getMonth()),
    jogadores: [partida.brancas.nome, partida.pretas.nome],
    eco: partida.abertura?.eco ?? TRACO,
    nome: partida.abertura?.nome ?? TRACO,
    lances,
    orientacao: partida.cor === 'brancas' ? 'white' : 'black',
    ultimo:
      san === undefined
        ? undefined
        : {
            numero: Math.floor(indiceUltimo / 2) + 1,
            san,
            brancas: indiceUltimo % 2 === 0,
          },
  }
}

/**
 * Converte o progresso da importação na visão da tela. Os meses importados ganham atrasos de
 * entrada que vão diminuindo do primeiro para o último (como no mockup, que tem 5 meses).
 */
export function montarImportacao(progresso: ProgressoImportacao, locale: Locale): Importacao {
  const importados = progresso.meses.filter((m) => m.situacao === 'importado').length
  const passo = importados > 1 ? 0.56 / (importados - 1) : 0
  let ordem = 0

  const meses = progresso.meses.map((m): MesImportacao => {
    const base = { mes: rotuloMes(m.mes), ano: anoDoMes(m.mes), situacao: m.situacao }
    if (m.situacao !== 'importado') return base
    const subida = duasCasas(0.25 + (importados - 1 - ordem) * passo)
    ordem += 1
    return {
      ...base,
      partidas: m.partidas,
      animacao: { subida, numero: duasCasas(subida + 0.35) },
    }
  })

  const agora = progresso.meses.find((m) => m.situacao === 'agora')

  return {
    fonte: NOME_FONTE[progresso.fonte],
    jogador: progresso.usuario,
    mesesTotal: progresso.meses.length,
    mesesFeitos: importados,
    partidasImportadas: progresso.total,
    meses,
    recentes: progresso.recentes.flatMap((p) => {
      const recente = recenteDe(p)
      return recente ? [recente] : []
    }),
    lendo: progresso.ultima ? partidaLida(progresso.ultima) : undefined,
    mesAtualNome: agora ? nomeMes(agora.mes, locale) : undefined,
  }
}
