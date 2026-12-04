import { cx } from './cx'
import styles from './PieceSwatch.module.css'

export interface PieceSwatchProps {
  /** Cor da peça: branca ou preta. */
  color: 'white' | 'black'
  /** Texto acessível e tooltip, já traduzido (ex.: "Brancas"). */
  label: string
  className?: string
}

/** Quadradinho de 12px que indica a cor das peças em uma partida. */
export function PieceSwatch({ color, label, className }: PieceSwatchProps) {
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cx(styles.swatch, color === 'white' ? styles.white : styles.black, className)}
    />
  )
}
