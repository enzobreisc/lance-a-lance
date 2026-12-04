import { useMemo, useSyncExternalStore } from 'react'

export type Route =
  | { name: 'inicio' }
  | { name: 'importando' }
  | { name: 'biblioteca' }
  | { name: 'aberturas' }
  | { name: 'partida'; id: string }
  | { name: 'rotaDesconhecida' }

const NOT_FOUND: Route = { name: 'rotaDesconhecida' }

function decodeSegment(segment: string): string | null {
  try {
    return decodeURIComponent(segment)
  } catch {
    return null
  }
}

/**
 * Converte o hash da URL em rota. Aceita `#/`, `#/biblioteca` e `#/partida/:id`,
 * com ou sem a barra final. Qualquer outra coisa é `rotaDesconhecida`.
 */
export function parseRoute(hash: string): Route {
  const segments = hash.replace(/^#/, '').split('/').filter(Boolean)
  const [head, ...rest] = segments

  if (head === undefined) return { name: 'inicio' }

  if (rest.length === 0) {
    switch (head) {
      case 'importando':
        return { name: 'importando' }
      case 'biblioteca':
        return { name: 'biblioteca' }
      case 'aberturas':
        return { name: 'aberturas' }
      default:
        return NOT_FOUND
    }
  }

  if (head === 'partida' && rest.length === 1) {
    const [raw] = rest
    const id = raw === undefined ? null : decodeSegment(raw)
    if (id) return { name: 'partida', id }
  }

  return NOT_FOUND
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

function getHash(): string {
  return window.location.hash
}

function getServerHash(): string {
  return ''
}

/** Rota atual, reativa ao hash da URL. */
export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, getHash, getServerHash)
  return useMemo(() => parseRoute(hash), [hash])
}

/** Navega trocando o hash. Aceita `/biblioteca` ou `#/biblioteca`. */
export function navigate(path: string): void {
  if (path.startsWith('#')) {
    window.location.hash = path
    return
  }
  window.location.hash = path.startsWith('/') ? `#${path}` : `#/${path}`
}
