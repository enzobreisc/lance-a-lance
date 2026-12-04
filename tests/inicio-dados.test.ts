import { describe, expect, it } from 'vitest'
import type { Perfil, ProgressoImportacao } from '../src/core/types'
import { campoDoPerfil, erroDaImportacao, mesesDoPeriodo } from '../src/screens/Inicio/dados'

const base: ProgressoImportacao = {
  fonte: 'lichess',
  usuario: 'tabiya_rio',
  meses: [],
  total: 0,
  recentes: [],
  concluida: false,
}

describe('erroDaImportacao', () => {
  it('shows nothing while the import runs or when it ended without error', () => {
    expect(erroDaImportacao(undefined)).toBeUndefined()
    expect(erroDaImportacao({ ...base, erro: 'rede' })).toBeUndefined()
    expect(erroDaImportacao({ ...base, concluida: true })).toBeUndefined()
  })

  it('returns the user-not-found error with the typed name and source', () => {
    expect(
      erroDaImportacao({
        ...base,
        concluida: true,
        erro: 'usuario-inexistente',
        usuario: 'naoexiste',
      }),
    ).toEqual({ tipo: 'usuario-inexistente', fonte: 'lichess', usuario: 'naoexiste' })
  })

  it('returns the network, rate limit and unknown errors', () => {
    expect(erroDaImportacao({ ...base, concluida: true, erro: 'limite' })?.tipo).toBe('limite')
    expect(erroDaImportacao({ ...base, concluida: true, erro: 'rede' })?.tipo).toBe('rede')
    expect(erroDaImportacao({ ...base, concluida: true, erro: 'desconhecido' })?.tipo).toBe(
      'desconhecido',
    )
  })
})

describe('campoDoPerfil', () => {
  it('fills the form from the saved profile, and leaves the file field empty for PGN', () => {
    const lichess: Perfil = { fonte: 'lichess', usuario: 'tabiya_rio' }
    const pgn: Perfil = { fonte: 'pgn', usuario: 'Ana' }
    expect(campoDoPerfil(lichess)).toEqual({ fonte: 'lichess', usuario: 'tabiya_rio' })
    expect(campoDoPerfil(pgn)).toEqual({ fonte: 'pgn', usuario: '' })
  })
})

describe('mesesDoPeriodo', () => {
  it('maps the period select to the number of months', () => {
    expect(mesesDoPeriodo('12m')).toBe(12)
    expect(mesesDoPeriodo('24m')).toBe(24)
    expect(mesesDoPeriodo('tudo')).toBe(24)
  })
})
