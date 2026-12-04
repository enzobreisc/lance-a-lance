import { describe, expect, it } from 'vitest'
import { lerBestmove, lerInfo } from '../src/core/engine/uci'

describe('lerInfo', () => {
  it('lê profundidade, multipv, pontuação em cp e a variante', () => {
    const info = lerInfo(
      'info depth 14 seldepth 20 multipv 2 score cp -35 nodes 120000 nps 900000 time 130 pv e7e5 g1f3',
    )
    expect(info).toEqual({ profundidade: 14, multipv: 2, cp: -35, pv: ['e7e5', 'g1f3'] })
  })

  it('lê pontuação de mate', () => {
    const info = lerInfo('info depth 20 seldepth 24 multipv 1 score mate -3 nodes 5 pv d8h4 g2g3')
    expect(info).toEqual({ profundidade: 20, multipv: 1, mate: -3, pv: ['d8h4', 'g2g3'] })
  })

  it('assume multipv 1 quando o campo não vem', () => {
    const info = lerInfo('info depth 10 score cp 12 pv e2e4')
    expect(info?.multipv).toBe(1)
  })

  it('ignora limites (lowerbound e upperbound)', () => {
    expect(lerInfo('info depth 14 multipv 1 score cp 300 lowerbound pv e2e4')).toBeUndefined()
    expect(lerInfo('info depth 14 multipv 1 score cp 300 upperbound pv e2e4')).toBeUndefined()
  })

  it('ignora linhas sem pv ou sem pontuação', () => {
    expect(lerInfo('info depth 14 seldepth 20 nodes 1000 nps 10000')).toBeUndefined()
    expect(lerInfo('info depth 14 multipv 1 pv e2e4 e7e5')).toBeUndefined()
    expect(lerInfo('info depth 14 multipv 1 score cp 10')).toBeUndefined()
  })

  it('ignora linhas que não são info', () => {
    expect(lerInfo('readyok')).toBeUndefined()
    expect(lerInfo('info string NNUE evaluation using nn.nnue')).toBeUndefined()
    expect(lerInfo('bestmove e2e4')).toBeUndefined()
  })
})

describe('lerBestmove', () => {
  it('lê o lance e o ponder', () => {
    expect(lerBestmove('bestmove e2e4 ponder e7e5')).toEqual({ lance: 'e2e4', ponder: 'e7e5' })
  })

  it('lê o lance sem ponder', () => {
    expect(lerBestmove('bestmove g1f3')).toEqual({ lance: 'g1f3' })
  })

  it('retorna undefined sem lance e para outras linhas', () => {
    expect(lerBestmove('bestmove (none)')).toBeUndefined()
    expect(lerBestmove('info depth 1')).toBeUndefined()
  })
})
