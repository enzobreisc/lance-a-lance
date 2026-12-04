import type { Messages } from './index'

/** Textos compartilhados: cabeçalho, navegação e logo. */
const pt = {
  logo: 'lance a lance',
  'nav.principal': 'Principal',
  'nav.biblioteca': 'Biblioteca',
  'nav.aberturas': 'Aberturas',
  'nav.analise': 'Análise',
  'nav.importar': 'Importar',
  'header.importar': 'Importar partidas',
  'header.idioma': 'Idioma: português. Mudar para inglês',
  'header.fonte': '· {fonte}',
}

const en: Record<keyof typeof pt, string> = {
  logo: 'lance a lance',
  'nav.principal': 'Main',
  'nav.biblioteca': 'Library',
  'nav.aberturas': 'Openings',
  'nav.analise': 'Analysis',
  'nav.importar': 'Import',
  'header.importar': 'Import games',
  'header.idioma': 'Language: English. Switch to Portuguese',
  'header.fonte': '· {fonte}',
}

export type CommonKey = keyof typeof pt

const common = { pt, en } satisfies Messages<CommonKey>

export default common
