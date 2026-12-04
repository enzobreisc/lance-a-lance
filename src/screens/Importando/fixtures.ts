/** Dados da tela Importando, iguais aos mockups. Usados pelos testes e como exemplo de tela. */
import type { Importacao, MesImportacao, PartidaLida, PartidaRecente } from './dados'

export type { Importacao, MesAbrev, MesImportacao, PartidaLida, PartidaRecente } from './dados'

const MESES_MOCKUP: MesImportacao[] = [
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
]

const RECENTES_MOCKUP: PartidaRecente[] = [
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
]

const LENDO_MOCKUP: PartidaLida = {
  id: 'exemplo-importacao',
  dia: 26,
  mes: 'jun',
  jogadores: ['luan_brz', 'tabiya_rio'],
  eco: 'B90',
  nome: 'Siciliana Najdorf, Ataque Inglês',
  lances: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3'],
  orientacao: 'black',
  ultimo: { numero: 6, san: 'Be3', brancas: true },
}

/** Visão da tela no estado do mockup: 5 de 12 meses, 117 partidas, uma partida sendo lida. */
export const IMPORTACAO: Importacao = {
  fonte: 'Lichess',
  jogador: 'tabiya_rio',
  mesesTotal: 12,
  mesesFeitos: 5,
  partidasImportadas: 117,
  meses: MESES_MOCKUP,
  recentes: RECENTES_MOCKUP,
  lendo: LENDO_MOCKUP,
  mesAtualNome: 'junho',
}
