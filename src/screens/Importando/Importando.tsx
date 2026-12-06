import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { navigate, substituir } from '../../app/router'
import { cancelarImportacao, iniciarImportacao, useImportacao } from '../../dados/importar'
import { useLocale, useT, type Vars } from '../../i18n'
import importando, { type ImportandoKey } from '../../i18n/importando'
import { Board } from '../../ui/Board'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { Header } from '../../ui/Header'
import { PieceSwatch } from '../../ui/PieceSwatch'
import { ResultMark } from '../../ui/ResultMark'
import {
  montarImportacao,
  type Importacao,
  type MesImportacao,
  type PartidaLida,
  type PartidaRecente,
} from './dados'
import { montarPosicoes, posicaoEm, useReduzirMovimento, useReplay } from './replay'
import styles from './Importando.module.css'

type Tr = (chave: ImportandoKey, vars?: Vars) => string

/** Meses buscados quando o usuário amplia a importação. */
const MESES_AMPLIADOS = 24

const RESULTADO: Record<PartidaRecente['resultado'], 'win' | 'draw' | 'loss'> = {
  vitoria: 'win',
  empate: 'draw',
  derrota: 'loss',
}

const PECAS = ['N', 'B', 'R', 'Q', 'K'] as const

/** Converte o SAN em inglês para a notação do idioma (Cf3 em português, Nf3 em inglês). */
function lanceNoIdioma(san: string, t: Tr): string {
  const inicial = san.charAt(0)
  if (!(PECAS as readonly string[]).includes(inicial)) return san
  return `${t(`peca.${inicial}` as ImportandoKey)}${san.slice(1)}`
}

function Mes({ item, t }: { item: MesImportacao; t: Tr }) {
  const mes = t(`mes.${item.mes}`)
  if (item.situacao === 'fila' || item.situacao === 'erro') {
    const rotulo =
      item.situacao === 'fila'
        ? t('aria.mesFila', { mes, ano: item.ano })
        : t('aria.mesErro', { mes, ano: item.ano })
    return (
      <li aria-label={rotulo} className={styles.mes}>
        <span className={styles.mesTexto}>{mes}</span>
      </li>
    )
  }
  if (item.situacao === 'agora') {
    return (
      <li aria-label={t('aria.mesAgora', { mes, ano: item.ano })} className={styles.mesAgora}>
        <span aria-hidden="true" className={styles.faixas} />
        <span className={styles.mesAgoraCorpo}>
          <span className={styles.mesAgoraNome}>{mes}</span>
          <span className={styles.selo}>{t('selo.agora')}</span>
        </span>
      </li>
    )
  }
  const partidas = item.partidas ?? 0
  const animacao = item.animacao ?? { subida: 0, numero: 0 }
  const estilo = {
    '--subida': `${animacao.subida}s`,
    '--numero': `${animacao.numero}s`,
  } as CSSProperties
  return (
    <li
      aria-label={t('aria.mesImportado', { mes, ano: item.ano, partidas })}
      className={styles.mesFeito}
    >
      <span className={styles.mesFeitoFundo} style={estilo}>
        <span className={styles.mesTexto}>{mes}</span>
        <span className={styles.mesFeitoNumero}>{partidas}</span>
      </span>
    </li>
  )
}

function Recente({ partida, indice, t }: { partida: PartidaRecente; indice: number; t: Tr }) {
  const data = t('data.curta', { dia: partida.dia, mes: t(`mes.${partida.mes}`) })
  return (
    <li
      className={cx(styles.item, indice === 0 && styles.itemNovo, indice >= 3 && styles.soDesk)}
      style={{ animationDelay: `${0.6 + indice * 0.12}s` }}
    >
      <span className={cx(styles.data, styles.soDesk)}>{data}</span>
      <PieceSwatch
        color={partida.cor === 'brancas' ? 'white' : 'black'}
        label={t(`cor.${partida.cor}`)}
      />
      <span className={styles.nomes}>
        <span className={styles.nome}>{partida.jogador}</span>{' '}
        <span className={cx(styles.muted, styles.soDesk)}>· {partida.abertura}</span>
        <span className={cx(styles.dataCel, styles.soCel)}>· {data}</span>
      </span>
      <ResultMark result={RESULTADO[partida.resultado]}>
        {t(`resultado.${partida.resultado}`)}
      </ResultMark>
    </li>
  )
}

function Notacao({ lances, t }: { lances: readonly string[]; t: Tr }) {
  return (
    <p className={cx(styles.notacao, styles.motion)}>
      {lances.map((san, k) => (
        <span key={k} className={styles[`tok${k}`]}>
          {k % 2 === 0 ? `${k / 2 + 1}. ` : ''}
          {lanceNoIdioma(san, t)}
        </span>
      ))}
    </p>
  )
}

