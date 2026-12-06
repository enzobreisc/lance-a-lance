import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { navigate } from '../../app/router'
import type { Fonte } from '../../core/types'
import { useBiblioteca } from '../../dados/biblioteca'
import {
  importarPgn,
  iniciarImportacao,
  lerImportacao,
  limparErroImportacao,
} from '../../dados/importar'
import { usuarioDoPerfil } from '../../dados/sessao'
import { Board } from '../../ui/Board'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { Header } from '../../ui/Header'
import { ResultBar } from '../../ui/ResultBar'
import { Segmented } from '../../ui/Segmented'
import { useT, type Vars } from '../../i18n'
import inicio, { type InicioKey } from '../../i18n/inicio'
import {
  campoDoPerfil,
  erroDaImportacao,
  mesesDoPeriodo,
  PERIODOS,
  type Conta,
  type ErroTela,
  type Periodo,
} from './dados'
import { exemploInicio, fenDeLances } from './fixtures'
import styles from './Importar.module.css'

interface TextosConta {
  nome: InicioKey
  campo: InicioKey
  nota: InicioKey
}

const CONTA: Record<Conta, TextosConta> = {
  lichess: {
    nome: 'fonte.lichess',
    campo: 'campo.lichess',
    nota: 'nota.lichess',
  },
  chesscom: {
    nome: 'fonte.chesscom',
    campo: 'campo.chesscom',
    nota: 'nota.chesscom',
  },
}

const TEXTO_ERRO: Record<Exclude<ErroTela['tipo'], 'usuario-inexistente'>, InicioKey> = {
  rede: 'erro.rede',
  limite: 'erro.limite',
  desconhecido: 'erro.desconhecido',
  pgn: 'erro.pgn',
}

const ERRO_ID = 'erro-usuario'

const FEN_EXEMPLO = fenDeLances(exemploInicio.posicao.lances)
const { vitorias, empates, derrotas, aproveitamento } = exemploInicio.resultados
const TOTAL_PARTIDAS = vitorias + empates + derrotas

type Tr = (chave: InicioKey, vars?: Vars) => string

/** Texto do erro: a mensagem de usuário inexistente cita o nome digitado e a fonte. */
function textoDoErro(erro: ErroTela, t: Tr): ReactNode {
  if (erro.tipo !== 'usuario-inexistente') return t(TEXTO_ERRO[erro.tipo])
  return (
    <>
      {t('erro.naoExiste')} <span className={styles.mono}>{erro.usuario.trim()}</span>{' '}
      {t('erro.noFonte', { fonte: t(CONTA[erro.fonte].nome) })}
    </>
  )
}

