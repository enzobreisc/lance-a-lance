// O núcleo não usa React, exceto este hook, que é a ponte entre o banco e as telas.
import { useSyncExternalStore } from 'react'
import type { AnalisePartida, Partida, Perfil } from '../core/types'
import { listarAnalises, listarPartidas, lerPerfil } from './banco'

export interface EstadoBiblioteca {
  estado: 'carregando' | 'pronta'
  perfil?: Perfil
  partidas: Partida[]
  /** Análise mais recente de cada partida, pelo id da partida. */
  analises: Map<string, AnalisePartida>
}

const ESTADO_INICIAL: EstadoBiblioteca = { estado: 'carregando', partidas: [], analises: new Map() }

let estado: EstadoBiblioteca = ESTADO_INICIAL
let geracao = 0
let carregouAoAssinar = false
const ouvintes = new Set<() => void>()

function publicar(novo: EstadoBiblioteca): void {
  estado = novo
  for (const ouvinte of ouvintes) ouvinte()
}

function disponivel(): boolean {
  return typeof globalThis.indexedDB !== 'undefined'
}

function porPartida(analises: AnalisePartida[]): Map<string, AnalisePartida> {
  const mapa = new Map<string, AnalisePartida>()
  for (const analise of analises) {
    const atual = mapa.get(analise.partidaId)
    if (!atual || analise.concluidaEm > atual.concluidaEm) mapa.set(analise.partidaId, analise)
  }
  return mapa
}

/** Lê perfil, partidas e análises do banco e avisa as telas. Sem IndexedDB, não faz nada. */
export function recarregarBiblioteca(): Promise<void> {
  if (!disponivel()) return Promise.resolve()
  const minha = ++geracao
  return Promise.all([lerPerfil(), listarPartidas(), listarAnalises()]).then(
    ([perfil, partidas, analises]) => {
      if (minha !== geracao) return
      publicar({ estado: 'pronta', perfil, partidas, analises: porPartida(analises) })
    },
    (erro: unknown) => {
      // Sem biblioteca legível, as telas mostram vazio em vez de ficar carregando para sempre.
      console.error('Falha ao ler a biblioteca.', erro)
      if (minha !== geracao) return
      publicar({ estado: 'pronta', partidas: [], analises: new Map() })
    },
  )
}

/** Estado atual sem hook (para testes e código fora de React). */
export function lerEstadoBiblioteca(): EstadoBiblioteca {
  return estado
}

function assinar(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte)
  if (!carregouAoAssinar) {
    carregouAoAssinar = true
    void recarregarBiblioteca()
  }
  return () => {
    ouvintes.delete(ouvinte)
  }
}

/** Biblioteca do banco, reativa. Carrega uma vez, na primeira assinatura. */
export function useBiblioteca(): EstadoBiblioteca {
  return useSyncExternalStore(assinar, lerEstadoBiblioteca, () => ESTADO_INICIAL)
}
