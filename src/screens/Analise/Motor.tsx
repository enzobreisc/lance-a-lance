import { useLocale, useT } from '../../i18n'
import analise from '../../i18n/analise'
import { formatarAvaliacao, sanLocal } from './game'
import type { LinhaMotorDados } from './fixtures'
import styles from './Motor.module.css'

/** Estado "Analisando": progresso do motor. No celular não tem título próprio. */
export function ProgressoMotor({
  variante,
  analisadas,
  total,
  lancesTotal,
  profundidade,
  segundosPorLance,
  titulo,
  faltam,
  onParar,
  parado,
}: {
  variante: 'desk' | 'mob'
  analisadas: number
  total: number
  lancesTotal: number
  profundidade: number
  segundosPorLance: number
  /** Título do cartão no desktop, ex.: "Stockfish 17 · no navegador". */
  titulo: string
  /** Texto do rodapé: quanto falta, estimado ou o da fixture. */
  faltam: string
  onParar: () => void
  parado: boolean
}) {
  const t = useT(analise)
  const { locale } = useLocale()
  const atual = Math.ceil(analisadas / 2)
  const segundos = segundosPorLance.toLocaleString(locale === 'pt' ? 'pt-BR' : 'en', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  const percentual = (analisadas / total) * 100

  const linha = (
    <div className={styles.linhaTitulo}>
      <span className={variante === 'desk' ? styles.tituloDesk : styles.tituloMob}>
        {t('analisandoLance')} <span className={styles.numero}>{atual}</span> {t('de')}{' '}
        <span className={styles.numero}>{lancesTotal}</span>
      </span>
      <span className={styles.profundidade}>
        {t('profundidadeAnalise', { profundidade, segundos })}
      </span>
    </div>
  )

  const cartao = (
    <div className={styles.corpo}>
      {linha}
      <div
        role="progressbar"
        aria-label={t('progressoAnalise')}
        aria-valuenow={analisadas}
        aria-valuemin={0}
        aria-valuemax={total}
        className={styles.trilho}
      >
        <span className={styles.preenchido} style={{ width: `${percentual}%` }} />
      </div>
      <div className={styles.rodape}>
        <span>{faltam}</span>
        <button type="button" className={styles.parar} onClick={onParar} disabled={parado}>
          {t('parar')}
        </button>
      </div>
    </div>
  )

  if (variante === 'mob') {
    return <section className={styles.cartaoMob}>{cartao}</section>
  }
  return (
    <section className={styles.cartao}>
      <div className={styles.cabecalho}>
        <h2 className={styles.titulo}>{titulo}</h2>
      </div>
      {cartao}
    </section>
  )
}

/** Linhas do motor para a posição atual (só no desktop). */
export function LinhasMotor({
  titulo,
  profundidade,
  linhas,
}: {
  titulo: string
  profundidade: number
  linhas: LinhaMotorDados[]
}) {
  const t = useT(analise)
  return (
    <section className={styles.cartao}>
      <div className={styles.cabecalho}>
        <h2 className={styles.titulo}>{titulo}</h2>
        <span className={styles.profundidade}>
          {linhas.length === 1
            ? t('profundidadeLinha', { profundidade })
            : t('profundidadeLinhas', { profundidade, linhas: linhas.length })}
        </span>
      </div>
      <div className={styles.lista}>
        {linhas.map((linha, indice) => (
          <div key={indice} className={styles.linha}>
            <span className={indice === 0 ? styles.avaliacaoMelhor : styles.avaliacao}>
              {formatarAvaliacao(linha.avaliacao, linha.mate)}
            </span>
            <span className={indice === 0 ? styles.pv : styles.pvSecundaria}>
              {linha.pv
                .split(' ')
                .map((token) => (/^\d+\.+$/.test(token) ? token : sanLocal(token, t)))
                .join(' ')}
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
