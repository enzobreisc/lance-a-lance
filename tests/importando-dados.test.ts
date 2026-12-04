import { describe, expect, it } from 'vitest'
import type { Partida, ProgressoImportacao } from '../src/core/types'
import {
  montarImportacao,
  nomeMes,
  partidaLida,
  pliesDaAbertura,
  recenteDe,
  rotuloMes,
} from '../src/screens/Importando/dados'

const lances = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd4', 'exd4', 'cxd4', 'Bb4']

function partida(sobre: Partial<Partida> = {}): Partida {
  return {
    id: 'lichess:abc',
    fonte: 'lichess',
    inicio: new Date(2026, 5, 28, 20, 15).getTime(),
    brancas: { nome: 'tabiya_rio', rating: 1500 },
    pretas: { nome: 'gambito_ze', rating: 1480 },
    cor: 'brancas',
    placar: '1-0',
    resultado: 'vitoria',
    tempo: '5+3',
    ritmo: 'blitz',
    lances,
    ...sobre,
  }
}

const progresso: ProgressoImportacao = {
  fonte: 'chesscom',
  usuario: 'tabiya_rio',
  meses: [
    { mes: '2026-06', situacao: 'agora', partidas: 0 },
    { mes: '2026-05', situacao: 'importado', partidas: 3 },
    { mes: '2026-04', situacao: 'importado', partidas: 7 },
    { mes: '2026-03', situacao: 'erro', partidas: 0 },
    { mes: '2026-02', situacao: 'fila', partidas: 0 },
  ],
  total: 10,
  recentes: [partida({ id: 'a' })],
  ultima: partida(),
  concluida: false,
}

describe('rótulos de mês', () => {
  it('abrevia o mês de aaaa-mm para a chave do i18n', () => {
    expect(rotuloMes('2026-06')).toBe('jun')
    expect(rotuloMes('2025-12')).toBe('dez')
  })

  it('dá o nome completo no idioma da tela', () => {
    expect(nomeMes('2026-06', 'pt')).toBe('junho')
    expect(nomeMes('2026-06', 'en')).toBe('June')
  })
})

describe('pliesDaAbertura', () => {
  it('usa a profundidade da abertura, limitada entre 6 e 12', () => {
    expect(pliesDaAbertura(partida({ abertura: abertura(3) }))).toBe(6)
    expect(pliesDaAbertura(partida({ abertura: abertura(9) }))).toBe(9)
    expect(pliesDaAbertura(partida({ abertura: abertura(20) }))).toBe(12)
    expect(pliesDaAbertura(partida())).toBe(6)
  })
})

describe('partidaLida', () => {
  it('repassa os lances da abertura e identifica o último', () => {
    const lida = partidaLida(partida({ abertura: abertura(7) }))
    expect(lida?.lances).toEqual(lances.slice(0, 7))
    expect(lida?.ultimo).toEqual({ numero: 4, san: 'c3', brancas: true })
    expect(lida?.orientacao).toBe('white')
    expect(lida?.eco).toBe('C50')
  })

  it('usa traço quando não há abertura e lado preto para o usuário de pretas', () => {
    const lida = partidaLida(partida({ cor: 'pretas' }))
    expect(lida?.eco).toBe('—')
    expect(lida?.lances).toHaveLength(6)
    expect(lida?.orientacao).toBe('black')
  })

  it('não existe sem data', () => {
    expect(partidaLida(partida({ inicio: undefined }))).toBeUndefined()
  })
})

describe('recenteDe', () => {
  it('mostra o adversário, a família da abertura e o dia local', () => {
    expect(recenteDe(partida({ abertura: { ...abertura(6), familia: 'Italian Game' } }))).toEqual({
      dia: 28,
      mes: 'jun',
      cor: 'brancas',
      jogador: 'gambito_ze',
      abertura: 'Italian Game',
      resultado: 'vitoria',
    })
  })

  it('ignora partidas sem data', () => {
    expect(recenteDe(partida({ inicio: undefined }))).toBeUndefined()
  })
})

describe('montarImportacao', () => {
  const visao = montarImportacao(progresso, 'pt')

  it('mapeia a fonte, o usuário e as contagens', () => {
    expect(visao.fonte).toBe('Chess.com')
    expect(visao.jogador).toBe('tabiya_rio')
    expect(visao.mesesTotal).toBe(5)
    expect(visao.mesesFeitos).toBe(2)
    expect(visao.partidasImportadas).toBe(10)
    expect(visao.mesAtualNome).toBe('junho')
  })

  it('mantém a ordem dos meses e dá atraso de animação aos importados', () => {
    expect(visao.meses.map((m) => m.situacao)).toEqual([
      'agora',
      'importado',
      'importado',
      'erro',
      'fila',
    ])
    expect(visao.meses[1]).toMatchObject({ mes: 'mai', ano: 2026, partidas: 3 })
    expect(visao.meses[1]?.animacao?.subida).toBeGreaterThan(visao.meses[2]?.animacao?.subida ?? 0)
  })

  it('leva a última partida para o tabuleiro e as recentes', () => {
    expect(visao.lendo?.jogadores).toEqual(['tabiya_rio', 'gambito_ze'])
    expect(visao.recentes).toHaveLength(1)
  })

  it('não tem partida em leitura sem a última partida', () => {
    expect(montarImportacao({ ...progresso, ultima: undefined }, 'en').lendo).toBeUndefined()
    expect(montarImportacao({ ...progresso, meses: [] }, 'en').mesAtualNome).toBeUndefined()
  })
})

function abertura(profundidade: number) {
  return { eco: 'C50', nome: 'Italian Game', familia: 'Italian Game', variante: '', profundidade }
}
