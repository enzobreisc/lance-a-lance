/**
 * Contrato do núcleo de dados (fase 3). As fontes produzem `Partida`, o banco guarda `Partida` e
 * `AnalisePartida`, e as telas montam o que mostram a partir daqui. Mudanças neste arquivo passam
 * pelo orquestrador.
 */

export type Fonte = 'lichess' | 'chesscom' | 'pgn'

export type Cor = 'brancas' | 'pretas'

/** Resultado do ponto de vista do usuário. */
export type Resultado = 'vitoria' | 'empate' | 'derrota'

export type Ritmo = 'bullet' | 'blitz' | 'rapida' | 'classica' | 'diaria'

export interface Jogador {
  nome: string
  /** Rating no momento da partida, quando a fonte informa. */
  rating?: number
}

export interface AberturaIdentificada {
  /** Código ECO, ex.: 'B90'. */
  eco: string
  /** Nome completo da base lichess-org/chess-openings, ex.: 'Sicilian Defense: Najdorf Variation, English Attack'. */
  nome: string
  /** Família: o nome antes de ':', ex.: 'Sicilian Defense'. */
  familia: string
  /** Variante: o que vem depois de ':', ou '' quando a posição é a da família. */
  variante: string
  /** Meio-lances da partida até a última posição reconhecida pela base. */
  profundidade: number
}

export interface Partida {
  /** Único entre fontes: `${fonte}:${idDaFonte}` (PGN: hash do texto da partida). */
  id: string
  fonte: Fonte
  /** Link para a partida na fonte, quando existe. */
  url?: string
  /** Início da partida, em milissegundos desde a época (UTC). PGN sem data: ausente. */
  inicio?: number
  brancas: Jogador
  pretas: Jogador
  /** Cor do usuário dono da biblioteca. */
  cor: Cor
  /** Placar como no PGN: '1-0', '0-1', '1/2-1/2' ou '*'. */
  placar: '1-0' | '0-1' | '1/2-1/2' | '*'
  resultado: Resultado
  /** Controle de tempo como texto, ex.: '5+3', '15+10', '1d' (diária). */
  tempo: string
  ritmo: Ritmo
  /**
   * Lances em SAN inglês, a partir da posição inicial padrão. Só entram partidas de xadrez padrão,
   * terminadas e sem posição inicial própria: as fontes descartam variantes (Chess960 etc.) e PGN
   * com a tag FEN/SetUp.
   */
  lances: string[]
  abertura?: AberturaIdentificada
  /** Evento/local quando a fonte informa (PGN). */
  evento?: string
  local?: string
}

/** Quem é o dono da biblioteca. */
export interface Perfil {
  fonte: Fonte
  /** Nome do usuário na fonte; no PGN, o nome que mais aparece nas partidas. */
  usuario: string
  /** Quando a última importação terminou (ms). */
  importadoEm?: number
  /** Período importado (ms, UTC). */
  desde?: number
  ate?: number
}

/** Classificação de um lance (ver docs/mvp.md, "Decisões de escopo"). */
export type Classe = 'forte' | 'imp' | 'erro' | 'grave'

export interface LinhaMotor {
  /** Avaliação em peões do ponto de vista das brancas. Com mate, ±10 e o número em `mate`. */
  avaliacao: number
  /** Mate em N do ponto de vista das brancas (positivo: brancas dão mate). */
  mate?: number
  /** Variante principal em SAN inglês, sem números de lance. */
  pv: string[]
}

export interface LanceAnalisado {
  /** Índice do meio-lance (0 = primeiro lance das brancas). */
  ply: number
  san: string
  /** Avaliação depois do lance, em peões, ponto de vista das brancas (mate limitado a ±10). */
  avaliacao: number
  mate?: number
  /** Chance de vitória das brancas depois do lance, de 0 a 100. */
  chanceBrancas: number
  classe?: Classe
  /** Melhor lance na posição anterior, em SAN, quando é diferente do jogado. */
  melhor?: string
  /** Linhas do motor na posição ANTES do lance (multipv), da melhor para a pior. */
  linhas: LinhaMotor[]
}

export interface ResumoLado {
  /** Precisão de 0 a 100 (fórmula do Lichess sobre a chance de vitória). */
  precisao: number
  /** Perda média por lance, em centipeões. */
  perdaMedia: number
  fortes: number
  imprecisoes: number
  erros: number
  errosGraves: number
}

export interface AnalisePartida {
  partidaId: string
  /** Versão do motor e profundidade usada, ex.: 'Stockfish 19 lite', 14. */
  motor: string
  profundidade: number
  /** Avaliação da posição inicial. */
  avaliacaoInicial: number
  lances: LanceAnalisado[]
  brancas: ResumoLado
  pretas: ResumoLado
  /** Quando terminou (ms). */
  concluidaEm: number
}

/** Progresso de uma importação, mês a mês (o que a tela Importando mostra). */
export interface MesProgresso {
  /** 'aaaa-mm' */
  mes: string
  situacao: 'fila' | 'agora' | 'importado' | 'erro'
  partidas: number
}

export interface ProgressoImportacao {
  fonte: Exclude<Fonte, 'pgn'>
  usuario: string
  meses: MesProgresso[]
  /** Quantas partidas já foram importadas. */
  total: number
  /** As últimas partidas lidas, mais recentes primeiro (no máximo 8, para a lista da tela). */
  recentes: Partida[]
  /** Última partida lida, para o tabuleiro e a legenda. */
  ultima?: Partida
  concluida: boolean
  erro?: 'usuario-inexistente' | 'rede' | 'limite' | 'desconhecido'
}

/** Item da fila de análise em lote (IndexedDB, loja `fila`). */
export interface ItemFila {
  partidaId: string
  estado: 'pendente' | 'analisando' | 'feita' | 'erro'
  tentativas: number
  /** Posição na fila: o lote analisa das menores para as maiores (mais recentes primeiro). */
  ordem: number
  erro?: string
}
