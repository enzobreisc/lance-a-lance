import { useMemo, useState, type ReactNode } from 'react'
import { BottomNav } from '../../ui/BottomNav'
import { Header, type HeaderUser } from '../../ui/Header'
import { PieceSwatch } from '../../ui/PieceSwatch'
import { ResultMark } from '../../ui/ResultMark'
import { useT } from '../../i18n'
import loteTextos from '../../i18n/lote'
import { useLote } from '../../dados/lote'
import { LoteAcao } from '../../ui/LoteAcao'
import biblioteca, { type BibliotecaKey } from '../../i18n/biblioteca'
import { navigate } from '../../app/router'
import { useExigirBiblioteca, useUsuarioCabecalho, temBiblioteca } from '../../dados/sessao'
import { cx } from '../../ui/cx'
import { Campos } from './Campos'
import { aberturasDisponiveis, partidasBiblioteca, periodosBiblioteca } from './dados'
import {
  estadoInicial,
  RESULTADOS,
  RITMOS,
  FILTROS_PADRAO,
  POR_PAGINA,
  filtrar,
  analisadas,
  contagens,
  totalDePaginas,
  sugestaoSemResultado,
  type EstadoBiblioteca,
  type Filtros,
} from './filtros'
import type {
  AnalisePartida,
  PartidaBiblioteca,
  PeriodoBiblioteca,
  ResultadoPartida,
} from './tipos'
import styles from './Biblioteca.module.css'
import { Button } from '../../ui/Button'

const MESES: BibliotecaKey[] = [
  'mes.1',
  'mes.2',
  'mes.3',
  'mes.4',
  'mes.5',
  'mes.6',
  'mes.7',
  'mes.8',
  'mes.9',
  'mes.10',
  'mes.11',
  'mes.12',
]

const RESULTADO_MARCA: Record<ResultadoPartida, 'win' | 'draw' | 'loss'> = {
  vitoria: 'win',
  empate: 'draw',
  derrota: 'loss',
}

type Tradutor = (key: BibliotecaKey, vars?: Record<string, string | number>) => string

function formatarData(iso: string, t: Tradutor): string {
  if (iso === '') return t('data.semData')
  const [, mes, dia] = iso.split('-').map(Number)
  return t('data.formato', { dia: dia ?? 1, mes: t(MESES[(mes ?? 1) - 1] ?? 'mes.1') })
}

function rotuloPeriodo(id: PeriodoBiblioteca['id'], t: Tradutor): string {
  return t(`periodo.${id}`)
}

function IconeLupa({ size }: { size: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={styles.iconeBlock}
    >
      <circle cx="11" cy="11" r="6" />
      <line x1="20" y1="20" x2="15.5" y2="15.5" />
    </svg>
  )
}

function IconeSetaBaixo() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  )
}

/** Badges de erro: `??` para erro grave e `?` para erro. */
function Badges({ analise, contar, t }: { analise: AnalisePartida; contar: boolean; t: Tradutor }) {
  if (analise.estado !== 'com-erros') return null
  const { graves, erros } = analise
  return (
    <>
      {graves > 0 && (
        <span className={styles.grupoErro}>
          <span
            title={t('erro.grave')}
            aria-label={t('erro.grave')}
            className={cx(styles.badge, styles.badgeGrave)}
          >
            {t('simbolo.grave')}
          </span>
          {contar && (
            <span className={styles.contagemErro}>{t('analise.vezes', { n: graves })}</span>
          )}
        </span>
      )}
      {erros > 0 && (
        <span className={styles.grupoErro}>
          <span
            title={t('erro.erro')}
            aria-label={t('erro.erro')}
            className={cx(styles.badge, styles.badgeErro)}
          >
            {t('simbolo.erro')}
          </span>
          {contar && (
            <span className={styles.contagemErro}>{t('analise.vezes', { n: erros })}</span>
          )}
        </span>
      )}
    </>
  )
}

