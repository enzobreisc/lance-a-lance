import { describe, expect, it } from 'vitest'
import { FLAGS_PADRAO, lerAjustes } from '../src/app/flags'

describe('flags', () => {
  it('keeps every unreleased feature off by default', () => {
    expect({ ...FLAGS_PADRAO, lote: false }).toEqual({
      lote: false,
      perfil: false,
      treinar: false,
      jogar: false,
    })
    expect(FLAGS_PADRAO.lote).toBe(true)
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