function Tabuleiro({
  fen,
  lastMove,
  orientacao,
  label,
}: {
  fen: string
  lastMove?: [string, string]
  orientacao: 'white' | 'black'
  label: string
}) {
  return (
    <div className={cx(styles.tabuleiro, styles.motion)}>
      <Board
        fen={fen}
        orientation={orientacao}
        animationMs={350}
        lastMove={lastMove}
        label={label}
      />
    </div>
  )
}

/** Texto do tabuleiro e da legenda para o último lance repassado, ex.: "6. Be3". */
function ultimoNoIdioma(lendo: PartidaLida, t: Tr): string | undefined {
  const ultimo = lendo.ultimo
  if (!ultimo) return undefined
  const marca = ultimo.brancas ? '.' : '...'
  return `${ultimo.numero}${marca} ${lanceNoIdioma(ultimo.san, t)}`
}

export interface ImportandoViewProps {
  /** Visão já com a partida que está sendo repassada (ver o contêiner). */
  visao: Importacao
  /** Estado do ciclo de reprodução do tabuleiro. */
  replay: { ciclo: number; aplicados: number }
  onAmpliar: () => void
  onCancelar: () => void
}

/** Tela Importando, sem dados próprios: recebe a visão pronta. */
export function ImportandoView({ visao, replay, onAmpliar, onCancelar }: ImportandoViewProps) {
  const t = useT(importando)
  const { ciclo, aplicados } = replay
  const { lendo, mesesTotal, mesesFeitos, partidasImportadas } = visao
  const posicoes = useMemo(() => montarPosicoes(lendo?.lances ?? []), [lendo])
  const posicao = posicaoEm(posicoes, aplicados)
  const progresso = t('progresso.valor', { feitos: mesesFeitos, total: mesesTotal })
  const percentual = mesesTotal === 0 ? 0 : (mesesFeitos / mesesTotal) * 100
  const contagemEstilo = { '--n': String(partidasImportadas) } as CSSProperties
  const ultimo = lendo ? ultimoNoIdioma(lendo, t) : undefined

  return (
    <>
      <Header mobileEnd={null} />
      <div
        role="progressbar"
        aria-label={t('progresso.rotulo')}
        aria-valuemin={0}
        aria-valuemax={mesesTotal}
        aria-valuenow={mesesFeitos}
        aria-valuetext={progresso}
        className={cx(styles.progresso, styles.motion)}
      >
        <span className={styles.progressoFeito} style={{ width: `${percentual}%` }} />
        <span className={styles.progressoBase} style={{ left: `${percentual}%` }}>
          <span className={styles.progressoScan} />
        </span>
      </div>
      <main className={styles.main}>
        <div className={styles.colEsq}>
          <div className={styles.titulo}>
            <div className={styles.origem}>
              {t('origem', { fonte: visao.fonte, n: mesesTotal })}
            </div>
            <h1 className={styles.h1}>
              {t('titulo')} <span className={styles.soDesk}>{t('titulo.resto')} </span>
              <span className={styles.nomeTitulo}>{visao.jogador}</span>
            </h1>
          </div>

          <div className={styles.contagem}>
            <div className={styles.linhaContagem}>
              <div className={styles.numeroLinha}>
                <span
                  role="text"
                  aria-label={String(partidasImportadas)}
                  className={styles.contador}
                >
                  <span
                    aria-hidden="true"
                    className={styles.contagemValor}
                    style={contagemEstilo}
                  />
                </span>
                <span className={styles.contadorTexto}>
                  {t('contador.partidas')}
                  <span className={styles.soDesk}> {t('contador.importadas')}</span>
                  {visao.mesAtualNome && (
                    <>
                      <br className={styles.soDesk} />
                      <span className={cx(styles.muted, styles.soDesk)}>
                        {t('contador.agoraLendo', { mes: visao.mesAtualNome })}
                      </span>
                    </>
                  )}
                </span>
              </div>
              <span className={styles.valorProgresso}>{progresso}</span>
            </div>
            <ol aria-label={t('meses.rotulo')} className={cx(styles.meses, styles.motion)}>
              {visao.meses.map((item) => (
                <Mes key={`${item.ano}-${item.mes}`} item={item} t={t} />
              ))}
            </ol>
            <p className={cx(styles.ajuda, styles.soDesk)}>{t('meses.ajuda')}</p>
          </div>

          <section className={styles.feed}>
            <div className={styles.feedCab}>
              <h2 className={styles.h2}>{t('feed.titulo')}</h2>
              <span className={styles.aoVivo}>
                <span aria-hidden="true" className={cx(styles.pontoVivo, styles.motion)} />
                {t('feed.aoVivo')}
              </span>
            </div>
            <ul className={cx(styles.lista, styles.motion)}>
              {visao.recentes.map((partida, indice) => (
                <Recente
                  key={`${indice}-${partida.dia}-${partida.jogador}`}
                  partida={partida}
                  indice={indice}
                  t={t}
                />
              ))}
            </ul>
          </section>
        </div>

        <div className={styles.colDir}>
          <section className={styles.cartao}>
            <div className={styles.lado}>
              {lendo && (
                <div className={styles.lendo}>
                  <span className={styles.lendoRotulo}>
                    {t('lendo.rotulo', { dia: lendo.dia, mes: t(`mes.${lendo.mes}`) })}
                  </span>
                  <span className={styles.lendoNomes}>
                    <span className={styles.nome}>{lendo.jogadores[0]}</span>{' '}
                    <span className={styles.muted}>{t('lendo.vs')}</span>{' '}
                    <span className={styles.nome}>{lendo.jogadores[1]}</span>
                  </span>
                </div>
              )}
              <div className={styles.notacaoBloco}>
                {lendo && <Notacao key={ciclo} lances={lendo.lances} t={t} />}
                {lendo && (
                  <span className={cx(styles.legenda, styles.soDesk)}>
                    <span className={styles.eco}>{lendo.eco}</span> {lendo.nome}
                    {lendo.ultimo && <>, {t('legenda.ate', { n: lendo.ultimo.numero })}</>}
                  </span>
                )}
              </div>
            </div>
            <Tabuleiro
              key={ciclo}
              fen={posicao.fen}
              lastMove={posicao.lastMove}
              orientacao={lendo?.orientacao ?? 'white'}
              label={
                lendo && ultimo
                  ? t('tabuleiro', { abertura: lendo.nome, lance: ultimo })
                  : t('tabuleiro.inicial')
              }
            />
          </section>

          <section className={cx(styles.enquanto, styles.soDesk)}>
            <h2 className={styles.h2}>{t('enquanto.titulo')}</h2>
            <p className={styles.enquantoTexto}>{t('enquanto.texto')}</p>
            <div className={styles.linhaBotoes}>
              <Button variant="secondary" size={44} onClick={() => navigate('/biblioteca')}>
                {t('acao.biblioteca')}
              </Button>
              {visao.mesesTotal < MESES_AMPLIADOS && (
                <Button variant="secondary" size={44} onClick={onAmpliar}>
                  {t('acao.ampliar')}
                </Button>
              )}
            </div>
            <Button variant="link" size={36} className={styles.acaoAlinhada} onClick={onCancelar}>
              {t('acao.cancelarImportacao')}
            </Button>
          </section>

          <div className={styles.acoesCel}>
            <Button variant="secondary" size={48} block onClick={() => navigate('/biblioteca')}>
              {t('acao.biblioteca')}
            </Button>
            <div className={styles.celLinha}>
              {visao.mesesTotal < MESES_AMPLIADOS && (
                <Button variant="link" size={44} onClick={onAmpliar}>
                  {t('acao.ampliar')}
                </Button>
              )}
              <Button variant="link" size={44} onClick={onCancelar}>
                {t('acao.cancelar')}
              </Button>
            </div>
          </div>
        </div>
      </main>
    </>
  )
}

