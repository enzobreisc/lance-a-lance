import { useEffect, useMemo, useState } from 'react'
import { useLocale, useT } from '../../i18n'
import loteTextos from '../../i18n/lote'
import analise from '../../i18n/analise'
import { useAnalise, PROFUNDIDADE_ANALISE } from '../../dados/analise'
import { useUsuarioCabecalho } from '../../dados/sessao'
import { substituir } from '../../app/router'
import { MOTOR_NOME } from '../../core/engine/analisar'
import { Button } from '../../ui/Button'
import { Header } from '../../ui/Header'
import { obterPartida } from './fixtures'
import {
  avaliacaoEm,
  casasDoLance,
  classeEm,
  formatarAvaliacao,
  formatarAvaliacaoAria,
  mateEm,
  montarPartida,
  posicaoEm,
  rotuloLance,
  sanLocal,
  type Orientacao,
  type PartidaMontada,
} from './game'
import { infoPosicao, montarDados, textoFalta, visaoDeAnalise, visaoParcial } from './dados'
import { type ModoAnalise } from './modo'
import { useNavegacao, useProgressoAnalise } from './hooks'
import { BarraAvaliacao } from './BarraAvaliacao'
import { BarraMobile } from './BarraMobile'
import { Leitura } from './Leitura'
import { useModoAnalise } from './modo'
import { Segmented } from '../../ui/Segmented'
import { FitaLances } from './FitaLances'
import { GraficoVantagem } from './GraficoVantagem'
import { LanceAtual } from './LanceAtual'
import { ListaLances } from './ListaLances'
import { LinhasMotor, ProgressoMotor } from './Motor'
import { NavegacaoTabuleiro } from './NavegacaoTabuleiro'
import { Resumo } from './Resumo'
import { TabuleiroArea } from './TabuleiroArea'
import { TituloPartida } from './TituloPartida'
import styles from './Analise.module.css'

/** Tempo fake da análise da partida de exemplo: o progresso chega ao fim em cerca de 6 s. */
const DURACAO_ANALISE_MS = 6000

export interface AnaliseProps {
  /** Id da partida vindo de #/partida/:id. 'exemplo' mostra a fixture. */
  id: string
}

/** Tela de Análise. A partida de exemplo usa progresso falso; as demais, o motor de verdade. */
export function Analise({ id }: AnaliseProps) {
  const usuario = useUsuarioCabecalho()
  return (
    <>
      <Header active="partidas" user={usuario} mobileBar={false} />
      {id === 'exemplo' ? <AnaliseExemplo /> : <AnaliseDados key={id} id={id} />}
    </>
  )
}

/** Partida de exemplo (fixture) com o progresso falso de sempre. */
function AnaliseExemplo() {
  const partida = useMemo(() => montarPartida(obterPartida('exemplo')), [])
  const { analisadas, parado, parar } = useProgressoAnalise(partida.total, DURACAO_ANALISE_MS)
  return (
    <AnaliseTela
      partida={partida}
      analisadas={analisadas}
      parado={parado}
      onParar={parar}
      orientacaoInicial="white"
    />
  )
}

/** Partida real: lê do banco e analisa com o Stockfish quando ainda não há análise. */
function AnaliseDados({ id }: { id: string }) {
  const t = useT(analise)
  const {
    fase,
    partida,
    lances,
    analise: completa,
    segundosPorLance,
    parado,
    parar,
    tentar,
    refazer,
  } = useAnalise(id)

  const montada = useMemo((): PartidaMontada | undefined => {
    if (!partida || (fase !== 'analisando' && fase !== 'pronta')) return undefined
    const visao = completa
      ? visaoDeAnalise(completa)
      : visaoParcial(MOTOR_NOME, PROFUNDIDADE_ANALISE, lances, segundosPorLance)
    return montarPartida(montarDados(partida, visao, t))
  }, [partida, fase, completa, lances, segundosPorLance, t])

  useEffect(() => {
    if (fase === 'nao-encontrada') substituir('/biblioteca')
  }, [fase])

  if (fase === 'erro') {
    return (
      <div className={styles.tela}>
        <main className={styles.desk}>
          <p className={styles.nota}>{t('erro')}</p>
          <Button variant="secondary" onClick={tentar}>
            {t('tentarDeNovo')}
          </Button>
        </main>
      </div>
    )
  }
  if (!partida || !montada) return null

  return (
    <AnaliseTela
      partida={montada}
      analisadas={lances.length}
      parado={parado}
      onParar={parar}
      orientacaoInicial={partida.cor === 'pretas' ? 'black' : 'white'}
      partidaId={id}
      rapida={
        completa && completa.profundidade < PROFUNDIDADE_ANALISE
          ? { profundidade: completa.profundidade, onRefazer: refazer }
          : undefined
      }
    />
  )
}

