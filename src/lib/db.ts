import type { AppSettings, Automation, Message, Project, Version } from '../types'
import { dbSnapshot, syncDelete, syncPut } from './api'

const DB_NAME = 'atoms-demo'
const DB_VERSION = 2

let dbPromise: Promise<IDBDatabase> | null = null

const STORES = ['projects', 'messages', 'versions', 'automations', 'kv'] as const

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('projects')) {
        db.createObjectStore('projects', { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains('messages')) {
        db.createObjectStore('messages', { keyPath: 'id' }).createIndex('projectId', 'projectId')
      }
      if (!db.objectStoreNames.contains('versions')) {
        db.createObjectStore('versions', { keyPath: 'id' }).createIndex('projectId', 'projectId')
      }
      if (!db.objectStoreNames.contains('automations')) {
        db.createObjectStore('automations', { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains('kv')) {
        db.createObjectStore('kv', { keyPath: 'key' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return dbPromise
}

function tx<T>(
  store: (typeof STORES)[number],
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode)
        const req = fn(t.objectStore(store))
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      }),
  )
}

function getAllByIndex<T>(store: string, index: string, key: string): Promise<T[]> {
  return openDb().then(
    (db) =>
      new Promise<T[]>((resolve, reject) => {
        const t = db.transaction(store, 'readonly')
        const req = t.objectStore(store).index(index).getAll(key)
        req.onsuccess = () => resolve(req.result as T[])
        req.onerror = () => reject(req.error)
      }),
  )
}

/* ---------------- projects ---------------- */

export const projectsRepo = {
  async list(): Promise<Project[]> {
    const all = await tx<Project[]>('projects', 'readonly', (s) => s.getAll())
    return all.sort((a, b) => b.updatedAt - a.updatedAt)
  },
  put(p: Project) {
    return tx('projects', 'readwrite', (s) => s.put(p)).then((r) => {
      syncPut('projects', p.id, p)
      return r
    })
  },
  delete(id: string) {
    return tx('projects', 'readwrite', (s) => s.delete(id)).then((r) => {
      syncDelete('projects', id)
      return r
    })
  },
}

/* ---------------- messages ---------------- */

export const messagesRepo = {
  async list(projectId: string): Promise<Message[]> {
    const all = await getAllByIndex<Message>('messages', 'projectId', projectId)
    return all.sort((a, b) => a.createdAt - b.createdAt)
  },
  put(m: Message) {
    return tx('messages', 'readwrite', (s) => s.put(m)).then((r) => {
      syncPut('messages', m.id, m)
      return r
    })
  },
  async deleteByProject(projectId: string) {
    const all = await messagesRepo.list(projectId)
    await Promise.all(
      all.map((m) =>
        tx('messages', 'readwrite', (s) => s.delete(m.id)).then((r) => {
          syncDelete('messages', m.id)
          return r
        }),
      ),
    )
  },
}

/* ---------------- versions ---------------- */

export const versionsRepo = {
  async list(projectId: string): Promise<Version[]> {
    const all = await getAllByIndex<Version>('versions', 'projectId', projectId)
    return all.sort((a, b) => a.index - b.index)
  },
  async listAll(): Promise<Version[]> {
    const all = await tx<Version[]>('versions', 'readonly', (s) => s.getAll())
    return all.sort((a, b) => a.createdAt - b.createdAt)
  },
  put(v: Version) {
    return tx('versions', 'readwrite', (s) => s.put(v)).then((r) => {
      syncPut('versions', v.id, v)
      return r
    })
  },
  delete(id: string) {
    return tx('versions', 'readwrite', (s) => s.delete(id)).then((r) => {
      syncDelete('versions', id)
      return r
    })
  },
  async deleteByProject(projectId: string) {
    const all = await versionsRepo.list(projectId)
    await Promise.all(
      all.map((v) =>
        tx('versions', 'readwrite', (s) => s.delete(v.id)).then((r) => {
          syncDelete('versions', v.id)
          return r
        }),
      ),
    )
  },
}

/* ---------------- automations ---------------- */

export const automationsRepo = {
  async list(): Promise<Automation[]> {
    const all = await tx<Automation[]>('automations', 'readonly', (s) => s.getAll())
    return all.sort((a, b) => b.createdAt - a.createdAt)
  },
  put(a: Automation) {
    return tx('automations', 'readwrite', (s) => s.put(a)).then((r) => {
      syncPut('automations', a.id, a)
      return r
    })
  },
  delete(id: string) {
    return tx('automations', 'readwrite', (s) => s.delete(id)).then((r) => {
      syncDelete('automations', id)
      return r
    })
  },
}

/* ---------------- kv ---------------- */

export const kvRepo = {
  async get<T>(key: string): Promise<T | undefined> {
    const row = await tx<{ key: string; value: T } | undefined>('kv', 'readonly', (s) => s.get(key))
    return row?.value
  },
  set<T>(key: string, value: T) {
    return tx('kv', 'readwrite', (s) => s.put({ key, value })).then((r) => {
      syncPut('kv', key, { key, value })
      return r
    })
  },
}

/* ------------------------------------------------------------------ */
/* 与服务端 SQLite 的合并                                              */
/* ------------------------------------------------------------------ */

/** 启动时把服务端数据合并进 IndexedDB：只增不删，冲突时以更新的项目为准 */
export async function hydrateFromServer(): Promise<boolean> {
  const snap = await dbSnapshot()
  if (!snap) return false

  const localProjects = await tx<Project[]>('projects', 'readonly', (s) => s.getAll())
  const projectMap = new Map(localProjects.map((p) => [p.id, p]))
  for (const p of snap.projects as Project[]) {
    const cur = projectMap.get(p.id)
    if (!cur || (p.updatedAt ?? 0) > (cur.updatedAt ?? 0)) {
      await tx('projects', 'readwrite', (s) => s.put(p))
    }
  }

  const merge = async <T extends { id: string }>(store: 'messages' | 'versions' | 'automations', items: T[]) => {
    const local = await tx<T[]>(store, 'readonly', (s) => s.getAll())
    const ids = new Set(local.map((x) => x.id))
    for (const item of items) {
      if (!ids.has(item.id)) await tx(store, 'readwrite', (s) => s.put(item))
    }
  }

  await merge('messages', snap.messages as Message[])
  await merge('versions', snap.versions as Version[])
  await merge('automations', snap.automations as Automation[])

  for (const row of snap.kv as Array<{ key: string; value: unknown }>) {
    if (!row?.key) continue
    const exist = await kvRepo.get(row.key)
    if (exist === undefined) await tx('kv', 'readwrite', (s) => s.put(row))
  }

  // 服务端是空库时，把本机已有数据补推上去，避免出现「本地有、库里没有」
  const empty =
    snap.projects.length === 0 &&
    snap.messages.length === 0 &&
    snap.versions.length === 0 &&
    snap.automations.length === 0 &&
    snap.kv.length === 0
  if (empty) {
    const [ps, ms, vs, as, kvs] = await Promise.all([
      tx<Project[]>('projects', 'readonly', (s) => s.getAll()),
      tx<Message[]>('messages', 'readonly', (s) => s.getAll()),
      tx<Version[]>('versions', 'readonly', (s) => s.getAll()),
      tx<Automation[]>('automations', 'readonly', (s) => s.getAll()),
      tx<Array<{ key: string; value: unknown }>>('kv', 'readonly', (s) => s.getAll()),
    ])
    ps.forEach((p) => syncPut('projects', p.id, p))
    ms.forEach((m) => syncPut('messages', m.id, m))
    vs.forEach((v) => syncPut('versions', v.id, v))
    as.forEach((a) => syncPut('automations', a.id, a))
    kvs.forEach((row) => syncPut('kv', row.key, row))
  }

  return true
}

export const SETTINGS_KEY = 'app-settings'

export const settingsRepo = {
  get() {
    return kvRepo.get<AppSettings>(SETTINGS_KEY)
  },
  set(v: AppSettings) {
    return kvRepo.set(SETTINGS_KEY, v)
  },
}
