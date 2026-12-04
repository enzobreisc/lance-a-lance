import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LocaleProvider } from '../src/i18n'
import { AberturasView } from '../src/screens/Aberturas/AberturasView'
import { ABERTURAS, type Abertura } from '../src/screens/Aberturas/fixtures'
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
        <AberturasView dados={ABERTURAS} />
      </LocaleProvider>,
    )
    expect(html).toContain('<h1 class="')
    expect(html).toContain('Por variante')
    expect(html).toContain('Defesa Siciliana, Najdorf')
    expect(html).toContain('6. Be3')
  })

  it('renders without crashing when a color has no openings', () => {
    const html = renderToStaticMarkup(
      <LocaleProvider>
        <AberturasView dados={{ brancas: [], pretas: ABERTURAS.pretas }} />
      </LocaleProvider>,
    )
    expect(html).toContain('Defesa Siciliana, Najdorf')

    const vazio = renderToStaticMarkup(
      <LocaleProvider>
        <AberturasView dados={{ brancas: [], pretas: [] }} />
      </LocaleProvider>,
    )
    expect(vazio).toContain('Aberturas')
    expect(vazio).not.toContain('Por variante')
  })

  it('keeps the drawn totals: 117 black games, 131 white games, 34 games for Najdorf', () => {
    expect(totalCor(ABERTURAS.pretas)).toBe(117)
    expect(totalCor(ABERTURAS.brancas)).toBe(131)
    expect(jogos(resultadoAbertura(ABERTURAS.pretas[0]))).toBe(34)
  })

  it('computes the Najdorf board after 6. Be3 from the opening moves', () => {
    const najdorf = ABERTURAS.pretas[0]
    const { lance } = najdorf.variantes[0]
    const { fen, ultimo } = posicao([...najdorf.lances, ...(lance ? [lance] : [])])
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

  it('keeps the drawn summary sentence when the mockup choice is given', () => {
    const html = renderToStaticMarkup(
      <LocaleProvider>
        <AberturasView
          dados={ABERTURAS}
          resumo={{
            pretas: {
              maisJogada: 'Defesa Siciliana, Najdorf',
              piorAbertura: 'Defesa Siciliana, Najdorf',
            },
          }}
        />
      </LocaleProvider>,
    )
    expect(html).toContain(
      'De pretas, a Najdorf é a sua abertura mais jogada e a que menos rende: ',
    )
    expect(html).toContain('dos pontos em 34 partidas. Contra o Ataque Inglês')
  })

  it('names the worst-scoring opening only when it differs from the most played', () => {
    const html = renderToStaticMarkup(
      <LocaleProvider>
        <AberturasView dados={ABERTURAS} />
      </LocaleProvider>,
    )
    expect(html).toContain('A que menos rende: Índia do Rei, com 36% dos pontos em 14 partidas')
  })

  it('uses singular forms for one game and one point', () => {
    const umaPartida = (nome: string, resultado: 'v' | 'd'): Abertura => ({
      curta: nome,
      nome,
      eco: 'B00',
      genero: 'f' as const,
      lances: [],
      variantes: [
        {
          nome: 'Linha',
          lance: 'e4',
          vitorias: resultado === 'v' ? 1 : 0,
          empates: 0,
          derrotas: resultado === 'd' ? 1 : 0,
        },
      ],
    })
    const html = renderToStaticMarkup(
      <LocaleProvider>
        <AberturasView
          dados={{
            brancas: [],
            pretas: [umaPartida('Barnes Opening', 'v'), umaPartida('Sicilian Defense', 'd')],
          }}
        />
      </LocaleProvider>,
    )
    expect(html).toContain('Ver a partida')
    expect(html).toContain('em 1 partida')
    expect(html).toContain('ponto em 1 partida')
    expect(html).toContain('1 vitória, 0 empates e 0 derrotas em 1 partida')
    expect(html).not.toContain('menos rende')
    expect(html).not.toContain('1 partidas')
  })

  it('uses the combined sentence when the most played opening also scores least', () => {
    const abertura = (nome: string, vitorias: number, derrotas: number): Abertura => ({
      curta: nome,
      nome,
      eco: 'B00',
      lances: [],
      variantes: [{ nome: 'Linha', vitorias, empates: 0, derrotas }],
    })
    const html = renderToStaticMarkup(
      <LocaleProvider>
        <AberturasView
          dados={{ brancas: [], pretas: [abertura('Pior', 1, 2), abertura('Outra', 2, 0)] }}
        />
      </LocaleProvider>,
    )
    expect(html).toContain('mais jogada e a que menos rende')
  })
})
