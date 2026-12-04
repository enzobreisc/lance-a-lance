import { useEffect, useRef, type ReactNode } from 'react'
import { Chessground } from 'chessground'
import type { Config } from 'chessground/config'
import 'chessground/assets/chessground.base.css'
import 'chessground/assets/chessground.cburnett.css'
import { cx } from './cx'
import styles from './Board.module.css'

type Api = ReturnType<typeof Chessground>
type Key = NonNullable<Config['lastMove']>[number]

export interface BoardProps {
  /** Posição em FEN. Quando muda, o chessground anima a transição das peças. */
  fen: string
  orientation: 'white' | 'black'
  /** Casas de origem e destino do último lance, ex.: ['e2', 'e4']. */
  lastMove?: [string, string]
  /** Mostra as letras e os números das casas. Padrão: true. */
  coordinates?: boolean
  /** Duração da animação das peças, em ms. Padrão: 250. Importando usa 350. */
  animationMs?: number
  /** Nome acessível do tabuleiro, já traduzido. */
  label: string
  className?: string
  /** Sobreposições, como a seta SVG de Análise. Ficam por cima do tabuleiro. */
  children?: ReactNode
}

const DEFAULT_ANIMATION_MS = 250

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  )
}

function toLastMove(lastMove: [string, string] | undefined): Key[] | undefined {
  return lastMove ? ([lastMove[0], lastMove[1]] as Key[]) : undefined
}

/** Tabuleiro somente leitura, sobre chessground, com as cores dos mockups. */
export function Board({
  fen,
  orientation,
  lastMove,
  coordinates = true,
  animationMs = DEFAULT_ANIMATION_MS,
  label,
  className,
  children,
}: BoardProps) {
  const cgRef = useRef<HTMLDivElement>(null)
  const apiRef = useRef<Api | null>(null)
  // Última versão das props, lida pela criação do tabuleiro (que roda uma vez só).
  const latestRef = useRef({ fen, orientation, lastMove, animationMs })

  useEffect(() => {
    latestRef.current = { fen, orientation, lastMove, animationMs }
  }, [fen, orientation, lastMove, animationMs])

  // Cria o tabuleiro uma vez. O destroy na limpeza cobre o StrictMode, que monta duas vezes.
  useEffect(() => {
    const el = cgRef.current
    if (!el) return
    const latest = latestRef.current
    const api = Chessground(el, {
      viewOnly: true,
      coordinates,
      fen: latest.fen,
      orientation: latest.orientation,
      lastMove: toLastMove(latest.lastMove),
      animation: { enabled: !prefersReducedMotion(), duration: latest.animationMs },
    })
    apiRef.current = api
    return () => {
      api.destroy()
      apiRef.current = null
    }
    // Criação única: as mudanças seguintes passam pelo api.set() abaixo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const lastFrom = lastMove?.[0]
  const lastTo = lastMove?.[1]
  useEffect(() => {
    apiRef.current?.set({
      fen,
      orientation,
      lastMove: lastFrom && lastTo ? toLastMove([lastFrom, lastTo]) : undefined,
      animation: { enabled: !prefersReducedMotion(), duration: animationMs },
    })
  }, [fen, orientation, lastFrom, lastTo, animationMs])

  return (
    <div
      role="img"
      aria-label={label}
      className={cx(styles.board, !coordinates && styles.noCoordinates, className)}
    >
      <div ref={cgRef} className={styles.cg} aria-hidden="true" />
      {children}
    </div>
  )
}
