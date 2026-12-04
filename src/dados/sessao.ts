import { useEffect } from 'react'
import { navigate } from '../app/router'
import type { Fonte, Perfil } from '../core/types'
import type { HeaderUser } from '../ui/Header'
import { useBiblioteca, type EstadoBiblioteca } from './biblioteca'

const NOME_FONTE: Record<Fonte, string> = { lichess: 'Lichess', chesscom: 'Chess.com', pgn: 'PGN' }

/** O usuário do cabeçalho ("tabiya_rio · Lichess") a partir do perfil salvo. */
export function usuarioDoPerfil(perfil: Perfil | undefined): HeaderUser | undefined {
  if (!perfil) return undefined
  return { nome: perfil.usuario, fonte: NOME_FONTE[perfil.fonte] }
}

/** Usuário do cabeçalho, reativo. Sem biblioteca, `undefined`. */
export function useUsuarioCabecalho(): HeaderUser | undefined {
  return usuarioDoPerfil(useBiblioteca().perfil)
}

/** Há biblioteca importada? */
export function temBiblioteca(biblioteca: EstadoBiblioteca): boolean {
  return biblioteca.estado === 'pronta' && biblioteca.perfil !== undefined
}

/**
 * Para Biblioteca e Aberturas: sem biblioteca importada, volta ao Início (o canvas não tem tela de
 * biblioteca vazia). Enquanto carrega, a tela decide o que mostrar; o retorno diz se já há dados.
 */
export function useExigirBiblioteca(): EstadoBiblioteca {
  const biblioteca = useBiblioteca()
  const semDados = biblioteca.estado === 'pronta' && biblioteca.perfil === undefined
  useEffect(() => {
    if (semDados) navigate('/')
  }, [semDados])
  return biblioteca
}
