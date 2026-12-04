import type {
  AnalisePartida,
  LanceAnalisado,
  LinhaMotor,
  Partida,
  ResumoLado,
  Ritmo,
} from '../../core/types'
import type { Vars } from '../../i18n'
import type { AnaliseKey } from '../../i18n/analise'
import type { LanceDados, LinhaMotorDados, PartidaDados, PosicaoDados } from './fixtures'
import { sanLocal } from './game'

/** Função `t` da tela de Análise (o retorno de `useT(analise)`). */
export type Traduzir = (key: AnaliseKey, vars?: Vars) => string

/** O que a tela mostra de uma análise: completa, ou parcial enquanto o motor ainda roda. */
export interface VisaoAnalise {
  motor: string
  profundidade: number
  /** Lances analisados até agora, na ordem. O índice é o meio-lance. */
  lances: LanceAnalisado[]
  avaliacaoInicial: number
  /** Resumo das duas cores: só quando a análise terminou. */
  resumo?: { brancas: ResumoLado; pretas: ResumoLado }
  /** Média de segundos por meio-lance até agora (estado Analisando). */
  segundosPorLance?: number
}

/** Chave da trilha ("Biblioteca / Partidas de …") por ritmo. */
const CHAVE_TRILHA: Record<Ritmo, AnaliseKey> = {
  bullet: 'trilha.bullet',
  blitz: 'trilha.blitz',
  rapida: 'trilha.rapida',
  classica: 'trilha.classica',
  diaria: 'trilha.diaria',
}

/** Quantos meio-lances a linha do motor mostra: como na fixture, três lances completos. */
const PV_MAX_MEIOS_LANCES = 6

const NOME_FONTE: Record<Partida['fonte'], string> = {
  lichess: 'Lichess',
  chesscom: 'Chess.com',
  pgn: 'PGN',
}

const ESTATISTICAS_VAZIAS: ResumoLado = {
  precisao: 0,
  perdaMedia: 0,
  fortes: 0,
  imprecisoes: 0,
  erros: 0,
  errosGraves: 0,
}

/** Precisão e perda média inteiras, como na fixture ("96", "9"). Contagens já são inteiras. */
function arredondarResumo(resumo: ResumoLado): ResumoLado {
  return {
    ...resumo,
    precisao: Math.round(resumo.precisao),
    perdaMedia: Math.round(resumo.perdaMedia),
  }
}

/** Visão de uma análise terminada. */
export function visaoDeAnalise(analise: AnalisePartida): VisaoAnalise {
  return {
    motor: analise.motor,
    profundidade: analise.profundidade,
    lances: analise.lances,
    avaliacaoInicial: analise.avaliacaoInicial,
    resumo: { brancas: analise.brancas, pretas: analise.pretas },
  }
}

/**
 * Visão parcial. A avaliação inicial vem da melhor linha da posição 0, que o primeiro lance
 * analisado já carrega; sem lances ainda, é 0.
 */
export function visaoParcial(
  motor: string,
  profundidade: number,
  lances: LanceAnalisado[],
  segundosPorLance?: number,
): VisaoAnalise {
  return {
    motor,
    profundidade,
    lances,
    avaliacaoInicial: lances[0]?.linhas[0]?.avaliacao ?? 0,
    segundosPorLance,
  }
}

/**
 * Variante UCI→SAN com números de lance, a partir do meio-lance `ply`: "10. Nxb5 cxb5" quando as
 * brancas jogam primeiro, "9... cxb5" quando as pretas jogam primeiro.
 */
export function formatarPv(pv: string[], ply: number): string {
  return pv
    .map((san, i) => {
      const indice = ply + i
      const numero = Math.floor(indice / 2) + 1
      if (indice % 2 === 0) return `${numero}. ${san}`
      return i === 0 ? `${numero}... ${san}` : san
    })
    .join(' ')
}

function linhasDoMotor(linhas: LinhaMotor[], ply: number): LinhaMotorDados[] {
  return linhas.map((linha) => {
    const pv = formatarPv(linha.pv.slice(0, PV_MAX_MEIOS_LANCES), ply)
    const dado: LinhaMotorDados = { avaliacao: linha.avaliacao, pv }
    if (linha.mate !== undefined) dado.mate = linha.mate
    return dado
  })
}

/**
 * Texto do rodapé do estado Analisando. Antes de duas posições, ainda não há tempo para estimar.
 * Abaixo de um minuto, diz "menos de 1 min"; acima, arredonda os minutos.
 */
