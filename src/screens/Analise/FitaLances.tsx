import { useT } from '../../i18n'
import analise from '../../i18n/analise'
import { cx } from '../../ui/cx'
import { classeEm, posicaoEm, rotuloLance, sanLocal, type PartidaMontada } from './game'
import { Classificacao } from './Classificacao'
import styles from './FitaLances.module.css'

/** Fita horizontal de lances do celular: sete meio-lances em volta do atual. */
export function FitaLances({
  partida,
  ply,
  analisadas,
  onIr,
}: {
  partida: PartidaMontada
  ply: number
  analisadas: number
  onIr: (ply: number) => void
}) {
  const t = useT(analise)
  const inicio = Math.max(1, Math.min(ply - 3, partida.total - 6))
  const fim = Math.min(partida.total, inicio + 6)
  const indices = Array.from({ length: fim - inicio + 1 }, (_, i) => inicio + i)

  return (
    <div className={styles.fita}>
      {indices.map((meio) => {
        const posicao = posicaoEm(partida, meio)
        const classe = classeEm(partida, meio, analisadas)
        const texto = posicao.cor === 'w' ? rotuloLance(posicao, t) : sanLocal(posicao.san ?? '', t)
        return (
          <button
            key={meio}
            type="button"
            aria-current={meio === ply ? 'step' : undefined}
            className={cx(
              styles.item,
              meio === ply && styles.atual,
              meio > analisadas && styles.pendente,
            )}
            onClick={() => onIr(meio)}
          >
            <span>{texto}</span>
            {classe && <Classificacao classe={classe} />}
          </button>
        )
      })}
    </div>
  )
}
