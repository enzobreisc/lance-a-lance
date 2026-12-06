import { useEffect, useMemo, useState } from 'react'
import { useLocale, useT } from '../../i18n'
import analise from '../../i18n/analise'
import { lerContinuar, gravarContinuar } from '../../dados/continuar'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { BarraAvaliacao } from './BarraAvaliacao'
import { BarraMobile } from './BarraMobile'
import { Classificacao } from './Classificacao'
import { infoPosicao } from './dados'
import {
  casasDoLance,
  formatarAvaliacaoAria,
  mateEm,
  posicaoEm,
  rotuloLance,
  sanLocal,
  type Orientacao,
  type PartidaMontada,
} from './game'
import { GraficoVantagem } from './GraficoVantagem'
import { escolherMomentos } from './momentos'
import { TabuleiroArea } from './TabuleiroArea'
import styles from './Leitura.module.css'

export interface LeituraProps {
  partida: PartidaMontada
  /** Partida real: grava onde o usuário parou. A partida de exemplo não grava. */
  partidaId?: string
  /** Seletor Leitura/Detalhe, montado pela tela. */
  seletor: React.ReactNode
  onDetalhe: () => void
  onVirar: () => void
  orientacao: Orientacao
  /** Aviso de análise rápida, quando houver. */
  selo?: React.ReactNode
}

/**
 * Análise em modo Leitura: poucos momentos da partida, um de cada vez, com uma frase.
 * Canvas: `design/telas-0.2/AnaliseLeitura*.dc.html`.
 */
