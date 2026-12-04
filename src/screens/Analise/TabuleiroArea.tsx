import { Board } from '../../ui/Board'
import type { Orientacao } from './game'
import styles from './TabuleiroArea.module.css'

type Ponto = [number, number]

/** Centro de uma casa no viewBox 0 0 8 8, com a orientação aplicada. */
function centroCasa(casa: string, orientacao: Orientacao): Ponto {
  const coluna = casa.charCodeAt(0) - 97
  const linha = Number(casa.charAt(1))
  const x = orientacao === 'white' ? coluna : 7 - coluna
  const y = orientacao === 'white' ? 8 - linha : linha - 1
  return [x + 0.5, y + 0.5]
}

/**
 * Geometria da seta do melhor lance, copiada do mockup: haste até a base da ponta
 * e ponta triangular, medidas a partir do centro da casa de destino.
 */
export function geometriaSeta(de: string, para: string, orientacao: Orientacao) {
  const [x1, y1] = centroCasa(de, orientacao)
  const [x2, y2] = centroCasa(para, orientacao)
  const comprimento = Math.hypot(x2 - x1, y2 - y1)
  const ux = (x2 - x1) / comprimento
  const uy = (y2 - y1) / comprimento
  const px = -uy
  const py = ux
  const at = (distancia: number): Ponto => [x1 + ux * distancia, y1 + uy * distancia]
  const [hx, hy] = at(comprimento - 0.758)
  const [ax, ay] = [hx + px * 0.211, hy + py * 0.211]
  const [bx, by] = [hx - px * 0.211, hy - py * 0.211]
  const [tx, ty] = at(comprimento - 0.3)
  const [sx, sy] = at(comprimento - 0.806)
  return {
    haste: { x1, y1, x2: sx, y2: sy },
    ponta: [
      [tx, ty],
      [ax, ay],
      [bx, by],
    ] as Ponto[],
  }
}

export interface TabuleiroAreaProps {
  fen: string
  orientacao: Orientacao
  lastMove?: [string, string]
  label: string
  /** Seta do melhor lance, quando o motor já analisou a posição. */
  seta?: { de: string; para: string }
}

/** Tabuleiro com a seta do melhor lance por cima. */
export function TabuleiroArea({ fen, orientacao, lastMove, label, seta }: TabuleiroAreaProps) {
  const geometria = seta ? geometriaSeta(seta.de, seta.para, orientacao) : null
  return (
    <div className={styles.area}>
      <Board fen={fen} orientation={orientacao} lastMove={lastMove} label={label}>
        {geometria && (
          <svg aria-hidden="true" viewBox="0 0 8 8" className={styles.seta}>
            <line
              x1={geometria.haste.x1.toFixed(2)}
              y1={geometria.haste.y1.toFixed(2)}
              x2={geometria.haste.x2.toFixed(2)}
              y2={geometria.haste.y2.toFixed(2)}
              className={styles.haste}
              strokeWidth="0.17"
              strokeLinecap="round"
            />
            <polygon
              points={geometria.ponta.map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`).join(' ')}
              className={styles.ponta}
            />
          </svg>
        )}
      </Board>
    </div>
  )
}
