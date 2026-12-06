import { useMemo, useState } from 'react'
import { Chess } from 'chess.js'
import { ativa } from '../../app/flags'
import { navigate } from '../../app/router'
import type { Partida } from '../../core/types'
import { lerContinuar } from '../../dados/continuar'
import { useBiblioteca } from '../../dados/biblioteca'
import { usuarioDoPerfil } from '../../dados/sessao'
import { lote, estimarSegundos, useLote, workersDoLote } from '../../dados/lote'
import { BarraLote } from '../../ui/BarraLote'
import { LoteDialogo } from '../../ui/LoteDialogo'
import { Board } from '../../ui/Board'
import { BottomNav } from '../../ui/BottomNav'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { Header } from '../../ui/Header'
import { useLocale, useT } from '../../i18n'
import painel from '../../i18n/painel'
import { Importar } from './Importar'
import { MINIMO_PARA_ENTENDER, proximoPasso, trilha, type Etapa } from './proximoPasso'
import styles from './Inicio.module.css'

const NOME_FONTE = { lichess: 'Lichess', chesscom: 'Chess.com', pgn: 'PGN' } as const

/** Posição depois de `ply` meios-lances; lance ilegal na lista devolve a última posição válida. */
function posicaoApos(partida: Partida, ply: number): { fen: string; ultimo?: [string, string] } {
  const jogo = new Chess()
  let ultimo: [string, string] | undefined
  for (const san of partida.lances.slice(0, ply)) {
    try {
      const lance = jogo.move(san)
      ultimo = [lance.from, lance.to]
    } catch {
      break
    }
  }
  return { fen: jogo.fen(), ultimo }
}

function Marca({ etapa, letra }: { etapa: Etapa; letra: string }) {
  const t = useT(painel)
  const estado = etapa.estado
  return (
    <span
      className={cx(
        styles.marca,
        estado === 'feito' && styles.marcaFeita,
        estado === 'agora' && styles.marcaAgora,
        (estado === 'pendente' || estado === 'travado') && styles.marcaPendente,
      )}
      role="img"
      aria-label={estado === 'pendente' ? undefined : t(`etapa.${estado}`)}
      aria-hidden={estado === 'pendente' || undefined}
    >
      {estado === 'feito' ? (
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" className={styles.icone}>
          <polyline points="5 12 10 17 19 7" />
        </svg>
      ) : estado === 'travado' && letra !== 'd' ? (
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" className={styles.icone}>
          <rect x="5" y="11" width="14" height="9" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
      ) : (
        <span className={styles.letra}>{letra}</span>
      )}
    </span>
  )
}

/**
 * Início. Sem biblioteca é a importação (primeiro acesso); com biblioteca responde "o que eu faço
 * agora?" com um cartão de próximo passo. Canvas: `design/telas-0.2/Inicio2*.dc.html`.
 */
export function Inicio() {
  const biblioteca = useBiblioteca()
  // Enquanto o banco carrega, só o cabeçalho: evita piscar o formulário antes de saber se há biblioteca.
  if (biblioteca.estado === 'carregando') {
    return (
      <div className={styles.tela}>
        <Header />
      </div>
    )
  }
  if (!biblioteca.perfil) return <Importar />
  return <Painel biblioteca={biblioteca} />
}

