import { useSyncExternalStore } from 'react'
import { analisarPartida, MOTOR_NOME, type Avaliador } from '../core/engine/analisar'
import type { ItemFila } from '../core/types'
import {
  enfileirar,
  lerAnalise,
  lerPartida,
  limparFila,
  listarFila,
  salvarAnalise,
  salvarItemFila,
} from './banco'
import { recarregarBiblioteca } from './biblioteca'
import { Motor } from './motor'

/** Profundidade da análise em lote: menor que a da análise aberta (14), para caber no tempo. */
export const PROFUNDIDADE_LOTE = 10
/** Tentativas por partida antes de marcá-la com erro. */
const MAX_TENTATIVAS = 2
/** Segundos por partida, por worker, enquanto não há medida. Calibrado para profundidade 10. */
const SEGUNDOS_INICIAIS = 10
const CHAVE_MEDIA = 'lal-seg-partida'

export type FaseLote = 'ociosa' | 'rodando' | 'pausada'

export interface EstadoLote {
  fase: FaseLote
  /** Partidas do lote atual. */
  total: number
  feitas: number
  erros: number
  /** Partida em análise agora (para a lista). */
  analisando: string[]
  /** Partidas esperando, pelo id. */
  naFila: string[]
  /** Segundos que faltam, estimados. */
  faltamSegundos: number
}

const OCIOSO: EstadoLote = {
  fase: 'ociosa',
  total: 0,
  feitas: 0,
  erros: 0,
  analisando: [],
  naFila: [],
  faltamSegundos: 0,
}

/** Workers do lote: um a menos que os núcleos (o resto fica para a interface), de 1 a 4. */
export function tamanhoDoPool(nucleos: number): number {
  return Math.max(1, Math.min(4, Math.floor(nucleos) - 1))
}

function lerMedia(): number {
  try {
    const valor = Number(globalThis.localStorage?.getItem(CHAVE_MEDIA))
    return valor > 0 ? valor : SEGUNDOS_INICIAIS
  } catch {
    return SEGUNDOS_INICIAIS
  }
}

function gravarMedia(segundos: number): void {
  try {
    globalThis.localStorage?.setItem(CHAVE_MEDIA, String(segundos))
  } catch {
    // Sem armazenamento, a estimativa volta ao valor inicial.
  }
}

/** Segundos estimados para `n` partidas com `workers` workers. */
export function estimarSegundos(n: number, workers: number, porPartida = lerMedia()): number {
  return Math.ceil((n * porPartida) / Math.max(1, workers))
}

export interface DependenciasLote {
  criarMotor: () => Avaliador & { encerrar(): void }
  workers: number
  profundidade?: number
}

