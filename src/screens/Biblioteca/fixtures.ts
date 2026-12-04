/** Cor com que o usuário jogou a partida. */
export type CorPartida = 'brancas' | 'pretas'

export type ResultadoPartida = 'vitoria' | 'empate' | 'derrota'

export type Ritmo = 'bullet' | 'blitz' | 'rapida' | 'classica' | 'diaria'

export interface Abertura {
  /** Código ECO, usado pelo filtro de abertura. */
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
  /** Data ISO (aaaa-mm-dd). */
  data: string
  cor: CorPartida
  adversario: string
  rating: number
  resultado: ResultadoPartida
  /** Placar da partida, do ponto de vista das brancas. */
  placar: string
  abertura: Abertura
  ritmo: Ritmo
  /** Controle de tempo, ex.: "5+3". */
  tempo: string
  lances: number
  analise: AnalisePartida
}

export interface PeriodoBiblioteca {
  id: string
  inicio: string
  fim: string
}

export const ABERTURAS = {
  siciliana: {
    eco: 'B90',
    nome: 'Siciliana Najdorf, Ataque Inglês',
    curto: 'Siciliana Najdorf',
    apelido: 'Siciliana',
  },
  italiana: {
    eco: 'C50',
    nome: 'Abertura Italiana',
    curto: 'Abertura Italiana',
    apelido: 'Italiana',
  },
  londres: { eco: 'D02', nome: 'Sistema Londres', curto: 'Sistema Londres', apelido: 'Londres' },
  petrov: { eco: 'C42', nome: 'Defesa Petrov', curto: 'Defesa Petrov', apelido: 'Petrov' },
  indiaDoRei: {
    eco: 'E60',
    nome: 'Defesa Índia do Rei',
    curto: 'Defesa Índia do Rei',
    apelido: 'Índia do Rei',
  },
  caroKann: {
    eco: 'B12',
    nome: 'Caro-Kann, Variante do Avanço',
    curto: 'Caro-Kann, Variante do Avanço',
    apelido: 'Caro-Kann',
  },
  gambitoDama: {
    eco: 'D30',
    nome: 'Gambito da Dama Recusado',
    curto: 'Gambito da Dama Recusado',
    apelido: 'Gambito da Dama',
  },
  escocesa: {
    eco: 'C45',
    nome: 'Partida Escocesa',
    curto: 'Partida Escocesa',
    apelido: 'Escocesa',
  },
  escandinava: {
    eco: 'B01',
    nome: 'Defesa Escandinava',
    curto: 'Defesa Escandinava',
    apelido: 'Escandinava',
  },
} satisfies Record<string, Abertura>

