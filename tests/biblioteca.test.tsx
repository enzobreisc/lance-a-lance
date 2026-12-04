import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LocaleProvider } from '../src/i18n'
import { Biblioteca, BibliotecaView } from '../src/screens/Biblioteca/Biblioteca'
import { ALVOS, PARTIDAS, PERIODOS, PERIODO_PADRAO } from '../src/screens/Biblioteca/fixtures'
import {
  ESTADO_PADRAO,
  FILTROS_PADRAO,
  RITMOS,
  contagens,
  filtrar,
} from '../src/screens/Biblioteca/filtros'
import { usuarioAtual } from '../src/fixtures/usuario'

/** Estado do mockup: sem bullet, para os números 236 e 248 dos desenhos. */
const ESTADO_MOCKUP = {
  ...ESTADO_PADRAO,
  filtros: { ...FILTROS_PADRAO, ritmos: RITMOS.filter((ritmo) => ritmo !== 'bullet') },
}

function render(extra: { estado?: typeof ESTADO_PADRAO; pagina?: number } = {}) {
  return renderToStaticMarkup(
    <LocaleProvider>
      <BibliotecaView
        partidas={PARTIDAS}
        periodos={PERIODOS}
        usuario={usuarioAtual}
        estado={extra.estado ?? ESTADO_MOCKUP}
        painelAberto={false}
        pagina={extra.pagina ?? 0}
        onPagina={() => {}}
        onChange={() => {}}
        onTogglePainel={() => {}}
      />
    </LocaleProvider>,
  )
}

describe('Biblioteca', () => {
  it('renders the default state with the drawn counts, rows and game links', () => {
    const html = render()
    expect(html).toContain('Biblioteca')
    expect(html).toContain('Mostrando 1–12 de 236')
    expect(html).toContain('href="#/partida/partida-01"')
    expect(html).toContain('ferreira_xd')
    expect(html).toContain('tabiya_rio')
  })

  it('renders nothing from the container while the library loads (no IndexedDB in tests)', () => {
    const html = renderToStaticMarkup(
      <LocaleProvider>
        <Biblioteca />
      </LocaleProvider>,
    )
    expect(html).toBe('')
  })

  it('matches the sidebar totals of the library and the default count of 236', () => {
    expect(PARTIDAS).toHaveLength(248)
    expect(contagens(PARTIDAS)).toEqual({
      cor: { todas: 248, brancas: ALVOS.cor.brancas, pretas: ALVOS.cor.pretas },
      resultado: ALVOS.resultado,
      ritmo: ALVOS.ritmo,
    })
    expect(filtrar(PARTIDAS, ESTADO_MOCKUP, PERIODOS)).toHaveLength(236)
    // Sem filtro de ritmo, o padrão real mostra todas as partidas, bullet inclusive.
    expect(filtrar(PARTIDAS, ESTADO_PADRAO, PERIODOS)).toHaveLength(248)
    expect(PARTIDAS.filter((partida) => partida.analise.estado !== 'nao')).toHaveLength(
      ALVOS.analisadas,
    )
    expect(render()).toContain('236')
  })

  it('pages the results: page 2 shows rows 13 to 24', () => {
    expect(render({ pagina: 1 })).toContain('Mostrando 13–24 de 236')
  })

  it('shows the empty state with its suggestion when no game matches the filters', () => {
    const html = render({
      estado: {
        busca: '',
        filtros: {
          ...FILTROS_PADRAO,
          cor: 'pretas',
          ritmos: ['classica'],
          abertura: 'B01',
          periodo: PERIODO_PADRAO,
        },
      },
    })
    expect(html).toContain('Nenhuma partida de pretas na Defesa Escandinava em ritmo clássico.')
    expect(html).toContain('De pretas, a Escandinava aparece em 5 partidas, todas de blitz.')
    expect(html).toContain('Limpar filtros')
    expect(html).not.toContain('Mostrando 1–')
  })

  it('filters the library by color, rhythm and opponent search', () => {
    const porCorERitmo = filtrar(
      PARTIDAS,
      {
        ...ESTADO_PADRAO,
        filtros: { ...FILTROS_PADRAO, cor: 'pretas', ritmos: ['classica'] },
      },
      PERIODOS,
    )
    expect(porCorERitmo.length).toBeGreaterThan(0)
    expect(porCorERitmo.every((p) => p.cor === 'pretas' && p.ritmo === 'classica')).toBe(true)
    expect(porCorERitmo.map((p) => p.id)).toContain('partida-08')
    expect(
      filtrar(PARTIDAS, { ...ESTADO_PADRAO, busca: 'KOVAL' }, PERIODOS).map((p) => p.adversario),
    ).toEqual(['Kovalenko_A'])
  })
})
