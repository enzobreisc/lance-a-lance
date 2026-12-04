import { useT } from '../../i18n'
import analise from '../../i18n/analise'
import { cx } from '../../ui/cx'
import { classeEm, posicaoEm, sanLocal, type PartidaMontada } from './game'
import { Classificacao } from './Classificacao'
import styles from './ListaLances.module.css'

export interface ListaLancesProps {
  partida: PartidaMontada
  ply: number
  analisadas: number
  onIr: (ply: number) => void
}

/** Lista de lances do desktop, em pares brancas/pretas, com o lance atual destacado. */
export function ListaLances({ partida, ply, analisadas, onIr }: ListaLancesProps) {
  const t = useT(analise)
  const linhas = Math.ceil(partida.total / 2)
  const emAnalise = analisadas < partida.total

  function celula(meio: number) {
    if (meio > partida.total) return <span className={styles.celula} />
    const san = posicaoEm(partida, meio).san ?? ''
    const classe = classeEm(partida, meio, analisadas)
    const pendente = meio > analisadas
    return (
      <button
        type="button"
        aria-current={meio === ply ? 'step' : undefined}
        className={cx(styles.celula, meio === ply && styles.atual, pendente && styles.pendente)}
        onClick={() => onIr(meio)}
      >
        <span>{sanLocal(san, t)}</span>
        {classe && <Classificacao classe={classe} />}
      </button>
    )
  }

  return (
    <section className={styles.cartao}>
      <h2 className={styles.titulo}>{t('listaLances')}</h2>
      <div className={emAnalise ? styles.janelaAnalise : styles.janela}>
        <div className={styles.lista}>
          {Array.from({ length: linhas }, (_, i) => (
            <div key={i} className={styles.linha}>
              <span className={styles.numero}>{i + 1}.</span>
              {celula(2 * i + 1)}
              {celula(2 * i + 2)}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
