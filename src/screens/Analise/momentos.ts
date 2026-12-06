import { percentualBrancas, type PartidaMontada } from './game'
import type { Classe } from './fixtures'

/** Quantos momentos a Leitura mostra, no máximo. */
export const MAX_MOMENTOS = 4

/** Lances até aqui são abertura: só entram na Leitura se a partida não tiver mais nada. */
const PLIES_DE_ABERTURA = 6
const PARTIDA_CURTA = 14
/** Variação mínima, em pontos de vitória, para um lance sem classe contar como momento. */
const VARIACAO_MINIMA = 8

const BONUS_CLASSE: Record<Classe, number> = { grave: 10, erro: 8, imp: 4, forte: 6 }

/** Variação da chance de vitória das brancas causada pelo lance `ply`, em valor absoluto. */
export function variacaoDoLance(partida: PartidaMontada, ply: number): number {
  const antes = partida.avaliacoes[ply - 1]
  const depois = partida.avaliacoes[ply]
  if (antes === undefined || depois === undefined) return 0
  return Math.abs(percentualBrancas(depois) - percentualBrancas(antes))
}

/**
 * Meios-lances que a Leitura conta, em ordem cronológica. Vêm só da análise guardada: a variação da
 * chance de vitória mais um bônus pela classe do lance. Lances de abertura ficam de fora em partidas
 * com mais lances que isso. Sem nada que passe do mínimo, fica o melhor candidato; sem análise, vazio.
 */
export function escolherMomentos(
  partida: PartidaMontada,
  analisadas: number,
  max: number = MAX_MOMENTOS,
): number[] {
  const ate = Math.min(analisadas, partida.total)
  const candidatos: { ply: number; nota: number; relevante: boolean }[] = []
  for (let ply = 1; ply <= ate; ply++) {
    if (partida.total > PARTIDA_CURTA && ply <= PLIES_DE_ABERTURA) continue
    const variacao = variacaoDoLance(partida, ply)
    const classe = partida.classes[ply]
    const nota = variacao + (classe ? BONUS_CLASSE[classe] : 0)
    candidatos.push({ ply, nota, relevante: classe !== undefined || variacao >= VARIACAO_MINIMA })
  }
  const ordenados = candidatos.sort((a, b) => b.nota - a.nota || a.ply - b.ply)
  const escolhidos = ordenados.filter((c) => c.relevante).slice(0, max)
  const final = escolhidos.length > 0 ? escolhidos : ordenados.slice(0, 1).filter((c) => c.nota > 0)
  return final.map((c) => c.ply).sort((a, b) => a - b)
}
