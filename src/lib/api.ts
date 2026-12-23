/**
 * 与本地 SQLite 服务（server/index.mjs）通信。
 *
 * 设计原则：
 * - 服务在：写入同时镜像到 SQLite，启动时把服务端数据合并回 IndexedDB
 * - 服务不在（例如纯静态部署）：静默降级为纯浏览器存储，不阻塞任何交互
 * - 写入做 500ms 合并，避免流式生成时把消息一条条打满网络
 */

export type Table = 'projects' | 'messages' | 'versions' | 'automations' | 'kv'

export type Snapshot = {
  projects: any[]
  messages: any[]
  versions: any[]
  automations: any[]
  kv: any[]
}

const RAW_BASE = import.meta.env.VITE_API_BASE as string | undefined
const BASE = RAW_BASE ?? 'http://localhost:8787'

/** 本地开发连 8787；构建时注入 VITE_API_BASE='' 表示同源函数；线上纯静态则跳过 */
const ENABLED =
  RAW_BASE !== undefined ||
  (typeof location !== 'undefined' && ['localhost', '127.0.0.1'].includes(location.hostname))

async function request(path: string, init?: RequestInit, timeout = 900): Promise<Response | null> {
  if (!ENABLED) return null
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeout)
  try {
    const res = await fetch(`${BASE}${path}`, { ...init, signal: ctrl.signal })
    return res.ok ? res : null
  } catch {
    return null
  } finally {
    clearTimeout(t)
  }
}

/** 服务是否可用；可用时返回库内各表条数 */
export async function dbHealth(): Promise<{ ok: boolean; counts?: Record<string, number> } | null> {
  const res = await request('/api/health')
  if (!res) return null
  try {
    return await res.json()
  } catch {
    return null
  }
}

/** 拉取整库快照；服务不可用返回 null */
export async function dbSnapshot(): Promise<Snapshot | null> {
  const res = await request('/api/snapshot', undefined, 2500)
  if (!res) return null
  try {
    const data = (await res.json()) as Snapshot
    return {
      projects: data.projects ?? [],
      messages: data.messages ?? [],
      versions: data.versions ?? [],
      automations: data.automations ?? [],
      kv: data.kv ?? [],
    }
  } catch {
    return null
  }
}

/* ---------------- 写入合并队列 ---------------- */

const pending = new Map<string, { table: Table; id: string; data?: unknown; del?: boolean }>()
let timer: ReturnType<typeof setTimeout> | null = null

function flush() {
  timer = null
  const items = [...pending.values()]
  pending.clear()
  for (const it of items) {
    const url = `${BASE}/api/${it.table}/${encodeURIComponent(it.id)}`
    if (it.del) {
      void fetch(url, { method: 'DELETE' }).catch(() => {})
    } else {
      void fetch(url, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(it.data),
      }).catch(() => {})
    }
  }
}

function schedule() {
  if (timer) return
  timer = setTimeout(flush, 500)
}

export function syncPut(table: Table, id: string, data: unknown) {
  if (!ENABLED) return
  pending.set(`${table}:${id}`, { table, id, data })
  schedule()
}

export function syncDelete(table: Table, id: string) {
  if (!ENABLED) return
  pending.set(`${table}:${id}`, { table, id, del: true })
  schedule()
}
