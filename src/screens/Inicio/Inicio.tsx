import { useState, type FormEvent } from 'react'
import { navigate } from '../../app/router'
import { Board } from '../../ui/Board'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { Header } from '../../ui/Header'
import { ResultBar } from '../../ui/ResultBar'
import { Segmented } from '../../ui/Segmented'
import { usuarioAtual } from '../../fixtures/usuario'
import { useT } from '../../i18n'
import inicio, { type InicioKey } from '../../i18n/inicio'
import { exemploInicio, fenDeLances, USUARIO_SUGERIDO, usuarioInexistente } from './fixtures'
import styles from './Inicio.module.css'

type Conta = 'lichess' | 'chesscom'
type Fonte = Conta | 'pgn'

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

const ERRO_ID = 'erro-usuario'

const FEN_EXEMPLO = fenDeLances(exemploInicio.posicao.lances)
const { vitorias, empates, derrotas, aproveitamento } = exemploInicio.resultados
const TOTAL_PARTIDAS = vitorias + empates + derrotas

/** Tela de Início: formulário de importação, com o estado de usuário não encontrado. */
export function Inicio() {
  const t = useT(inicio)
  const [fonte, setFonte] = useState<Fonte>('lichess')
  const [usuario, setUsuario] = useState(usuarioAtual.nome)
  const [erro, setErro] = useState(false)

  const conta = fonte === 'pgn' ? null : CONTA[fonte]

  function escolherFonte(proxima: Fonte) {
    setFonte(proxima)
    setErro(false)
  }

  function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (conta && usuarioInexistente(usuario)) {
      setErro(true)
      return
    }
    navigate('/importando')
  }

  return (
    <div className={styles.tela}>
      <Header />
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
                <label className={styles.campo}>
                  {t(conta.campo)}
                  <input
                    type="text"
                    className={cx(styles.entrada, erro && styles.entradaErro)}
                    value={usuario}
                    aria-invalid={erro || undefined}
                    aria-describedby={erro ? ERRO_ID : undefined}
                    onChange={(event) => {
                      setUsuario(event.target.value)
                      setErro(false)
                    }}
                  />
                </label>
              ) : (
                <label className={styles.campo}>
                  {t('campo.pgn')}
                  <input type="file" accept=".pgn" className={styles.entrada} />
                </label>
              )}

              {conta && (
                <label className={styles.campoPeriodo}>
                  {t('periodo')}
                  <select className={styles.seletor}>
                    <option>{t('periodo.12m')}</option>
                    <option>{t('periodo.24m')}</option>
                    <option>{t('periodo.tudo')}</option>
                  </select>
                </label>
              )}

              <Button type="submit" size={48}>
                {t('importar')}
              </Button>
            </div>

            {erro && conta && (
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
                <span>
                  {t('erro.naoExiste')} <span className={styles.mono}>{usuario.trim()}</span>{' '}
                  {t('erro.noFonte', { fonte: t(conta.nome) })}{' '}
                  <span className={styles.monoForte}>{USUARIO_SUGERIDO}</span>
                  {t('erro.fim')}
                </span>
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
