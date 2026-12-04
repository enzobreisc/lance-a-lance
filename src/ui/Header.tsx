import type { ReactNode } from 'react'
import { useT } from '../i18n'
import common, { type CommonKey } from '../i18n/common'
import { navigate } from '../app/router'
import { PARTIDA_EXEMPLO_ID } from '../fixtures/partida'
import { Button } from './Button'
import { cx } from './cx'
import { LangToggle } from './LangToggle'
import { Logo } from './Logo'
import styles from './Header.module.css'

const ANALISE_PADRAO = `#/partida/${PARTIDA_EXEMPLO_ID}`

export type NavKey = 'biblioteca' | 'aberturas' | 'analise'

export interface HeaderUser {
  nome: string
  /** Origem da conta, exibida depois do nome (ex.: Lichess). */
  fonte: string
}

export interface HeaderProps {
  /** Item de navegação ativo. Sem ele, a nav não aparece (Início e Importando). */
  active?: NavKey
  /** Usuário conectado. Sem ele, não aparecem o nome nem o botão Importar. */
  user?: HeaderUser
  /** Destino do link Análise. Padrão: a partida de exemplo. */
  analiseHref?: string
  /** Mostra a barra do celular (logo + lado direito). Padrão: true. */
  mobileBar?: boolean
  /**
   * Conteúdo do lado direito da barra do celular. Sem prop, mostra PT / EN.
   * `null` esconde tudo (Biblioteca e Aberturas no celular).
   */
  mobileEnd?: ReactNode
}

const NAV: { key: NavKey; href: string; label: CommonKey }[] = [
  { key: 'biblioteca', href: '#/biblioteca', label: 'nav.biblioteca' },
  { key: 'aberturas', href: '#/aberturas', label: 'nav.aberturas' },
  { key: 'analise', href: ANALISE_PADRAO, label: 'nav.analise' },
]

/** Cabeçalho do desktop, com a barra compacta do celular. Use em todas as telas. */
export function Header({ active, user, analiseHref, mobileEnd, mobileBar = true }: HeaderProps) {
  const t = useT(common)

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
                  href={item.key === 'analise' && analiseHref ? analiseHref : item.href}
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
          {user && (
            <>
              <span className={styles.user}>
                <span className={styles.userName}>{user.nome}</span>{' '}
                {t('header.fonte', { fonte: user.fonte })}
              </span>
              <Button variant="secondary" onClick={() => navigate('/')}>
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
