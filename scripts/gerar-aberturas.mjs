/**
 * Gera src/core/aberturas/base.json a partir da base de aberturas do Lichess.
 *
 * Fonte: https://raw.githubusercontent.com/lichess-org/chess-openings/master/ (a.tsv … e.tsv)
 * Licença da fonte: CC0 1.0 (domínio público). Os nomes são dados, não traduzidos.
 *
 * Uso: node scripts/gerar-aberturas.mjs
 * Saída: { "<epd>": ["<eco>", "<nome>"] }, com EPD = os quatro primeiros campos do FEN.
 * Quando duas linhas chegam ao mesmo EPD, vale a primeira (ordem dos arquivos).
 */
/* global console, fetch, Buffer, URL */
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Chess } from 'chess.js'

const ORIGEM = 'https://raw.githubusercontent.com/lichess-org/chess-openings/master/'
const ARQUIVOS = ['a', 'b', 'c', 'd', 'e'].map((letra) => `${letra}.tsv`)
const SAIDA = fileURLToPath(new URL('../src/core/aberturas/base.json', import.meta.url))

/** Remove números de lance e resultados de uma linha PGN, deixando só os lances em SAN. */
function lancesDoPgn(pgn) {
  return pgn
    .split(/\s+/)
    .filter(
      (token) => token !== '' && !/^\d+\.+$/.test(token) && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(token),
    )
}

/** Os quatro primeiros campos do FEN. */
function epdDoFen(fen) {
  return fen.split(' ').slice(0, 4).join(' ')
}

const base = {}
let linhas = 0
let repetidas = 0
let invalidas = 0

for (const arquivo of ARQUIVOS) {
  const resposta = await fetch(ORIGEM + arquivo)
  if (!resposta.ok) throw new Error(`Falha ao baixar ${arquivo}: HTTP ${resposta.status}`)
  const texto = await resposta.text()

  for (const linha of texto.split('\n')) {
    const colunas = linha.replace(/\r$/, '').split('\t')
    if (colunas.length < 3 || colunas[0] === 'eco') continue
    const [eco, nome, pgn] = colunas
    linhas++

    const partida = new Chess()
    let valida = true
    for (const san of lancesDoPgn(pgn)) {
      try {
        partida.move(san)
      } catch {
        valida = false
        break
      }
    }
    if (!valida) {
      invalidas++
      console.warn(`Linha inválida ignorada (${arquivo}): ${eco} ${nome}`)
      continue
    }

    const epd = epdDoFen(partida.fen())
    if (epd in base) {
      repetidas++
      continue
    }
    base[epd] = [eco, nome]
  }
}

const json = JSON.stringify(base) + '\n'
writeFileSync(SAIDA, json)

console.log(`Linhas lidas: ${linhas}`)
console.log(
  `Entradas: ${Object.keys(base).length} (repetidas ignoradas: ${repetidas}, inválidas: ${invalidas})`,
)
console.log(`Tamanho: ${(Buffer.byteLength(json) / 1024).toFixed(1)} KiB em ${SAIDA}`)
