import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MIGRACOES, VERSAO_BANCO, migrar, type Migracao } from '../src/dados/migracoes'

function abrir(nome: string, versao: number, migracoes: readonly Migracao[]): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const pedido = indexedDB.open(nome, versao)
    pedido.onupgradeneeded = (e) => {
      if (pedido.transaction) migrar(pedido.result, pedido.transaction, e.oldVersion, migracoes)
    }
    pedido.onsuccess = () => resolve(pedido.result)
    pedido.onerror = () => reject(pedido.error)
  })
}

describe('migrações do banco', () => {
  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory()
  })

  it('takes an empty database to the current version', async () => {
    const banco = await abrir('novo', VERSAO_BANCO, MIGRACOES)
    expect(banco.version).toBe(VERSAO_BANCO)
    expect([...banco.objectStoreNames].sort()).toEqual(['analises', 'fila', 'meta', 'partidas'])
    banco.close()
  })

  it('runs only the missing migrations and keeps the existing data', async () => {
    const v1 = await abrir('antigo', 1, MIGRACOES.slice(0, 1))
    await new Promise<void>((resolve, reject) => {
      const tx = v1.transaction('partidas', 'readwrite')
      tx.objectStore('partidas').put({ id: 'lichess:a' })
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    v1.close()

    const chamada = vi.fn<Migracao>((banco) => {
      banco.createObjectStore('futura', { keyPath: 'id' })
    })
    const v2 = await abrir('antigo', 2, [...MIGRACOES.slice(0, 1), chamada])
    expect(chamada).toHaveBeenCalledOnce()
    expect(v2.objectStoreNames.contains('futura')).toBe(true)
    const guardada = await new Promise((resolve) => {
      const req = v2.transaction('partidas').objectStore('partidas').get('lichess:a')
      req.onsuccess = () => resolve(req.result)
    })
    expect(guardada).toEqual({ id: 'lichess:a' })
    v2.close()
  })

  it('upgrades a real v1 database to the current version without losing games', async () => {
    const v1 = await abrir('real', 1, MIGRACOES.slice(0, 1))
    await new Promise<void>((resolve) => {
      const tx = v1.transaction('partidas', 'readwrite')
      tx.objectStore('partidas').put({ id: 'lichess:x' })
      tx.oncomplete = () => resolve()
    })
    v1.close()
    const atual = await abrir('real', VERSAO_BANCO, MIGRACOES)
    expect(atual.objectStoreNames.contains('fila')).toBe(true)
    const guardada = await new Promise((resolve) => {
      const req = atual.transaction('partidas').objectStore('partidas').get('lichess:x')
      req.onsuccess = () => resolve(req.result)
    })
    expect(guardada).toEqual({ id: 'lichess:x' })
    atual.close()
  })

  it('has one migration per version', () => {
    expect(VERSAO_BANCO).toBe(MIGRACOES.length)
    expect(VERSAO_BANCO).toBeGreaterThanOrEqual(1)
  })
})