export function Leitura({
  partida,
  partidaId,
  seletor,
  onDetalhe,
  onVirar,
  orientacao,
  selo,
}: LeituraProps) {
  const t = useT(analise)
  const { locale } = useLocale()
  const dados = partida.dados
  const momentos = useMemo(() => escolherMomentos(partida, partida.total), [partida])

  const [indice, setIndice] = useState(() => {
    const guardado = partidaId ? lerContinuar() : undefined
    if (!guardado || guardado.partidaId !== partidaId) return 0
    return Math.max(0, Math.min(momentos.length - 1, guardado.vistos - 1))
  })
  const [maisLonge, setMaisLonge] = useState(indice)

  const total = momentos.length
  const atual = Math.min(indice, Math.max(0, total - 1))
  const ply = momentos[atual] ?? partida.total
  const ultimo = atual >= total - 1

  useEffect(() => {
    if (partidaId && total > 0) {
      gravarContinuar({ partidaId, ply, vistos: Math.max(maisLonge, atual) + 1, total })
    }
  }, [partidaId, ply, atual, maisLonge, total])

  function ir(destino: number) {
    const limitado = Math.max(0, Math.min(total - 1, destino))
    setIndice(limitado)
    setMaisLonge((visto) => Math.max(visto, limitado))
  }

  useEffect(() => {
    function aoTecla(evento: KeyboardEvent) {
      if (evento.altKey || evento.ctrlKey || evento.metaKey) return
      if (
        evento.target instanceof HTMLElement &&
        /^(INPUT|TEXTAREA|SELECT)$/.test(evento.target.tagName)
      )
        return
      if (evento.key === 'ArrowLeft') setIndice((i) => Math.max(0, i - 1))
      if (evento.key === 'ArrowRight') {
        setIndice((i) => Math.min(total - 1, i + 1))
        setMaisLonge((v) => Math.min(total - 1, Math.max(v, atual + 1)))
      }
    }
    window.addEventListener('keydown', aoTecla)
    return () => window.removeEventListener('keydown', aoTecla)
  }, [total, atual])

  const posicao = posicaoEm(partida, ply)
  const rotulo = ply > 0 ? rotuloLance(posicao, t) : ''
  const classe = partida.classes[ply]
  const mate = mateEm(partida, ply, partida.total)
  const mateAntes = ply > 0 ? mateEm(partida, ply - 1, partida.total) : undefined
  const avaliacao = partida.avaliacoes[ply] ?? null
  const antes = ply > 0 ? (partida.avaliacoes[ply - 1] ?? null) : null
  // Na partida de exemplo (sem motor por posição), o melhor lance só vale na posição indicada.
  const melhorSan =
    ply === 0
      ? undefined
      : dados.posicoes
        ? infoPosicao(dados, ply - 1).melhor
        : dados.melhor?.ply === ply - 1
          ? dados.melhor.lance
          : undefined
  const melhorTexto =
    melhorSan !== undefined && melhorSan !== posicao.san
      ? `${Math.floor((ply - 1) / 2) + 1}${(ply - 1) % 2 === 0 ? '.' : '...'} ${sanLocal(melhorSan, t)}`
      : undefined
  const casas =
    melhorTexto && melhorSan ? casasDoLance(posicaoEm(partida, ply - 1).fen, melhorSan) : null

  const chaveFrase = classe
    ? (`leitura.frase.${classe}` as const)
    : ('leitura.frase.neutro' as const)
  const frase = t(chaveFrase, {
    lance: rotulo,
    de: formatarAvaliacaoAria(antes, locale, mateAntes),
    para: formatarAvaliacaoAria(avaliacao, locale, mate),
  })
  const comMelhor =
    melhorTexto !== undefined && (classe === 'imp' || classe === 'erro' || classe === 'grave')

  const rotuloTabuleiro = ply === 0 ? t('tabuleiroInicial') : t('tabuleiro', { lance: rotulo })
  const rotuloGrafico = t('graficoVantagem', {
    de: formatarAvaliacaoAria(antes, locale, mateAntes),
    para: formatarAvaliacaoAria(avaliacao, locale, mate),
    lance: rotulo,
  })
  const { brancas, pretas } = dados.estatisticas

  const tabuleiro = (
    <TabuleiroArea
      fen={posicao.fen}
      orientacao={orientacao}
      lastMove={ply > 0 && posicao.de && posicao.para ? [posicao.de, posicao.para] : undefined}
      label={rotuloTabuleiro}
      seta={comMelhor && casas ? casas : undefined}
    />
  )

  return (
    <main className={styles.tela}>
      <div className={styles.mobBarra}>
        <BarraMobile dados={dados} onVirar={onVirar} />
      </div>

      <div className={styles.topo}>
        <div className={styles.titulos}>
          <a href="#/biblioteca" className={styles.voltar}>
            <svg
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              className={styles.icone}
            >
              <polyline points="15 6 9 12 15 18" />
            </svg>
            {t('leitura.partidas')}
          </a>
          <h1 className={styles.titulo}>
            {t('titulo', { brancas: dados.brancas, pretas: dados.pretas })}
          </h1>
          <p className={styles.meta}>
            {dados.abertura !== '—' && (
              <>
                {dados.abertura} (<span className={styles.mono}>{dados.eco}</span>) ·{' '}
              </>
            )}
            {[dados.local, dados.ano].filter((p) => p !== undefined && p !== '').join(', ')} ·{' '}
            <span className={styles.mono}>{dados.resultado}</span>
          </p>
        </div>
        {seletor}
      </div>

      {selo}

      <div className={styles.corpo}>
        <div className={styles.colunaTabuleiro}>
          <BarraAvaliacao avaliacao={avaliacao} mate={mate} variante="desk" />
          <div className={styles.mobAvaliacao}>
            <BarraAvaliacao avaliacao={avaliacao} mate={mate} variante="mob" />
          </div>
          <div className={styles.tabuleiro}>{tabuleiro}</div>
        </div>

        <div className={styles.colunaTexto}>
          <section className={styles.cartao} aria-live="polite">
            {total === 0 ? (
              <>
                <p className={styles.frase}>{t('leitura.semMomentos')}</p>
                <Button size={44} onClick={onDetalhe}>
                  {t('leitura.verDetalhe')}
                </Button>
              </>
            ) : (
              <>
                <div className={styles.cabecaMomento}>
                  <span className={styles.contador}>
                    {t('leitura.momento')} <span className={styles.numero}>{atual + 1}</span>{' '}
                    {t('leitura.de')} <span className={styles.mono}>{total}</span>
                  </span>
                  <div className={styles.pontos}>
                    {momentos.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        aria-label={t('leitura.ir', { n: i + 1 })}
                        aria-current={i === atual ? 'step' : undefined}
                        className={cx(styles.ponto, i === atual && styles.pontoAtual)}
                        onClick={() => ir(i)}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                </div>
                <div className={styles.lance}>
                  <span className={styles.lanceTexto}>{rotulo}</span>
                  {classe && (
                    <>
                      <Classificacao classe={classe} card />
                      <span className={cx(styles.classe, styles[classe])}>
                        {t(`classe.${classe}`)}
                      </span>
                    </>
                  )}
                </div>
                <p key={atual} className={styles.frase}>
                  {frase}
                </p>
                {comMelhor && (
                  <p className={styles.nota}>{t('leitura.melhor', { melhor: melhorTexto })}</p>
                )}
                <div className={styles.acoes}>
                  <Button
                    variant="secondary"
                    size={44}
                    disabled={atual === 0}
                    onClick={() => ir(atual - 1)}
                  >
                    {t('leitura.anterior')}
                  </Button>
                  <Button size={44} onClick={() => (ultimo ? ir(0) : ir(atual + 1))}>
                    {ultimo ? t('leitura.reiniciar') : t('leitura.proximo')}
                  </Button>
                </div>
              </>
            )}
          </section>

          <div className={styles.grafico}>
            <div className={styles.graficoTitulo}>
              <span className={styles.graficoRotulo}>{t('leitura.grafico')}</span>
              <span className={styles.graficoNota}>{t('leitura.graficoNota')}</span>
            </div>
            <GraficoVantagem
              partida={partida}
              ply={ply}
              analisadas={partida.total}
              variante="desk"
              label={rotuloGrafico}
            />
          </div>

          <div className={styles.rodape}>
            <span className={styles.precisao}>
              {t('leitura.precisaoBrancas')}{' '}
              <span className={styles.numero}>{brancas.precisao}%</span> ·{' '}
              {t('leitura.precisaoPretas')}{' '}
              <span className={styles.numero}>{pretas.precisao}%</span>
            </span>
            <button type="button" className={styles.detalhe} onClick={onDetalhe}>
              {t('leitura.verDetalhe')}
              <svg
                aria-hidden="true"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                className={styles.icone}
              >
                <polyline points="9 6 15 12 9 18" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}
