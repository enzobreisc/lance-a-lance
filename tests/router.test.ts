import { describe, expect, it } from 'vitest'
import { parseRoute } from '../src/app/router'

describe('parseRoute', () => {
  it('maps the start hash and an empty hash to inicio', () => {
    expect(parseRoute('#/')).toEqual({ name: 'inicio' })
    expect(parseRoute('')).toEqual({ name: 'inicio' })
    expect(parseRoute('#')).toEqual({ name: 'inicio' })
  })

  it('maps the screen routes', () => {
    expect(parseRoute('#/importar')).toEqual({ name: 'importar' })
    expect(parseRoute('#/importando')).toEqual({ name: 'importando' })
    expect(parseRoute('#/biblioteca')).toEqual({ name: 'biblioteca' })
    expect(parseRoute('#/perfil')).toEqual({ name: 'perfil' })
  })

  it('keeps the old #/aberturas link working as the Perfil', () => {
    expect(parseRoute('#/aberturas')).toEqual({ name: 'perfil' })
  })

  it('tolerates a trailing slash', () => {
    expect(parseRoute('#/biblioteca/')).toEqual({ name: 'biblioteca' })
  })

  it('reads the game id from #/partida/:id', () => {
    expect(parseRoute('#/partida/abc123')).toEqual({ name: 'partida', id: 'abc123' })
    expect(parseRoute('#/partida/jogo%201')).toEqual({ name: 'partida', id: 'jogo 1' })
  })

  it('returns rotaDesconhecida for unknown, incomplete or malformed routes', () => {
    expect(parseRoute('#/nada')).toEqual({ name: 'rotaDesconhecida' })
    expect(parseRoute('#/partida')).toEqual({ name: 'rotaDesconhecida' })
    expect(parseRoute('#/partida/')).toEqual({ name: 'rotaDesconhecida' })
    expect(parseRoute('#/partida/a/b')).toEqual({ name: 'rotaDesconhecida' })
    expect(parseRoute('#/biblioteca/x')).toEqual({ name: 'rotaDesconhecida' })
    expect(parseRoute('#/partida/%E0%A4%A')).toEqual({ name: 'rotaDesconhecida' })
  })
})
