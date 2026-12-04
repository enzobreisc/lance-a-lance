import type { ReactNode } from 'react'
import { cx } from './cx'
import styles from './ResultMark.module.css'

export interface ResultMarkProps {
  result: 'win' | 'draw' | 'loss'
  /** Texto ao lado do marcador, já traduzido (ex.: "Vitória"). */
  children: ReactNode
  className?: string
}

const DOT: Record<ResultMarkProps['result'], string> = {
  win: styles.win ?? '',
  draw: styles.draw ?? '',
  loss: styles.loss ?? '',
}

/** Marcador quadrado colorido (vitória, empate ou derrota) seguido do texto. */
export function ResultMark({ result, children, className }: ResultMarkProps) {
  return (
    <span className={cx(styles.mark, className)}>
      <span aria-hidden="true" className={cx(styles.dot, DOT[result])} />
      {children}
    </span>
  )
}
