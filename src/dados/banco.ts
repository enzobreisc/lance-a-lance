import type { AnalisePartida, ItemFila, Partida, Perfil } from '../core/types'
import {
  LOJA_ANALISES,
  LOJA_FILA,
  LOJA_META,
  LOJA_PARTIDAS,
  VERSAO_BANCO,
  migrar,
} from './migracoes'

const NOME_BANCO = 'lance-a-lance'
const CHAVE_PERFIL = 'perfil'

let conexao: Promise<IDBDatabase> | undefined

/** Transforma um IDBRequest em promessa. */
function pedir<T>(requisicao: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    requisicao.onsuccess = () => resolve(requisicao.result)
    requisicao.onerror = () => reject(requisicao.error)
  })
}

/** Abre (ou cria) o banco uma vez e reaproveita a conexão. */
function abrirBanco(): Promise<IDBDatabase> {
  conexao ??= new Promise<IDBDatabase>((resolve, reject) => {
    const pedido = globalThis.indexedDB.open(NOME_BANCO, VERSAO_BANCO)

    pedido.onupgradeneeded = (evento) => {
      const transacao = pedido.transaction
      if (transacao) migrar(pedido.result, transacao, evento.oldVersion)
    }

    pedido.onsuccess = () => {
      const banco = pedido.result
      // Outra aba mudou a versão: solta a conexão e abre de novo na próxima chamada.
      banco.onversionchange = () => {
        banco.close()
        conexao = undefined
      }
      resolve(banco)
    }

    pedido.onerror = () => {
      conexao = undefined
      reject(pedido.error)
    }
  })
  return conexao
}

/** Leitura em uma transação somente-leitura. */
async function ler<T>(loja: string, operar: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const banco = await abrirBanco()
  return pedir(operar(banco.transaction(loja, 'readonly').objectStore(loja)))
}

/** Escrita em uma transação; resolve quando o commit terminou. */
async function escrever(lojas: string[], operar: (tx: IDBTransaction) => void): Promise<void> {
  const banco = await abrirBanco()
  return new Promise((resolve, reject) => {
    const tx = banco.transaction(lojas, 'readwrite')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error ?? new Error('Transação abortada.'))
    operar(tx)
  })
}

/** Mais recente primeiro; partidas sem início vão para o fim. */
function compararRecentes(a: Partida, b: Partida): number {
  if (a.inicio === b.inicio) return 0
  if (a.inicio === undefined) return 1
  if (b.inicio === undefined) return -1
  return b.inicio - a.inicio
}

/** Grava as partidas numa só transação. Mesmo id: substitui (merge por id). */
export async function salvarPartidas(partidas: Partida[]): Promise<void> {
  if (partidas.length === 0) return
  await escrever([LOJA_PARTIDAS], (tx) => {
    const loja = tx.objectStore(LOJA_PARTIDAS)
    for (const partida of partidas) loja.put(partida)
  })
}

/**
 * Todas as partidas, mais recentes primeiro. A ordenação é feita aqui e não pelo índice `inicio`,
 * porque o índice deixaria de fora as partidas sem data (PGN sem [Date]).
 */
export async function listarPartidas(): Promise<Partida[]> {
  const partidas = await ler<Partida[]>(LOJA_PARTIDAS, (loja) => loja.getAll())
  return partidas.sort(compararRecentes)
}

export function lerPartida(id: string): Promise<Partida | undefined> {
  return ler<Partida | undefined>(LOJA_PARTIDAS, (loja) => loja.get(id))
}

export async function salvarAnalise(analise: AnalisePartida): Promise<void> {
  await escrever([LOJA_ANALISES], (tx) => {
    tx.objectStore(LOJA_ANALISES).put(analise)
  })
}

export function lerAnalise(partidaId: string, motor: string): Promise<AnalisePartida | undefined> {
  return ler<AnalisePartida | undefined>(LOJA_ANALISES, (loja) => loja.get([partidaId, motor]))
}

export function listarAnalises(): Promise<AnalisePartida[]> {
  return ler<AnalisePartida[]>(LOJA_ANALISES, (loja) => loja.getAll())
}

export function lerPerfil(): Promise<Perfil | undefined> {
  return ler<Perfil | undefined>(LOJA_META, (loja) => loja.get(CHAVE_PERFIL))
}

export async function salvarPerfil(perfil: Perfil): Promise<void> {
  await escrever([LOJA_META], (tx) => {
    tx.objectStore(LOJA_META).put(perfil, CHAVE_PERFIL)
  })
}

/** Apaga partidas, análises e o perfil num só commit. Usado quando entra outro usuário. */
export async function apagarBiblioteca(): Promise<void> {
  await escrever([LOJA_PARTIDAS, LOJA_ANALISES, LOJA_META], (tx) => {
    tx.objectStore(LOJA_PARTIDAS).clear()
    tx.objectStore(LOJA_ANALISES).clear()
    tx.objectStore(LOJA_META).delete(CHAVE_PERFIL)
  })
  await limparFila()
}

/** Coloca partidas na fila do lote como `pendente`. Quem já está na fila continua como está. */
export async function enfileirar(ids: string[]): Promise<void> {
  if (ids.length === 0) return
  await escrever([LOJA_FILA], (tx) => {
    const loja = tx.objectStore(LOJA_FILA)
    ids.forEach((partidaId, ordem) => {
      const existente = loja.get(partidaId)
      existente.onsuccess = () => {
        if (!existente.result) {
          const novo: ItemFila = { partidaId, estado: 'pendente', tentativas: 0, ordem }
          loja.put(novo)
        }
      }
    })
  })
}

/** A fila inteira, na ordem do lote. */
export async function listarFila(): Promise<ItemFila[]> {
  const itens = await ler<ItemFila[]>(LOJA_FILA, (loja) => loja.getAll())
  return itens.sort((a, b) => a.ordem - b.ordem)
}

export async function salvarItemFila(item: ItemFila): Promise<void> {
  await escrever([LOJA_FILA], (tx) => {
    tx.objectStore(LOJA_FILA).put(item)
  })
}

export async function limparFila(): Promise<void> {
  await escrever([LOJA_FILA], (tx) => {
    tx.objectStore(LOJA_FILA).clear()
  })
}
