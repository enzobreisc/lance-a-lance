import { useMemo, useState } from 'react'
import { useLocale, useT } from '../../i18n'
import analise from '../../i18n/analise'
import { Header } from '../../ui/Header'
import { usuarioAtual } from '../../fixtures/usuario'
import { obterPartida } from './fixtures'
import {
  avaliacaoEm,
  casasDoLance,
  classeEm,
  formatarAvaliacao,
  formatarAvaliacaoAria,
  montarPartida,
  posicaoEm,
  rotuloLance,
  sanLocal,
  type Orientacao,
} from './game'
import { useNavegacao, useProgressoAnalise } from './hooks'
import { BarraAvaliacao } from './BarraAvaliacao'
import { BarraMobile } from './BarraMobile'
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

/** Tempo fake da análise: o progresso chega ao fim em cerca de 6 s. */
const DURACAO_ANALISE_MS = 6000

export interface AnaliseProps {
  /** Id da partida vindo de #/partida/:id. */
  id: string
}

/** Tela de Análise. Mostra o estado Analisando até o progresso chegar ao fim. */
export function Analise({ id }: AnaliseProps) {
  // key por id: trocar de partida reinicia a análise e a navegação.
  return <Partida key={id} id={id} />
}

function Partida({ id }: AnaliseProps) {
  const t = useT(analise)
  const { locale } = useLocale()
  const partida = useMemo(() => montarPartida(obterPartida(id)), [id])
  const dados = partida.dados
  const { analisadas, emAnalise, parado, parar } = useProgressoAnalise(
    partida.total,
    DURACAO_ANALISE_MS,
  )
  const { ply, primeiro, anterior, proximo, ultimo, irPara } = useNavegacao(
    partida.total,
    dados.lanceInicial,
  )
  // fase 3: orientação inicial = cor do usuário
  const [orientacao, setOrientacao] = useState<Orientacao>('white')
  const virar = () => setOrientacao((atual) => (atual === 'white' ? 'black' : 'white'))

  const posicao = posicaoEm(partida, ply)
  const avaliacao = avaliacaoEm(partida, ply, analisadas)
  const anteriorAvaliacao = ply > 0 ? avaliacaoEm(partida, ply - 1, analisadas) : null
  const classe = classeEm(partida, ply, analisadas)
  const rotulo = ply > 0 ? rotuloLance(posicao, t) : ''
  const avaliacaoTexto =
    ply > 0
      ? `${formatarAvaliacao(anteriorAvaliacao)} → ${formatarAvaliacao(avaliacao)}`
      : formatarAvaliacao(avaliacao)
  const comentario = ply > 0 && ply <= analisadas ? dados.lances[ply - 1]?.comentario : undefined

  // A seta do melhor lance só aparece quando o motor já analisou aquela posição.
  const melhorVisivel = ply === dados.melhor.ply && ply <= analisadas
  const casas = melhorVisivel ? casasDoLance(posicao.fen, dados.melhor.lance) : null
  const numeroMelhor = Math.floor(ply / 2) + 1
  const melhorTexto = `${numeroMelhor}. ${sanLocal(dados.melhor.lance, t)}`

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
        de: formatarAvaliacaoAria(anteriorAvaliacao, locale),
        para: formatarAvaliacaoAria(avaliacao, locale),
        lance: rotulo,
      })

  const tabuleiro = (
    <TabuleiroArea
      fen={posicao.fen}
      orientacao={orientacao}
      lastMove={ply > 0 && posicao.de && posicao.para ? [posicao.de, posicao.para] : undefined}
      label={rotuloTabuleiro}
      seta={casas ?? undefined}
    />
  )

  return (
    <>
      <Header active="analise" user={usuarioAtual} mobileBar={false} />
      <div className={styles.tela}>
        <main className={styles.desk}>
          <TituloPartida dados={dados} lancesTotal={partida.lancesTotal} />
          <div className={styles.linhaPrincipal}>
            <div className={styles.colunaTabuleiro}>
              <div className={styles.barraTabuleiro}>
                <BarraAvaliacao avaliacao={avaliacao} variante="desk" />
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
                  dados={dados}
                  onParar={parar}
                  parado={parado}
                />
              ) : (
                <LinhasMotor dados={dados} />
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
          {!emAnalise && <p className={styles.nota}>{t('ilustrativo')}</p>}
        </main>

        <main className={styles.mob}>
          <BarraMobile dados={dados} onVirar={virar} />
          <BarraAvaliacao avaliacao={avaliacao} variante="mob" />
          {tabuleiro}
          {emAnalise ? (
            <ProgressoMotor
              variante="mob"
              analisadas={analisadas}
              total={partida.total}
              lancesTotal={partida.lancesTotal}
              dados={dados}
              onParar={parar}
              parado={parado}
            />
          ) : (
            <LanceAtual
              variante="mob"
              rotulo={rotulo}
              classe={classe}
              avaliacao={avaliacaoTexto}
              comentario={comentario}
              melhor={{ lance: melhorTexto, profundidade: dados.motor.profundidade }}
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
    </>
  )
}
