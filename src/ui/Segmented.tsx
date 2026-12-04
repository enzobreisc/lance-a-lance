import type { ReactNode } from 'react'
import { cx } from './cx'
import styles from './Segmented.module.css'

export interface SegmentedOption<V extends string> {
  value: V
  label: ReactNode
}

export interface SegmentedProps<V extends string> {
  /** Nome acessível do grupo (aria-label do tablist). */
  label: string
  options: readonly SegmentedOption<V>[]
  value: V
  onChange: (value: V) => void
  /** Abas com padding de 14px em vez de 16px (usado na tela de Aberturas). */
  dense?: boolean
  className?: string
}

/** Controle segmentado (role tablist), usado para trocar fonte e cor. */
export function Segmented<V extends string>({
  label,
  options,
  value,
  onChange,
  dense = false,
  className,
}: SegmentedProps<V>) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cx(styles.group, dense && styles.dense, className)}
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={selected}
            className={cx(styles.tab, selected && styles.selected)}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