/** Importação: formulário e exemplo da abertura. É o primeiro acesso e a rota #/importar. */
export function Importar() {
  const t = useT(inicio)
  const biblioteca = useBiblioteca()
  const perfil = biblioteca.perfil

  // Uma falha da importação anterior (que terminou na tela Importando) aparece aqui, com o nome que foi
  // digitado. Editar o campo ou trocar de aba a tira.
  const [falha] = useState(() => erroDaImportacao(lerImportacao()))
  const [fonte, setFonte] = useState<Fonte>(falha?.fonte ?? 'lichess')
  const [usuario, setUsuario] = useState(falha?.usuario ?? '')
  const [periodo, setPeriodo] = useState<Periodo>('12m')
  const [arquivo, setArquivo] = useState<File | undefined>()
  const [importando, setImportando] = useState(false)
  const [erro, setErro] = useState<ErroTela | undefined>(falha)
  // Depois de o usuário mexer no formulário, o perfil salvo não sobrescreve o que ele digitou.
  const tocado = useRef(falha !== undefined)

  // A falha aparece uma vez: depois de lida, sai do estado da importação.
  useEffect(() => {
    if (falha) limparErroImportacao()
  }, [falha])

  useEffect(() => {
    if (tocado.current || !perfil) return
    const campo = campoDoPerfil(perfil)
    setFonte(campo.fonte)
    setUsuario(campo.usuario)
  }, [perfil])

  const conta = fonte === 'pgn' ? null : CONTA[fonte]
  const erroUsuario = erro?.tipo === 'usuario-inexistente'

  function escolherFonte(proxima: Fonte) {
    tocado.current = true
    setFonte(proxima)
    setErro(undefined)
  }

  function alterarUsuario(valor: string) {
    tocado.current = true
    setUsuario(valor)
    setErro(undefined)
  }

  function alterarArquivo(event: { target: { files: FileList | null } }) {
    setArquivo(event.target.files?.[0])
    setErro(undefined)
  }

  async function importarArquivo(escolhido: File) {
    setImportando(true)
    try {
      const texto = await escolhido.text()
      const { total } = await importarPgn(texto)
      if (total === 0) {
        setErro({ tipo: 'pgn', fonte: 'pgn', usuario: '' })
        return
      }
      navigate('/biblioteca')
    } catch {
      setErro({ tipo: 'desconhecido', fonte: 'pgn', usuario: '' })
    } finally {
      setImportando(false)
    }
  }

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (fonte === 'pgn') {
      // Ignora o envio enquanto um arquivo já está sendo lido e gravado.
      if (arquivo && !importando) await importarArquivo(arquivo)
      return
    }
    const nome = usuario.trim()
    if (nome === '') return
    iniciarImportacao(fonte, nome, mesesDoPeriodo(periodo))
    navigate('/importando')
  }

  return (
    <div className={styles.tela}>
      <Header active={perfil ? 'partidas' : undefined} user={usuarioDoPerfil(perfil)} />
      <main className={styles.principal}>
        <div className={styles.coluna}>
          <div className={styles.cabecalho}>
            <h1 className={styles.titulo}>{t('titulo')}</h1>
            <p className={styles.intro}>{t('intro.desk')}</p>
            <p className={styles.introCelular}>{t('intro.mob')}</p>
          </div>

          <form className={styles.formulario} onSubmit={enviar}>
            <Segmented<Fonte>
              className={styles.abas}
              label={t('fonte.label')}
              value={fonte}
              onChange={escolherFonte}
              options={[
                { value: 'lichess', label: t('fonte.lichess') },
                { value: 'chesscom', label: t('fonte.chesscom') },
                { value: 'pgn', label: t('fonte.pgn') },
              ]}
            />

            <div className={styles.linha}>
              {conta ? (
                <label key="usuario" className={styles.campo}>
                  {t(conta.campo)}
                  <input
                    type="text"
                    className={cx(styles.entrada, erroUsuario && styles.entradaErro)}
                    value={usuario}
                    aria-invalid={erroUsuario || undefined}
                    aria-describedby={erro ? ERRO_ID : undefined}
                    onChange={(event) => alterarUsuario(event.target.value)}
                  />
                </label>
              ) : (
                <label key="arquivo" className={styles.campo}>
                  {t('campo.pgn')}
                  <input
                    type="file"
                    accept=".pgn"
                    className={styles.entrada}
                    aria-describedby={erro ? ERRO_ID : undefined}
                    onChange={alterarArquivo}
                  />
                </label>
              )}

              {conta && (
                <label className={styles.campoPeriodo}>
                  {t('periodo')}
                  <select
                    className={styles.seletor}
                    value={periodo}
                    onChange={(event) => {
                      const escolhido = PERIODOS.find((p) => p === event.target.value)
                      if (escolhido) setPeriodo(escolhido)
                    }}
                  >
                    <option value="12m">{t('periodo.12m')}</option>
                    <option value="24m">{t('periodo.24m')}</option>
                    <option value="tudo">{t('periodo.tudo')}</option>
                  </select>
                </label>
              )}

              <Button type="submit" size={48}>
                {t('importar')}
              </Button>
            </div>

            {erro && (
              <p id={ERRO_ID} className={styles.erro}>
                <span className={styles.iconeErro}>
                  <svg
                    aria-hidden="true"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={styles.icone}
                  >
                    <circle cx="12" cy="12" r="9" />
                    <line x1="12" y1="7.5" x2="12" y2="12.5" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                </span>
                <span>{textoDoErro(erro, t)}</span>
              </p>
            )}

            {conta && <p className={styles.nota}>{t(conta.nota)}</p>}
          </form>

          {!erro && (
            <div className={styles.previa}>
              <div className={styles.miniatura}>
                <Board fen={FEN_EXEMPLO} orientation="white" label={t('tabuleiro.mob')} />
              </div>
              <div className={styles.previaTexto}>
                <span className={styles.codigoCelular}>{exemploInicio.posicao.codigoEco}</span>{' '}
                {t('exemplo.abertura')}
                <br />
                {t('exemplo.mobNota')}
              </div>
            </div>
          )}
        </div>

        <figure className={styles.figura}>
          <Board
            fen={FEN_EXEMPLO}
            orientation="white"
            lastMove={exemploInicio.posicao.ultimoLance}
            label={t('tabuleiro.desk')}
          />
          <figcaption className={styles.legenda}>
            <span className={styles.lances}>{t('exemplo.lances')}</span>
            <span>
              <span className={styles.codigo}>{exemploInicio.posicao.codigoEco}</span>{' '}
              {t('exemplo.abertura')}
            </span>
          </figcaption>
          <div className={styles.resultado}>
            <span className={styles.resultadoRotulo}>
              {t('exemplo.rotulo', { n: TOTAL_PARTIDAS })}
            </span>
            <ResultBar
              wins={vitorias}
              draws={empates}
              losses={derrotas}
              label={t('exemplo.resumo', {
                v: vitorias,
                e: empates,
                d: derrotas,
                n: TOTAL_PARTIDAS,
              })}
            />
            <span className={styles.percentual}>{`${aproveitamento}%`}</span>
          </div>
        </figure>
      </main>
    </div>
  )
}