/**
 * Tela Importando: lê a importação em curso. Sem importação, volta ao Início; quando termina sem
 * erro, vai para a biblioteca; com erro, volta ao Início, que mostra a mensagem.
 */
export function Importando() {
  const { locale } = useLocale()
  const progresso = useImportacao()
  const cancelado = useRef(false)
  const visao = useMemo(
    () => (progresso ? montarImportacao(progresso, locale) : undefined),
    [progresso, locale],
  )
  const alvo = visao?.lendo

  // O tabuleiro só troca de partida no início do ciclo seguinte (ou na hora, com movimento reduzido).
  const reduzir = useReduzirMovimento()
  const [exibido, setExibido] = useState<PartidaLida | undefined>(alvo)
  const [cicloVisto, setCicloVisto] = useState(0)
  const { ciclo, aplicados } = useReplay(exibido?.lances.length ?? 0)
  if (ciclo !== cicloVisto || (reduzir && alvo?.id !== exibido?.id)) {
    setCicloVisto(ciclo)
    setExibido(alvo)
  }

  useEffect(() => {
    // Redirecionamentos automáticos trocam a entrada do histórico: Voltar não traz de volta esta tela.
    if (progresso === undefined) {
      substituir('/')
      return
    }
    if (!progresso.concluida || cancelado.current) return
    substituir(progresso.erro === undefined ? '/biblioteca' : '/importar')
  }, [progresso])

  if (!progresso || !visao) return null

  function ampliar() {
    if (!progresso) return
    // Rebusca os meses já importados: aceitável por ora, a gravação é por id e não duplica partidas.
    iniciarImportacao(progresso.fonte, progresso.usuario, MESES_AMPLIADOS)
  }

  function cancelar() {
    cancelado.current = true
    cancelarImportacao()
    navigate('/importar')
  }

  return (
    <ImportandoView
      visao={{ ...visao, lendo: exibido }}
      replay={{ ciclo, aplicados }}
      onAmpliar={ampliar}
      onCancelar={cancelar}
    />
  )
}