/** Partidas desenhadas nos mockups (12 linhas e as 5 de Escandinava). */
const PARTIDAS_FIXAS: PartidaBiblioteca[] = [
  {
    id: 'partida-01',
    data: '2026-12-02',
    cor: 'pretas',
    adversario: 'ferreira_xd',
    rating: 1912,
    resultado: 'derrota',
    placar: '1-0',
    abertura: ABERTURAS.siciliana,
    ritmo: 'blitz',
    tempo: '5+3',
    lances: 41,
    analise: { estado: 'com-erros', graves: 1, erros: 2 },
  },
  {
    id: 'partida-02',
    data: '2026-12-02',
    cor: 'brancas',
    adversario: 'Kovalenko_A',
    rating: 1866,
    resultado: 'vitoria',
    placar: '1-0',
    abertura: ABERTURAS.italiana,
    ritmo: 'blitz',
    tempo: '5+3',
    lances: 33,
    analise: { estado: 'nao' },
  },
  {
    id: 'partida-03',
    data: '2026-12-01',
    cor: 'brancas',
    adversario: 'lpmoura',
    rating: 1790,
    resultado: 'empate',
    placar: '½-½',
    abertura: ABERTURAS.londres,
    ritmo: 'rapida',
    tempo: '10+0',
    lances: 58,
    analise: { estado: 'com-erros', graves: 0, erros: 1 },
  },
  {
    id: 'partida-04',
    data: '2026-11-30',
    cor: 'pretas',
    adversario: 'pawnstorm77',
    rating: 1951,
    resultado: 'vitoria',
    placar: '0-1',
    abertura: ABERTURAS.petrov,
    ritmo: 'blitz',
    tempo: '3+2',
    lances: 47,
    analise: { estado: 'nao' },
  },
  {
    id: 'partida-05',
    data: '2026-11-30',
    cor: 'pretas',
    adversario: 'nikolasz',
    rating: 1888,
    resultado: 'derrota',
    placar: '1-0',
    abertura: ABERTURAS.indiaDoRei,
    ritmo: 'blitz',
    tempo: '3+2',
    lances: 29,
    analise: { estado: 'com-erros', graves: 2, erros: 0 },
  },
  {
    id: 'partida-06',
    data: '2026-11-29',
    cor: 'brancas',
    adversario: 'marcela_tr',
    rating: 1823,
    resultado: 'vitoria',
    placar: '1-0',
    abertura: ABERTURAS.italiana,
    ritmo: 'rapida',
    tempo: '15+10',
    lances: 52,
    analise: { estado: 'nao' },
  },
  {
    id: 'partida-07',
    data: '2026-11-27',
    cor: 'brancas',
    adversario: 'Rook_n_Roll',
    rating: 1905,
    resultado: 'derrota',
    placar: '0-1',
    abertura: ABERTURAS.londres,
    ritmo: 'blitz',
    tempo: '5+3',
    lances: 38,
    analise: { estado: 'nao' },
  },
  {
    id: 'partida-08',
    data: '2026-11-26',
    cor: 'pretas',
    adversario: 'dvorak64',
    rating: 1870,
    resultado: 'empate',
    placar: '½-½',
    abertura: ABERTURAS.gambitoDama,
    ritmo: 'classica',
    tempo: '30+20',
    lances: 71,
    analise: { estado: 'sem-erros' },
  },
  {
    id: 'partida-09',
    data: '2026-11-24',
    cor: 'pretas',
    adversario: 'caiofsilva',
    rating: 1799,
    resultado: 'vitoria',
    placar: '0-1',
    abertura: ABERTURAS.caroKann,
    ritmo: 'blitz',
    tempo: '5+0',
    lances: 44,
    analise: { estado: 'nao' },
  },
  {
    id: 'partida-10',
    data: '2026-11-22',
    cor: 'brancas',
    adversario: 'TorreDeMarfim',
    rating: 1934,
    resultado: 'vitoria',
    placar: '1-0',
    abertura: ABERTURAS.italiana,
    ritmo: 'blitz',
    tempo: '5+3',
    lances: 36,
    analise: { estado: 'nao' },
  },
  {
    id: 'partida-11',
    data: '2026-11-21',
    cor: 'pretas',
    adversario: 'hmd_chess',
    rating: 1902,
    resultado: 'derrota',
    placar: '1-0',
    abertura: ABERTURAS.siciliana,
    ritmo: 'blitz',
    tempo: '3+2',
    lances: 27,
    analise: { estado: 'nao' },
  },
  {
    id: 'partida-12',
    data: '2026-11-19',
    cor: 'brancas',
    adversario: 'bispo_do_mal',
    rating: 1847,
    resultado: 'derrota',
    placar: '0-1',
    abertura: ABERTURAS.escocesa,
    ritmo: 'blitz',
    tempo: '5+3',
    lances: 40,
    analise: { estado: 'nao' },
  },
  // Partidas de Escandinava com as pretas, depois da 12ª. Elas dão o resultado
  // "5 partidas, todas de blitz" do estado sem resultado.
  {
    id: 'partida-13',
    data: '2026-11-18',
    cor: 'pretas',
    adversario: 'tarsila_bq',
    rating: 1842,
    resultado: 'vitoria',
    placar: '0-1',
    abertura: ABERTURAS.escandinava,
    ritmo: 'blitz',
    tempo: '3+2',
    lances: 34,
    analise: { estado: 'nao' },
  },
  {
    id: 'partida-14',
    data: '2026-11-17',
    cor: 'pretas',
    adversario: 'noturno_78',
    rating: 1876,
    resultado: 'derrota',
    placar: '1-0',
    abertura: ABERTURAS.escandinava,
    ritmo: 'blitz',
    tempo: '5+0',
    lances: 39,
    analise: { estado: 'nao' },
  },
  {
    id: 'partida-15',
    data: '2026-11-15',
    cor: 'pretas',
    adversario: 'xadrez_ana',
    rating: 1811,
    resultado: 'empate',
    placar: '½-½',
    abertura: ABERTURAS.escandinava,
    ritmo: 'blitz',
    tempo: '5+3',
    lances: 45,
    analise: { estado: 'nao' },
  },
  {
    id: 'partida-16',
    data: '2026-11-12',
    cor: 'pretas',
    adversario: 'gambito_sul',
    rating: 1864,
    resultado: 'vitoria',
    placar: '0-1',
    abertura: ABERTURAS.escandinava,
    ritmo: 'blitz',
    tempo: '3+2',
    lances: 31,
    analise: { estado: 'nao' },
  },
  {
    id: 'partida-17',
    data: '2026-11-09',
    cor: 'pretas',
    adversario: 'lucas_dmz',
    rating: 1828,
    resultado: 'derrota',
    placar: '1-0',
    abertura: ABERTURAS.escandinava,
    ritmo: 'blitz',
    tempo: '5+3',
    lances: 42,
    analise: { estado: 'nao' },
  },
]

export const PERIODO_PADRAO = 'dez-2025-dez-2026'

export const PERIODOS: PeriodoBiblioteca[] = [
  { id: PERIODO_PADRAO, inicio: '2025-12-01', fim: '2026-12-31' },
]

