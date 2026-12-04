import { Fragment, useState, type ReactNode } from 'react'
import { Header, type HeaderUser } from '../../ui/Header'
import { BottomNav } from '../../ui/BottomNav'
import { Segmented } from '../../ui/Segmented'
import { ResultBar } from '../../ui/ResultBar'
import { PieceSwatch } from '../../ui/PieceSwatch'
import { Board } from '../../ui/Board'
import { cx } from '../../ui/cx'
import { useT } from '../../i18n'
import { navigate } from '../../app/router'
import aberturasMensagens, { type AberturasKey } from '../../i18n/aberturas'
import type { Abertura, Cor, Resultado } from './fixtures'
import { formatarPontos, jogos, percentual, pontos, resultadoAbertura, totalCor } from './calculos'
import { formatarLance, formatarLinha, posicao, type LetraPeca } from './notacao'
import { piorAbertura } from './dados'
import styles from './Aberturas.module.css'
import { Button } from '../../ui/Button'

/** Frase do resumo: a mais jogada também é a que menos rende, outra, ou não há base para comparar. */
type Caso = 'mesma' | 'outra' | 'simples'

const CHAVES_RESUMO: Record<Cor, Record<Caso, AberturasKey>> = {
  pretas: {
    mesma: 'resumo.pretas',
    outra: 'resumo.pretas.outra',
    simples: 'resumo.pretas.simples',
  },
  brancas: {
    mesma: 'resumo.brancas',
    outra: 'resumo.brancas.outra',
    simples: 'resumo.brancas.simples',
  },
}

const CHAVES_CELULAR: Record<Cor, Record<Caso, AberturasKey>> = {
  pretas: {
    mesma: 'celular.pretas',
    outra: 'celular.pretas.outra',
    simples: 'celular.pretas.simples',
  },
  brancas: {
    mesma: 'celular.brancas',
    outra: 'celular.brancas.outra',
    simples: 'celular.brancas.simples',
  },
}

const PECA: Record<LetraPeca, AberturasKey> = {
  N: 'peca.N',
  B: 'peca.B',
  R: 'peca.R',
  Q: 'peca.Q',
  K: 'peca.K',
}

/** Marcador de valor dentro de um texto traduzido, substituído depois por um nó. */
const marcador = (nome: string) => `${nome}`

/** Troca os marcadores de `marcador()` por nós React, mantendo o resto do texto. */
function comNos(texto: string, nos: Record<string, ReactNode>): ReactNode[] {
  return texto
    .split(/(\w+)/)
    .map((parte, indice) =>
      indice % 2 === 1 ? <Fragment key={indice}>{nos[parte]}</Fragment> : parte,
    )
}

function Legenda({ className }: { className?: string }) {
  const t = useT(aberturasMensagens)
  return (
    <div className={cx(styles.legenda, className)}>
      <span className={styles.legendaItem}>
        <span aria-hidden="true" className={cx(styles.legendaCor, styles.corVitoria)} />
        {t('legenda.vitoria')}
      </span>
      <span className={styles.legendaItem}>
        <span aria-hidden="true" className={cx(styles.legendaCor, styles.corEmpate)} />
        {t('legenda.empate')}
      </span>
      <span className={styles.legendaItem}>
        <span aria-hidden="true" className={cx(styles.legendaCor, styles.corDerrota)} />
        {t('legenda.derrota')}
      </span>
    </div>
  )
}

export interface AberturasViewProps {
  /** Aberturas por cor, já agregadas. Lista vazia quando a cor não tem partidas identificadas. */
  dados: Record<Cor, Abertura[]>
  usuario?: HeaderUser
  /**
   * Escolha da frase do resumo por cor, quando já vem decidida (desenho do mockup). Sem ela, a frase
   * sai de `piorAbertura` sobre `dados`.
   */
  resumo?: Partial<Record<Cor, { maisJogada: string; piorAbertura?: string }>>
  /** Cor aberta de início. O mockup abre nas pretas; com dados reais, a cor com mais partidas. */
  corInicial?: Cor
}

