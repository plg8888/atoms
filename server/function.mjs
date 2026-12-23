/**
 * 线上运行的服务端（部署为 FunctionWeb / nodejs20）。
 *
 * 职责：
 * 1. 同源托管前端产物（dist）
 * 2. 提供 /api/* 数据接口，落库到外部 Postgres（Neon / Supabase）
 *
 * 环境变量：DATABASE_URL（必填，Postgres 连接串）、PORT（平台注入）
 * 没有 DATABASE_URL 时退化为进程内存储，只用于健康检查，不能持久化。
 */
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import pg from 'pg'

const PORT = Number(process.env.PORT || 8000)
const ROOT = process.cwd()
const TABLES = new Set(['projects', 'messages', 'versions', 'automations', 'kv'])

const pool = process.env.DATABASE_URL
  ? new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 20_000,
    })
  : null

const memory = new Map()

let initPromise = null
function ensureSchema() {
  if (!pool) return Promise.resolve()
  if (!initPromise) {
    initPromise = pool.query(`
      CREATE TABLE IF NOT EXISTS items (
        tbl TEXT NOT NULL,
        id TEXT NOT NULL,
        data JSONB NOT NULL,
        updated_at BIGINT NOT NULL,
        PRIMARY KEY (tbl, id)
      )
    `)
  }
  return initPromise
}

function sendJson(res, code, payload) {
  res.writeHead(code, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET,PUT,DELETE,OPTIONS',
    'access-control-allow-headers': 'content-type',
  })
  res.end(JSON.stringify(payload))
}

async function readBody(req) {
  const chunks = []
  for await (const c of req) chunks.push(c)
  if (!chunks.length) return null
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

async function snapshot() {
  await ensureSchema()
  const out = { projects: [], messages: [], versions: [], automations: [], kv: [] }
  if (!pool) {
    for (const rec of memory.values()) out[rec.tbl].push(rec.data)
    return out
  }
  const { rows } = await pool.query('SELECT tbl, data FROM items')
  for (const r of rows) {
    if (out[r.tbl]) out[r.tbl].push(r.data)
  }
  return out
}

async function counts() {
  await ensureSchema()
  if (!pool) {
    const out = {}
    for (const rec of memory.values()) out[rec.tbl] = (out[rec.tbl] ?? 0) + 1
    return out
  }
  const { rows } = await pool.query('SELECT tbl, COUNT(*)::int AS n FROM items GROUP BY tbl')
  return Object.fromEntries(rows.map((r) => [r.tbl, r.n]))
}

async function upsert(table, id, data) {
  await ensureSchema()
  if (!pool) {
    memory.set(`${table}:${id}`, { tbl: table, data })
    return
  }
  const updatedAt = Number(data?.updatedAt ?? Date.now())
  await pool.query(
    `INSERT INTO items(tbl, id, data, updated_at) VALUES($1,$2,$3,$4)
     ON CONFLICT (tbl, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
    [table, id, JSON.stringify(data), updatedAt],
  )
}

async function remove(table, id) {
  await ensureSchema()
  if (!pool) {
    memory.delete(`${table}:${id}`)
    return
  }
  await pool.query('DELETE FROM items WHERE tbl = $1 AND id = $2', [table, id])
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

async function serveStatic(req, res, pathname) {
  const rel = normalize(decodeURIComponent(pathname)).replace(/^(\.\.(\/|\\|$))+/, '')
  const candidates = [join(ROOT, rel), join(ROOT, 'index.html')]
  for (const file of candidates) {
    try {
      const buf = await readFile(file)
      const type = MIME[extname(file)] ?? 'application/octet-stream'
      res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' })
      res.end(buf)
      return
    } catch {
      /* 继续尝试下一个 */
    }
  }
  res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
  res.end('not found')
}

const server = createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return sendJson(res, 204, {})

  const url = new URL(req.url ?? '/', 'http://localhost')
  const parts = url.pathname.split('/').filter(Boolean)

  try {
    if (url.pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        engine: pool ? 'postgres' : 'memory',
        durable: Boolean(pool),
        counts: await counts(),
      })
    }

    if (url.pathname === '/api/snapshot' && req.method === 'GET') {
      return sendJson(res, 200, await snapshot())
    }

    if (parts[0] === 'api' && parts.length === 3) {
      const table = parts[1]
      const id = decodeURIComponent(parts[2])
      if (!TABLES.has(table) && table !== 'kv') return sendJson(res, 404, { error: 'unknown table' })

      if (req.method === 'PUT') {
        const body = await readBody(req)
        if (!body) return sendJson(res, 400, { error: 'empty body' })
        await upsert(table, id, body)
        return sendJson(res, 200, { ok: true })
      }
      if (req.method === 'DELETE') {
        await remove(table, id)
        return sendJson(res, 200, { ok: true })
      }
    }

    if (url.pathname.startsWith('/api/')) return sendJson(res, 404, { error: 'not found' })

    return serveStatic(req, res, url.pathname)
  } catch (err) {
    console.error('[atoms-server]', err)
    return sendJson(res, 500, { error: err instanceof Error ? err.message : 'internal error' })
  }
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[atoms-server] listening on 0.0.0.0:${PORT} · db=${pool ? 'postgres' : 'memory'}`)
})
