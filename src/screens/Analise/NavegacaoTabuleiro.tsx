import { useT } from '../../i18n'
import analise from '../../i18n/analise'
import { cx } from '../../ui/cx'
import { Icone } from './Icones'
import styles from './NavegacaoTabuleiro.module.css'

export interface NavegacaoTabuleiroProps {
  variante: 'desk' | 'mob'
  ply: number
  total: number
  primeiro: () => void
  anterior: () => void
  proximo: () => void
  ultimo: () => void
  onVirar: () => void
}

/** Botões de navegação. No desktop também mostram o contador e o botão de virar. */
export function NavegacaoTabuleiro({
  variante,
  ply,
  total,
  primeiro,
  anterior,
  proximo,
  ultimo,
  onVirar,
}: NavegacaoTabuleiroProps) {
  const t = useT(analise)
  const botoes = (
    <>
      <button type="button" aria-label={t('primeiro')} className={styles.botao} onClick={primeiro}>
        <Icone nome="primeiro" />
      </button>
      <button type="button" aria-label={t('anterior')} className={styles.botao} onClick={anterior}>
        <Icone nome="anterior" />
      </button>
      <button
        type="button"
        aria-label={t('proximo')}
        className={cx(styles.botao, styles.primario)}
        onClick={proximo}
      >
        <Icone nome="proximo" />
      </button>
      <button type="button" aria-label={t('ultimo')} className={styles.botao} onClick={ultimo}>
        <Icone nome="ultimo" />
      </button>
    </>
  )

  if (variante === 'mob') {
    return <div className={styles.mob}>{botoes}</div>
  }

  return (
    <div className={styles.desk}>
      {botoes}
      <span className={styles.contador}>{t('meioLance', { atual: ply, total })}</span>
      <span className={styles.virarArea}>
        <button type="button" aria-label={t('virar')} className={styles.botao} onClick={onVirar}>
          <Icone nome="virar" />
        </button>
      </span>
    </div>
  )
}