/** Controlador do lote. Sem React; `useLote` assina o estado. */
export function criarLote(deps: DependenciasLote) {
  const profundidade = deps.profundidade ?? PROFUNDIDADE_LOTE
  let estado: EstadoLote = OCIOSO
  const ouvintes = new Set<() => void>()
  let itens: ItemFila[] = []
  let motores: (Avaliador & { encerrar(): void })[] = []
  let controle: AbortController | undefined
  let geracao = 0
  let medida = { n: 0, media: lerMedia() }

  function publicar(parcial: Partial<EstadoLote>): void {
    estado = { ...estado, ...parcial }
    for (const ouvinte of ouvintes) ouvinte()
  }

  function recalcular(fase: FaseLote = estado.fase): void {
    const pendentes = itens.filter((i) => i.estado === 'pendente')
    const emCurso = itens.filter((i) => i.estado === 'analisando')
    publicar({
      fase,
      total: itens.length,
      feitas: itens.filter((i) => i.estado === 'feita').length,
      erros: itens.filter((i) => i.estado === 'erro').length,
      analisando: emCurso.map((i) => i.partidaId),
      naFila: pendentes.map((i) => i.partidaId),
      faltamSegundos: estimarSegundos(
        pendentes.length + emCurso.length,
        deps.workers,
        medida.media,
      ),
    })
  }

  async function mudar(item: ItemFila, novo: Partial<ItemFila>): Promise<void> {
    Object.assign(item, novo)
    await salvarItemFila(item)
    recalcular()
  }

  async function trabalhar(motor: Avaliador, minha: number, sinal: AbortSignal): Promise<void> {
    while (geracao === minha && !sinal.aborted) {
      const item = itens.find((i) => i.estado === 'pendente')
      if (!item) return
      await mudar(item, { estado: 'analisando' })
      const inicio = Date.now()
      try {
        const partida = await lerPartida(item.partidaId)
        const ja = partida ? await lerAnalise(item.partidaId, MOTOR_NOME) : undefined
        if (partida && !ja) {
          const analise = await analisarPartida(partida, motor, { profundidade, signal: sinal })
          await salvarAnalise(analise)
          const segundos = (Date.now() - inicio) / 1000
          medida = {
            n: medida.n + 1,
            media: (medida.media * medida.n + segundos * deps.workers) / (medida.n + 1),
          }
          gravarMedia(medida.media)
        }
        // Cancelar esvazia `itens`: nada a gravar numa fila que não existe mais.
        if (itens.includes(item)) await mudar(item, { estado: 'feita' })
        void recarregarBiblioteca()
      } catch (erro: unknown) {
        if (sinal.aborted || geracao !== minha) {
          // Pausa ou cancelamento: a partida volta para a fila (se a fila ainda existe).
          if (itens.includes(item)) await mudar(item, { estado: 'pendente' })
          return
        }
        const tentativas = item.tentativas + 1
        await mudar(item, {
          tentativas,
          estado: tentativas >= MAX_TENTATIVAS ? 'erro' : 'pendente',
          erro: erro instanceof Error ? erro.message : String(erro),
        })
      }
    }
  }

  async function rodar(): Promise<void> {
    const minha = ++geracao
    controle = new AbortController()
    const sinal = controle.signal
    recalcular('rodando')
    motores = Array.from({ length: deps.workers }, () => deps.criarMotor())
    await Promise.all(motores.map((motor) => trabalhar(motor, minha, sinal)))
    if (geracao !== minha) return
    for (const motor of motores) motor.encerrar()
    motores = []
    if (sinal.aborted) return
    // Terminou: o que sobra é erro. A fila é limpa e o resumo some da tela.
    const erros = itens.filter((i) => i.estado === 'erro').length
    itens = []
    await limparFila()
    estado = { ...OCIOSO, erros }
    for (const ouvinte of ouvintes) ouvinte()
    void recarregarBiblioteca()
  }

  function parar(): void {
    geracao++
    controle?.abort()
    for (const motor of motores) motor.encerrar()
    motores = []
  }

  return {
    estado: () => estado,
    assinar(ouvinte: () => void): () => void {
      ouvintes.add(ouvinte)
      return () => ouvintes.delete(ouvinte)
    },
    /** Enfileira as partidas (mais recentes primeiro, como vierem) e começa. */
    async iniciar(ids: string[]): Promise<void> {
      if (estado.fase === 'rodando') return
      await enfileirar(ids)
      itens = await listarFila()
      await rodar()
    },
    /** Ao abrir o app: o que estava `analisando` volta a `pendente` e o lote segue. */
    async retomar(): Promise<void> {
      if (estado.fase !== 'ociosa') return
      itens = await listarFila()
      if (itens.length === 0) return
      for (const item of itens) {
        if (item.estado === 'analisando') {
          item.estado = 'pendente'
          await salvarItemFila(item)
        }
      }
      if (!itens.some((i) => i.estado === 'pendente')) {
        itens = []
        await limparFila()
        return
      }
      await rodar()
    },
    pausar(): void {
      if (estado.fase !== 'rodando') return
      parar()
      recalcular('pausada')
    },
    async continuar(): Promise<void> {
      if (estado.fase !== 'pausada') return
      await rodar()
    },
    /** Para os workers e mantém o que já terminou. */
    async cancelar(): Promise<void> {
      parar()
      itens = []
      await limparFila()
      estado = OCIOSO
      for (const ouvinte of ouvintes) ouvinte()
    },
  }
}

let unico: ReturnType<typeof criarLote> | undefined

/** O lote do app: um pool de Stockfish no navegador. */
export function lote(): ReturnType<typeof criarLote> {
  unico ??= criarLote({
    criarMotor: () => Motor.criar(),
    workers: tamanhoDoPool(globalThis.navigator?.hardwareConcurrency ?? 2),
  })
  return unico
}

export function useLote(): EstadoLote {
  const l = lote()
  return useSyncExternalStore(l.assinar, l.estado, () => OCIOSO)
}

export function workersDoLote(): number {
  return tamanhoDoPool(globalThis.navigator?.hardwareConcurrency ?? 2)
}
