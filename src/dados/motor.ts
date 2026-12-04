import { Chess } from 'chess.js'
import type { LinhaMotor } from '../core/types'
import { lerInfo, type InfoUci } from '../core/engine/uci'

export interface OpcoesAvaliar {
  profundidade: number
  /** Quantas linhas o motor devolve (multipv). */
  multipv: number
  signal?: AbortSignal
}

/** Tempo máximo para o motor responder 'uciok' e 'readyok'. */
const TEMPO_HANDSHAKE_MS = 15000

function cancelamento(): DOMException {
  return new DOMException('Análise cancelada', 'AbortError')
}

/** Converte a variante UCI em SAN, parando no primeiro lance ilegal. */
function uciParaSan(fen: string, pvUci: string[]): string[] {
  const tabuleiro = new Chess(fen)
  const san: string[] = []
  for (const uci of pvUci) {
    try {
      const lance = tabuleiro.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci.slice(4, 5) || undefined,
      })
      san.push(lance.san)
    } catch {
      break
    }
  }
  return san
}

/** Converte as linhas UCI (ponto de vista de quem joga) para o ponto de vista das brancas. */
function montarLinhas(fen: string, infos: InfoUci[]): LinhaMotor[] {
  const sinal = new Chess(fen).turn() === 'w' ? 1 : -1
  return [...infos]
    .sort((a, b) => a.multipv - b.multipv)
    .map((info): LinhaMotor => {
      const pv = uciParaSan(fen, info.pv)
      if (info.mate !== undefined) {
        const mate = info.mate * sinal
        return { avaliacao: mate > 0 ? 10 : -10, mate, pv }
      }
      const avaliacao = ((info.cp ?? 0) * sinal) / 100
      return { avaliacao: avaliacao === 0 ? 0 : avaliacao, pv }
    })
}

/**
 * Um Stockfish em Worker. Uma análise por vez, na ordem em que foram pedidas. Cancelar com
 * `signal` manda `stop`, espera o `bestmove` e só então rejeita com AbortError, para que a
 * próxima análise não receba linhas atrasadas.
 */
export class Motor {
  private readonly worker: Worker
  private fila: Promise<unknown> = Promise.resolve()
  private ouvinte?: (linha: string) => void
  private rejeitarAtual?: (erro: Error) => void
  private pronto?: Promise<void>
  private encerrado = false
  /** Erro que deixou o motor inutilizável: jobs atuais, enfileirados e futuros são rejeitados com ele. */
  private quebrado?: Error

  /** Cria o motor com o script de `public/engine/`, respeitando o caminho base do site. */
  static criar(url?: string): Motor {
    const endereco = url ?? `${import.meta.env.BASE_URL}engine/stockfish-19-lite-single.js`
    return new Motor(() => new Worker(endereco))
  }

  /** `fabrica` cria o Worker; nos testes, recebe um Worker falso. */
  constructor(fabrica: () => Worker) {
    this.worker = fabrica()
    this.worker.onmessage = (evento: MessageEvent<unknown>) => this.receber(evento)
    this.worker.onerror = () => this.quebrar(new Error('Falha no motor de análise'))
  }

  /**
   * Avalia uma posição. Retorna as linhas do motor (melhor primeiro) com pontuação do ponto de vista
   * das brancas e variantes em SAN. Posição sem lances legais (mate ou afogamento) devolve []
   * sem chamar o motor.
   */
  avaliar(fen: string, opcoes: OpcoesAvaliar): Promise<LinhaMotor[]> {
    const tarefa = this.fila.then(() => this.executar(fen, opcoes))
    this.fila = tarefa.catch(() => undefined)
    return tarefa
  }

  /** Encerra o Worker. Uma análise em andamento é rejeitada. */
  encerrar(): void {
    this.encerrado = true
    this.rejeitarAtual?.(new Error('Motor encerrado'))
    this.worker.terminate()
  }

  private async executar(fen: string, opcoes: OpcoesAvaliar): Promise<LinhaMotor[]> {
    if (opcoes.signal?.aborted) throw cancelamento()
    if (this.encerrado) throw new Error('Motor encerrado')
    if (this.quebrado) throw this.quebrado

    if (new Chess(fen).moves().length === 0) return []

    await this.iniciar()
    if (opcoes.signal?.aborted) throw cancelamento()

    const infos = await this.buscar(fen, opcoes)
    return montarLinhas(fen, infos)
  }

  private receber(evento: MessageEvent<unknown>): void {
    if (typeof evento.data !== 'string') return
    for (const bruta of evento.data.split('\n')) {
      const linha = bruta.trim()
      if (linha) this.ouvinte?.(linha)
    }
  }

  /** Marca o motor como inutilizável e rejeita a análise em andamento, se houver. */
  private quebrar(erro: Error): void {
    this.quebrado ??= erro
    this.rejeitarAtual?.(erro)
  }

  private enviar(comando: string): void {
    this.worker.postMessage(comando)
  }

  private iniciar(): Promise<void> {
    this.pronto ??= this.handshake().catch((erro: unknown) => {
      this.pronto = undefined
      throw erro
    })
    return this.pronto
  }

  private async handshake(): Promise<void> {
    await this.esperar('uci', (linha) => linha === 'uciok')
    await this.esperar('isready', (linha) => linha === 'readyok')
  }

  private esperar(comando: string, chegou: (linha: string) => boolean): Promise<void> {
    return new Promise((resolver, rejeitar) => {
      const relogio = setTimeout(() => {
        this.quebrar(new Error('O motor não respondeu a tempo'))
      }, TEMPO_HANDSHAKE_MS)
      this.rejeitarAtual = (erro) => {
        clearTimeout(relogio)
        this.limparOuvintes()
        rejeitar(erro)
      }
      this.ouvinte = (linha) => {
        if (!chegou(linha)) return
        clearTimeout(relogio)
        this.limparOuvintes()
        resolver()
      }
      this.enviar(comando)
    })
  }

  private buscar(fen: string, opcoes: OpcoesAvaliar): Promise<InfoUci[]> {
    return new Promise((resolver, rejeitar) => {
      let profundidadeAtual = 0
      let porLinha = new Map<number, InfoUci>()
      let cancelado = false

      const aoCancelar = (): void => {
        cancelado = true
        this.enviar('stop')
      }
      const finalizar = (): void => {
        opcoes.signal?.removeEventListener('abort', aoCancelar)
        this.limparOuvintes()
      }

      opcoes.signal?.addEventListener('abort', aoCancelar, { once: true })
      this.rejeitarAtual = (erro) => {
        finalizar()
        rejeitar(erro)
      }
      this.ouvinte = (linha) => {
        if (linha.startsWith('bestmove')) {
          finalizar()
          if (cancelado) rejeitar(cancelamento())
          else resolver([...porLinha.values()])
          return
        }
        const info = lerInfo(linha)
        if (!info) return
        // Só guarda as linhas da profundidade mais alta recebida.
        if (info.profundidade > profundidadeAtual) {
          profundidadeAtual = info.profundidade
          porLinha = new Map()
        }
        if (info.profundidade === profundidadeAtual) porLinha.set(info.multipv, info)
      }

      this.enviar(`setoption name MultiPV value ${opcoes.multipv}`)
      this.enviar(`position fen ${fen}`)
      this.enviar(`go depth ${opcoes.profundidade}`)
    })
  }

  private limparOuvintes(): void {
    this.ouvinte = undefined
    this.rejeitarAtual = undefined
  }
}
