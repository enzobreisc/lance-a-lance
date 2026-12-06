import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LocaleProvider } from '../src/i18n'
import { Importar } from '../src/screens/Inicio/Importar'
import { fenDeLances } from '../src/screens/Inicio/fixtures'

function render() {
  return renderToStaticMarkup(
    <LocaleProvider>
      <Importar />
    </LocaleProvider>,
  )
}

describe('Importar', () => {
  it('renders the title, the source tabs and an empty Lichess user field without a profile', () => {
    const html = render()
    expect(html).toContain('Onde as suas partidas escapam')
    expect(html).toContain('Usuário no Lichess')
    expect(html).toContain('value=""')
    expect(html).toContain('Chess.com')
    expect(html).toContain('Arquivo PGN')
  })

  it('does not show an error on the first render', () => {
    expect(render()).not.toContain('erro-usuario')
  })

  it('computes the Italian Game position from the move list', () => {
    expect(fenDeLances(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'])).toMatch(
      /^r1bqkbnr\/pppp1ppp\/2n5\/4p3\/2B1P3\/5N2\/PPPP1PPP\/RNBQK2R /,
    )
  })
})
