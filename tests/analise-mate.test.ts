import { describe, expect, it } from 'vitest'
import { interpolate } from '../src/i18n'
import analise from '../src/i18n/analise'
import { formatarAvaliacao, formatarAvaliacaoAria } from '../src/screens/Analise/game'
import { textoFalta, type Traduzir } from '../src/screens/Analise/dados'

const tPt: Traduzir = (chave, vars) => interpolate(analise.pt[chave], vars)
const tEn: Traduzir = (chave, vars) => interpolate(analise.en[chave], vars)

describe('formatarAvaliacao com mate', () => {
  it('mostra M3 para as brancas darem mate e −M3 para as pretas', () => {
    expect(formatarAvaliacao(10, 3)).toBe('M3')
    expect(formatarAvaliacao(-10, -3)).toBe('−M3')
  })

  it('mate 0 (posição já mateada) segue o sinal da avaliação', () => {
    expect(formatarAvaliacao(10, 0)).toBe('M0')
    expect(formatarAvaliacao(-10, 0)).toBe('−M0')
  })

  it('sem mate, mantém o formato de peões', () => {
    expect(formatarAvaliacao(10)).toBe('+10.0')
    expect(formatarAvaliacao(3.9)).toBe('+3.9')
    expect(formatarAvaliacao(null, 3)).toBe('—')
  })

  it('no texto para leitura de tela, usa o mate no lugar do valor', () => {
    expect(formatarAvaliacaoAria(10, 'pt', 3)).toBe('M3')
    expect(formatarAvaliacaoAria(-10, 'en', -2)).toBe('−M2')
    expect(formatarAvaliacaoAria(3.9, 'pt')).toBe('+3,9')
  })
})

describe('textoFalta', () => {
  it('antes de duas posições, mostra "calculando"', () => {
    expect(textoFalta(2, 50, 1, tPt)).toBe('calculando…')
    expect(textoFalta(2, 50, 1, tEn)).toBe('calculating…')
  })

  it('abaixo de um minuto, diz menos de 1 min', () => {
    expect(textoFalta(0.5, 40, 5, tPt)).toBe(
      'Faltam menos de 1 min. Dá para navegar pelos lances enquanto isso.',
    )
    expect(textoFalta(1, 59, 5, tEn)).toBe(
      'Less than 1 min left. You can browse the moves while it runs.',
    )
  })

  it('acima de um minuto, arredonda os minutos', () => {
    // 3 s por posição, 50 posições restantes: 150 s, 2.5 min, arredonda para 3.
    expect(textoFalta(3, 50, 5, tPt)).toBe(
      'Faltam cerca de 3 min. Dá para navegar pelos lances enquanto isso.',
    )
    expect(textoFalta(3, 50, 5, tEn)).toBe(
      'About 3 min left. You can browse the moves while it runs.',
    )
  })
})
