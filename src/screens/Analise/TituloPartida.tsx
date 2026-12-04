import { useT } from '../../i18n'
import analise from '../../i18n/analise'
import type { PartidaDados } from './fixtures'
import styles from './TituloPartida.module.css'

/** Cabeçalho do desktop: trilha, título e metadados da partida. */
export function TituloPartida({
  dados,
  lancesTotal,
}: {
  dados: PartidaDados
  lancesTotal: number
}) {
  const t = useT(analise)
  return (
    <div className={styles.bloco}>
      <div className={styles.trilha}>{dados.trilha ?? t('trilha')}</div>
      <h1 className={styles.titulo}>
        {t('titulo', { brancas: dados.brancas, pretas: dados.pretas })}
      </h1>
      <div className={styles.meta}>
        <span>
          <span className={styles.destaque}>{dados.eco}</span> {dados.abertura}
        </span>
        <span>
          {[dados.local, dados.ano]
            .filter((parte) => parte !== undefined && parte !== '')
            .join(', ')}
        </span>
        {dados.evento && <span>{dados.evento}</span>}
        <span className={styles.destaque}>{dados.resultado}</span>
        <span>{t('lancesTotal', { n: lancesTotal })}</span>
      </div>
    </div>
  )
}
