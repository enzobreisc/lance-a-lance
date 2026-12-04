import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LocaleProvider } from '../src/i18n'
import { Aberturas } from '../src/screens/Aberturas/Aberturas'
import { ABERTURAS } from '../src/screens/Aberturas/fixtures'
import {
  formatarPontos,
  jogos,
  percentual,
  resultadoAbertura,
  totalCor,
} from '../src/screens/Aberturas/calculos'
import { posicao } from '../src/screens/Aberturas/notacao'

describe('Aberturas', () => {
  it('renders the drawn default state in Portuguese', () => {
    const html = renderToStaticMarkup(
      <LocaleProvider>
        <Aberturas />
      </LocaleProvider>,
    )
    expect(html).toContain('<h1 class="')
    expect(html).toContain('Por variante')
    expect(html).toContain('Defesa Siciliana, Najdorf')
    expect(html).toContain('6. Be3')
  })

  it('keeps the drawn totals: 117 black games, 131 white games, 34 games for Najdorf', () => {
    expect(totalCor(ABERTURAS.pretas)).toBe(117)
    expect(totalCor(ABERTURAS.brancas)).toBe(131)
    expect(jogos(resultadoAbertura(ABERTURAS.pretas[0]))).toBe(34)
  })

  it('computes the Najdorf board after 6. Be3 from the opening moves', () => {
    const najdorf = ABERTURAS.pretas[0]
    const { fen, ultimo } = posicao([...najdorf.lances, najdorf.variantes[0].lance])
    expect(fen.split(' ')[0]).toBe('rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N1B3/PPP2PPP/R2QKB1R')
    expect(ultimo).toEqual(['c1', 'e3'])
  })

  it('matches the drawn score percentages for the black openings', () => {
    const percentuais = ABERTURAS.pretas.map((a) => percentual(resultadoAbertura(a)))
    expect(percentuais).toEqual([38, 61, 53, 56, 36, 50, 40])
  })

  it('matches the drawn score percentages for the Najdorf variants', () => {
    const percentuais = ABERTURAS.pretas[0].variantes.map((v) => percentual(v))
    expect(percentuais).toEqual([29, 50, 58, 20])
  })

  it('formats half points with ½', () => {
    expect(formatarPontos(4)).toBe('4')
    expect(formatarPontos(4.5)).toBe('4½')
  })
})
