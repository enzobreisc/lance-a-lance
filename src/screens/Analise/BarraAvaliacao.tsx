import { useLocale, useT } from '../../i18n'
import analise from '../../i18n/analise'
import { formatarAvaliacao, formatarAvaliacaoAria, percentualBrancas } from './game'
import styles from './BarraAvaliacao.module.css'

export interface BarraAvaliacaoProps {
  /** Avaliação em peões, ou nulo enquanto o meio-lance não foi analisado. */
  avaliacao: number | null
  /** Mate em N das brancas, quando a posição tem mate: o texto mostra "M3" no lugar de ±10. */
  mate?: number
  /** `desk` é a barra vertical ao lado do tabuleiro; `mob` é a horizontal acima dele. */
  variante: 'desk' | 'mob'
}

/** Barra de avaliação: as duas variantes ficam no DOM, e o CSS mostra uma delas. */
export function BarraAvaliacao({ avaliacao, mate, variante }: BarraAvaliacaoProps) {
  const t = useT(analise)
  const { locale } = useLocale()
  const brancas = avaliacao === null ? 50 : percentualBrancas(avaliacao)
  const pretas = Math.round(100 - brancas)
  const brancasArred = Math.round(brancas)
  const texto = formatarAvaliacao(avaliacao, mate)
  const textoAria = formatarAvaliacaoAria(avaliacao, locale, mate)
  const absoluto = avaliacao === null ? '' : textoAria.replace(/^[+−]/, '')
  const rotulo =
    avaliacao === null
      ? t('barraSem')
      : avaliacao < 0
        ? t('barraPretas', { avaliacao: absoluto })
        : t('barraBrancas', { avaliacao: textoAria })

  if (variante === 'desk') {
    return (
      <div role="img" aria-label={rotulo} className={styles.vertical}>
        <span className={styles.preta} style={{ flex: `0 0 ${pretas}%` }} />
        <span className={styles.branca}>
          <span className={styles.rotuloVertical}>{texto}</span>
        </span>
      </div>
    )
  }

  return (
    <div role="img" aria-label={rotulo} className={styles.horizontal}>
      <span className={styles.barra}>
        <span className={styles.branca} style={{ flex: `0 0 ${brancasArred}%` }} />
        <span className={styles.preta} />
      </span>
      <span className={styles.valor}>{texto}</span>
    </div>
  )
}
