import { useT } from '../../i18n'
import analise, { type AnaliseKey } from '../../i18n/analise'
import type { Classe } from './fixtures'
import { cx } from '../../ui/cx'
import styles from './Classificacao.module.css'

const SIMBOLO: Record<Classe, string> = { grave: '??', erro: '?', imp: '?!', forte: '!' }

/** Selo de classificação do lance (??, ?, ?!, !), com o nome acessível traduzido. */
export function Classificacao({ classe, card = false }: { classe: Classe; card?: boolean }) {
  const t = useT(analise)
  const nome = t(`classe.${classe}` as AnaliseKey)
  return (
    <span
      title={nome}
      aria-label={nome}
      className={cx(styles.badge, card && styles.badgeCard, styles[classe])}
    >
      {SIMBOLO[classe]}
    </span>
  )
}
