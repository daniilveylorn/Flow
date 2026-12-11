// Builds the read-only static deployment: copies ../flow-content (or FLOW_CONTENT_DIR) into dist/data and writes the project list.
// The dev-only /api is mapped onto these files by public/_redirects, so the client needs no changes.
import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(process.env.FLOW_CONTENT_DIR ?? '../flow-content', 'projects')
const out = path.resolve('dist/data')
fs.rmSync(out, { recursive: true, force: true })
fs.cpSync(root, out, { recursive: true })
const list = fs.readdirSync(out, { withFileTypes: true }).filter(d => d.isDirectory()).flatMap(d => {
  try { const p = JSON.parse(fs.readFileSync(path.join(out, d.name, 'project.json'), 'utf8')); return [{ id: String(p.id), name: String(p.name) }] } catch { return [] }
}).sort((a, b) => a.name.localeCompare(b.name))
fs.writeFileSync(path.join(out, 'projects.json'), JSON.stringify(list))
console.log(`exported ${list.length} project(s) to dist/data`)
