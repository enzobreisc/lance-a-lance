import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LocaleProvider } from '../src/i18n'
import { IMPORTACAO } from '../src/screens/Importando/fixtures'
import { ImportandoView } from '../src/screens/Importando/Importando'
import { instanteDoLance, montarPosicoes } from '../src/screens/Importando/replay'

const noop = () => undefined

function render() {
  return renderToStaticMarkup(
    <LocaleProvider>
      <ImportandoView
        visao={IMPORTACAO}
        replay={{ ciclo: 0, aplicados: 0 }}
        onAmpliar={noop}
        onCancelar={noop}
      />
    </LocaleProvider>,
  )
}

describe('Importando', () => {
  it('mostra o título, o contador e as ações em português', () => {
    const html = render()
    expect(html).toContain('Importando')
    expect(html).toContain('tabiya_rio')
    expect(html).toContain('Chegaram agora')
    expect(html).toContain('Abrir a biblioteca')
    expect(html).toContain('últimos 12 meses')
    expect(html.match(/<h1/g)).toHaveLength(1)
  })
})

describe('montarPosicoes', () => {
  it('gera a posição após cada lance, com o último lance destacado', () => {
    const lances = IMPORTACAO.lendo?.lances ?? []
    const posicoes = montarPosicoes(lances)
    expect(posicoes).toHaveLength(lances.length + 1)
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

describe('Ampliar para 24 meses', () => {
  it('aparece enquanto a importação cobre menos de 24 meses', () => {
    expect(render()).toContain('Ampliar para 24 meses')
  })

  it('some quando a importação já cobre 24 meses', () => {
    const html = renderToStaticMarkup(
      <LocaleProvider>
        <ImportandoView
          visao={{ ...IMPORTACAO, mesesTotal: 24 }}
          replay={{ ciclo: 0, aplicados: 0 }}
          onAmpliar={noop}
          onCancelar={noop}
        />
      </LocaleProvider>,
    )
    expect(html).not.toContain('Ampliar para 24 meses')
  })
})
