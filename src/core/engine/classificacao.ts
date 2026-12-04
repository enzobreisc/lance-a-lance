import type { Cor, LanceAnalisado, LinhaMotor, ResumoLado, Classe } from '../types'

/**
 * Fórmulas do Lichess (ver design/FASE3.md, "Decisões já tomadas"). Os valores são copiados das
 * fontes: scalachess `eval.scala`, lila `Advice.scala` e `AccuracyPercent.scala`.
 */

/** Limite de centipeões usado em todas as fórmulas. Mate conta como ±1000. */
const LIMITE_CP = 1000
const CONSTANTE_CHANCES = 0.00368208
const CONSTANTE_PRECISAO_A = 103.1668100711649
const CONSTANTE_PRECISAO_B = 0.04354415386753951
const DESLOCAMENTO_PRECISAO = 3.166924740191411
/** Tolerância para comparar limiares com ponto flutuante (0.1 + 0.2 etc.). */
const TOLERANCIA = 1e-9

function limitar(cp: number): number {
  return Math.max(-LIMITE_CP, Math.min(LIMITE_CP, cp))
}

/**
 * Chance de vitória em [-1, 1] para a pontuação em centipeões do ponto de vista de quem joga.
 * cp é limitado a ±1000.
 */
export function winningChances(cp: number): number {
  return 2 / (1 + Math.exp(-CONSTANTE_CHANCES * limitar(cp))) - 1
}

/** Porcentagem de vitória (0 a 100): `50 + 50 × winningChances(cp)`. */
export function winPercent(cp: number): number {
  return 50 + 50 * winningChances(cp)
}

/**
 * Pontuação de uma linha UCI, do ponto de vista de quem joga (side to move). Mate positivo vale
 * +1000 e mate negativo ou zero vale −1000: `mate 0` é posição já mateada, então quem joga perdeu.
 */
export function cpDeLinha(linha: { cp?: number; mate?: number }): number {
  if (linha.mate !== undefined) return linha.mate > 0 ? LIMITE_CP : -LIMITE_CP
  if (linha.cp !== undefined) return limitar(linha.cp)
  return 0
}

/**
 * Pontuação de uma linha do motor (`LinhaMotor`, ponto de vista das brancas) em centipeões,
 * limitada a ±1000. `mate` positivo vale +1000, negativo −1000; `mate 0` usa o sinal de `avaliacao`
 * (é a posição final já mateada, onde a avaliação carrega o vencedor).
 */
export function cpBrancas(linha: Pick<LinhaMotor, 'avaliacao' | 'mate'>): number {
  if (linha.mate !== undefined && linha.mate !== 0) return linha.mate > 0 ? LIMITE_CP : -LIMITE_CP
  if (linha.mate === 0) return linha.avaliacao < 0 ? -LIMITE_CP : LIMITE_CP
  return limitar(Math.round(linha.avaliacao * 100))
}

/** Limiares de queda de chance de vitória (mover). Retorna undefined quando não há classe. */
export function classificarPerda(queda: number): Classe | undefined {
  if (queda >= 0.3 - TOLERANCIA) return 'grave'
  if (queda >= 0.2 - TOLERANCIA) return 'erro'
  if (queda >= 0.1 - TOLERANCIA) return 'imp'
  return undefined
}

export interface EntradaClassificacao {
  /** Linhas do motor ANTES do lance, do ponto de vista das brancas; a melhor primeiro. */
  antes: LinhaMotor[]
  /** Pontuação em centipeões DEPOIS do lance, do ponto de vista das brancas. */
  depois: number
  /** O lance jogado é a primeira linha do motor (multipv 1). */
  jogadoEhMelhor: boolean
  /** Quem jogou o lance. */
  cor: Cor
  /** Número de lances legais na posição antes do lance. */
  lancesLegais: number
}

/**
 * Classifica um lance. `forte` tem regra estreita: o lance é o melhor, há mais de um lance legal,
 * a posição ainda não estava decidida (winPercent do mover entre 3 e 97) e a segunda melhor linha
 * perde pelo menos 0.2 de chance para quem joga; além disso, a avaliação depois do lance não pode cair
 * (a busca da posição seguinte às vezes acha um mate que a anterior não viu). Caso contrário, a queda de chance de vitória
 * define imprecisão (0.1), erro (0.2) ou erro grave (0.3).
 */
export function classificar(entrada: EntradaClassificacao): Classe | undefined {
  const melhor = entrada.antes[0]
  if (!melhor) return undefined

  const sinal = entrada.cor === 'brancas' ? 1 : -1
  const chancesAntes = sinal * winningChances(cpBrancas(melhor))
  const chancesDepois = sinal * winningChances(entrada.depois)
  const winPercentAntes = 50 + 50 * chancesAntes

  const segunda = entrada.antes[1]
  if (
    entrada.jogadoEhMelhor &&
    entrada.lancesLegais > 1 &&
    segunda !== undefined &&
    winPercentAntes > 3 &&
    winPercentAntes < 97
  ) {
    const perdaSegunda = chancesAntes - sinal * winningChances(cpBrancas(segunda))
    const manteve = chancesAntes - chancesDepois < 0.1 - TOLERANCIA
    if (perdaSegunda >= 0.2 - TOLERANCIA && manteve) return 'forte'
  }

  return classificarPerda(chancesAntes - chancesDepois)
}