function AnaliseTabela({
  analise,
  lote,
  t,
}: {
  analise: AnalisePartida
  lote?: PartidaBiblioteca['lote']
  t: Tradutor
}) {
  const tLote = useT(loteTextos)
  if (lote) {
    return (
      <span className={styles.apagado}>
        {lote === 'analisando' ? tLote('linha.analisando') : tLote('naFila')}
      </span>
    )
  }
  if (analise.estado === 'nao')
    return <span className={styles.apagado}>{t('analise.nenhuma')}</span>
  if (analise.estado === 'sem-erros')
    return <span className={styles.apagado}>{t('analise.semErros')}</span>
  return (
    <span className={styles.analise}>
      <Badges analise={analise} contar t={t} />
    </span>
  )
}

function LinhaTabela({ partida, t }: { partida: PartidaBiblioteca; t: Tradutor }) {
  const lado = partida.cor === 'brancas' ? 'brancas' : 'pretas'
  return (
    <tr onClick={() => navigate(`/partida/${encodeURIComponent(partida.id)}`)}>
      <td className={styles.tdData}>{formatarData(partida.data, t)}</td>
      <td className={styles.td}>
        <span className={styles.linhaNome}>
          <PieceSwatch color={lado === 'brancas' ? 'white' : 'black'} label={t(`cor.${lado}`)} />
          <a href={`#/partida/${encodeURIComponent(partida.id)}`} className={styles.linkNome}>
            {partida.adversario}
          </a>
          <span className={styles.rating}>{partida.rating}</span>
        </span>
      </td>
      <td className={cx(styles.td, styles.tdSemQuebra)}>
        <ResultMark result={RESULTADO_MARCA[partida.resultado]}>
          {t(`resultado.${partida.resultado}`)}
        </ResultMark>
        <span className={styles.placar}>{partida.placar}</span>
      </td>
      <td className={cx(styles.td, styles.tdAbertura)}>
        <span className={styles.codigo}>{partida.abertura.eco}</span>
        {partida.abertura.nome}
      </td>
      <td className={cx(styles.td, styles.tdApagado, styles.tdSemQuebra)}>
        {`${t(`ritmo.${partida.ritmo}`)} ${partida.tempo}`}
      </td>
      <td className={cx(styles.td, styles.tdDireita)}>
        <span className={styles.lances}>{partida.lances}</span>
      </td>
      <td className={styles.td}>
        <AnaliseTabela analise={partida.analise} lote={partida.lote} t={t} />
      </td>
    </tr>
  )
}

function ItemLista({ partida, t }: { partida: PartidaBiblioteca; t: Tradutor }) {
  const lado = partida.cor === 'brancas' ? 'brancas' : 'pretas'
  const temErro = partida.analise.estado === 'com-erros'
  return (
    <li>
      <a href={`#/partida/${encodeURIComponent(partida.id)}`} className={styles.itemLista}>
        <PieceSwatch color={lado === 'brancas' ? 'white' : 'black'} label={t(`cor.${lado}`)} />
        <span className={styles.nomeLista}>
          <span className={styles.nomeTexto}>{partida.adversario}</span>
          <span className={styles.rating}>{partida.rating}</span>
        </span>
        <span className={styles.resultadoLista}>
          <ResultMark result={RESULTADO_MARCA[partida.resultado]}>
            {t(`resultado.${partida.resultado}`)}
          </ResultMark>
        </span>
        <span />
        <span className={styles.aberturaLista}>
          <span className={styles.codigo}>{partida.abertura.eco}</span>
          {partida.abertura.nome}
        </span>
        <span className={styles.direitaLista}>
          {temErro ? (
            <Badges analise={partida.analise} contar={false} t={t} />
          ) : (
            formatarData(partida.data, t)
          )}
        </span>
      </a>
    </li>
  )
}

export interface BibliotecaViewProps {
  /** A biblioteca inteira, de `partidasBiblioteca`. */
  partidas: PartidaBiblioteca[]
  /** Os períodos do filtro, de `periodosBiblioteca`. */
  periodos: PeriodoBiblioteca[]
  /** Usuário do cabeçalho, quando há biblioteca. */
  usuario?: HeaderUser
  estado: EstadoBiblioteca
  painelAberto: boolean
  onChange: (estado: EstadoBiblioteca) => void
  onTogglePainel: () => void
  pagina: number
  onPagina: (pagina: number) => void
}

