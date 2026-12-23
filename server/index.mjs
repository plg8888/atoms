/**
 * 极简后端：Node 内置 SQLite（node:sqlite，零依赖）。
 *
 * 作用：给工作区提供一个真正的数据库落点，数据不再只存在浏览器里。
 * 启动：npm run db   →  http://127.0.0.1:8787
 * 前端通过 VITE_API_BASE（默认 http://localhost:8787）连接；
 * 连不上时自动退回浏览器 IndexedDB，不影响纯静态演示。
 */
import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DB_DIR = join(ROOT, 'data')
mkdirSync(DB_DIR, { recursive: true })

const DB_FILE = join(DB_DIR, 'atoms.db')
const db = new DatabaseSync(DB_FILE)

db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS messages (id TEXT PRIMARY KEY, data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS versions (id TEXT PRIMARY KEY, data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS automations (id TEXT PRIMARY KEY, data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, data TEXT NOT NULL);
`)

const TABLES = new Set(['projects', 'messages', 'versions', 'automations'])

const upsert = {
  projects: db.prepare('INSERT INTO projects(id, data) VALUES(?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data'),
  messages: db.prepare('INSERT INTO messages(id, data) VALUES(?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data'),
  versions: db.prepare('INSERT INTO versions(id, data) VALUES(?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data'),
  automations: db.prepare(
    'INSERT INTO automations(id, data) VALUES(?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data',
  ),
  kv: db.prepare('INSERT INTO kv(key, data) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET data = excluded.data'),
}

const remove = {
  projects: db.prepare('DELETE FROM projects WHERE id = ?'),
  messages: db.prepare('DELETE FROM messages WHERE id = ?'),
  versions: db.prepare('DELETE FROM versions WHERE id = ?'),
  automations: db.prepare('DELETE FROM automations WHERE id = ?'),
  kv: db.prepare('DELETE FROM kv WHERE key = ?'),
}

const selectAll = {
  projects: db.prepare('SELECT data FROM projects'),
  messages: db.prepare('SELECT data FROM messages'),
  versions: db.prepare('SELECT data FROM versions'),
  automations: db.prepare('SELECT data FROM automations'),
  kv: db.prepare('SELECT data FROM kv'),
}

function rows(table) {
  return selectAll[table].all().map((r) => JSON.parse(r.data))
}

function counts() {
  const out = {}
  for (const t of ['projects', 'messages', 'versions', 'automations', 'kv']) {
    out[t] = db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n
  }
  return out
}

function send(res, code, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(code, {
    'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET,PUT,DELETE,OPTIONS',
    'access-control-allow-headers': 'content-type',
    'cache-control': 'no-store',
  })
  res.end(body)
}

async function readJson(req) {
  const chunks = []
  for await (const c of req) chunks.push(c)
  if (!chunks.length) return null
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

const server = createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {})

  const url = new URL(req.url, 'http://localhost')
  const parts = url.pathname.split('/').filter(Boolean)

  try {
    if (url.pathname === '/api/health') {
      return send(res, 200, { ok: true, engine: 'sqlite', file: 'data/atoms.db', counts: counts() })
    }

    if (url.pathname === '/api/snapshot' && req.method === 'GET') {
      return send(res, 200, {
        projects: rows('projects'),
        messages: rows('messages'),
        versions: rows('versions'),
        automations: rows('automations'),
        kv: rows('kv'),
      })
    }

    // /api/:table/:id
    if (parts[0] === 'api' && parts.length === 3) {
      const table = parts[1]
      const id = decodeURIComponent(parts[2])

      if (!TABLES.has(table) && table !== 'kv') return send(res, 404, { error: 'unknown table' })

      if (req.method === 'PUT') {
        const body = await readJson(req)
        if (!body) return send(res, 400, { error: 'empty body' })
        upsert[table].run(id, JSON.stringify(body))
        return send(res, 200, { ok: true })
      }

      if (req.method === 'DELETE') {
        remove[table].run(id)
        return send(res, 200, { ok: true })
      }
    }

    return send(res, 404, { error: 'not found' })
  } catch (err) {
    return send(res, 500, { error: err instanceof Error ? err.message : 'internal error' })
  }
})

const PORT = Number(process.env.PORT || 8787)
server.listen(PORT, '127.0.0.1', () => {
  console.log(`[atoms-db] SQLite 已启动：http://127.0.0.1:${PORT}  (${DB_FILE})`)
})
