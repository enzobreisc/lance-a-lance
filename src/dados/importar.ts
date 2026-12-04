import { useSyncExternalStore } from 'react'
import { type BaseAberturas, carregarBase, identificar } from '../core/aberturas/identificar'
import { buscarMesChesscom, listarMesesChesscom } from '../core/sources/chesscom'
import { ErroFonte } from '../core/sources/erros'
import { buscarMesLichess } from '../core/sources/lichess'
import { lerPgn } from '../core/sources/pgn'
import type { MesProgresso, Partida, Perfil, ProgressoImportacao } from '../core/types'
import { apagarBiblioteca, lerPerfil, salvarPartidas, salvarPerfil } from './banco'
import { recarregarBiblioteca } from './biblioteca'

type Fonte = 'lichess' | 'chesscom'
type Erro = NonNullable<ProgressoImportacao['erro']>
interface Janela {
  meses: string[]
  desde: number
  ate: number
}

/** Quantas partidas recentes a tela mostra. */
const MAXIMO_RECENTES = 8

let progresso: ProgressoImportacao | undefined
let controle: AbortController | undefined
/** Promessa da importação em curso; a próxima espera ela assentar antes de tocar no banco. */
let rodando: Promise<void> | undefined
const ouvintes = new Set<() => void>()

function publicar(novo: ProgressoImportacao | undefined): void {
  progresso = novo
  for (const ouvinte of ouvintes) ouvinte()
}

function assinar(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte)
  return () => {
    ouvintes.delete(ouvinte)
  }
}

/** Progresso atual sem hook (para testes e código fora de React). */
export function lerImportacao(): ProgressoImportacao | undefined {
  return progresso
}

/** Progresso da importação em curso, reativo. */
export function useImportacao(): ProgressoImportacao | undefined {
  return useSyncExternalStore(assinar, lerImportacao, () => undefined)
}

/** Últimos `quantidade` meses em UTC, do mais recente para o mais antigo, e o período coberto. */
function janelaDeMeses(quantidade: number, agora: Date): Janela {
  const ano = agora.getUTCFullYear()
  const mes = agora.getUTCMonth()
  const meses = Array.from({ length: quantidade }, (_, i) => {
    const data = new Date(Date.UTC(ano, mes - i, 1))
    return `${data.getUTCFullYear()}-${String(data.getUTCMonth() + 1).padStart(2, '0')}`
  })
  return {
    meses,
    desde: Date.UTC(ano, mes - (quantidade - 1), 1),
    ate: Date.UTC(ano, mes + 1, 1),
  }
}

/** Mais recente primeiro; partidas sem início vão para o fim. */
function compararRecentes(a: Partida, b: Partida): number {
  if (a.inicio === b.inicio) return 0
  if (a.inicio === undefined) return 1
  if (b.inicio === undefined) return -1
  return b.inicio - a.inicio
}

function comAbertura(partida: Partida, base: BaseAberturas): Partida {
  const abertura = identificar(base, partida.lances)
  return abertura ? { ...partida, abertura } : partida
}

/** Aplica a mudança só se a importação ainda é a atual e não foi cancelada. */
function emitirSe(
  ctrl: AbortController,
  mudar: (p: ProgressoImportacao) => ProgressoImportacao,
): void {
  if (!ctrl.signal.aborted && progresso) publicar(mudar(progresso))
}

/**
 * Inicia a importação dos últimos `meses` meses. Cancela a que estiver rodando e espera ela
 * assentar antes de tocar no banco. Os meses são buscados um por vez, do mais recente para o
 * mais antigo, e cada um é gravado ao chegar.
 */
export function iniciarImportacao(fonte: Fonte, usuario: string, meses = 12): void {
  cancelarImportacao()
  const ctrl = new AbortController()
  controle = ctrl
  const janela = janelaDeMeses(Math.max(1, Math.floor(meses)), new Date())

  publicar({
    fonte,
    usuario,
    meses: janela.meses.map((mes, i): MesProgresso => ({
      mes,
      situacao: i === 0 ? 'agora' : 'fila',
      partidas: 0,
    })),
    total: 0,
    recentes: [],
    concluida: false,
  })

  const anterior = rodando ?? Promise.resolve()
  const execucao: Promise<void> = anterior
    .then(() => executarImportacao(fonte, usuario, janela, ctrl))
    .catch(() => {
      emitirSe(ctrl, (p) => ({ ...p, concluida: true, erro: 'desconhecido' }))
    })
    .finally(() => {
      if (controle === ctrl) controle = undefined
      if (rodando === execucao) rodando = undefined
    })
  rodando = execucao
}