export function textoFalta(
  segundosPorLance: number,
  restantes: number,
  analisadas: number,
  t: Traduzir,
): string {
  if (analisadas < 2) return t('calculando')
  const segundos = segundosPorLance * restantes
  if (segundos < 60) return t('faltaMenosDeUm')
  return t('faltaEstimada', { minutos: Math.round(segundos / 60) })
}

/**
 * Motor de cada posição (índice = meio-lance, 0 a total). A posição k tem as linhas guardadas em
 * `lances[k]`. Sem elas (ainda não analisada, ou a posição final), mostra as últimas disponíveis e
 * não marca melhor lance: a posição final não tem lance seguinte.
 */
function montarPosicoes(partida: Partida, lances: LanceAnalisado[]): PosicaoDados[] {
  const total = partida.lances.length
  const posicoes: PosicaoDados[] = []
  for (let k = 0; k <= total; k++) {
    const propria = lances[k]
    const origem = propria ?? (k === total ? lances[total - 1] : undefined)
    const linhas = origem ? linhasDoMotor(origem.linhas, origem.ply) : []
    const posicao: PosicaoDados = { linhas }
    const melhor = propria && k < total ? propria.linhas[0]?.pv[0] : undefined
    if (melhor !== undefined) posicao.melhor = melhor
    posicoes.push(posicao)
  }
  return posicoes
}

/**
 * Melhor lance e linhas do motor na posição `ply`. Partida de exemplo: `melhor` vale para todas as
 * posições (a arrow só aparece no `melhor.ply`, decidido pela tela).
 */
export function infoPosicao(
  dados: PartidaDados,
  ply: number,
): { linhas: LinhaMotorDados[]; melhor?: string } {
  if (!dados.posicoes) return { linhas: dados.motor.linhas, melhor: dados.melhor?.lance }
  const posicao = dados.posicoes[ply]
  const info: { linhas: LinhaMotorDados[]; melhor?: string } = { linhas: posicao?.linhas ?? [] }
  if (posicao?.melhor !== undefined) info.melhor = posicao.melhor
  return info
}

/**
 * Partida do core + visão da análise → dados da tela. Lances ainda não analisados ficam com
 * avaliação 0 e a tela não os mostra (`analisadas` limita).
 */
export function montarDados(partida: Partida, visao: VisaoAnalise, t: Traduzir): PartidaDados {
  const lances: LanceDados[] = partida.lances.map((san, indice) => {
    const analisado = visao.lances[indice]
    if (!analisado) return { san, avaliacao: 0 }
    const dado: LanceDados = { san: analisado.san, avaliacao: analisado.avaliacao }
    if (analisado.mate !== undefined) dado.mate = analisado.mate
    if (analisado.classe) dado.classe = analisado.classe
    if (analisado.melhor) {
      dado.comentario = t('comentarioMelhor', { melhor: sanLocal(analisado.melhor, t) })
    }
    return dado
  })

  const posicoes = montarPosicoes(partida, visao.lances)
  const abertura = partida.abertura
  const pretas = partida.pretas.nome

  return {
    brancas: partida.brancas.nome,
    pretas,
    pretasCurto: pretas.split(' ')[0] ?? pretas,
    eco: abertura?.eco ?? '—',
    abertura: abertura?.nome ?? '—',
    local: partida.local ?? NOME_FONTE[partida.fonte],
    ano: partida.inicio === undefined ? undefined : new Date(partida.inicio).getUTCFullYear(),
    evento: partida.evento ?? '',
    trilha: t(CHAVE_TRILHA[partida.ritmo]),
    resultado: partida.placar,
    avaliacaoInicial: visao.avaliacaoInicial,
    lanceInicial: 0,
    lances,
    motor: {
      nome: visao.motor,
      profundidade: visao.profundidade,
      linhas: posicoes[0]?.linhas ?? [],
      progresso: {
        profundidade: visao.profundidade,
        segundosPorLance: visao.segundosPorLance ?? 0,
      },
    },
    posicoes,
    estatisticas: visao.resumo
      ? {
          brancas: arredondarResumo(visao.resumo.brancas),
          pretas: arredondarResumo(visao.resumo.pretas),
        }
      : { brancas: ESTATISTICAS_VAZIAS, pretas: ESTATISTICAS_VAZIAS },
  }
}
