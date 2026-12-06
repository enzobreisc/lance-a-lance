import type { AnalisePartida, Partida } from '../../core/types'

/** Partidas analisadas necessárias para o Perfil abrir (ver docs/produto.md). */
export const MINIMO_PARA_ENTENDER = 20

export type ProximoPasso =
  { tipo: 'analisar'; partidaId: string } | { tipo: 'rever'; partidaId: string }

/**
 * Primeiro caso que se aplica (ver docs/produto.md, "Cartão de próximo passo"). `partidas` vem da
 * mais recente para a mais antiga. Sem partidas, não há cartão: a Início mostra a importação.
 */
export function proximoPasso(
  partidas: readonly Partida[],
  analises: ReadonlyMap<string, AnalisePartida>,
): ProximoPasso | undefined {
  const semAnalise = partidas.find((partida) => !analises.has(partida.id))
  if (semAnalise) return { tipo: 'analisar', partidaId: semAnalise.id }
  const recente = partidas[0]
  return recente ? { tipo: 'rever', partidaId: recente.id } : undefined
}

export type EstadoEtapa = 'feito' | 'agora' | 'pendente' | 'travado'

export interface Etapa {
  chave: 'importar' | 'analisar' | 'entender' | 'treinar'
  estado: EstadoEtapa
}

/** Trilha da Início: importar, analisar, entender, treinar. */
export function trilha(total: number, analisadas: number, treinarLigado: boolean): Etapa[] {
  const analisou = total > 0 && analisadas >= total
  const entenderLiberado = analisadas >= MINIMO_PARA_ENTENDER
  return [
    { chave: 'importar', estado: 'feito' },
    { chave: 'analisar', estado: analisou ? 'feito' : 'agora' },
    {
      chave: 'entender',
      estado: !entenderLiberado ? 'travado' : analisou ? 'agora' : 'pendente',
    },
    { chave: 'treinar', estado: treinarLigado ? 'pendente' : 'travado' },
  ]
}
