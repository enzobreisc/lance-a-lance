import { useT } from '../../i18n'
import biblioteca from '../../i18n/biblioteca'
import { RESULTADOS, RITMOS, type Contagens, type Filtros } from './filtros'
import type { Abertura, CorPartida, PeriodoBiblioteca, ResultadoPartida, Ritmo } from './tipos'
import styles from './Biblioteca.module.css'

interface CamposProps {
  filtros: Filtros
  onChange: (filtros: Filtros) => void
  rotuloPeriodo: (id: PeriodoBiblioteca['id']) => string
  contagem: Contagens
  /** Aberturas da biblioteca, de `aberturasDisponiveis`. */
  aberturas: Abertura[]
  periodos: PeriodoBiblioteca[]
}

const CORES: ('todas' | CorPartida)[] = ['todas', 'brancas', 'pretas']

const COR_CHAVE: Record<'todas' | CorPartida, 'cor.todas' | 'cor.brancas' | 'cor.pretas'> = {
  todas: 'cor.todas',
  brancas: 'cor.brancas',
  pretas: 'cor.pretas',
}

/** Os filtros da Biblioteca: cor, resultado, ritmo, abertura e período. Usado na coluna e no painel do celular. */
export function Campos({
  filtros,
  onChange,
  rotuloPeriodo,
  contagem,
  aberturas,
  periodos,
}: CamposProps) {
  const t = useT(biblioteca)

  function alternarResultado(resultado: ResultadoPartida) {
    const proximos = filtros.resultados.includes(resultado)
      ? filtros.resultados.filter((item) => item !== resultado)
      : [...filtros.resultados, resultado]
    onChange({ ...filtros, resultados: RESULTADOS.filter((item) => proximos.includes(item)) })
  }

  function alternarRitmo(ritmo: Ritmo) {
    const proximos = filtros.ritmos.includes(ritmo)
      ? filtros.ritmos.filter((item) => item !== ritmo)
      : [...filtros.ritmos, ritmo]
    onChange({ ...filtros, ritmos: RITMOS.filter((item) => proximos.includes(item)) })
  }

  return (
    <>
      <fieldset className={styles.fieldset}>
        <legend className={styles.legenda}>{t('cor.legenda')}</legend>
        {CORES.map((cor) => (
          <label key={cor} className={styles.opcao}>
            <input
              type="radio"
              name="biblioteca-cor"
              value={cor}
              checked={filtros.cor === cor}
              onChange={() => onChange({ ...filtros, cor })}
              className={styles.input}
            />
            <span className={styles.opcaoTexto}>{t(COR_CHAVE[cor])}</span>
            <span className={styles.contagem}>{contagem.cor[cor]}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legenda}>{t('resultado.legenda')}</legend>
        {RESULTADOS.map((resultado) => (
          <label key={resultado} className={styles.opcao}>
            <input
              type="checkbox"
              checked={filtros.resultados.includes(resultado)}
              onChange={() => alternarResultado(resultado)}
              className={styles.input}
            />
            <span className={styles.opcaoTexto}>{t(`resultado.${resultado}`)}</span>
            <span className={styles.contagem}>{contagem.resultado[resultado]}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legenda}>{t('ritmo.legenda')}</legend>
        {RITMOS.map((ritmo) => (
          <label key={ritmo} className={styles.opcao}>
            <input
              type="checkbox"
              checked={filtros.ritmos.includes(ritmo)}
              onChange={() => alternarRitmo(ritmo)}
              className={styles.input}
            />
            <span className={styles.opcaoTexto}>{t(`ritmo.${ritmo}`)}</span>
            <span className={styles.contagem}>{contagem.ritmo[ritmo]}</span>
          </label>
        ))}
      </fieldset>

      <label className={styles.rotuloSeletor}>
        {t('abertura.legenda')}
        <select
          className={styles.select}
          value={filtros.abertura}
          onChange={(event) => onChange({ ...filtros, abertura: event.target.value })}
        >
          <option value="todas">{t('abertura.todas')}</option>
          {aberturas.map((abertura) => (
            <option key={abertura.eco} value={abertura.eco}>
              {`${abertura.eco} ${abertura.curto}`}
            </option>
          ))}
        </select>
      </label>

      <label className={styles.rotuloSeletor}>
        {t('periodo.legenda')}
        <select
          className={styles.select}
          value={filtros.periodo}
          onChange={(event) => {
            const escolhido = periodos.find((item) => item.id === event.target.value)
            if (escolhido) onChange({ ...filtros, periodo: escolhido.id })
          }}
        >
          {periodos.map((periodo) => (
            <option key={periodo.id} value={periodo.id}>
              {rotuloPeriodo(periodo.id)}
            </option>
          ))}
        </select>
      </label>
    </>
  )
}