function Painel({ biblioteca }: { biblioteca: ReturnType<typeof useBiblioteca> }) {
  const t = useT(painel)
  const { locale } = useLocale()
  const { perfil, partidas, analises } = biblioteca
  const usuario = usuarioDoPerfil(perfil)
  const nomeFonte = perfil ? NOME_FONTE[perfil.fonte] : ''

  const passo = proximoPasso(partidas, analises)
  const analisadas = partidas.filter((partida) => analises.has(partida.id)).length
  const etapas = trilha(partidas.length, analisadas, ativa('treinar'))
  const continuar = useMemo(() => lerContinuar(), [])
  const retomada = continuar ? partidas.find((p) => p.id === continuar.partidaId) : undefined

  const abrir = (id: string) => navigate(`/partida/${encodeURIComponent(id)}`)
  const rever = passo?.tipo === 'rever'

  // Lote (0.3): várias partidas sem análise viram "Analisar N partidas" em vez de uma só.
  const estadoLote = useLote()
  const [escolhendo, setEscolhendo] = useState(false)
  const idsLote = partidas
    .filter(
      (p) =>
        !analises.has(p.id) &&
        !estadoLote.analisando.includes(p.id) &&
        !estadoLote.naFila.includes(p.id),
    )
    .map((p) => p.id)
  const emLote = ativa('lote') && passo?.tipo === 'analisar' && idsLote.length > 1
  const nLote = Math.min(50, idsLote.length)

  const data = (partida: Partida) =>
    partida.inicio === undefined
      ? undefined
      : new Intl.DateTimeFormat(locale === 'pt' ? 'pt-BR' : 'en-US', {
          month: 'short',
          year: 'numeric',
        }).format(partida.inicio)

  const notas: Record<Etapa['chave'], string> = {
    importar: t('etapa.importar.nota', { n: partidas.length, fonte: nomeFonte }),
    analisar: t('etapa.analisar.nota', { a: analisadas, n: partidas.length }),
    entender:
      analisadas >= MINIMO_PARA_ENTENDER
        ? t('etapa.entender.livre')
        : t('etapa.entender.trava', {
            min: MINIMO_PARA_ENTENDER,
            faltam: MINIMO_PARA_ENTENDER - analisadas,
          }),
    treinar: t('etapa.treinar.nota'),
  }
  const letras: Record<Etapa['chave'], string> = {
    importar: 'a',
    analisar: 'b',
    entender: 'c',
    treinar: 'd',
  }

  return (
    <div className={styles.tela}>
      <Header active="inicio" user={usuario} />
      <main className={styles.principal}>
        <div className={styles.coluna}>
          <div className={styles.cabecalho}>
            <p className={styles.saudacao}>{t('saudacao', { nome: perfil?.usuario ?? '' })}</p>
            <h1 className={styles.titulo}>{t('titulo')}</h1>
          </div>

          {estadoLote.fase !== 'ociosa' && ativa('lote') ? (
            <BarraLote />
          ) : (
            passo && (
              <section className={styles.cartao} aria-labelledby="passo-titulo">
                <p className={styles.rotulo}>{t('passo.rotulo')}</p>
                <div className={styles.passoTexto}>
                  <h2 id="passo-titulo" className={styles.passoTitulo}>
                    {emLote
                      ? t('lote.titulo', { n: nLote })
                      : t(rever ? 'rever.titulo' : 'analisar.titulo')}
                  </h2>
                  <p className={styles.passoNota}>
                    {emLote
                      ? t('lote.texto', {
                          min: Math.max(
                            1,
                            Math.round(estimarSegundos(nLote, workersDoLote()) / 60),
                          ),
                        })
                      : t(rever ? 'rever.texto' : 'analisar.texto')}
                  </p>
                </div>
                <div className={styles.acoes}>
                  <Button
                    size={48}
                    className={styles.acaoPrincipal}
                    onClick={() =>
                      emLote ? void lote().iniciar(idsLote.slice(0, nLote)) : abrir(passo.partidaId)
                    }
                  >
                    {emLote
                      ? t('lote.acao', { n: nLote })
                      : t(rever ? 'rever.acao' : 'analisar.acao')}
                  </Button>
                  <Button
                    variant="link"
                    size={36}
                    className={styles.acaoLink}
                    onClick={() => (emLote ? setEscolhendo(true) : navigate('/biblioteca'))}
                  >
                    {emLote ? t('lote.escolher') : t('escolher')}
                  </Button>
                </div>
              </section>
            )
          )}
          {escolhendo && <LoteDialogo ids={idsLote} onFechar={() => setEscolhendo(false)} />}

          <div className={styles.caminho}>
            <h2 className={styles.subtitulo}>{t('caminho.titulo')}</h2>
            <ol className={styles.trilha} aria-label={t('caminho.titulo')}>
              {etapas.map((etapa) => (
                <li key={etapa.chave} className={styles.etapa}>
                  <div className={styles.marcaLinha}>
                    <Marca etapa={etapa} letra={letras[etapa.chave]} />
                    {etapa.chave !== 'treinar' && (
                      <span
                        aria-hidden="true"
                        className={cx(styles.fio, etapa.estado === 'feito' && styles.fioFeito)}
                      />
                    )}
                  </div>
                  <div className={styles.etapaTexto}>
                    <span
                      className={cx(
                        styles.etapaNome,
                        etapa.estado === 'travado' || etapa.estado === 'pendente'
                          ? styles.apagado
                          : undefined,
                      )}
                    >
                      {etapa.chave === 'analisar' && etapa.estado === 'agora'
                        ? t('etapa.analisar.agora')
                        : t(`etapa.${etapa.chave}`)}
                    </span>
                    <span className={styles.etapaNota}>{notas[etapa.chave]}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {retomada && continuar && (
          <aside className={styles.lateral}>
            <h2 className={styles.subtitulo}>{t('continuar.titulo')}</h2>
            <section className={styles.retomada}>
              <Board
                fen={posicaoApos(retomada, continuar.ply).fen}
                orientation={retomada.cor === 'pretas' ? 'black' : 'white'}
                lastMove={posicaoApos(retomada, continuar.ply).ultimo}
                label={t('continuar.tabuleiro', {
                  nome: `${retomada.brancas.nome} × ${retomada.pretas.nome}`,
                })}
              />
              <div className={styles.retomadaTexto}>
                <span className={styles.retomadaNome}>
                  {retomada.brancas.nome} × {retomada.pretas.nome}
                </span>
                <span className={styles.retomadaNota}>
                  {[
                    retomada.abertura?.nome,
                    data(retomada),
                    continuar.total > 0
                      ? t('continuar.momentos', { v: continuar.vistos, t: continuar.total })
                      : undefined,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
              <a className={styles.voltar} href={`#/partida/${encodeURIComponent(retomada.id)}`}>
                {t('continuar.voltar')}
                <svg
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  className={styles.icone}
                >
                  <polyline points="9 6 15 12 9 18" />
                </svg>
              </a>
            </section>
            <p className={styles.rodape}>
              {t('rodape.antes')}{' '}
              <a href="#/biblioteca" className={styles.rodapeLink}>
                {t('rodape.link')}
              </a>
              .
            </p>
          </aside>
        )}
      </main>
      <BottomNav active="inicio" />
    </div>
  )
}
