export type Classe = 'forte' | 'imp' | 'erro' | 'grave'

export interface LanceDados {
  /** SAN em inglês (N, B, Q, R, K). A tela traduz para a notação de cada idioma. */
  san: string
  /** Avaliação depois do lance, em peões, pelo ponto de vista das brancas. */
  avaliacao: number
  /** Mate em N das brancas, quando a posição depois do lance tem mate (a avaliação é ±10). */
  mate?: number
  classe?: Classe
  /** Comentário já traduzido, quando o lance tem um. */
  comentario?: string
}

export interface LinhaMotorDados {
  avaliacao: number
  /** Mate em N das brancas, quando a linha leva a mate. */
  mate?: number
  /** Variante em SAN inglês com números de lance, ex.: "10. Nxb5 cxb5". */
  pv: string
}

/** Motor de uma posição (partidas reais): melhor lance e linhas, da melhor para a pior. */
export interface PosicaoDados {
  /** Melhor lance em SAN inglês; ausente quando a posição é final ou não foi analisada. */
  melhor?: string
  linhas: LinhaMotorDados[]
}

export interface EstatisticasLado {
  precisao: number
  perdaMedia: number
  fortes: number
  imprecisoes: number
  erros: number
  errosGraves: number
}

export interface PartidaDados {
  /** Trilha do cabeçalho já traduzida (partidas reais, pelo ritmo). Ausente: texto da fixture. */
  trilha?: string
  brancas: string
  pretas: string
  pretasCurto: string
  eco: string
  /** Nome da abertura, em português (dado da partida). */
  abertura: string
  local: string
  /** Ano da partida; ausente quando a fonte não informa a data. */
  ano?: number
  /** Nome do evento, em português (dado da partida). */
  evento: string
  resultado: string
  /** Avaliação da posição inicial, antes do primeiro lance. */
  avaliacaoInicial: number
  /** Meio-lance em que a navegação começa (0 = posição inicial). */
  lanceInicial: number
  lances: LanceDados[]
  motor: {
    /** Nome do motor nas partidas reais; ausente na partida de exemplo. */
    nome?: string
    profundidade: number
    /** Linhas da posição inicial (a fixture usa estas em todas as posições). */
    linhas: LinhaMotorDados[]
    /** Estado "Analisando": profundidade e tempo médio por lance. */
    progresso: { profundidade: number; segundosPorLance: number }
  }
  /** Motor por posição (índice = meio-lance), só nas partidas reais. */
  posicoes?: PosicaoDados[]
  /** Melhor lance do motor na posição depois de `ply` meio-lances (SAN inglês), só na fixture. */
  melhor?: { ply: number; lance: string }
  estatisticas: { brancas: EstatisticasLado; pretas: EstatisticasLado }
}

/** Partida de exemplo. Qualquer id mostra esta partida por enquanto. */
const MORPHY: PartidaDados = {
  brancas: 'Morphy',
  pretas: 'Duque de Brunswick e Conde Isouard',
  pretasCurto: 'Brunswick e Isouard',
  eco: 'C41',
  abertura: 'Defesa Philidor',
  local: 'Paris',
  ano: 1858,
  evento: 'Ópera Italiana',
  resultado: '1-0',
  avaliacaoInicial: 0.2,
  lanceInicial: 18,
  lances: [
    { san: 'e4', avaliacao: 0.3 },
    { san: 'e5', avaliacao: 0.3 },
    { san: 'Nf3', avaliacao: 0.4 },
    { san: 'd6', avaliacao: 0.6 },
    { san: 'd4', avaliacao: 0.5 },
    { san: 'Bg4', avaliacao: 1.0, classe: 'imp' },
    { san: 'dxe5', avaliacao: 1.0 },
    { san: 'Bxf3', avaliacao: 1.1 },
    { san: 'Qxf3', avaliacao: 1.1 },
    { san: 'dxe5', avaliacao: 1.2 },
    { san: 'Bc4', avaliacao: 1.2 },
    { san: 'Nf6', avaliacao: 1.9, classe: 'erro' },
    { san: 'Qb3', avaliacao: 1.8 },
    { san: 'Qe7', avaliacao: 1.8 },
    { san: 'Nc3', avaliacao: 1.7 },
    { san: 'c6', avaliacao: 1.8 },
    { san: 'Bg5', avaliacao: 1.8 },
    {
      san: 'b5',
      avaliacao: 3.9,
      classe: 'grave',
      comentario:
        'Ataca o bispo de c4, mas 10. Cxb5 abre a diagonal a4–e8 e o rei preto fica preso no centro.',
    },
    { san: 'Nxb5', avaliacao: 3.9, classe: 'forte' },
    { san: 'cxb5', avaliacao: 4.0 },
    { san: 'Bxb5+', avaliacao: 4.1 },
    { san: 'Nbd7', avaliacao: 4.2 },
    { san: 'O-O-O', avaliacao: 4.4 },
    { san: 'Rd8', avaliacao: 4.6 },
    { san: 'Rxd7', avaliacao: 5, classe: 'forte' },
    { san: 'Rxd7', avaliacao: 5 },
    { san: 'Rd1', avaliacao: 5 },
    { san: 'Qe6', avaliacao: 5 },
    { san: 'Bxd7+', avaliacao: 5 },
    { san: 'Nxd7', avaliacao: 5 },
    { san: 'Qb8+', avaliacao: 5, classe: 'forte' },
    { san: 'Nxb8', avaliacao: 5 },
    { san: 'Rd8#', avaliacao: 5 },
  ],
  motor: {
    profundidade: 18,
    linhas: [
      { avaliacao: 3.9, pv: '10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8' },
      { avaliacao: 1.9, pv: '10. Bxb5 cxb5 11. Nxb5 Na6 12. O-O' },
      { avaliacao: 1.4, pv: '10. Bd3 a6 11. a4 b4 12. Ne2' },
    ],
    progresso: { profundidade: 16, segundosPorLance: 2.1 },
  },
  melhor: { ply: 18, lance: 'Nxb5' },
  estatisticas: {
    brancas: {
      precisao: 96,
      perdaMedia: 9,
      fortes: 3,
      imprecisoes: 0,
      erros: 0,
      errosGraves: 0,
    },
    pretas: {
      precisao: 64,
      perdaMedia: 58,
      fortes: 0,
      imprecisoes: 1,
      erros: 1,
      errosGraves: 1,
    },
  },
}

/** Devolve a partida de um id. Por enquanto, todo id mostra a partida de exemplo. */
// O id ainda não escolhe a partida: a fixture é a mesma para todos.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function obterPartida(_id: string): PartidaDados {
  return MORPHY
}
