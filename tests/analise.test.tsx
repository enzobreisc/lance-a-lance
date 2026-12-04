import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { LocaleProvider } from '../src/i18n'
import { Analise } from '../src/screens/Analise/Analise'
import { formatarAvaliacaoAria } from '../src/screens/Analise/game'

it('renders the Analisando state with the game title and navigation', () => {
  const html = renderToStaticMarkup(
    <LocaleProvider>
      <Analise id="exemplo" />
    </LocaleProvider>,
  )
  expect(html).toContain('Morphy × Duque de Brunswick e Conde Isouard')
  expect(html).toContain('Analisando o lance')
  expect(html).toContain('aria-label="Primeiro lance"')
})

it('formats evaluations for screen readers with a locale decimal separator', () => {
  expect(formatarAvaliacaoAria(3.9, 'pt')).toBe('+3,9')
  expect(formatarAvaliacaoAria(3.9, 'en')).toBe('+3.9')
  expect(formatarAvaliacaoAria(null, 'pt')).toBe('—')
})
