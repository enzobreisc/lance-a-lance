import type { CSSProperties } from 'react'
import { navigate } from '../../app/router'
import { useT, type Vars } from '../../i18n'
import importando, { type ImportandoKey } from '../../i18n/importando'
import { Board } from '../../ui/Board'
import { cx } from '../../ui/cx'
import { Header } from '../../ui/Header'
import { PieceSwatch } from '../../ui/PieceSwatch'
import { ResultMark } from '../../ui/ResultMark'
import {
  IMPORTACAO,
  type MesImportacao,
  type PartidaRecente,
  type ResultadoPartida,
} from './fixtures'
import { montarPosicoes, posicaoEm, useReplay } from './replay'
import styles from './Importando.module.css'
import { Button } from '../../ui/Button'

type Tr = (chave: ImportandoKey, vars?: Vars) => string

const POSICOES = montarPosicoes(IMPORTACAO.lances)

const RESULTADO: Record<ResultadoPartida, 'win' | 'draw' | 'loss'> = {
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
  if (item.situacao === 'fila') {
    return (
      <li aria-label={t('aria.mesFila', { mes, ano: item.ano })} className={styles.mes}>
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

function Notacao({ t }: { t: Tr }) {
  return (
    <p className={cx(styles.notacao, styles.motion)}>
      {IMPORTACAO.lances.map((san, k) => (
        <span key={k} className={styles[`tok${k}`]}>
          {k % 2 === 0 ? `${k / 2 + 1}. ` : ''}
          {lanceNoIdioma(san, t)}
        </span>
      ))}
    </p>
  )
}

function Tabuleiro({
  posicao,
  label,
}: {
  posicao: { fen: string; lastMove?: [string, string] }
  label: string
}) {
  return (
    <div className={cx(styles.tabuleiro, styles.motion)}>
      <Board
        fen={posicao.fen}
        orientation="black"
        animationMs={350}
        lastMove={posicao.lastMove}
        label={label}
      />
    </div>
  )
}

export function Importando() {
  const t = useT(importando)
  const { ciclo, aplicados } = useReplay(IMPORTACAO.lances.length)
  const posicao = posicaoEm(POSICOES, aplicados)
  const {
    fonte,
    jogador,
    mesesTotal,
    mesesFeitos,
    partidasImportadas,
    meses,
    recentes,
    lendo,
    aberturaLida,
  } = IMPORTACAO
  const progresso = t('progresso.valor', { feitos: mesesFeitos, total: mesesTotal })
  const contagemEstilo = {
    '--to': String(partidasImportadas),
    '--n': String(partidasImportadas),
  } as CSSProperties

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
        <span className={styles.progressoFeito} />
        <span className={styles.progressoBase}>
          <span className={styles.progressoScan} />
        </span>
      </div>
      <main className={styles.main}>
        <div className={styles.colEsq}>
          <div className={styles.titulo}>
            <div className={styles.origem}>{t('origem', { fonte })}</div>
            <h1 className={styles.h1}>
              {t('titulo')} <span className={styles.soDesk}>{t('titulo.resto')} </span>
              <span className={styles.nomeTitulo}>{jogador}</span>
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
                    className={cx(styles.contagemValor, styles.motion)}
                    style={contagemEstilo}
                  />
                </span>
                <span className={styles.contadorTexto}>
                  {t('contador.partidas')}
                  <span className={styles.soDesk}> {t('contador.importadas')}</span>
                  <br className={styles.soDesk} />
                  <span className={cx(styles.muted, styles.soDesk)}>
                    {t('contador.agoraLendo', { mes: IMPORTACAO.mesAtualNome })}
                  </span>
                </span>
              </div>
              <span className={styles.valorProgresso}>{progresso}</span>
            </div>
            <ol aria-label={t('meses.rotulo')} className={cx(styles.meses, styles.motion)}>
              {meses.map((item) => (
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
              {recentes.map((partida, indice) => (
                <Recente
                  key={`${partida.dia}-${partida.jogador}`}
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
              <div className={styles.notacaoBloco}>
                <Notacao key={ciclo} t={t} />
                <span className={cx(styles.legenda, styles.soDesk)}>
                  <span className={styles.eco}>{aberturaLida.eco}</span> {aberturaLida.nome}
                </span>
              </div>
            </div>
            <Tabuleiro
              key={ciclo}
              posicao={posicao}
              label={t('tabuleiro', { abertura: aberturaLida.nome, lance: aberturaLida.ate })}
            />
          </section>

          <section className={cx(styles.enquanto, styles.soDesk)}>
            <h2 className={styles.h2}>{t('enquanto.titulo')}</h2>
            <p className={styles.enquantoTexto}>{t('enquanto.texto')}</p>
            <div className={styles.linhaBotoes}>
              <Button variant="secondary" size={44} onClick={() => navigate('/biblioteca')}>
                {t('acao.biblioteca')}
              </Button>
              {/* fase 3: ampliar o período */}
              <Button variant="secondary" size={44}>
                {t('acao.ampliar')}
              </Button>
            </div>
            <Button
              variant="link"
              size={36}
              className={styles.acaoAlinhada}
              onClick={() => navigate('/')}
            >
              {t('acao.cancelarImportacao')}
            </Button>
          </section>

          <div className={styles.acoesCel}>
            <Button variant="secondary" size={48} block onClick={() => navigate('/biblioteca')}>
              {t('acao.biblioteca')}
            </Button>
            <div className={styles.celLinha}>
              {/* fase 3: ampliar o período */}
              <Button variant="link" size={44}>
                {t('acao.ampliar')}
              </Button>
              <Button variant="link" size={44} onClick={() => navigate('/')}>
                {t('acao.cancelar')}
              </Button>
            </div>
          </div>
        </div>
      </main>
    </>
  )
}
