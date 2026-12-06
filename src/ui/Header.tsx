import type { ReactNode } from 'react'
import { useT } from '../i18n'
import common, { type CommonKey } from '../i18n/common'
import { navigate } from '../app/router'
import { useLote } from '../dados/lote'
import loteTextos from '../i18n/lote'
import { Button } from './Button'
import { cx } from './cx'
import { LangToggle } from './LangToggle'
import { Logo } from './Logo'
import styles from './Header.module.css'

export type NavKey = 'inicio' | 'partidas' | 'perfil'

export interface HeaderUser {
  nome: string
  /** Origem da conta, exibida depois do nome (ex.: Lichess). */
  fonte: string
}

export interface HeaderProps {
  /** Item de navegação ativo. Sem ele, a nav não aparece (Importando e o primeiro acesso). */
  active?: NavKey
  /** Usuário conectado. Sem ele, não aparecem o nome nem o botão Importar. */
  user?: HeaderUser
  /** Mostra a barra do celular (logo + lado direito). Padrão: true. */
  mobileBar?: boolean
  /**
   * Conteúdo do lado direito da barra do celular. Sem prop, mostra PT / EN.
   * `null` esconde tudo (Biblioteca e Aberturas no celular).
   */
  mobileEnd?: ReactNode
}

const NAV: { key: NavKey; href: string; label: CommonKey }[] = [
  { key: 'inicio', href: '#/', label: 'nav.inicio' },
  { key: 'partidas', href: '#/biblioteca', label: 'nav.partidas' },
  { key: 'perfil', href: '#/perfil', label: 'nav.perfil' },
]

/** Cabeçalho do desktop, com a barra compacta do celular. Use em todas as telas. */
export function Header({ active, user, mobileEnd, mobileBar = true }: HeaderProps) {
  const t = useT(common)
  const tLote = useT(loteTextos)
  const lote = useLote()

  return (
    <header className={cx(styles.header, !mobileBar && styles.hideOnMobile)}>
      <div className={styles.desktop}>
        <div className={styles.brand}>
          <Logo />
        </div>
        {active && (
          <nav aria-label={t('nav.principal')} className={styles.nav}>
            {NAV.map((item) => {
              const current = item.key === active
              return (
                <a
                  key={item.key}
                  href={item.href}
                  aria-current={current ? 'page' : undefined}
                  className={current ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink}
                >
                  {t(item.label)}
                </a>
              )
            })}
          </nav>
        )}
        <div className={styles.end}>
          {lote.fase !== 'ociosa' && (
            <a href="#/biblioteca" className={styles.pilula}>
              {tLote(lote.fase === 'pausada' ? 'pilula.pausada' : 'pilula', {
                feitas: lote.feitas + lote.erros,
                total: lote.total,
              })}
            </a>
          )}
          {user && (
            <>
              <span className={styles.user}>
                <span className={styles.userName}>{user.nome}</span>{' '}
                {t('header.fonte', { fonte: user.fonte })}
              </span>
              <Button variant="secondary" onClick={() => navigate('/importar')}>
                {t('header.importar')}
              </Button>
            </>
          )}
          <LangToggle />
        </div>
      </div>

      <div className={styles.mobile}>
        <div className={styles.mobileBrand}>
          <Logo size="sm" />
        </div>
        {mobileEnd === undefined ? <LangToggle className={styles.mobileLang} /> : mobileEnd}
      </div>
    </header>
  )
}
