// Local content API (dev server only). Serves and atomically writes Flow content files.
// Content lives outside the repo: FLOW_CONTENT_DIR or ../flow-content.
import type { Plugin } from 'vite'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { createReadStream } from 'node:fs'
import fs from 'node:fs/promises'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
import { SAFE_ASSET, SAFE_ID, validateBoard, validateProject } from '../src/schema/validate.ts'
import { stableStringify } from '../src/schema/serialize.ts'

const MIME: Record<string, string> = {
  webp: 'image/webp',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  avif: 'image/avif',
}
const MAX_BODY = 5 * 1024 * 1024
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])

class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function contentApi(): Plugin {
  return {
    name: 'flow-content-api',
    configureServer(server) {
      const root = path.resolve(process.env.FLOW_CONTENT_DIR ?? path.resolve(server.config.root, '../flow-content'))
      server.middlewares.use('/api', (req, res) => {
        handle(root, req, res).catch((err: unknown) => {
          const status = err instanceof HttpError ? err.status : 500
          send(res, status, { error: err instanceof Error ? err.message : String(err) })
        })
      })
    },
  }
}

function send(res: ServerResponse, status: number, body: unknown) {
  if (res.headersSent) return void res.end()
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(typeof body === 'string' ? body : JSON.stringify(body))
}

/** Resolve a path and refuse anything outside root. */
function inside(root: string, ...parts: string[]) {
  const p = path.resolve(root, ...parts)
  if (!p.startsWith(root + path.sep)) throw new HttpError(400, 'invalid path')
  return p
}

async function readText(file: string) {
  try {
    return await fs.readFile(file, 'utf8')
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') throw new HttpError(404, 'not found')
    throw err
  }
}

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += (chunk as Buffer).length
    if (size > MAX_BODY) throw new HttpError(413, 'body too large')
    chunks.push(chunk as Buffer)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new HttpError(400, 'invalid JSON')
  }
}

async function writeAtomic(file: string, text: string) {
  await fs.mkdir(path.dirname(file), { recursive: true })
  const tmp = `${file}.${randomBytes(6).toString('hex')}.tmp`
  await fs.writeFile(tmp, text, 'utf8')
  try {
    await fs.rename(tmp, file)
  } catch (err) {
    await fs.rm(tmp, { force: true })
    throw err
  }
}

function decode(s: string) {
  try {
    return decodeURIComponent(s)
  } catch {
    throw new HttpError(400, 'invalid path')
  }
}

async function handle(root: string, req: IncomingMessage, res: ServerResponse) {
  if (!LOOPBACK.has(req.socket.remoteAddress ?? '')) throw new HttpError(403, 'forbidden')
  const parts = new URL(req.url ?? '/', 'http://local').pathname.split('/').filter(Boolean).map(decode)
  const method = req.method ?? 'GET'
  if (parts[0] !== 'projects') throw new HttpError(404, 'not found')

  if (parts.length === 1 && method === 'GET') {
    const dir = inside(root, 'projects')
    const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => [])
    const list: { id: string; name: string }[] = []
    for (const d of entries) {
      if (!d.isDirectory() || !SAFE_ID.test(d.name)) continue
      try {
        const p = JSON.parse(await fs.readFile(path.join(dir, d.name, 'project.json'), 'utf8'))
        list.push({ id: String(p.id), name: String(p.name) })
      } catch {
        /* skip folders without a readable project.json */
      }
    }
    list.sort((a, b) => a.name.localeCompare(b.name))
    return send(res, 200, list)
  }

  const pid = parts[1]
  if (!pid || !SAFE_ID.test(pid)) throw new HttpError(400, 'invalid project id')
  const pdir = inside(root, 'projects', pid)

  if (parts.length === 2) {
    const file = path.join(pdir, 'project.json')
    if (method === 'GET') return send(res, 200, await readText(file))
    if (method === 'PUT') {
      const body = await readBody(req)
      const errors = validateProject(body)
      if ((body as { id?: unknown })?.id !== pid) errors.push('id does not match URL')
      if (errors.length) throw new HttpError(400, errors.join('; '))
      await writeAtomic(file, stableStringify(body))
      return send(res, 200, { ok: true })
    }
  }

  if (parts.length === 4 && parts[2] === 'boards') {
    const bid = parts[3]
    if (!SAFE_ID.test(bid)) throw new HttpError(400, 'invalid board id')
    const file = inside(pdir, 'boards', `${bid}.json`)
    if (method === 'GET') return send(res, 200, await readText(file))
    if (method === 'PUT') {
      const body = await readBody(req)
      const errors = validateBoard(body)
      if ((body as { id?: unknown })?.id !== bid) errors.push('id does not match URL')
      if (errors.length) throw new HttpError(400, errors.join('; '))
      await writeAtomic(file, stableStringify(body))
      return send(res, 200, { ok: true })
    }
  }

  if (parts.length === 4 && parts[2] === 'assets' && method === 'GET') {
    const name = parts[3]
    if (!SAFE_ASSET.test(name)) throw new HttpError(400, 'invalid asset name')
    const file = inside(pdir, 'assets', name)
    const stat = await fs.stat(file).catch(() => null)
    if (!stat?.isFile()) throw new HttpError(404, 'not found')
    const etag = `"${stat.size.toString(36)}-${Math.floor(stat.mtimeMs).toString(36)}"`
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, { etag })
      return void res.end()
    }
    res.writeHead(200, {
      'content-type': MIME[name.split('.').pop()!.toLowerCase()],
      'content-length': stat.size,
      'cache-control': 'no-cache',
      etag,
    })
    createReadStream(file).pipe(res)
    return
  }

  throw new HttpError(404, 'not found')
}
