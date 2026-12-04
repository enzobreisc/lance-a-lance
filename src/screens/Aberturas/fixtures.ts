/**
 * Dados da tela Aberturas. As pretas são exatamente as do mockup (nomes, contagens, lances).
 * As brancas não aparecem no mockup: são dados de exemplo para a aba Brancas funcionar,
 * e devem ser trocados pelos dados reais na fase 3.
 */

export type Cor = 'brancas' | 'pretas'

export interface Resultado {
  vitorias: number
  empates: number
  derrotas: number
}

export interface Variante extends Resultado {
  /** Nome da variante, como aparece na tabela. */
  nome: string
  /**
   * Lance que define a variante, em SAN inglês (ex.: 'Be3'). Ausente quando a variante é a própria
   * posição-base (dados reais) ou não há um lance comum depois da base.
   */
  lance?: string
}

export interface Abertura {
  eco: string
  nome: string
  /** Nome curto, usado no resumo e no tabuleiro. */
  curta: string
  /** Gênero gramatical de `curta` em português. Ausente nos dados reais: frase neutra. */
  genero?: 'f' | 'm'
  /** Lances até a posição-base, em SAN inglês. Termina no lance da cor oposta à da variante. */
  lances: string[]
  /** Variantes, da mais jogada para a menos. Os totais da abertura são a soma delas. */
  variantes: [Variante, ...Variante[]]
}

export type ListaAberturas = [Abertura, ...Abertura[]]

export const ABERTURAS: Record<Cor, ListaAberturas> = {
  brancas: [
    {
      eco: 'A20',
      nome: 'Abertura Inglesa',
      curta: 'Inglesa',
      genero: 'f',
      lances: ['c4'],
      variantes: [
        { nome: 'Variante Simétrica', lance: 'Nf6', vitorias: 14, empates: 4, derrotas: 10 },
        { nome: 'Variante do Rei', lance: 'e5', vitorias: 10, empates: 2, derrotas: 8 },
      ],
    },
    {
      eco: 'C60',
      nome: 'Ruy Lopez',
      curta: 'Ruy Lopez',
      genero: 'm',
      lances: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'],
      variantes: [
        { nome: 'Defesa Morphy', lance: 'a6', vitorias: 10, empates: 3, derrotas: 5 },
        { nome: 'Defesa Berlim', lance: 'Nf6', vitorias: 6, empates: 2, derrotas: 4 },
      ],
    },
    {
      eco: 'C50',
      nome: 'Abertura Italiana',
      curta: 'Italiana',
      genero: 'f',
      lances: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'],
      variantes: [
        { nome: 'Giuoco Piano', lance: 'Bc5', vitorias: 9, empates: 2, derrotas: 6 },
        { nome: 'Defesa dos Dois Cavalos', lance: 'Nf6', vitorias: 6, empates: 2, derrotas: 4 },
      ],
    },
    {
      eco: 'D06',
      nome: 'Gambito da Dama',
      curta: 'Gambito da Dama',
      genero: 'm',
      lances: ['d4', 'd5', 'c4'],
      variantes: [
        { nome: 'Defesa Eslava', lance: 'c6', vitorias: 9, empates: 2, derrotas: 4 },
        { nome: 'Gambito Aceito', lance: 'dxc4', vitorias: 5, empates: 1, derrotas: 3 },
      ],
    },
  ],
  pretas: [
    {
      eco: 'B90',
      nome: 'Defesa Siciliana, Najdorf',
      curta: 'Najdorf',
      genero: 'f',
      lances: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'],
      variantes: [
        { nome: 'Ataque Inglês', lance: 'Be3', vitorias: 3, empates: 2, derrotas: 9 },
        { nome: 'Variante principal', lance: 'Bg5', vitorias: 4, empates: 1, derrotas: 4 },
        { nome: 'Linha de Opocensky', lance: 'Be2', vitorias: 3, empates: 1, derrotas: 2 },
        { nome: 'Variante Zagreb', lance: 'g3', vitorias: 1, empates: 0, derrotas: 4 },
      ],
    },
    {
      eco: 'C42',
      nome: 'Defesa Petrov',
      curta: 'Petrov',
      genero: 'm',
      lances: ['e4', 'e5', 'Nf3', 'Nf6'],
      variantes: [
        { nome: 'Variante principal', lance: 'Nxe5', vitorias: 6, empates: 4, derrotas: 3 },
        { nome: 'Linha tranquila', lance: 'd3', vitorias: 4, empates: 3, derrotas: 2 },
      ],
    },
    {
      eco: 'B12',
      nome: 'Caro-Kann, Variante do Avanço',
      curta: 'Caro-Kann',
      genero: 'm',
      lances: ['e4', 'c6', 'd4', 'd5', 'e5'],
      variantes: [
        { nome: 'Linha do Bispo', lance: 'Bf5', vitorias: 5, empates: 2, derrotas: 3 },
        { nome: 'Linha do e6', lance: 'e6', vitorias: 3, empates: 1, derrotas: 4 },
      ],
    },
    {
      eco: 'D30',
      nome: 'Gambito da Dama Recusado',
      curta: 'Gambito Recusado',
      genero: 'm',
      lances: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6'],
      variantes: [
        { nome: 'Variante Ortodoxa', lance: 'Bg5', vitorias: 4, empates: 3, derrotas: 3 },
        { nome: 'Linha de Nf3', lance: 'Nf3', vitorias: 3, empates: 2, derrotas: 2 },
      ],
    },
    {
      eco: 'E60',
      nome: 'Defesa Índia do Rei',
      curta: 'Índia do Rei',
      genero: 'f',
      lances: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O'],
      variantes: [
        { nome: 'Sistema Clássico', lance: 'Be2', vitorias: 3, empates: 1, derrotas: 5 },
        { nome: 'Linha do h3', lance: 'h3', vitorias: 1, empates: 1, derrotas: 3 },
      ],
    },
    {
      eco: 'A45',
      nome: 'Ataque Trompowsky',
      curta: 'Trompowsky',
      genero: 'm',
      lances: ['d4', 'Nf6'],
      variantes: [
        { nome: 'Ataque Trompowsky', lance: 'Bg5', vitorias: 2, empates: 1, derrotas: 1 },
        { nome: 'Linha do e3', lance: 'e3', vitorias: 1, empates: 0, derrotas: 2 },
      ],
    },
    {
      eco: 'B01',
      nome: 'Defesa Escandinava',
      curta: 'Escandinava',
      genero: 'f',
      lances: ['e4', 'd5'],
      variantes: [
        { nome: 'Captura em d5', lance: 'exd5', vitorias: 1, empates: 0, derrotas: 2 },
        { nome: 'Linha do Nc3', lance: 'Nc3', vitorias: 1, empates: 0, derrotas: 1 },
      ],
    },
  ],
}
