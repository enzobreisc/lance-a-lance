import { useT } from '../../i18n'
import analise from '../../i18n/analise'
import { cx } from '../../ui/cx'
import type { Classe } from './fixtures'
import { Classificacao } from './Classificacao'
import styles from './LanceAtual.module.css'

export interface LanceAtualProps {
  variante: 'desk' | 'mob'
  /** Rótulo do lance, ex.: "9... b5". */
  rotulo: string
  classe?: Classe
  /** Avaliação antes → depois, já formatada; "—" enquanto não há análise. */
  avaliacao: string
  comentario?: string
  /** Melhor lance da posição (só no celular): texto e profundidade. */
  melhor?: { lance: string; profundidade: number }
}

/** Cartão do lance atual. O celular acrescenta a linha do melhor lance. */
export function LanceAtual({
  variante,
  rotulo,
  classe,
  avaliacao,
  comentario,
  melhor,
}: LanceAtualProps) {
  const t = useT(analise)
  return (
    <section className={cx(styles.cartao, variante === 'mob' && styles.mob)}>
      {variante === 'desk' && <h2 className={styles.titulo}>{t('lanceAtual')}</h2>}
      <div className={styles.linha}>
        {classe && <Classificacao classe={classe} card />}
        <span className={styles.rotulo}>{rotulo}</span>
        <span className={styles.avaliacao}>{avaliacao}</span>
      </div>
      {comentario && <p className={styles.comentario}>{comentario}</p>}
      {melhor && (
        <div className={styles.melhor}>
          {t('melhorDe')} <span className={styles.melhorLance}>{melhor.lance}</span>{' '}
          {t('profDe', { profundidade: melhor.profundidade })}
        </div>
      )}
    </section>
  )
}
