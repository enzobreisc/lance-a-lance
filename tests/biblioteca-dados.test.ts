import { describe, expect, it } from 'vitest'
import type {
  AberturaIdentificada,
  AnalisePartida as AnaliseCompleta,
  Partida,
  ResumoLado,
} from '../src/core/types'
import {
  aberturasDisponiveis,
  analiseDoUsuario,
  partidaBiblioteca,
  partidasBiblioteca,
  periodosBiblioteca,
} from '../src/screens/Biblioteca/dados'
import {
  ESTADO_PADRAO,
  FILTROS_PADRAO,
  estadoInicial,
  filtrar,
  periodoInicial,
} from '../src/screens/Biblioteca/filtros'
import type { PartidaBiblioteca } from '../src/screens/Biblioteca/tipos'

const SICILIANA: AberturaIdentificada = {
  eco: 'B90',
  nome: 'Sicilian Defense: Najdorf Variation, English Attack',
  familia: 'Sicilian Defense',
  variante: 'Najdorf Variation, English Attack',
  profundidade: 12,
}

function lancesDe(meiosLances: number): string[] {
  return Array.from({ length: meiosLances }, () => 'Nf3')
}

function partida(extra: Partial<Partida> = {}): Partida {
  return {
    id: 'lichess:abc',
    fonte: 'lichess',
    inicio: Date.UTC(2026, 10, 2, 20),
    brancas: { nome: 'tabiya_rio', rating: 1800 },
    pretas: { nome: 'ferreira_xd', rating: 1912 },
    cor: 'brancas',
    placar: '1-0',
    resultado: 'vitoria',
    tempo: '5+3',
    ritmo: 'blitz',
    lances: lancesDe(81),
    ...extra,
  }
}

function resumo(erros: number, errosGraves: number): ResumoLado {
  return { precisao: 90, perdaMedia: 20, fortes: 0, imprecisoes: 0, erros, errosGraves }
}

function analise(
  brancas: ResumoLado,
  pretas: ResumoLado,
  partidaId = 'lichess:abc',
): AnaliseCompleta {
  return {
    partidaId,
    motor: 'Stockfish 19 lite',
    profundidade: 14,
    avaliacaoInicial: 0.2,
    lances: [],
    brancas,
    pretas,
    concluidaEm: 1,
  }
}

function comAbertura(eco: string, curto: string): PartidaBiblioteca {
  return partidaBiblioteca(
    partida({
      id: `lichess:${eco}-${curto}`,
      abertura: {
        eco,
        nome: curto,
        familia: curto,
        variante: '',
        profundidade: 6,
      },
    }),
  )
}

describe('partidaBiblioteca', () => {
  it('maps a finished game from the side of the user', () => {
    expect(partidaBiblioteca(partida({ abertura: SICILIANA }))).toEqual({
      id: 'lichess:abc',
      data: '2026-11-02',
      cor: 'brancas',
      adversario: 'ferreira_xd',
      rating: 1912,
      resultado: 'vitoria',
      placar: '1-0',
      abertura: {
        eco: 'B90',
        nome: 'Sicilian Defense: Najdorf Variation, English Attack',
        curto: 'Sicilian Defense, Najdorf Variation',
        apelido: 'Sicilian Defense',
      },
      ritmo: 'blitz',
      tempo: '5+3',
      lances: 41,
      analise: { estado: 'nao' },
    })
  })

  it('takes the opponent from the other side when the user plays black', () => {
    const p = partidaBiblioteca(partida({ cor: 'pretas', resultado: 'derrota', placar: '1-0' }))
    expect(p.adversario).toBe('tabiya_rio')
    expect(p.rating).toBe(1800)
    expect(p.cor).toBe('pretas')
  })

  it('writes a drawn score with the fraction glyphs of the mockup', () => {
    expect(partidaBiblioteca(partida({ placar: '1/2-1/2', resultado: 'empate' })).placar).toBe(
      '½-½',
    )
  })

  it('uses the neutral entry and an empty data when the game is not identified or undated', () => {
    const p = partidaBiblioteca(partida({ inicio: undefined }))
    expect(p.data).toBe('')
    expect(p.abertura).toEqual({ eco: '', nome: '—', curto: '—', apelido: '—' })
  })

  it('counts the user side errors for the analysis state', () => {
    const doisErros = analise(resumo(0, 0), resumo(2, 1))
    expect(partidaBiblioteca(partida({ cor: 'pretas' }), doisErros).analise).toEqual({
      estado: 'com-erros',
      graves: 1,
      erros: 2,
    })
    expect(partidaBiblioteca(partida({ cor: 'brancas' }), doisErros).analise).toEqual({
      estado: 'sem-erros',
    })
  })
})

describe('analiseDoUsuario', () => {
  it('is nao without an analysis and sem-erros when the user side has no errors', () => {
    expect(analiseDoUsuario(undefined, 'brancas')).toEqual({ estado: 'nao' })
    expect(analiseDoUsuario(analise(resumo(3, 1), resumo(0, 0)), 'pretas')).toEqual({
      estado: 'sem-erros',
    })
  })
})

