import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LocaleProvider } from '../src/i18n'
import { Inicio } from '../src/screens/Inicio/Inicio'
import { fenDeLances, usuarioInexistente } from '../src/screens/Inicio/fixtures'

function render() {
  return renderToStaticMarkup(
    <LocaleProvider>
      <Inicio />
    </LocaleProvider>,
  )
}

describe('Inicio', () => {
  it('renders the title, the source tabs and the Lichess user field with the fixture value', () => {
    const html = render()
    expect(html).toContain('Onde as suas partidas escapam')
    expect(html).toContain('Usuário no Lichess')
    expect(html).toContain('value="tabiya_rio"')
    expect(html).toContain('Chess.com')
    expect(html).toContain('Arquivo PGN')
  })

  it('does not show the not-found error on the first render', () => {
    expect(render()).not.toContain('erro-usuario')
  })

  it('computes the Italian Game position from the move list', () => {
    expect(fenDeLances(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'])).toMatch(
      /^r1bqkbnr\/pppp1ppp\/2n5\/4p3\/2B1P3\/5N2\/PPPP1PPP\/RNBQK2R /,
    )
  })
})

describe('usuarioInexistente', () => {
  it('recognizes the unknown usernames, ignoring case and surrounding spaces', () => {
    expect(usuarioInexistente('naoexiste')).toBe(true)
    expect(usuarioInexistente(' TabiyaRio ')).toBe(true)
    expect(usuarioInexistente('tabiyario')).toBe(true)
    expect(usuarioInexistente('tabiya_rio')).toBe(false)
  })
})
