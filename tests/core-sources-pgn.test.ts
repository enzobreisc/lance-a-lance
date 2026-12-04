import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { dividirPgn, lerPgn } from '../src/core/sources/pgn'

const arquivo = readFileSync(
  new URL('./fixtures/core-sources/partidas.pgn', import.meta.url),
  'utf8',
)

describe('lerPgn', () => {
  it('lê o arquivo de exemplo: usuário pelo nome mais frequente, quatro jogos ignorados', () => {
    const { partidas, usuario, ignoradas } = lerPgn(arquivo)
    expect(usuario).toBe('Xadrezista')
    expect(partidas).toHaveLength(2)
    // FEN (P3), não terminada (P4), lance ilegal (P5) e variante Three-check (P6)
    expect(ignoradas).toBe(4)
  })

  it('partida com tempo, nomes, data UTC e lances', () => {
    const { partidas } = lerPgn(arquivo)
    const [vitoria] = partidas
    expect(vitoria).toMatchObject({
      fonte: 'pgn',
      cor: 'brancas',
      placar: '1-0',
      resultado: 'vitoria',
      tempo: '5+3',
      ritmo: 'blitz',
      inicio: Date.UTC(2026, 9, 12, 21, 5, 40),
      evento: 'Partida de treino',
      brancas: { nome: 'Xadrezista', rating: 1490 },
      pretas: { nome: 'Amigo', rating: 1470 },
    })
    expect(vitoria?.local).toBeUndefined()
    expect(vitoria?.id).toMatch(/^pgn:[0-9a-f]{16}$/)
    expect(vitoria?.lances).toHaveLength(15)
    expect(vitoria?.lances[0]).toBe('e4')
    expect(vitoria?.lances.at(-1)).toBe('Nc3')
  })

  it('sem TimeControl e só com a tag Date: tempo "?", ritmo clássica e data à meia-noite UTC', () => {
    const { partidas } = lerPgn(arquivo)
    const sem = partidas[1]
    expect(sem).toMatchObject({
      cor: 'pretas',
      placar: '0-1',
      resultado: 'vitoria',
      tempo: '?',
      ritmo: 'classica',
      inicio: Date.UTC(2026, 8, 30),
      local: 'Porto Alegre',
    })
    expect(sem?.brancas).toEqual({ nome: 'Terceiro' })
  })

  it('o id vem do texto do jogo e não muda com CRLF ou BOM', () => {
    const { partidas: original } = lerPgn(arquivo)
    const { partidas: crlf } = lerPgn('﻿' + arquivo.replace(/\n/g, '\r\n'))
    expect(crlf.map((p) => p.id)).toEqual(original.map((p) => p.id))
    expect(crlf[0]?.lances).toEqual(original[0]?.lances)
  })

  it('jogos sem linha em branco entre eles continuam separados', () => {
    const sem = arquivo.replace(/\n\n(?=\[)/g, '\n')
    const { partidas, ignoradas } = lerPgn(sem)
    expect(partidas).toHaveLength(2)
    expect(ignoradas).toBe(4)
  })

  it('usuário informado: compara sem maiúsculas e devolve o nome como veio', () => {
    const { partidas, usuario } = lerPgn(arquivo, 'XADREZISTA')
    expect(usuario).toBe('XADREZISTA')
    expect(partidas).toHaveLength(2)
  })

  it('usuário que não joga nenhuma partida: nada é importado', () => {
    const { partidas, ignoradas } = lerPgn(arquivo, 'Ninguem')
    expect(partidas).toEqual([])
    expect(ignoradas).toBe(6)
  })

  it('o nome mais frequente vem dos jogos válidos', () => {
    const texto = [
      '[Event "A"]\n[Date "2026.01.01"]\n[White "Amigo"]\n[Black "Eu"]\n[Result "1-0"]\n\n1. e4 e5 1-0',
      '[Event "B"]\n[Date "2026.01.02"]\n[White "Amigo"]\n[Black "Outro"]\n[Result "0-1"]\n\n1. d4 d5 0-1',
      '[Event "C"]\n[Date "2026.01.03"]\n[White "Eu"]\n[Black "Amigo"]\n[Result "1/2-1/2"]\n\n1. c4 c5 1/2-1/2',
      '[Event "D"]\n[Date "2026.01.04"]\n[White "Eu"]\n[Black "Outro"]\n[Result "*"]\n\n1. f4 *',
    ].join('\n\n')
    const { usuario, partidas, ignoradas } = lerPgn(texto)
    expect(usuario).toBe('Amigo')
    expect(partidas).toHaveLength(3)
    expect(ignoradas).toBe(1)
  })

  it('variantes de posição padrão (Three-check etc.) ficam de fora; Standard e Chess entram', () => {
    const jogo = (variant: string) =>
      `[Event "V"]\n[Date "2026.01.01"]\n[White "xadrezista"]\n[Black "Outro"]\n[Result "1-0"]\n[Variant "${variant}"]\n\n1. e4 e5 1-0`
    const texto = [
      jogo('Three-check'),
      jogo('King of the Hill'),
      jogo('From Position'),
      jogo('Antichess'),
      jogo('standard'),
      jogo('Chess'),
    ].join('\n\n')
    const { partidas, ignoradas } = lerPgn(texto)
    expect(partidas).toHaveLength(2)
    expect(ignoradas).toBe(4)
  })

  it('texto vazio não tem partidas', () => {
    expect(lerPgn('')).toEqual({ partidas: [], usuario: '', ignoradas: 0 })
  })
})

describe('dividirPgn', () => {
  it('separa jogos mesmo com comentário contendo linha que começa com colchete', () => {
    const texto = [
      '[Event "A"]',
      '[White "X"]',
      '',
      '1. e4 {comentário',
      '[%clk 0:05:00]} e5 1-0',
      '',
      '[Event "B"]',
      '',
      '1. d4 1-0',
    ].join('\n')
    expect(dividirPgn(texto)).toHaveLength(2)
  })
})
