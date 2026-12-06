/**
 * Migrações do IndexedDB. Cada item leva o banco da versão `i` para `i + 1` (a primeira cria o banco
 * do zero). A versão atual é o tamanho da lista. Nunca edite uma migração publicada: acrescente uma
 * nova ao fim, com o teste que parte do banco anterior (tests/dados-migracoes.test.ts).
 * A tabela de versões fica em docs/produto.md, "Modelo de dados".
 */
export type Migracao = (banco: IDBDatabase, transacao: IDBTransaction) => void

export const LOJA_PARTIDAS = 'partidas'
export const LOJA_ANALISES = 'analises'
export const LOJA_META = 'meta'
export const LOJA_FILA = 'fila'

export const MIGRACOES: readonly Migracao[] = [
  // v1 (0.1): partidas, análises e meta (perfil).
  (banco) => {
    const partidas = banco.createObjectStore(LOJA_PARTIDAS, { keyPath: 'id' })
    partidas.createIndex('inicio', 'inicio')
    banco.createObjectStore(LOJA_ANALISES, { keyPath: ['partidaId', 'motor'] })
    banco.createObjectStore(LOJA_META)
  },
  // v2 (0.3): fila da análise em lote.
  (banco) => {
    banco.createObjectStore(LOJA_FILA, { keyPath: 'partidaId' })
  },
]

export const VERSAO_BANCO = MIGRACOES.length

/** Aplica as migrações que faltam, da versão antiga (0 = banco novo) até a atual. */
export function migrar(
  banco: IDBDatabase,
  transacao: IDBTransaction,
  versaoAntiga: number,
  migracoes: readonly Migracao[] = MIGRACOES,
): void {
  for (let i = versaoAntiga; i < migracoes.length; i++) migracoes[i]?.(banco, transacao)
}
