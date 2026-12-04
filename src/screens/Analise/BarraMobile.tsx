import { useT } from '../../i18n'
import analise from '../../i18n/analise'
import { navigate } from '../../app/router'
import type { PartidaDados } from './fixtures'
import { Icone } from './Icones'
import styles from './BarraMobile.module.css'

export interface BarraMobileProps {
  dados: PartidaDados
  onVirar: () => void
}

/** Barra superior do celular: voltar, título, abertura e virar o tabuleiro. */
export function BarraMobile({ dados, onVirar }: BarraMobileProps) {
  const t = useT(analise)
  return (
    <header className={styles.barra}>
      <button
        type="button"
        aria-label={t('voltar')}
        className={styles.voltar}
        onClick={() => navigate('/biblioteca')}
      >
        <Icone nome="voltar" tamanho={20} />
      </button>
      <div className={styles.centro}>
        <div className={styles.titulo}>
          {t('tituloCurto', { brancas: dados.brancas, pretas: dados.pretasCurto })}
        </div>
        <div className={styles.meta}>
          <span className={styles.destaque}>{dados.eco}</span> {dados.abertura} ·{' '}
          <span className={styles.destaque}>{dados.resultado}</span>
        </div>
      </div>
      <button type="button" aria-label={t('virar')} className={styles.virar} onClick={onVirar}>
        <Icone nome="virar" />
      </button>
    </header>
  )
}
