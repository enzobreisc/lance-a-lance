import type { Fonte, Perfil, ProgressoImportacao } from '../../core/types'

/** Período escolhido no seletor do formulário. */
export const PERIODOS = ['12m', '24m', 'tudo'] as const
export type Periodo = (typeof PERIODOS)[number]

/**
 * Meses buscados para cada período. "Tudo" ainda usa o limite de 24 meses: a importação só lê uma
 * janela fixa de meses.
 */
const MESES_DO_PERIODO: Record<Periodo, number> = { '12m': 12, '24m': 24, tudo: 24 }

export function mesesDoPeriodo(periodo: Periodo): number {
  return MESES_DO_PERIODO[periodo]
}

/** Fontes que o formulário importa a partir de um usuário. */
export type Conta = Exclude<Fonte, 'pgn'>

/** Erro que o Início mostra no lugar do formulário. */
export type ErroTela =
  | { tipo: 'usuario-inexistente'; fonte: Conta; usuario: string }
  | { tipo: 'rede' | 'limite' | 'desconhecido' | 'pgn'; fonte: Fonte; usuario: string }

/**
 * Erro da última importação, para o Início mostrar quando o usuário volta dela. Só vale depois que
 * a importação terminou com erro.
 */
export function erroDaImportacao(progresso: ProgressoImportacao | undefined): ErroTela | undefined {
  if (!progresso || !progresso.concluida || progresso.erro === undefined) return undefined
  if (progresso.erro === 'usuario-inexistente') {
    return { tipo: 'usuario-inexistente', fonte: progresso.fonte, usuario: progresso.usuario }
  }
  return { tipo: progresso.erro, fonte: progresso.fonte, usuario: progresso.usuario }
}

/** Campos do formulário a partir do perfil salvo. Sem perfil, o formulário começa vazio. */
export function campoDoPerfil(perfil: Perfil): { fonte: Fonte; usuario: string } {
  return { fonte: perfil.fonte, usuario: perfil.fonte === 'pgn' ? '' : perfil.usuario }
}
