import { lote, useLote } from '../dados/lote'
import { useT } from '../i18n'
import loteTextos from '../i18n/lote'
import { Button } from './Button'
import styles from './BarraLote.module.css'

/** Minutos arredondados para cima; abaixo de um minuto a frase muda. */
export function minutosRestantes(segundos: number): number {
  return Math.max(1, Math.ceil(segundos / 60))
}

/**
 * Faixa de progresso do lote, com pausar e cancelar. Some quando não há lote.
 * Canvas: `design/telas-0.2/LoteProgresso.dc.html`.
 */
export function BarraLote() {
  const t = useT(loteTextos)
  const estado = useLote()
  if (estado.fase === 'ociosa') return null
  const pausada = estado.fase === 'pausada'
  const feitas = estado.feitas + estado.erros
  const percentual = estado.total === 0 ? 0 : Math.round((feitas / estado.total) * 100)
  return (
    <section className={styles.faixa} aria-label={t('progressoRotulo')}>
      <div className={styles.texto}>
        <p className={styles.linha}>
          <span className={styles.estado}>{t(pausada ? 'pausada' : 'analisando')}</span>{' '}
          <span className={styles.numero}>
            {t('progresso.de', { feitas, total: estado.total })}
          </span>
          {!pausada && (
            <span className={styles.faltam}>
              {' · '}
              {estado.faltamSegundos < 60
                ? t('progresso.faltamPouco')
                : t('progresso.faltam', { min: minutosRestantes(estado.faltamSegundos) })}
            </span>
          )}
        </p>
        <p className={styles.nota}>{t('progresso.nota')}</p>
        <div
          role="progressbar"
          aria-label={t('progressoRotulo')}
          aria-valuemin={0}
          aria-valuemax={estado.total}
          aria-valuenow={feitas}
          className={styles.trilho}
        >
          <span className={styles.preenchido} style={{ width: `${percentual}%` }} />
        </div>
      </div>
      <div className={styles.acoes}>
        <Button
          variant="secondary"
          size={40}
          onClick={() => (pausada ? void lote().continuar() : lote().pausar())}
        >
          {t(pausada ? 'continuar' : 'pausar')}
        </Button>
        <Button variant="link" size={40} onClick={() => void lote().cancelar()}>
          {t('cancelarLote')}
        </Button>
      </div>
    </section>
  )
}
