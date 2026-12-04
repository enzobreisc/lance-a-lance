/** Dados da tela Importando, iguais aos mockups. O real vira depois da importação de verdade. */

export type MesAbrev =
  'dez' | 'jan' | 'fev' | 'mar' | 'abr' | 'mai' | 'jun' | 'jul' | 'ago' | 'set' | 'out' | 'nov'

export type SituacaoMes = 'fila' | 'agora' | 'importado'

export interface MesImportacao {
  mes: MesAbrev
  ano: number
  situacao: SituacaoMes
  /** Partidas vindas do mês. Só existe quando `situacao` é `importado`. */
  partidas?: number
  /** Atrasos (em segundos) das animações de entrada do mês, como no mockup. */
  animacao?: { subida: number; numero: number }
}

export type ResultadoPartida = 'vitoria' | 'empate' | 'derrota'

export type CorPartida = 'brancas' | 'pretas'

export interface PartidaRecente {
  dia: number
  mes: MesAbrev
  cor: CorPartida
  jogador: string
  /** Nome da abertura, como vem da base (dado, não texto de interface). */
  abertura: string
  resultado: ResultadoPartida
}

export interface Importacao {
  fonte: string
  jogador: string
  mesesTotal: number
  mesesFeitos: number
  partidasImportadas: number
  meses: readonly MesImportacao[]
  recentes: readonly PartidaRecente[]
  /** Partida que está sendo lida agora. */
  lendo: { dia: number; mes: MesAbrev; jogadores: readonly [string, string] }
  /** Abertura mostrada na legenda e no texto do tabuleiro. */
  aberturaLida: { eco: string; nome: string; ate: string }
  /** Nome completo do mês em importação, usado em "agora lendo …". */
  mesAtualNome: string
  /** Lances da replay em SAN (inglês), a partir da posição inicial. */
  lances: readonly string[]
}

export const IMPORTACAO: Importacao = {
  fonte: 'Lichess',
  jogador: 'tabiya_rio',
  mesesTotal: 12,
  mesesFeitos: 5,
  partidasImportadas: 117,
  meses: [
    { mes: 'dez', ano: 2025, situacao: 'fila' },
    { mes: 'jan', ano: 2026, situacao: 'fila' },
    { mes: 'fev', ano: 2026, situacao: 'fila' },
    { mes: 'mar', ano: 2026, situacao: 'fila' },
    { mes: 'abr', ano: 2026, situacao: 'fila' },
    { mes: 'mai', ano: 2026, situacao: 'fila' },
    { mes: 'jun', ano: 2026, situacao: 'agora' },
    {
      mes: 'jul',
      ano: 2026,
      situacao: 'importado',
      partidas: 25,
      animacao: { subida: 0.81, numero: 1.16 },
    },
    {
      mes: 'ago',
      ano: 2026,
      situacao: 'importado',
      partidas: 22,
      animacao: { subida: 0.67, numero: 1.02 },
    },
    {
      mes: 'set',
      ano: 2026,
      situacao: 'importado',
      partidas: 26,
      animacao: { subida: 0.53, numero: 0.88 },
    },
    {
      mes: 'out',
      ano: 2026,
      situacao: 'importado',
      partidas: 20,
      animacao: { subida: 0.39, numero: 0.74 },
    },
    {
      mes: 'nov',
      ano: 2026,
      situacao: 'importado',
      partidas: 24,
      animacao: { subida: 0.25, numero: 0.6 },
    },
  ],
  recentes: [
    {
      dia: 28,
      mes: 'jun',
      cor: 'pretas',
      jogador: 'gambito_ze',
      abertura: 'Defesa Petrov',
      resultado: 'vitoria',
    },
    {
      dia: 28,
      mes: 'jun',
      cor: 'brancas',
      jogador: 'AnaKasparova',
      abertura: 'Abertura Italiana',
      resultado: 'empate',
    },
    {
      dia: 27,
      mes: 'jun',
      cor: 'pretas',
      jogador: 'el_alfil',
      abertura: 'Siciliana Najdorf, Ataque Inglês',
      resultado: 'derrota',
    },
    {
      dia: 27,
      mes: 'jun',
      cor: 'brancas',
      jogador: 'quixote_64',
      abertura: 'Sistema Londres',
      resultado: 'vitoria',
    },
    {
      dia: 26,
      mes: 'jun',
      cor: 'pretas',
      jogador: 'murilo.ck',
      abertura: 'Caro-Kann, Variante do Avanço',
      resultado: 'vitoria',
    },
  ],
  lendo: { dia: 26, mes: 'jun', jogadores: ['luan_brz', 'tabiya_rio'] },
  aberturaLida: { eco: 'B90', nome: 'Siciliana Najdorf, Ataque Inglês', ate: '6. Be3' },
  mesAtualNome: 'junho',
  lances: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3'],
}
