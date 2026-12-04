import { useLocale, useT } from '../i18n'
import common from '../i18n/common'
import { cx } from './cx'
import styles from './LangToggle.module.css'

/** Botão PT / EN: o idioma ativo fica em cor de tinta, o outro em cinza. */
export function LangToggle({ className }: { className?: string }) {
  const t = useT(common)
  const { locale, setLocale } = useLocale()
  return (
    <button
      type="button"
      aria-label={t('header.idioma')}
      className={cx(styles.lang, className)}
      onClick={() => setLocale(locale === 'pt' ? 'en' : 'pt')}
    >
      <span className={locale === 'pt' ? styles.on : undefined}>PT</span> /{' '}
      <span className={locale === 'en' ? styles.on : undefined}>EN</span>
    </button>
  )
}
