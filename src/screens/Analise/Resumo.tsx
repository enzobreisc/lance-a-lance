import { useT } from '../../i18n'
import analise, { type AnaliseKey } from '../../i18n/analise'
import { cx } from '../../ui/cx'
import type { Classe } from './fixtures'
import type { PartidaMontada } from './game'
import { GraficoVantagem } from './GraficoVantagem'
import classes from './Classificacao.module.css'
import styles from './Resumo.module.css'

const LEGENDA: Classe[] = ['forte', 'imp', 'erro', 'grave']

/** Resumo do desktop: gráfico de vantagem e, quando a análise termina, as estatísticas. */
export function Resumo({
  partida,
  ply,
  analisadas,
  label,
}: {
  partida: PartidaMontada
  ply: number
  analisadas: number
  label: string
}) {
  const t = useT(analise)
  const emAnalise = analisadas < partida.total
  const { brancas, pretas } = partida.dados.estatisticas

  const grafico = (
    <GraficoVantagem
      partida={partida}
      ply={ply}
      analisadas={analisadas}
      variante="desk"
      label={label}
    />
  )

  return (
    <section className={styles.cartao}>
      <div className={styles.corpo}>
        <div className={styles.colunaGrafico}>
          <div className={styles.cabecalho}>
            <h2 className={styles.titulo}>{t(emAnalise ? 'vantagemAnalise' : 'vantagemTitulo')}</h2>
            {emAnalise ? (
              <span className={styles.legendaSimples}>{t('brancasAcima')}</span>
            ) : (
              <span className={styles.legenda}>
                {LEGENDA.map((classe) => (
                  <span key={classe} className={styles.item}>
                    <span className={`${styles.ponto} ${classes[classe]}`} />
                    {t(`classe.${classe}` as AnaliseKey)}
                  </span>
                ))}
              </span>
            )}
          </div>
          {emAnalise ? (
            grafico
          ) : (
            <div className={styles.grafico}>
              <div className={styles.eixoY}>
                <span className={styles.y5}>+5</span>
                <span className={styles.y0}>0</span>
                <span className={styles.ym5}>−5</span>
              </div>
              {grafico}
              <div />
              <div className={styles.eixoX}>
                <span className={styles.x1}>1</span>
                <span className={styles.x5}>5</span>
                <span className={styles.x10}>10</span>
                <span className={styles.x15}>15</span>
                <span className={styles.x17}>17</span>
              </div>
            </div>
          )}
        </div>
        {!emAnalise && (
          <div className={styles.estatisticas} role="table">
            <div className={cx(styles.linha, styles.linhaCabecalho)} role="row">
              <span role="columnheader" />
              <span role="columnheader" className={styles.coluna}>
                {t('brancas')}
              </span>
              <span role="columnheader" className={styles.coluna}>
                {t('pretas')}
              </span>
            </div>
            <Estatistica rotulo={t('estatPrecisao')} a={brancas.precisao} b={pretas.precisao} />
            <Estatistica rotulo={t('estatPerda')} a={brancas.perdaMedia} b={pretas.perdaMedia} />
            <Estatistica rotulo={t('estatFortes')} a={brancas.fortes} b={pretas.fortes} />
            <Estatistica
              rotulo={t('estatImprecisoes')}
              a={brancas.imprecisoes}
              b={pretas.imprecisoes}
            />
            <Estatistica rotulo={t('estatErros')} a={brancas.erros} b={pretas.erros} />
            <Estatistica rotulo={t('estatGraves')} a={brancas.errosGraves} b={pretas.errosGraves} />
          </div>
        )}
      </div>
    </section>
  )
}

function Estatistica({ rotulo, a, b }: { rotulo: string; a: number; b: number }) {
  return (
    <div className={cx(styles.linha, styles.linhaEstatistica)} role="row">
      <span role="rowheader">{rotulo}</span>
      <span role="cell" className={styles.numero}>
        {a}
      </span>
      <span role="cell" className={styles.numero}>
        {b}
      </span>
    </div>
  )
}
