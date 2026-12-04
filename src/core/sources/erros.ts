/** Motivo de falha ao buscar uma fonte externa. */
export type TipoErroFonte = 'usuario-inexistente' | 'rede' | 'limite' | 'desconhecido'

/** Erro de uma fonte de partidas. `tipo` diz à tela o que mostrar. */
export class ErroFonte extends Error {
  constructor(
    readonly tipo: TipoErroFonte,
    message?: string,
  ) {
    super(message ?? tipo)
    this.name = 'ErroFonte'
  }
}
