import { describe, expect, it } from 'vitest'
import {
  classificarRitmo,
  interpretarControle,
  textoDiaria,
  textoTempo,
} from '../src/core/sources/ritmo'

describe('classificarRitmo', () => {
  it.each([
    [60, 0, 'bullet'],
    [179, 0, 'bullet'],
    [180, 0, 'blitz'],
    [60, 1, 'bullet'],
    [180, 2, 'blitz'],
    [300, 3, 'blitz'],
    [479, 0, 'blitz'],
    [480, 0, 'rapida'],
    [600, 0, 'rapida'],
    [900, 10, 'rapida'],
    [1499, 0, 'rapida'],
    [1500, 0, 'classica'],
    [1800, 0, 'classica'],
  ])('%i+%i → %s', (base, incremento, esperado) => {
    expect(classificarRitmo(base, incremento)).toBe(esperado)
  })
})

describe('textoTempo', () => {
  it.each([
    [180, 2, '3+2'],
    [900, 10, '15+10'],
    [30, 0, '½+0'],
    [15, 0, '0.25+0'],
    [600, 0, '10+0'],
    [3600, 30, '60+30'],
  ])('%i+%i → %s', (base, incremento, esperado) => {
    expect(textoTempo(base, incremento)).toBe(esperado)
  })
})

describe('textoDiaria', () => {
  it('usa dias por lance', () => {
    expect(textoDiaria(1)).toBe('1d')
    expect(textoDiaria(3)).toBe('3d')
  })
})

describe('interpretarControle', () => {
  it('lê controles de PGN e da API do Chess.com', () => {
    expect(interpretarControle('300+2')).toEqual({ tempo: '5+2', ritmo: 'blitz' })
    expect(interpretarControle('600')).toEqual({ tempo: '10+0', ritmo: 'rapida' })
    expect(interpretarControle('1/86400')).toEqual({ tempo: '1d', ritmo: 'diaria' })
    expect(interpretarControle('1/259200')).toEqual({ tempo: '3d', ritmo: 'diaria' })
  })

  it('usa o primeiro período de controles por lances', () => {
    expect(interpretarControle('40/7200:1800')).toEqual({ tempo: '120+0', ritmo: 'classica' })
  })

  it('sem controle legível: tempo "?" e ritmo clássica', () => {
    expect(interpretarControle(undefined)).toEqual({ tempo: '?', ritmo: 'classica' })
    expect(interpretarControle('-')).toEqual({ tempo: '?', ritmo: 'classica' })
    expect(interpretarControle('')).toEqual({ tempo: '?', ritmo: 'classica' })
    expect(interpretarControle('abc')).toEqual({ tempo: '?', ritmo: 'classica' })
  })
})
