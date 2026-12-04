import { Chess } from 'chess.js'
import type { Cor, Jogador, Partida } from '../types'
import {
  corDoUsuario,
  hashTexto,
  inicioUtc,
  type Placar,
  ratingDe,
  resultadoDoPlacar,
  valorUtil,
} from './comum'
import { interpretarControle } from './ritmo'

/** Um jogo de PGN já lido, com lances em SAN e cabeçalhos. */
export interface JogoPgn {
  /** Texto normalizado do jogo (base do id). */
  texto: string
  cabecalhos: Record<string, string>
  lances: string[]
  placar: Placar
}

/**
 * Lê um jogo. `undefined` quando o texto não é um PGN válido de xadrez padrão, quando tem posição
 * inicial própria (tag FEN ou SetUp "1") ou quando o Result é inválido.
 */
export function analisarJogo(texto: string): JogoPgn | undefined {
  const normalizado = normalizarTexto(texto)
  const xadrez = new Chess()
  try {
    xadrez.loadPgn(normalizado)
  } catch {
    return undefined
  }
  const cabecalhos = xadrez.getHeaders()
  if (cabecalhos.FEN !== undefined || cabecalhos.SetUp === '1') return undefined
  // Variantes (Three-check, King of the Hill, From Position...) começam na posição padrão mas não
  // são xadrez padrão: fora. 'Chess' é o nome antigo do padrão, então entra.
  const variante = (cabecalhos.Variant ?? 'Standard').trim().toLowerCase()
  if (variante !== 'standard' && variante !== 'chess') return undefined
  const placar = cabecalhos.Result ?? '*'
  if (!ehPlacar(placar)) return undefined
  return { texto: normalizado, cabecalhos, lances: xadrez.history(), placar }
}

/**
 * Separa um arquivo com vários jogos. Um jogo começa numa linha de tag `[...]` que vem depois de
 * lances, então funciona com ou sem linha em branco entre os jogos. Comentários `{...}` não
 * encerram um jogo.
 */
export function dividirPgn(texto: string): string[] {
  const jogos: string[] = []
  let atual: string[] = []
  let emLances = false
  let profundidade = 0
  for (const linha of normalizarTexto(texto).split('\n')) {
    const limpa = linha.trim()
    if (profundidade === 0 && limpa.startsWith('[')) {
      if (emLances) {
        jogos.push(atual.join('\n'))
        atual = []
        emLances = false
      }
    } else if (limpa !== '') {
      emLances = true
    }
    atual.push(linha)
    for (const caractere of limpa) {
      if (caractere === '{') profundidade++
      if (caractere === '}') profundidade = Math.max(0, profundidade - 1)
    }
  }
  if (atual.join('').trim() !== '') jogos.push(atual.join('\n'))
  return jogos
}

/**
 * Lê um arquivo PGN com vários jogos.
 *
 * - `usuario` omitido: usa o nome que aparece em mais jogos válidos (case-insensitive; o nome
 *   devolvido é a primeira grafia encontrada).
 * - Vão para `ignoradas`: jogos com posição inicial própria, com Result `*` (não terminados), sem
 *   lances, ilegíveis, e jogos em que o usuário não joga.
 * - Sem TimeControl: tempo `'?'` e ritmo clássica.
 * - Data: UTCDate + UTCTime quando existem; senão, a tag Date como meia-noite UTC; senão ausente.
 */
export function lerPgn(
  texto: string,
  usuario?: string,
): { partidas: Partida[]; usuario: string; ignoradas: number } {
  const validos: JogoPgn[] = []
  let ignoradas = 0
  for (const bruto of dividirPgn(texto)) {
    if (bruto.trim() === '') continue
    const jogo = analisarJogo(bruto)
    if (!jogo || jogo.placar === '*' || jogo.lances.length === 0) {
      ignoradas++
      continue
    }
    validos.push(jogo)
  }

  const nome = usuario?.trim() || nomeMaisFrequente(validos)
  const partidas: Partida[] = []
  for (const jogo of validos) {
    const cor = corDoUsuario(jogo.cabecalhos.White, jogo.cabecalhos.Black, nome)
    if (!cor) {
      ignoradas++
      continue
    }
    partidas.push(montarPartida(jogo, cor))
  }
  return { partidas, usuario: nome, ignoradas }
}

function montarPartida(jogo: JogoPgn, cor: Cor): Partida {
  const c = jogo.cabecalhos
  const controle = interpretarControle(c.TimeControl)
  const partida: Partida = {
    id: `pgn:${hashTexto(jogo.texto)}`,
    fonte: 'pgn',
    inicio: inicioPgn(c),
    brancas: jogador(c.White, c.WhiteElo),
    pretas: jogador(c.Black, c.BlackElo),
    cor,
    placar: jogo.placar,
    resultado: resultadoDoPlacar(jogo.placar, cor),
    tempo: controle.tempo,
    ritmo: controle.ritmo,
    lances: jogo.lances,
  }
  const evento = valorUtil(c.Event)
  const local = valorUtil(c.Site)
  if (evento) partida.evento = evento
  if (local) partida.local = local
  return partida
}

function jogador(nome: string | undefined, rating: string | undefined): Jogador {
  const jogadorLido: Jogador = { nome: valorUtil(nome) ?? '?' }
  const elo = ratingDe(rating)
  if (elo !== undefined) jogadorLido.rating = elo
  return jogadorLido
}

function inicioPgn(c: Record<string, string>): number | undefined {
  const utc = inicioUtc(c.UTCDate, c.UTCTime)
  if (utc !== undefined) return utc
  const d = /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(c.Date ?? '')
  return d ? Date.UTC(Number(d[1]), Number(d[2]) - 1, Number(d[3])) : undefined
}

function nomeMaisFrequente(jogos: JogoPgn[]): string {
  const contagem = new Map<string, { nome: string; vezes: number }>()
  for (const jogo of jogos) {
    for (const bruto of [jogo.cabecalhos.White, jogo.cabecalhos.Black]) {
      const nome = valorUtil(bruto)
      if (!nome) continue
      const chave = nome.toLowerCase()
      const atual = contagem.get(chave)
      if (atual) atual.vezes++
      else contagem.set(chave, { nome, vezes: 1 })
    }
  }
  let melhor: { nome: string; vezes: number } | undefined
  for (const entrada of contagem.values()) {
    if (!melhor || entrada.vezes > melhor.vezes) melhor = entrada
  }
  return melhor?.nome ?? ''
}

function normalizarTexto(texto: string): string {
  return texto
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((linha) => linha.trimEnd())
    .join('\n')
    .trim()
}

function ehPlacar(valor: string): valor is Placar {
  return valor === '1-0' || valor === '0-1' || valor === '1/2-1/2' || valor === '*'
}