/** A tela de Biblioteca com os dados e o estado vindos de fora. Usada por `Biblioteca` e pelos testes. */
export function BibliotecaView({
  partidas,
  periodos,
  usuario,
  estado,
  painelAberto,
  onChange,
  onTogglePainel,
  pagina,
  onPagina,
}: BibliotecaViewProps) {
  const t = useT(biblioteca)
  const { filtros, busca } = estado
  const filtradas = filtrar(partidas, estado, periodos)
  const vazia = filtradas.length === 0
  const totalPaginas = totalDePaginas(filtradas.length)
  const paginaAtual = Math.min(pagina, totalPaginas - 1)
  const inicio = paginaAtual * POR_PAGINA
  const visiveis = filtradas.slice(inicio, inicio + POR_PAGINA)
  const numeros = { total: filtradas.length, analisadas: analisadas(filtradas) }
  const contagem = contagens(partidas)
  const aberturas = aberturasDisponiveis(partidas)
  const sugestao = vazia ? sugestaoSemResultado(partidas, estado) : null
  const aberturaSelecionada = aberturas.find((item) => item.eco === filtros.abertura)
  const corSelecionada = filtros.cor === 'todas' ? null : filtros.cor
  const tituloVazia =
    corSelecionada && aberturaSelecionada && filtros.ritmos.length === 1 && filtros.ritmos[0]
      ? t('vazia.titulo', {
          cor: t(corSelecionada === 'brancas' ? 'cor.brancasMin' : 'cor.pretasMin'),
          abertura: aberturaSelecionada.curto,
          ritmo: t(`ritmo.adj.${filtros.ritmos[0]}`),
        })
      : t('vazia.generico')

  function atualizarFiltros(proximos: Filtros) {
    onChange({ ...estado, filtros: proximos })
  }

  const chips: { key: string; ativo: boolean; unico: boolean; rotulo: ReactNode }[] = [
    {
      key: 'cor',
      unico: filtros.cor !== 'todas',
      ativo: filtros.cor !== 'todas',
      rotulo:
        filtros.cor === 'todas'
          ? t('cor.legenda')
          : t(filtros.cor === 'brancas' ? 'cor.brancas' : 'cor.pretas'),
    },
    {
      key: 'resultado',
      unico: filtros.resultados.length === 1,
      ativo: filtros.resultados.length < RESULTADOS.length,
      rotulo:
        filtros.resultados.length === 1 ? (
          t(`resultado.${filtros.resultados[0] ?? 'vitoria'}`)
        ) : (
          <>
            {t('resultado.legenda')}
            {filtros.resultados.length < RESULTADOS.length && (
              <span className={styles.chipContagem}>{filtros.resultados.length}</span>
            )}
          </>
        ),
    },
    {
      key: 'ritmo',
      unico: filtros.ritmos.length === 1,
      ativo: filtros.ritmos.length < RITMOS.length,
      rotulo:
        filtros.ritmos.length === 1 ? (
          t(`ritmo.${filtros.ritmos[0] ?? 'blitz'}`)
        ) : (
          <>
            {t('ritmo.legenda')}
            {filtros.ritmos.length < RITMOS.length && (
              <span className={styles.chipContagem}>{filtros.ritmos.length}</span>
            )}
          </>
        ),
    },
    {
      key: 'abertura',
      unico: filtros.abertura !== 'todas',
      ativo: filtros.abertura !== 'todas',
      rotulo: aberturaSelecionada ? aberturaSelecionada.apelido : t('abertura.legenda'),
    },
    {
      key: 'periodo',
      unico: false,
      ativo: filtros.periodo !== FILTROS_PADRAO.periodo,
      rotulo:
        filtros.periodo !== FILTROS_PADRAO.periodo
          ? rotuloPeriodo(filtros.periodo, t)
          : t('periodo.legenda'),
    },
  ]
  // Chips com um único valor escolhido vêm primeiro; os demais mantêm a ordem.
  // Sem análise e fora da fila, da mais recente para a mais antiga (a lista já vem ordenada).
  const semAnalise = partidas
    .filter((partida) => partida.analise.estado === 'nao' && !partida.lote)
    .map((partida) => partida.id)

  const chipsOrdenados = [
    ...chips.filter((chip) => chip.unico),
    ...chips.filter((chip) => !chip.unico),
  ]

  return (
    <>
      <Header
        active="partidas"
        user={usuario}
        mobileEnd={
          <button
            type="button"
            aria-label={t('busca.rotulo')}
            aria-expanded={painelAberto}
            onClick={onTogglePainel}
            className={styles.botaoBuscaMobile}
          >
            <IconeLupa size={20} />
          </button>
        }
      />
      <main className={styles.main}>
        <aside
          aria-label={t('filtros')}
          className={cx(styles.aside, painelAberto && styles.asideAberto)}
        >
          <div className={styles.soMob}>
            <label className={styles.buscaRotulo}>
              <span className={styles.lupa}>
                <IconeLupa size={16} />
              </span>
              <span className={styles.srOnly}>{t('busca.rotulo')}</span>
              <input
                type="search"
                placeholder={t('busca.rotulo')}
                value={busca}
                onChange={(event) => onChange({ ...estado, busca: event.target.value })}
                className={cx(styles.busca, styles.buscaMobile)}
              />
            </label>
          </div>
          <Campos
            contagem={contagem}
            filtros={filtros}
            onChange={atualizarFiltros}
            rotuloPeriodo={(id) => rotuloPeriodo(id, t)}
            aberturas={aberturas}
            periodos={periodos}
          />
        </aside>

        <div className={styles.conteudo}>
          <div className={styles.topo}>
            <div className={styles.tituloBloco}>
              <h1 className={styles.titulo}>{t('titulo')}</h1>
              <p className={styles.resumo}>
                <span className={styles.numeroDestaque}>{numeros.total}</span> {t('resumo.de')}{' '}
                <span className={styles.numero}>{partidas.length}</span>{' '}
                <span className={styles.soDesk}>{t('resumo.partidasFiltros')}</span>
                <span className={styles.soMob}>{t('resumo.partidas')}</span>
                {numeros.analisadas > 0 && (
                  <>
                    {' '}
                    {t('separador')} <span className={styles.numero}>{numeros.analisadas}</span>{' '}
                    {t('resumo.analisadas')}
                  </>
                )}
              </p>
            </div>
            <label className={cx(styles.buscaRotulo, styles.soDesk)}>
              <span className={styles.lupa}>
                <IconeLupa size={16} />
              </span>
              <span className={styles.srOnly}>{t('busca.rotulo')}</span>
              <input
                type="search"
                placeholder={t('busca.rotulo')}
                value={busca}
                onChange={(event) => onChange({ ...estado, busca: event.target.value })}
                className={styles.busca}
              />
            </label>
          </div>

          <LoteAcao ids={semAnalise} />

          <div className={styles.soMob}>
            <div className={styles.chips}>
              {chipsOrdenados.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  aria-expanded={painelAberto}
                  onClick={onTogglePainel}
                  className={cx(styles.chip, chip.ativo && styles.chipAtivo)}
                >
                  {chip.rotulo}
                  <IconeSetaBaixo />
                </button>
              ))}
            </div>
          </div>

          {vazia ? (
            <div className={styles.vazia}>
              <p className={styles.vaziaTitulo}>{tituloVazia}</p>
              {sugestao && aberturaSelecionada && corSelecionada && (
                <p className={styles.vaziaTexto}>
                  {t(sugestao.n === 1 ? 'vazia.sugestaoUma' : 'vazia.sugestao', {
                    cor: t(corSelecionada === 'brancas' ? 'cor.brancasMin' : 'cor.pretasMin'),
                    abertura: aberturaSelecionada.apelido,
                    n: sugestao.n,
                    ritmo: t(`ritmo.nome.${sugestao.ritmo}`),
                  })}
                </p>
              )}
              <div className={styles.vaziaAcoes}>
                {sugestao && (
                  <Button
                    size={44}
                    className={styles.acao}
                    onClick={() =>
                      onChange({ ...estado, filtros: { ...filtros, ritmos: [sugestao.ritmo] } })
                    }
                  >
                    {t(sugestao.n === 1 ? 'vazia.verSugestaoUma' : 'vazia.verSugestao', {
                      n: sugestao.n,
                      ritmo: t(`ritmo.nome.${sugestao.ritmo}`),
                    })}
                  </Button>
                )}
                <Button
                  variant="secondary"
                  size={44}
                  className={styles.acao}
                  onClick={() => onChange(estadoInicial(partidas, periodos))}
                >
                  {t('vazia.limpar')}
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className={cx(styles.tabelaWrap, styles.soDesk)}>
                <table className={styles.tabela}>
                  <thead>
                    <tr>
                      <th scope="col" className={styles.th}>
                        {t('tabela.data')}
                      </th>
                      <th scope="col" className={styles.th}>
                        {t('tabela.adversario')}
                      </th>
                      <th scope="col" className={styles.th}>
                        {t('tabela.resultado')}
                      </th>
                      <th scope="col" className={styles.th}>
                        {t('tabela.abertura')}
                      </th>
                      <th scope="col" className={styles.th}>
                        {t('tabela.ritmo')}
                      </th>
                      <th scope="col" className={cx(styles.th, styles.thDireita)}>
                        {t('tabela.lances')}
                      </th>
                      <th scope="col" className={styles.th}>
                        {t('tabela.analise')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visiveis.map((partida) => (
                      <LinhaTabela key={partida.id} partida={partida} t={t} />
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className={cx(styles.lista, styles.soMob)}>
                {filtradas.map((partida) => (
                  <ItemLista key={partida.id} partida={partida} t={t} />
                ))}
              </ul>
              <div className={cx(styles.paginacao, styles.soDesk)}>
                <span>
                  {t('paginacao.mostrando', {
                    de: inicio + 1,
                    ate: inicio + visiveis.length,
                    total: numeros.total,
                  })}
                </span>
                <div className={styles.botoesPaginacao}>
                  <Button
                    variant="secondary"
                    size={40}
                    disabled={paginaAtual === 0}
                    onClick={() => onPagina(paginaAtual - 1)}
                  >
                    {t('paginacao.anteriores')}
                  </Button>
                  <Button
                    variant="secondary"
                    size={40}
                    disabled={paginaAtual >= totalPaginas - 1}
                    onClick={() => onPagina(paginaAtual + 1)}
                  >
                    {t('paginacao.proximas')}
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
      <BottomNav active="partidas" />
    </>
  )
}

/** A biblioteca importada, lida do banco. Sem biblioteca, ou enquanto carrega, não mostra nada. */
export function Biblioteca() {
  const biblioteca = useExigirBiblioteca()
  const usuario = useUsuarioCabecalho()
  const [agora] = useState(() => new Date())
  // Enquanto o usuário não mexe nos filtros, o estado é o inicial, calculado da biblioteca carregada.
  const [editado, setEditado] = useState<EstadoBiblioteca | undefined>(undefined)
  const [painelAberto, setPainelAberto] = useState(false)
  const [pagina, setPagina] = useState(0)
  const lote = useLote()
  const partidas = useMemo(
    () =>
      partidasBiblioteca(biblioteca.partidas, biblioteca.analises, {
        analisando: lote.analisando,
        naFila: lote.naFila,
      }),
    [biblioteca.partidas, biblioteca.analises, lote.analisando, lote.naFila],
  )
  const periodos = useMemo(() => periodosBiblioteca(agora), [agora])
  const estado = useMemo(
    () => editado ?? estadoInicial(partidas, periodos),
    [editado, partidas, periodos],
  )
  if (!temBiblioteca(biblioteca)) return null
  return (
    <BibliotecaView
      partidas={partidas}
      periodos={periodos}
      usuario={usuario}
      estado={estado}
      painelAberto={painelAberto}
      pagina={pagina}
      onPagina={setPagina}
      onChange={(proximo) => {
        setEditado(proximo)
        setPagina(0)
      }}
      onTogglePainel={() => setPainelAberto((aberto) => !aberto)}
    />
  )
}