describe('partidasBiblioteca', () => {
  it('sorts from the most recent game, undated games last, and attaches analyses by id', () => {
    const antiga = partida({ id: 'lichess:antiga', inicio: Date.UTC(2026, 0, 5) })
    const recente = partida({ id: 'lichess:recente', inicio: Date.UTC(2026, 10, 30) })
    const semData = partida({ id: 'pgn:sem-data', inicio: undefined })
    const analises = new Map([
      ['lichess:recente', analise(resumo(0, 0), resumo(0, 0), 'lichess:recente')],
    ])

    const lista = partidasBiblioteca([semData, antiga, recente], analises)

    expect(lista.map((p) => p.id)).toEqual(['lichess:recente', 'lichess:antiga', 'pgn:sem-data'])
    expect(lista[0]?.analise).toEqual({ estado: 'sem-erros' })
    expect(lista[1]?.analise).toEqual({ estado: 'nao' })
  })
})

describe('aberturasDisponiveis', () => {
  it('lists one entry per ECO by frequency, skips unidentified games and uses the common name', () => {
    const lista = partidasBiblioteca(
      [
        partida({ id: 'a', abertura: SICILIANA }),
        partida({
          id: 'b',
          abertura: { ...SICILIANA, variante: 'Kan', nome: 'Sicilian Defense: Kan' },
        }),
        partida({ id: 'c', abertura: SICILIANA }),
        partida({
          id: 'd',
          abertura: {
            eco: 'C50',
            nome: 'Italian Game',
            familia: 'Italian Game',
            variante: '',
            profundidade: 6,
          },
        }),
        partida({ id: 'e' }),
      ],
      new Map(),
    )

    const opcoes = aberturasDisponiveis(lista)

    expect(opcoes.map((a) => a.eco)).toEqual(['B90', 'C50'])
    expect(opcoes[0]?.curto).toBe('Sicilian Defense, Najdorf Variation')
    expect(opcoes[1]?.curto).toBe('Italian Game')
  })

  it('breaks ties between ECO codes alphabetically', () => {
    const opcoes = aberturasDisponiveis([
      comAbertura('D02', 'Londres'),
      comAbertura('C50', 'Italiana'),
    ])
    expect(opcoes.map((a) => a.eco)).toEqual(['C50', 'D02'])
  })
})

describe('periodosBiblioteca', () => {
  it('computes the four periods from the given day', () => {
    const agora = new Date(Date.UTC(2026, 11, 4, 15))
    expect(periodosBiblioteca(agora)).toEqual([
      { id: 'ultimos-12-meses', inicio: '2025-12-04', fim: '2026-12-04' },
      { id: 'ultimos-3-meses', inicio: '2026-09-04', fim: '2026-12-04' },
      { id: 'ultimos-30-dias', inicio: '2026-11-04', fim: '2026-12-04' },
      { id: 'tudo' },
    ])
  })

  it('clamps the month to the last day of the target month', () => {
    const maio = periodosBiblioteca(new Date(Date.UTC(2026, 4, 31)))
    expect(maio[1]?.inicio).toBe('2026-02-28')
    const bissexto = periodosBiblioteca(new Date(Date.UTC(2028, 1, 29)))
    expect(bissexto[0]?.inicio).toBe('2027-02-28')
  })
})

describe('filtrar com períodos', () => {
  const periodos = periodosBiblioteca(new Date(Date.UTC(2026, 11, 4)))
  const dentro = partidaBiblioteca(partida({ id: 'dentro', inicio: Date.UTC(2026, 10, 2) }))
  const antes = partidaBiblioteca(partida({ id: 'antes', inicio: Date.UTC(2024, 0, 2) }))
  const semData = partidaBiblioteca(partida({ id: 'sem-data', inicio: undefined }))
  const todas = [dentro, antes, semData]
  const estado = (periodo: (typeof periodos)[number]['id']) => ({
    ...ESTADO_PADRAO,
    filtros: { ...FILTROS_PADRAO, periodo },
  })

  it('keeps games inside a bounded period and drops undated ones', () => {
    expect(filtrar(todas, estado('ultimos-12-meses'), periodos).map((p) => p.id)).toEqual([
      'dentro',
    ])
  })

  it('does not bound the "tudo" period, so undated games stay', () => {
    expect(filtrar(todas, estado('tudo'), periodos).map((p) => p.id)).toEqual([
      'dentro',
      'antes',
      'sem-data',
    ])
  })
})

describe('periodo inicial', () => {
  const agora = new Date(Date.UTC(2026, 11, 4))
  const periodos = periodosBiblioteca(agora)

  it('opens the last 12 months when that window has games', () => {
    const lista = [partidaBiblioteca(partida({ inicio: Date.UTC(2026, 10, 2) }))]
    expect(periodoInicial(lista, periodos)).toBe('ultimos-12-meses')
    expect(estadoInicial(lista, periodos).filtros.periodo).toBe('ultimos-12-meses')
  })

  it('opens "tudo" when the library is only old or undated games', () => {
    const lista = [
      partidaBiblioteca(partida({ id: 'morphy', inicio: Date.UTC(1858, 5, 1) })),
      partidaBiblioteca(partida({ id: 'sem-data', inicio: undefined })),
    ]
    expect(periodoInicial(lista, periodos)).toBe('tudo')
    const visiveis = filtrar(lista, estadoInicial(lista, periodos), periodos)
    expect(visiveis).toHaveLength(2)
  })

  it('opens "tudo" for an empty library', () => {
    expect(periodoInicial([], periodos)).toBe('tudo')
  })
})
