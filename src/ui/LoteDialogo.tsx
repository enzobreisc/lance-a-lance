import { useEffect, useState } from 'react'
import { lote, PROFUNDIDADE_LOTE, estimarSegundos, workersDoLote } from '../dados/lote'
import { useT, type Vars } from '../i18n'
import loteTextos, { type LoteKey } from '../i18n/lote'
import { Button } from './Button'
import { cx } from './cx'
import styles from './LoteDialogo.module.css'

type Escolha = '20' | '50' | 'todas'

export interface LoteDialogoProps {
  /** Ids das partidas sem análise e fora da fila, da mais recente para a mais antiga. */
  ids: string[]
  onFechar: () => void
}

function textoTempo(segundos: number, t: (chave: LoteKey, vars?: Vars) => string): string {
  const min = Math.round(segundos / 60)
  return min < 1 ? t('tempo.menos') : t('tempo', { min })
}

/**
 * Escolha de quantas partidas analisar, com a estimativa de tempo antes de começar.
 * Canvas: `design/telas-0.2/LoteEscolher*.dc.html` (modal no desktop, folha no celular).
 */
export function LoteDialogo({ ids, onFechar }: LoteDialogoProps) {
  const t = useT(loteTextos)
  const total = ids.length
  const workers = workersDoLote()
  const nucleos = globalThis.navigator?.hardwareConcurrency ?? workers + 1
  const opcoes: { valor: Escolha; n: number }[] = [
    { valor: '20', n: Math.min(20, total) },
    { valor: '50', n: Math.min(50, total) },
    { valor: 'todas', n: total },
  ].filter(
    (o, i, todas): o is { valor: Escolha; n: number } =>
      // Opções que repetiriam a anterior (poucas partidas) não aparecem.
      i === 0 || o.n > (todas[i - 1]?.n ?? 0),
  )
  const [escolha, setEscolha] = useState<Escolha>(
    opcoes.find((o) => o.valor === '50')?.valor ?? opcoes[opcoes.length - 1]?.valor ?? 'todas',
  )
  const atual = opcoes.find((o) => o.valor === escolha) ?? opcoes[opcoes.length - 1]
  const n = atual?.n ?? 0

  useEffect(() => {
    const aoTecla = (e: KeyboardEvent) => e.key === 'Escape' && onFechar()
    window.addEventListener('keydown', aoTecla)
    return () => window.removeEventListener('keydown', aoTecla)
  }, [onFechar])

  function iniciar() {
    void lote().iniciar(ids.slice(0, n))
    onFechar()
  }

  const rotulo = (o: Escolha, qtd: number) =>
    o === 'todas' ? t('op.todas', { n: qtd }) : t(o === '20' ? 'op.20' : 'op.50')
  const nota = (o: Escolha) =>
    t(o === '20' ? 'op.20.nota' : o === '50' ? 'op.50.nota' : 'op.todas.nota')

  return (
    <div className={styles.fundo} onMouseDown={(e) => e.target === e.currentTarget && onFechar()}>
      <div role="dialog" aria-modal="true" aria-labelledby="lote-titulo" className={styles.caixa}>
        <h2 id="lote-titulo" className={styles.titulo}>
          {t('titulo')}
        </h2>
        <p className={styles.intro}>{t('intro')}</p>
        <div role="radiogroup" aria-label={t('escolha')} className={styles.opcoes}>
          {opcoes.map((o) => (
            <button
              key={o.valor}
              type="button"
              role="radio"
              aria-checked={escolha === o.valor}
              className={cx(styles.opcao, escolha === o.valor && styles.opcaoAtiva)}
              onClick={() => setEscolha(o.valor)}
            >
              <span className={styles.opcaoTexto}>
                <span className={styles.opcaoNome}>{rotulo(o.valor, o.n)}</span>
                <span className={styles.opcaoNota}>{nota(o.valor)}</span>
              </span>
              <span className={styles.opcaoTempo}>
                {textoTempo(estimarSegundos(o.n, workers), t)}
              </span>
            </button>
          ))}
        </div>
        <p className={styles.aviso}>
          {t('aviso', { prof: PROFUNDIDADE_LOTE, usa: workers, total: nucleos })}
        </p>
        <div className={styles.acoes}>
          <Button variant="secondary" size={44} onClick={onFechar}>
            {t('cancelar')}
          </Button>
          <Button autoFocus size={44} onClick={iniciar}>
            {n === 1 ? t('iniciarUma') : t('iniciar', { n })}
          </Button>
        </div>
      </div>
    </div>
  )
}
