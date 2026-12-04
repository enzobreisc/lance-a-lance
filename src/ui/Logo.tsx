import { useT } from '../i18n'
import common from '../i18n/common'
import { cx } from './cx'
import styles from './Logo.module.css'

export interface LogoProps {
  /** `md` é o cabeçalho de desktop (24px); `sm` é o da barra do celular (21px). */
  size?: 'md' | 'sm'
  className?: string
}

/** Logo "casa a1": a palavra lance, um quadrado verde com o "a", e lance de novo. */
export function Logo({ size = 'md', className }: LogoProps) {
  const t = useT(common)
  return (
    <span
      role="img"
      aria-label={t('logo')}
      className={cx(styles.logo, size === 'sm' && styles.sm, className)}
    >
      lance
      <span className={styles.mark}>a</span>
      lance
    </span>
  )
}
