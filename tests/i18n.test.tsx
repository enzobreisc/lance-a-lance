import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { interpolate, LocaleProvider, useT, type Messages } from '../src/i18n'
import common from '../src/i18n/common'

const saudacao = {
  pt: { ola: 'Olá', partidas: '{n} partidas', dois: '{a} e {b}' },
  en: { ola: 'Hello', partidas: '{n} games', dois: '{a} and {b}' },
} satisfies Messages

function Saudacao({ vars }: { vars?: Record<string, string | number> }) {
  const t = useT(saudacao)
  return <p>{t('partidas', vars)}</p>
}

describe('interpolate', () => {
  it('replaces {var} with the given values', () => {
    expect(interpolate('{n} partidas', { n: 3 })).toBe('3 partidas')
    expect(interpolate('{a} e {b}', { a: 'x', b: 'y' })).toBe('x e y')
  })

  it('leaves the template alone when there are no vars or a var is missing', () => {
    expect(interpolate('Olá')).toBe('Olá')
    expect(interpolate('{n} partidas', {})).toBe('{n} partidas')
  })

  it('does not treat inherited object properties as vars', () => {
    expect(interpolate('{toString}')).toBe('{toString}')
  })
})

describe('useT', () => {
  it('translates with the default locale (pt) and interpolates', () => {
    const html = renderToStaticMarkup(
      <LocaleProvider>
        <Saudacao vars={{ n: 3 }} />
      </LocaleProvider>,
    )
    expect(html).toContain('<p>3 partidas</p>')
  })

  it('exposes the shared common namespace in both languages', () => {
    expect(common.pt['nav.biblioteca']).toBe('Biblioteca')
    expect(common.en['nav.biblioteca']).toBe('Library')
    expect(Object.keys(common.en).sort()).toEqual(Object.keys(common.pt).sort())
  })
})

// Verificação de tipos: en sem chave, en com chave extra e chave desconhecida devem falhar.
function useTypeChecks() {
  // @ts-expect-error en precisa ter exatamente as chaves de pt
  useT({ pt: { a: 'x', b: 'y' }, en: { a: 'x' } })
  // @ts-expect-error en não pode ter chave a mais
  useT({ pt: { a: 'x' }, en: { a: 'x', c: 'z' } })
  const t = useT({ pt: { a: 'x' }, en: { a: 'x' } })
  // @ts-expect-error chave desconhecida
  t('nao-existe')
  return t('a')
}
void useTypeChecks
