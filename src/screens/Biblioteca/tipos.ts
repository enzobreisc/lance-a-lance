/** Cor com que o usuário jogou a partida. */
export type CorPartida = 'brancas' | 'pretas'

export type ResultadoPartida = 'vitoria' | 'empate' | 'derrota'

export type Ritmo = 'bullet' | 'blitz' | 'rapida' | 'classica' | 'diaria'

export interface Abertura {
  /** Código ECO, usado pelo filtro de abertura. Vazio quando a base não reconhece a posição. */
  eco: string
  /** Nome completo, como aparece na linha da tabela. */
  nome: string
  /** Nome curto, usado nas opções do seletor. */
  curto: string
  /** Apelido, usado nas frases e nos chips. */
  apelido: string
}

/** Análise da partida: `nao` (sem análise), `sem-erros` ou com contagem de erros. */
export type AnalisePartida =
  | { estado: 'nao' }
  | { estado: 'sem-erros' }
  | { estado: 'com-erros'; graves: number; erros: number }

export interface PartidaBiblioteca {
  id: string
  /** Data ISO (aaaa-mm-dd). Vazia quando a fonte não informa a data. */
  data: string
  cor: CorPartida
  adversario: string
  rating?: number
  resultado: ResultadoPartida
  /** Placar da partida, do ponto de vista das brancas. */
  placar: string
  abertura: Abertura
  ritmo: Ritmo
  /** Controle de tempo, ex.: "5+3". */
  tempo: string
  lances: number
  analise: AnalisePartida
  /** Estado na fila do lote, quando a partida está nela. */
  lote?: 'fila' | 'analisando'
}

export type PeriodoId = 'ultimos-12-meses' | 'ultimos-3-meses' | 'ultimos-30-dias' | 'tudo'

export interface PeriodoBiblioteca {
  id: PeriodoId
  /** Primeiro dia do período (aaaa-mm-dd). Ausente em "Tudo": sem limite inferior. */
  inicio?: string
  /** Último dia do período (aaaa-mm-dd). Ausente em "Tudo". */
  fim?: string
}
