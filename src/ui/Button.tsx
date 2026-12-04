import type { ButtonHTMLAttributes } from 'react'
import { cx } from './cx'
import styles from './Button.module.css'

/** Alturas usadas nos mockups: 36 (link), 40, 44 e 48. */
export type ButtonSize = 36 | 40 | 44 | 48

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * `primary` é verde e preenchido; `secondary` tem borda e fundo de superfície;
   * `link` é texto sublinhado, sem fundo nem borda.
   */
  variant?: 'primary' | 'secondary' | 'link'
  /** Altura em px. Padrão: 40. */
  size?: ButtonSize
  /** Ocupa a largura toda do contêiner (`width: 100%`). */
  block?: boolean
  className?: string
}

const SIZE_CLASS: Record<ButtonSize, string> = {
  36: styles.s36 ?? '',
  40: styles.s40 ?? '',
  44: styles.s44 ?? '',
  48: styles.s48 ?? '',
}

export function Button({
  variant = 'primary',
  size = 40,
  block = false,
  className,
  type = 'button',
  ...rest
}: ButtonProps) {
  const variantClass =
    variant === 'primary'
      ? styles.primary
      : variant === 'secondary'
        ? styles.secondary
        : styles.link
  return (
    <button
      type={type}
      className={cx(
        styles.button,
        variantClass,
        SIZE_CLASS[size],
        block && styles.block,
        className,
      )}
      {...rest}
    />
  )
}