/**
 * Precisão de um lance (lila `AccuracyPercent`), com as porcentagens de vitória de quem jogou.
 * Sem piora (depois ≥ antes) vale 100.
 */
export function precisaoLance(antes: number, depois: number): number {
  if (depois >= antes) return 100
  const queda = antes - depois
  const bruto =
    CONSTANTE_PRECISAO_A * Math.exp(-CONSTANTE_PRECISAO_B * queda) - DESLOCAMENTO_PRECISAO + 1
  return Math.max(0, Math.min(100, bruto))
}

function desvioPadrao(valores: number[]): number {
  const media = valores.reduce((soma, v) => soma + v, 0) / valores.length
  const variancia = valores.reduce((soma, v) => soma + (v - media) ** 2, 0) / valores.length
  return Math.sqrt(variancia)
}

/**
 * Precisão de uma cor na partida (lila `gameAccuracy`). `winPercents` são as porcentagens de vitória
 * das brancas, da posição inicial até a final (uma a mais que o número de lances).
 *
 * Janela `clamp(floor((n−1)/10), 2, 8)`. Como lila (`List.fill(j−2)(wp.take(j)) ::: wp.sliding(j)`),
 * as primeiras `j−2` janelas são cópias de `wp.slice(0, j)` e depois vêm as janelas deslizantes. Cada
 * janela pesa pelo seu desvio padrão, limitado a [0.5, 12]. O resultado é a média de
 * (média ponderada + média harmônica) / 2 sobre os lances da cor. A média harmônica usa
 * `n / Σ 1/max(1, precisão)`, como scalalib. Cor sem lances: 0.
 */
export function precisaoPartida(winPercents: number[], cor: Cor): number {
  const n = winPercents.length
  const primeiro = winPercents[0]
  if (n < 2 || primeiro === undefined) return 0

  const janela = Math.max(2, Math.min(8, Math.floor((n - 1) / 10)))

  let somaPeso = 0
  let somaPonderada = 0
  let somaInversos = 0
  let quantidade = 0

  // Há n−1 janelas, uma por lance: a janela i termina no par (i, i+1) do lance i.
  for (let i = 0; i < n - 1; i++) {
    const quem: Cor = i % 2 === 0 ? 'brancas' : 'pretas'
    if (quem !== cor) continue

    // Como lila: as janelas 0..janela−3 são wp.take(janela); depois, as janelas deslizantes.
    const janelaAtual =
      i < janela - 2 ? winPercents.slice(0, janela) : winPercents.slice(i - janela + 2, i + 2)
    const peso = Math.max(0.5, Math.min(12, desvioPadrao(janelaAtual)))

    const antesLance = quem === 'brancas' ? winPercents[i] : 100 - (winPercents[i] ?? 0)
    const depoisLance = quem === 'brancas' ? winPercents[i + 1] : 100 - (winPercents[i + 1] ?? 0)
    const precisao = precisaoLance(antesLance ?? 0, depoisLance ?? 0)

    somaPeso += peso
    somaPonderada += peso * precisao
    somaInversos += 1 / Math.max(1, precisao)
    quantidade++
  }

  if (quantidade === 0) return 0
  const media = somaPonderada / somaPeso
  const harmonica = quantidade / somaInversos
  return (media + harmonica) / 2
}

/** Monta o resumo de uma cor a partir dos lances analisados. */
export function resumirLado(lances: LanceAnalisado[], cor: Cor, winPercents: number[]): ResumoLado {
  const sinal = cor === 'brancas' ? 1 : -1
  let fortes = 0
  let imprecisoes = 0
  let erros = 0
  let errosGraves = 0
  let somaPerda = 0
  let quantidadePerda = 0

  for (const lance of lances) {
    const quem: Cor = lance.ply % 2 === 0 ? 'brancas' : 'pretas'
    if (quem !== cor) continue

    switch (lance.classe) {
      case 'forte':
        fortes++
        break
      case 'imp':
        imprecisoes++
        break
      case 'erro':
        erros++
        break
      case 'grave':
        errosGraves++
        break
      default:
        break
    }

    const antes = lance.linhas[0]
    if (!antes) continue
    const perda = sinal * cpBrancas(antes) - sinal * cpBrancas(lance)
    somaPerda += Math.max(0, perda)
    quantidadePerda++
  }

  return {
    precisao: precisaoPartida(winPercents, cor),
    perdaMedia: quantidadePerda > 0 ? somaPerda / quantidadePerda : 0,
    fortes,
    imprecisoes,
    erros,
    errosGraves,
  }
}
