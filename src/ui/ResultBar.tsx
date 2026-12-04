import { cx } from './cx'
import styles from './ResultBar.module.css'

export interface ResultBarProps {
  wins: number
  draws: number
  losses: number
  /** Texto acessível, já traduzido (ex.: "19 vitórias, 6 empates e 16 derrotas em 41 partidas"). */
  label: string
  /** `md` tem 10px de altura (padrão); `sm`, 8px (linhas compactas do celular). */
  size?: 'md' | 'sm'
  className?: string
}

/** Barra de vitórias, empates e derrotas, proporcional às contagens. */
export function ResultBar({ wins, draws, losses, label, size = 'md', className }: ResultBarProps) {
  return (
    <span
      role="img"
      aria-label={label}
      className={cx(styles.bar, size === 'sm' && styles.sm, className)}
    >
      <span className={styles.win} style={{ flex: `${wins} 0 0` }} />
      <span className={styles.draw} style={{ flex: `${draws} 0 0` }} />
      <span className={styles.loss} style={{ flex: `${losses} 0 0` }} />
    </span>
  )
}