async function executarImportacao(
  fonte: Fonte,
  usuario: string,
  janela: Janela,
  ctrl: AbortController,
): Promise<void> {
  const { signal } = ctrl
  if (signal.aborted) return

  const atualizarMes = (indice: number, mudanca: Partial<MesProgresso>): void =>
    emitirSe(ctrl, (p) => ({
      ...p,
      meses: p.meses.map((m, i) => (i === indice ? { ...m, ...mudanca } : m)),
    }))

  const perfilAnterior = await lerPerfil()
  if (signal.aborted) return
  // Sem perfil, a biblioteca que existir não tem dono conhecido: apaga. Com outro usuário, apaga.
  const precisaApagar =
    perfilAnterior === undefined ||
    perfilAnterior.fonte !== fonte ||
    perfilAnterior.usuario.toLowerCase() !== usuario.toLowerCase()

  // Primeiro sucesso da fonte (a lista de meses no Chess.com, ou a primeira busca no Lichess)
  // prova que o usuário existe. Aí a biblioteca antiga sai e o perfil é gravado.
  let confirmado = false
  const confirmarUsuario = async (): Promise<void> => {
    confirmado = true
    const perfil: Perfil = { fonte, usuario, desde: janela.desde, ate: janela.ate }
    if (precisaApagar) await apagarBiblioteca()
    if (signal.aborted) return
    await salvarPerfil(perfil)
  }

  let indice = 0
  let erro: Erro | undefined

  try {
    const base = await carregarBase()
    const arquivo =
      fonte === 'chesscom' ? new Set(await listarMesesChesscom(usuario, { signal })) : undefined

    if (arquivo) {
      if (signal.aborted) return
      await confirmarUsuario()
      janela.meses.forEach((mes, i) => {
        if (!arquivo.has(mes)) atualizarMes(i, { situacao: 'importado', partidas: 0 })
      })
    }

    for (const [i, mes] of janela.meses.entries()) {
      if (signal.aborted) break
      indice = i
      if (arquivo && !arquivo.has(mes)) continue

      atualizarMes(i, { situacao: 'agora' })
      const dados =
        fonte === 'lichess'
          ? await buscarMesLichess(usuario, mes, { signal })
          : await buscarMesChesscom(usuario, mes, { signal })
      if (signal.aborted) break

      if (!confirmado) await confirmarUsuario()
      if (signal.aborted) break

      const partidas = dados.map((partida) => comAbertura(partida, base))
      await salvarPartidas(partidas)
      if (signal.aborted) break

      const ordenadas = [...partidas].sort(compararRecentes)
      const ultima = ordenadas[0]
      emitirSe(ctrl, (p) => ({
        ...p,
        total: p.total + partidas.length,
        recentes: [...ordenadas, ...p.recentes].sort(compararRecentes).slice(0, MAXIMO_RECENTES),
        ultima: ultima ?? p.ultima,
        meses: p.meses.map((m, j) =>
          j === i ? { ...m, situacao: 'importado', partidas: partidas.length } : m,
        ),
      }))
      // A biblioteca acompanha a importação: cada mês gravado já aparece nela.
      await recarregarBiblioteca()
    }
  } catch (falha) {
    if (!signal.aborted) {
      atualizarMes(indice, { situacao: 'erro' })
      erro = falha instanceof ErroFonte ? falha.tipo : 'desconhecido'
    }
  }

  // Cancelada: o que já foi gravado fica, e o perfil final não é reescrito.
  if (confirmado && !signal.aborted) {
    await salvarPerfil({
      fonte,
      usuario,
      importadoEm: Date.now(),
      desde: janela.desde,
      ate: janela.ate,
    })
  }
  await recarregarBiblioteca()

  emitirSe(ctrl, (p) => ({ ...p, concluida: true, erro }))
}

/** Limpa o erro de uma importação já encerrada, para a tela inicial parar de mostrá-lo. */
export function limparErroImportacao(): void {
  if (progresso?.concluida && progresso.erro) publicar(undefined)
}

/**
 * Cancela a importação em curso. O que já foi gravado fica no banco; o progresso vira concluído.
 */
export function cancelarImportacao(): void {
  if (!controle) return
  const ctrl = controle
  controle = undefined
  ctrl.abort()
  if (progresso && !progresso.concluida) {
    publicar({
      ...progresso,
      concluida: true,
      meses: progresso.meses.map((m) => (m.situacao === 'agora' ? { ...m, situacao: 'fila' } : m)),
    })
  }
}

/** Importa um arquivo PGN. Sem nenhuma partida, o banco não é tocado. */
export async function importarPgn(
  texto: string,
): Promise<{ total: number; ignoradas: number; usuario: string }> {
  const { partidas, usuario, ignoradas } = lerPgn(texto)
  if (partidas.length === 0) return { total: 0, ignoradas, usuario }

  cancelarImportacao()
  await (rodando ?? Promise.resolve())
  const base = await carregarBase()

  const perfilAnterior = await lerPerfil()
  if (
    perfilAnterior === undefined ||
    perfilAnterior.fonte !== 'pgn' ||
    perfilAnterior.usuario.toLowerCase() !== usuario.toLowerCase()
  ) {
    await apagarBiblioteca()
  }

  await salvarPartidas(partidas.map((partida) => comAbertura(partida, base)))
  await salvarPerfil({ fonte: 'pgn', usuario })
  await recarregarBiblioteca()
  return { total: partidas.length, ignoradas, usuario }
}