interface AnaliseTelaProps {
  partida: PartidaMontada
  /** Meios-lances com avaliação: os analisados até agora, ou todos quando a análise terminou. */
  analisadas: number
  parado: boolean
  onParar: () => void
  orientacaoInicial: Orientacao
  /** Partida real: a Leitura grava onde o usuário parou. */
  partidaId?: string
  /** Análise feita em lote (profundidade menor): mostra o selo e o botão de refazer. */
  rapida?: { profundidade: number; onRefazer: () => void }
}

/** Layout da tela, com os dados já prontos. Desktop e celular, lado a lado no DOM. */
function AnaliseTela({
  partida,
  analisadas,
  parado,
  onParar,
  orientacaoInicial,
  partidaId,
  rapida,
}: AnaliseTelaProps) {
  const t = useT(analise)
  const tLote = useT(loteTextos)
  const [modo, setModo] = useModoAnalise()
  const { locale } = useLocale()
  const dados = partida.dados
  const emAnalise = analisadas < partida.total
  const { ply, primeiro, anterior, proximo, ultimo, irPara } = useNavegacao(
    partida.total,
    dados.lanceInicial,
  )
  const [orientacao, setOrientacao] = useState<Orientacao>(orientacaoInicial)
  const virar = () => setOrientacao((atual) => (atual === 'white' ? 'black' : 'white'))

  const posicao = posicaoEm(partida, ply)
  const avaliacao = avaliacaoEm(partida, ply, analisadas)
  const anteriorAvaliacao = ply > 0 ? avaliacaoEm(partida, ply - 1, analisadas) : null
  const classe = classeEm(partida, ply, analisadas)
  const rotulo = ply > 0 ? rotuloLance(posicao, t) : ''
  const mate = mateEm(partida, ply, analisadas)
  const mateAnterior = ply > 0 ? mateEm(partida, ply - 1, analisadas) : undefined
  const avaliacaoTexto =
    ply > 0
      ? `${formatarAvaliacao(anteriorAvaliacao, mateAnterior)} → ${formatarAvaliacao(avaliacao, mate)}`
      : formatarAvaliacao(avaliacao, mate)
  // Texto do "faltam" no estado Analisando: estimativa real na análise de verdade.
  const restantes = Math.max(0, partida.total - analisadas)
  const faltam = dados.motor.nome
    ? textoFalta(dados.motor.progresso.segundosPorLance, restantes, analisadas, t)
    : t('faltam')
  const comentario = ply > 0 && ply <= analisadas ? dados.lances[ply - 1]?.comentario : undefined

  // Motor da posição atual: linhas e melhor lance (na fixture, o melhor vale para todas as posições).
  const { linhas, melhor: melhorSan } = infoPosicao(dados, ply)
  const tituloMotor = dados.motor.nome ?? t('motor')
  const tituloNavegador = dados.motor.nome
    ? `${dados.motor.nome} · ${t('noNavegador')}`
    : t('motorNavegador')

  // A seta do melhor lance só aparece quando o motor já analisou aquela posição.
  const melhorVisivel =
    ply <= analisadas && (dados.posicoes ? melhorSan !== undefined : dados.melhor?.ply === ply)
  const casas =
    melhorVisivel && melhorSan !== undefined ? casasDoLance(posicao.fen, melhorSan) : null
  const numeroMelhor = Math.floor(ply / 2) + 1
  const melhorTexto = melhorSan !== undefined ? `${numeroMelhor}. ${sanLocal(melhorSan, t)}` : ''

  const rotuloTabuleiro =
    ply === 0
      ? t('tabuleiroInicial')
      : casas
        ? t('tabuleiroSeta', { lance: rotulo, melhor: melhorTexto })
        : orientacao === 'black'
          ? t('tabuleiroPretas', { lance: rotulo })
          : t('tabuleiro', { lance: rotulo })

  const rotuloGrafico = emAnalise
    ? t('graficoParcial', { avaliados: analisadas, total: partida.total })
    : t('graficoVantagem', {
        de: formatarAvaliacaoAria(anteriorAvaliacao, locale, mateAnterior),
        para: formatarAvaliacaoAria(avaliacao, locale, mate),
        lance: rotulo,
      })

  const nota = dados.motor.nome
    ? t('analiseReal', { profundidade: dados.motor.profundidade })
    : t('ilustrativo')

  const tabuleiro = (
    <TabuleiroArea
      fen={posicao.fen}
      orientacao={orientacao}
      lastMove={ply > 0 && posicao.de && posicao.para ? [posicao.de, posicao.para] : undefined}
      label={rotuloTabuleiro}
      seta={casas ?? undefined}
    />
  )

  // A Leitura só abre com a análise pronta: enquanto o motor roda, o Detalhe mostra o progresso.
  const selo = rapida ? (
    <p className={styles.selo}>
      <span className={styles.seloRotulo}>{tLote('rapida')}</span>{' '}
      {tLote('rapida.nota', { prof: rapida.profundidade })}{' '}
      <button type="button" className={styles.seloAcao} onClick={rapida.onRefazer}>
        {tLote('refazer')}
      </button>
    </p>
  ) : null
  const seletor = (
    <Segmented<ModoAnalise>
      label={t('modo.rotulo')}
      value={modo}
      onChange={setModo}
      options={[
        { value: 'leitura', label: t('modo.leitura') },
        { value: 'detalhe', label: t('modo.detalhe') },
      ]}
    />
  )
  if (modo === 'leitura' && !emAnalise) {
    return (
      <div className={styles.tela}>
        <Leitura
          partida={partida}
          partidaId={partidaId}
          seletor={seletor}
          orientacao={orientacao}
          onDetalhe={() => setModo('detalhe')}
          onVirar={virar}
          selo={selo}
        />
      </div>
    )
  }

  return (
    <div className={styles.tela}>
      <main className={styles.desk}>
        <div className={styles.cabecaDetalhe}>
          <TituloPartida dados={dados} lancesTotal={partida.lancesTotal} />
          {!emAnalise && seletor}
        </div>
        {selo}
        <div className={styles.linhaPrincipal}>
          <div className={styles.colunaTabuleiro}>
            <div className={styles.barraTabuleiro}>
              <BarraAvaliacao avaliacao={avaliacao} mate={mate} variante="desk" />
              <div className={styles.areaTabuleiro}>{tabuleiro}</div>
            </div>
            <NavegacaoTabuleiro
              variante="desk"
              ply={ply}
              total={partida.total}
              primeiro={primeiro}
              anterior={anterior}
              proximo={proximo}
              ultimo={ultimo}
              onVirar={virar}
            />
          </div>
          <div className={styles.colunaLances}>
            {emAnalise ? (
              <ProgressoMotor
                variante="desk"
                analisadas={analisadas}
                total={partida.total}
                lancesTotal={partida.lancesTotal}
                profundidade={dados.motor.progresso.profundidade}
                segundosPorLance={dados.motor.progresso.segundosPorLance}
                titulo={tituloNavegador}
                faltam={faltam}
                onParar={onParar}
                parado={parado}
              />
            ) : (
              <LinhasMotor
                titulo={tituloMotor}
                profundidade={dados.motor.profundidade}
                linhas={linhas}
              />
            )}
            <LanceAtual
              variante="desk"
              rotulo={rotulo}
              classe={classe}
              avaliacao={avaliacaoTexto}
              comentario={comentario}
            />
            <ListaLances partida={partida} ply={ply} analisadas={analisadas} onIr={irPara} />
          </div>
        </div>
        <Resumo partida={partida} ply={ply} analisadas={analisadas} label={rotuloGrafico} />
        {!emAnalise && <p className={styles.nota}>{nota}</p>}
      </main>

      <main className={styles.mob}>
        <BarraMobile dados={dados} onVirar={virar} />
        {!emAnalise && <div className={styles.seletorMobile}>{seletor}</div>}
        <BarraAvaliacao avaliacao={avaliacao} mate={mate} variante="mob" />
        {tabuleiro}
        {emAnalise ? (
          <ProgressoMotor
            variante="mob"
            analisadas={analisadas}
            total={partida.total}
            lancesTotal={partida.lancesTotal}
            profundidade={dados.motor.progresso.profundidade}
            segundosPorLance={dados.motor.progresso.segundosPorLance}
            titulo={tituloNavegador}
            faltam={faltam}
            onParar={onParar}
            parado={parado}
          />
        ) : (
          <LanceAtual
            variante="mob"
            rotulo={rotulo}
            classe={classe}
            avaliacao={avaliacaoTexto}
            comentario={comentario}
            melhor={
              melhorSan !== undefined
                ? { lance: melhorTexto, profundidade: dados.motor.profundidade }
                : undefined
            }
          />
        )}
        <GraficoVantagem
          partida={partida}
          ply={ply}
          analisadas={analisadas}
          variante="mob"
          label={rotuloGrafico}
        />
        <FitaLances partida={partida} ply={ply} analisadas={analisadas} onIr={irPara} />
        <div className={styles.navMob}>
          <NavegacaoTabuleiro
            variante="mob"
            ply={ply}
            total={partida.total}
            primeiro={primeiro}
            anterior={anterior}
            proximo={proximo}
            ultimo={ultimo}
            onVirar={virar}
          />
        </div>
      </main>
    </div>
  )
}