/** Repete um valor `n` vezes. */
function repetir<T>(valor: T, n: number): T[] {
  return Array.from({ length: n }, () => valor)
}

/** Embaralhamento determinístico (gerador congruencial com semente fixa). */
function embaralhar<T>(itens: T[], semente: number): T[] {
  const saida = [...itens]
  let estado = semente
  for (let i = saida.length - 1; i > 0; i--) {
    estado = (estado * 1103515245 + 12345) & 0x7fffffff
    const j = estado % (i + 1)
    const atual = saida[i] as T
    saida[i] = saida[j] as T
    saida[j] = atual
  }
  return saida
}

/** Quantas partidas de cada valor faltam depois das fixas, para chegar ao total do alvo. */
function restante<T extends string>(alvos: Record<T, number>, fixas: T[]): T[] {
  const lista: T[] = []
  for (const chave of Object.keys(alvos) as T[]) {
    const falta = alvos[chave] - fixas.filter((valor) => valor === chave).length
    lista.push(...repetir(chave, falta))
  }
  return lista
}

/** Totais da biblioteca inteira, os números dos filtros da barra lateral do mockup. */
export const ALVOS = {
  cor: { brancas: 131, pretas: 117 },
  resultado: { vitoria: 121, empate: 31, derrota: 96 },
  ritmo: { bullet: 12, blitz: 171, rapida: 49, classica: 10, diaria: 6 },
  analisadas: 9,
} as const

const NOMES = [
  'xadrez_do_bairro',
  'peao_forte',
  'torre_alta',
  'cavalo_veloz',
  'bispo_azul',
  'dama_quieta',
  'roque_curto',
  'gambito_x',
  'final_longo',
  'lance_mestre',
]

const TEMPOS: Record<Ritmo, string[]> = {
  bullet: ['1+0', '2+1'],
  blitz: ['3+2', '5+0', '5+3'],
  rapida: ['10+0', '15+10'],
  classica: ['30+20'],
  diaria: ['1 dia'],
}

/** Aberturas das partidas geradas: todas menos a Escandinava, que só aparece nas 5 fixas. */
const ABERTURAS_GERADAS = Object.values(ABERTURAS).filter((abertura) => abertura.eco !== 'B01')

function placarDe(cor: CorPartida, resultado: ResultadoPartida): string {
  if (resultado === 'empate') return '½-½'
  const brancasGanham = (resultado === 'vitoria') === (cor === 'brancas')
  return brancasGanham ? '1-0' : '0-1'
}

/** Gera as partidas que faltam até 248, com os totais de `ALVOS`. */
function gerarPartidas(): PartidaBiblioteca[] {
  const cores = embaralhar(
    restante(
      ALVOS.cor,
      PARTIDAS_FIXAS.map((partida) => partida.cor),
    ),
    7,
  )
  const resultados = embaralhar(
    restante(
      ALVOS.resultado,
      PARTIDAS_FIXAS.map((partida) => partida.resultado),
    ),
    11,
  )
  const ritmos = embaralhar(
    restante(
      ALVOS.ritmo,
      PARTIDAS_FIXAS.map((partida) => partida.ritmo),
    ),
    13,
  )
  // As primeiras partidas geradas fora do bullet são analisadas (sem erros), para dar o total de ALVOS.
  const analisadas = new Set<number>()
  const jaAnalisadas = PARTIDAS_FIXAS.filter((partida) => partida.analise.estado !== 'nao').length
  for (let i = 0; i < ritmos.length && analisadas.size < ALVOS.analisadas - jaAnalisadas; i++) {
    if (ritmos[i] !== 'bullet') analisadas.add(i)
  }

  return cores.map((cor, i) => {
    const resultado = resultados[i] as ResultadoPartida
    const ritmo = ritmos[i] as Ritmo
    const tempos = TEMPOS[ritmo]
    const dia = (i * 97) % 350
    const data = new Date(Date.UTC(2025, 11, 1) + dia * 86400000).toISOString().slice(0, 10)
    return {
      id: `partida-${String(i + 18).padStart(3, '0')}`,
      data,
      cor,
      adversario: `${NOMES[i % NOMES.length]}_${i}`,
      rating: 1700 + ((i * 53) % 300),
      resultado,
      placar: placarDe(cor, resultado),
      abertura: ABERTURAS_GERADAS[i % ABERTURAS_GERADAS.length] as Abertura,
      ritmo,
      tempo: tempos[i % tempos.length] as string,
      lances: 20 + ((i * 7) % 60),
      analise: analisadas.has(i) ? { estado: 'sem-erros' } : { estado: 'nao' },
    }
  })
}

/** Biblioteca inteira (248 partidas), da mais recente para a mais antiga. */
export const PARTIDAS: PartidaBiblioteca[] = [...PARTIDAS_FIXAS, ...gerarPartidas()].sort(
  (a, b) => {
    if (a.data === b.data) return a.id.localeCompare(b.id)
    return a.data < b.data ? 1 : -1
  },
)
