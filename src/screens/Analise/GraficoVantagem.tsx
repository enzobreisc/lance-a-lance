import { cx } from '../../ui/cx'
import { limitarAvaliacao, type PartidaMontada } from './game'
import type { Classe } from './fixtures'
import classes from './Classificacao.module.css'
import styles from './GraficoVantagem.module.css'

const alturas = {
  desk: { final: styles.desk, analise: styles.deskAnalise },
  mob: { final: styles.mob, analise: styles.mobAnalise },
} as const

/** Escala do gráfico: 14 unidades por peão, zero no meio da altura (viewBox 330 x 160). */
const yDe = (avaliacao: number) => 80 - limitarAvaliacao(avaliacao) * 14

export interface GraficoVantagemProps {
  partida: PartidaMontada
  ply: number
  analisadas: number
  variante: 'desk' | 'mob'
  /** Texto acessível do gráfico, já traduzido. */
  label: string
}

/** Gráfico de vantagem, desenhado a partir das avaliações da partida. */
export function GraficoVantagem({
  partida,
  ply,
  analisadas,
  variante,
  label,
}: GraficoVantagemProps) {
  const { total } = partida
  const emAnalise = analisadas < total
  const x = (indice: number) => (indice * 330) / total
  const percentualX = (indice: number) => (indice / total) * 100

  const pontos = partida.avaliacoes
    .slice(0, analisadas + 1)
    .map((avaliacao, indice) => `${x(indice).toFixed(1)},${yDe(avaliacao).toFixed(1)}`)
  const niveis = emAnalise ? [10, 80, 150] : [10, 45, 80, 115, 150]
  const ultimo = pontos.length - 1
  const ultimoX = x(ultimo).toFixed(1)
  const fronteira = percentualX(analisadas)

  const classificados = partida.classes
    .map((classe, indice) => ({ classe, indice }))
    .filter(
      (item): item is { classe: Classe; indice: number } =>
        item.classe !== undefined && item.indice <= analisadas,
    )

  return (
    <div
      role="img"
      aria-label={label}
      className={alturas[variante][emAnalise ? 'analise' : 'final']}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 330 160"
        preserveAspectRatio="none"
        className={styles.svg}
      >
        {niveis.map((y) => (
          <line
            key={y}
            x1="0"
            x2="330"
            y1={y.toFixed(1)}
            y2={y.toFixed(1)}
            className={y === 80 ? styles.eixo : styles.grade}
            strokeDasharray={y === 80 ? undefined : '3 4'}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <polygon points={`0,80 ${pontos.join(' ')} ${ultimoX},80`} className={styles.area} />
        <polyline
          points={pontos.join(' ')}
          className={styles.linha}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {emAnalise ? (
        <>
          <span className={styles.pendente} style={{ left: `${fronteira}%` }} />
          <span className={styles.fronteira} style={{ left: `${fronteira}%` }} />
        </>
      ) : (
        <>
          <span className={styles.atual} style={{ left: `${percentualX(ply)}%` }} />
          {classificados.map(({ classe, indice }) => (
            <span
              key={indice}
              className={cx(styles.ponto, classes[classe])}
              style={{
                left: `${percentualX(indice)}%`,
                top: `${(yDe(partida.avaliacoes[indice] ?? 0) / 160) * 100}%`,
              }}
            />
          ))}
        </>
      )}
    </div>
  )
}