/** Aberturas: lista por cor, com a abertura selecionada em detalhe (desktop) e as variantes. */
export function AberturasView({
  dados,
  usuario,
  resumo,
  corInicial = 'pretas',
}: AberturasViewProps) {
  const t = useT(aberturasMensagens)
  const [cor, setCor] = useState<Cor>(corInicial)
  const [nomeSelecionado, setNomeSelecionado] = useState(dados[corInicial][0]?.nome ?? '')
  const [indiceVariante, setIndiceVariante] = useState(0)

  const lista = dados[cor]
  const abertura: Abertura | undefined = lista.find((a) => a.nome === nomeSelecionado) ?? lista[0]
  const variante = abertura?.variantes[indiceVariante] ?? abertura?.variantes[0]
  const resultado = abertura ? resultadoAbertura(abertura) : undefined
  const topo: Abertura | undefined = lista[0]
  const topoResultado = topo ? resultadoAbertura(topo) : undefined
  const topoVariante = topo?.variantes[0]

  const nomePeca = (peca: LetraPeca) => t(PECA[peca])
  const basePlies = abertura?.lances ?? []
  const lanceVariante =
    abertura && variante?.lance ? formatarLance(basePlies.length, variante.lance, nomePeca) : ''
  const { fen, ultimo } = posicao([...basePlies, ...(variante?.lance ? [variante.lance] : [])])

  const orientacao = cor === 'pretas' ? 'black' : 'white'
  const vista = t(cor === 'pretas' ? 'vista.pretas' : 'vista.brancas')
  const chaveTabuleiro: AberturasKey = !variante?.lance
    ? 'posicao.base'
    : abertura?.genero === 'f'
      ? 'posicao.f'
      : abertura?.genero === 'm'
        ? 'posicao.m'
        : 'posicao'
  const rotuloTabuleiro = abertura
    ? t(chaveTabuleiro, { curta: abertura.curta, lance: lanceVariante, vista })
    : ''

  const selecionarCor = (proxima: Cor) => {
    setCor(proxima)
    setNomeSelecionado(dados[proxima][0]?.nome ?? '')
    setIndiceVariante(0)
  }

  const selecionarAbertura = (nome: string) => {
    setNomeSelecionado(nome)
    setIndiceVariante(0)
  }

  const textoResultado = (r: Resultado) =>
    t('resultado', {
      vitorias: contagem(r.vitorias, 'vitorias.1', 'vitorias.n'),
      empates: contagem(r.empates, 'empates.1', 'empates.n'),
      derrotas: contagem(r.derrotas, 'derrotas.1', 'derrotas.n'),
      partidas: textoPartidas(jogos(r)),
    })

  const textoPartidas = (n: number) => t(n === 1 ? 'partidas.1' : 'partidas.n', { n })
  const contagem = (n: number, um: AberturasKey, varias: AberturasKey) =>
    t(n === 1 ? um : varias, { n })
  // Resumo: a mais jogada também é a que menos rende? Só conta abertura com pelo menos 2 partidas.
  const escolha = resumo?.[cor]
  const piorNome = escolha ? escolha.piorAbertura : piorAbertura(lista)?.nome
  const pior = lista.find((a) => a.nome === piorNome)
  const maisJogadaNome = escolha ? escolha.maisJogada : topo?.nome
  const caso: Caso = !piorNome ? 'simples' : piorNome === maisJogadaNome ? 'mesma' : 'outra'
  const palavraPontos = t(pontos(topoVariante ?? zero) === 1 ? 'pontos.1' : 'pontos.n')

  const nosResumo = {
    pct: <span className={styles.numero}>{`${percentual(topoResultado ?? zero)}%`}</span>,
    pontos: <span className={styles.numero}>{formatarPontos(pontos(topoVariante ?? zero))}</span>,
  }
  const valoresResumo = {
    curta: topo?.curta ?? '',
    jogos: textoPartidas(jogos(topoResultado ?? zero)),
    variante: topoVariante?.nome ?? '',
    jogosVariante: textoPartidas(jogos(topoVariante ?? zero)),
    palavraPontos,
    piorCurta: pior?.curta ?? '',
    pctPior: pior ? `${percentual(resultadoAbertura(pior))}%` : '',
    jogosPior: pior ? textoPartidas(jogos(resultadoAbertura(pior))) : '',
    pct: marcador('pct'),
    pontos: marcador('pontos'),
  }
  const resumoTexto = t(CHAVES_RESUMO[cor][caso], valoresResumo)
  const celularTexto = t(CHAVES_CELULAR[cor][caso], valoresResumo)

  return (
    <div className={styles.tela}>
      <Header active="aberturas" user={usuario} mobileEnd={null} />
      <main className={styles.main}>
        <div className={styles.topo}>
          <div className={styles.linhaTitulo}>
            <h1 className={styles.titulo}>{t('titulo')}</h1>
            <Segmented<Cor>
              label={t('cor')}
              dense
              value={cor}
              onChange={selecionarCor}
              options={[
                {
                  value: 'brancas',
                  label: (
                    <>
                      <PieceSwatch color="white" label={t('cor.brancas')} />
                      {t('cor.brancas')}
                      <span className={styles.contagem}>{totalCor(dados.brancas)}</span>
                    </>
                  ),
                },
                {
                  value: 'pretas',
                  label: (
                    <>
                      <PieceSwatch color="black" label={t('cor.pretas')} />
                      {t('cor.pretas')}
                      <span className={styles.contagem}>{totalCor(dados.pretas)}</span>
                    </>
                  ),
                },
              ]}
            />
          </div>
          {topo && (
            <>
              <p className={styles.resumo}>{comNos(resumoTexto, nosResumo)}</p>
              <p className={styles.resumoCelular}>{comNos(celularTexto, { pct: nosResumo.pct })}</p>
            </>
          )}
          <Legenda className={styles.legendaCelular} />
        </div>

        <div className={styles.corpo}>
          <div className={styles.colunaLista}>
            <div className={styles.cabecalhoLista}>
              <span>{t('coluna.eco')}</span>
              <span>{t('coluna.abertura')}</span>
              <span className={styles.direita}>{t('coluna.jogos')}</span>
              <Legenda />
              <span className={styles.direita}>{t('coluna.pontos')}</span>
            </div>

            <ul className={styles.lista}>
              {lista.map((item) => {
                const r = resultadoAbertura(item)
                const selecionada = item.nome === abertura?.nome
                return (
                  <li key={item.nome}>
                    <button
                      type="button"
                      aria-expanded={selecionada}
                      className={cx(styles.linha, selecionada && styles.linhaSelecionada)}
                      onClick={() => selecionarAbertura(item.nome)}
                    >
                      <span className={styles.eco}>{item.eco}</span>
                      <span className={styles.nome}>{item.nome}</span>
                      <span className={styles.jogos}>{jogos(r)}</span>
                      <span className={styles.barra}>
                        <ResultBar
                          wins={r.vitorias}
                          draws={r.empates}
                          losses={r.derrotas}
                          label={textoResultado(r)}
                        />
                      </span>
                      <span className={styles.pct}>{`${percentual(r)}%`}</span>
                    </button>
                  </li>
                )
              })}
            </ul>

            <ul className={styles.listaCelular}>
              {lista.map((item) => {
                const r = resultadoAbertura(item)
                return (
                  <li key={item.nome}>
                    <a href="#/biblioteca" className={styles.linhaCelular}>
                      <span className={styles.linhaCelularTopo}>
                        <span className={styles.ecoCelular}>{item.eco}</span>
                        <span className={styles.nomeCelular}>{item.nome}</span>
                        <span className={styles.pctCelular}>{`${percentual(r)}%`}</span>
                      </span>
                      <span className={styles.linhaCelularBase}>
                        <ResultBar
                          size="sm"
                          wins={r.vitorias}
                          draws={r.empates}
                          losses={r.derrotas}
                          label={textoResultado(r)}
                        />
                        <span className={styles.jogosCelular}>{jogos(r)}</span>
                      </span>
                    </a>
                  </li>
                )
              })}
            </ul>

            <p className={styles.nota}>{t('nota')}</p>
          </div>

          {abertura && resultado && (
            <aside aria-label={abertura.nome} className={styles.detalhe}>
              <div className={styles.cabecalhoDetalhe}>
                <div className={styles.linhaEco}>
                  {comNos(
                    t('detalhe', {
                      eco: marcador('eco'),
                      lado: t(cor === 'pretas' ? 'lado.pretas' : 'lado.brancas'),
                      jogos: textoPartidas(jogos(resultado)),
                    }),
                    {
                      eco: <span className={styles.ecoDetalhe}>{abertura.eco}</span>,
                    },
                  )}
                </div>
                <h2 className={styles.nomeDetalhe}>{abertura.nome}</h2>
              </div>

              <Board
                fen={fen}
                orientation={orientacao}
                lastMove={ultimo}
                label={rotuloTabuleiro}
                className={styles.tabuleiro}
              />

              <div className={styles.lances}>
                {formatarLinha(basePlies, nomePeca)}{' '}
                <span className={styles.lanceAtual}>{lanceVariante}</span>
              </div>

              <div className={styles.bloco}>
                <h2 className={styles.tituloBloco}>{t('tabela.titulo')}</h2>
                <table className={styles.tabela}>
                  <tbody>
                    {abertura.variantes.map((item, indice) => (
                      <tr key={item.nome}>
                        <td className={styles.celulaLance}>
                          <button
                            type="button"
                            aria-pressed={indice === indiceVariante}
                            className={styles.lanceVariante}
                            onClick={() => setIndiceVariante(indice)}
                          >
                            {item.lance
                              ? formatarLance(basePlies.length, item.lance, nomePeca)
                              : '—'}
                          </button>
                        </td>
                        <td className={styles.celulaNome}>{item.nome}</td>
                        <td className={styles.celulaJogos}>
                          <span className={styles.jogosVariante}>{jogos(item)}</span>
                        </td>
                        <td className={styles.celulaBarra}>
                          <span className={styles.barraVariante}>
                            <ResultBar
                              size="sm"
                              wins={item.vitorias}
                              draws={item.empates}
                              losses={item.derrotas}
                              label={textoResultado(item)}
                            />
                          </span>
                        </td>
                        <td className={styles.celulaPct}>
                          <span className={styles.pctVariante}>{`${percentual(item)}%`}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className={styles.botoes}>
                {/* fase 3: abrir a biblioteca já filtrada */}
                <Button size={44} onClick={() => navigate('/biblioteca')}>
                  {t(jogos(resultado) === 1 ? 'acao.verPartidas.1' : 'acao.verPartidas.n', {
                    n: jogos(resultado),
                  })}
                </Button>
                {/* fase 3: abrir a biblioteca já filtrada */}
                <Button variant="secondary" size={44} onClick={() => navigate('/biblioteca')}>
                  {t('acao.soDerrotas')}
                </Button>
              </div>
            </aside>
          )}
        </div>
      </main>
      <BottomNav active="aberturas" />
    </div>
  )
}

const zero: Resultado = { vitorias: 0, empates: 0, derrotas: 0 }
