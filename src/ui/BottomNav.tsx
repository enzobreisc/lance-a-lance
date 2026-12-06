import { useT } from '../i18n'
import common, { type CommonKey } from '../i18n/common'
import { cx } from './cx'
import styles from './BottomNav.module.css'

export type BottomNavKey = 'inicio' | 'partidas' | 'perfil'

const ITEMS: { key: BottomNavKey; href: string; label: CommonKey }[] = [
  { key: 'inicio', href: '#/', label: 'nav.inicio' },
  { key: 'partidas', href: '#/biblioteca', label: 'nav.partidas' },
  { key: 'perfil', href: '#/perfil', label: 'nav.perfil' },
]

function Icon({ name }: { name: BottomNavKey }) {
  const svgProps = {
    'aria-hidden': true,
    width: 20,
    height: 20,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className: styles.icon,
  } as const
  switch (name) {
    case 'inicio':
      return (
        <svg {...svgProps}>
          <path d="M4 11l8-7 8 7" />
          <path d="M6 10v10h12V10" />
        </svg>
      )
    case 'partidas':
      return (
        <svg {...svgProps}>
          <line x1="8" y1="6" x2="20" y2="6" />
          <line x1="8" y1="12" x2="20" y2="12" />
          <line x1="8" y1="18" x2="20" y2="18" />
          <line x1="4" y1="6" x2="4.01" y2="6" />
          <line x1="4" y1="12" x2="4.01" y2="12" />
          <line x1="4" y1="18" x2="4.01" y2="18" />
        </svg>
      )
    case 'perfil':
      return (
        <svg {...svgProps}>
          <line x1="4" y1="20" x2="4" y2="10" />
          <line x1="10" y1="20" x2="10" y2="4" />
          <line x1="16" y1="20" x2="16" y2="13" />
          <line x1="22" y1="20" x2="2" y2="20" />
        </svg>
      )
  }
}

/** Navegação inferior do celular (Início, Partidas, Perfil). Some no desktop. */
export function BottomNav({ active }: { active: BottomNavKey }) {
  const t = useT(common)
  return (
    <nav aria-label={t('nav.principal')} className={styles.nav}>
      {ITEMS.map((item) => {
        const current = item.key === active
        return (
          <a
            key={item.key}
            href={item.href}
            aria-current={current ? 'page' : undefined}
            className={cx(styles.link, current && styles.active)}
          >
            <Icon name={item.key} />
            {t(item.label)}
          </a>
        )
      })}
    </nav>
  )
}
