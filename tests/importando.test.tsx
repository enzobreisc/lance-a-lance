import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LocaleProvider } from '../src/i18n'
import { IMPORTACAO } from '../src/screens/Importando/fixtures'
import { Importando } from '../src/screens/Importando/Importando'
import { instanteDoLance, montarPosicoes } from '../src/screens/Importando/replay'

describe('Importando', () => {
  it('mostra o título, o contador e as ações em português', () => {
    const html = renderToStaticMarkup(
      <LocaleProvider>
        <Importando />
      </LocaleProvider>,
    )
    expect(html).toContain('Importando')
    expect(html).toContain('tabiya_rio')
    expect(html).toContain('Chegaram agora')
    expect(html).toContain('Abrir a biblioteca')
    expect(html.match(/<h1/g)).toHaveLength(1)
  })
})

describe('montarPosicoes', () => {
  it('gera a posição após cada lance, com o último lance destacado', () => {
    const posicoes = montarPosicoes(IMPORTACAO.lances)
    expect(posicoes).toHaveLength(IMPORTACAO.lances.length + 1)
    expect(
      posicoes[1]?.fen.startsWith('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq'),
    ).toBe(true)
    expect(posicoes[1]?.lastMove).toEqual(['e2', 'e4'])
  })

  it('posiciona os lances no ciclo de 16 s como no mockup', () => {
    expect(instanteDoLance(0) / 16000).toBe(0.075)
    expect(instanteDoLance(10) / 16000).toBe(0.73125)
  })
})
