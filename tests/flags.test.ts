import { describe, expect, it } from 'vitest'
import { FLAGS_PADRAO, lerAjustes } from '../src/app/flags'

describe('flags', () => {
  it('keeps every unreleased feature off by default', () => {
    expect(Object.values(FLAGS_PADRAO).every((v) => v === false)).toBe(true)
  })

  it('reads only boolean overrides for known flags', () => {
    expect(lerAjustes('{"lote":true,"jogar":"sim","outra":true}')).toEqual({ lote: true })
  })

  it('ignores broken or missing storage', () => {
    expect(lerAjustes('{nao json')).toEqual({})
    expect(lerAjustes('[]')).toEqual({})
    expect(lerAjustes(null)).toEqual({})
  })
})
