import { BOARD_SCHEMA, PROJECT_SCHEMA } from './types.ts'

export const SAFE_ID = /^[a-z0-9][a-z0-9_-]{0,63}$/i
export const SAFE_ASSET = /^[a-z0-9][a-z0-9_.-]{0,127}\.(webp|png|jpe?g|gif|avif)$/i
const SAFE_HREF = /^(https?:|obsidian:)/i

const NODE_TYPES = new Set(['screen', 'card', 'text', 'note', 'group', 'ref'])
const CARD_KINDS = new Set(['feature', 'concept', 'decision', 'task', 'friction', 'outcome', 'pillar'])
const STATUSES = new Set(['open', 'active', 'done'])
const EDGE_KINDS = new Set(['flow', 'depends', 'relates', 'failure'])
const SIDES = new Set(['t', 'r', 'b', 'l'])
const LINK_KINDS = new Set(['url', 'live', 'obsidian', 'spec', 'node', 'board'])

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isId = (v: unknown): v is string => isStr(v) && SAFE_ID.test(v)
const isRef = (v: unknown) => isObj(v) && isId(v.board) && isId(v.node)

export function validateProject(v: unknown): string[] {
  if (!isObj(v)) return ['project must be an object']
  const e: string[] = []
  if (v.schema !== PROJECT_SCHEMA) e.push(`schema must be ${PROJECT_SCHEMA}`)
  if (!isId(v.id)) e.push('invalid project id')
  if (!isStr(v.name) || !v.name.trim()) e.push('project name required')
  if (!Array.isArray(v.boards)) return [...e, 'boards must be an array']
  const ids = new Set<string>()
  v.boards.forEach((b: unknown, i) => {
    const p = `boards[${i}]`
    if (!isObj(b) || !isId(b.id)) return void e.push(`${p}: invalid id`)
    if (ids.has(b.id)) e.push(`${p}: duplicate id ${b.id}`)
    ids.add(b.id)
    if (!isStr(b.name) || !b.name.trim()) e.push(`${p}: name required`)
    if (b.parent !== undefined && !isRef(b.parent)) e.push(`${p}: invalid parent`)
  })
  return e
}

function checkImage(v: unknown, p: string, e: string[]) {
  if (!isObj(v) || !isStr(v.asset) || !SAFE_ASSET.test(v.asset)) return void e.push(`${p}: invalid asset`)
  if (!isNum(v.w) || !isNum(v.h) || v.w <= 0 || v.h <= 0) e.push(`${p}: invalid size`)
  if (v.thumb !== undefined) checkImage(v.thumb, `${p}.thumb`, e)
}

function checkLinks(v: unknown, p: string, e: string[]) {
  if (v === undefined) return
  if (!Array.isArray(v)) return void e.push(`${p}: links must be an array`)
  v.forEach((l: unknown, i) => {
    const q = `${p}.links[${i}]`
    if (!isObj(l) || !LINK_KINDS.has(l.kind as string)) return void e.push(`${q}: invalid kind`)
    if (!isStr(l.label)) e.push(`${q}: label required`)
    if (l.kind === 'node') {
      if (!isRef(l.ref)) e.push(`${q}: invalid ref`)
    } else if (l.kind === 'board') {
      if (!isId(l.board)) e.push(`${q}: invalid board`)
    } else if (!isStr(l.href) || !SAFE_HREF.test(l.href)) e.push(`${q}: href must be http(s) or obsidian`)
  })
}

export function validateBoard(v: unknown): string[] {
  if (!isObj(v)) return ['board must be an object']
  const e: string[] = []
  if (v.schema !== BOARD_SCHEMA) e.push(`schema must be ${BOARD_SCHEMA}`)
  if (!isId(v.id)) e.push('invalid board id')
  if (v.viewport !== undefined) {
    const vp = v.viewport
    if (!isObj(vp) || !isNum(vp.x) || !isNum(vp.y) || !isNum(vp.zoom)) e.push('invalid viewport')
  }
  if (!Array.isArray(v.nodes) || !Array.isArray(v.edges)) return [...e, 'nodes and edges must be arrays']

  const ids = new Set<string>()
  const groups = new Set<string>()
  const groupRefs: [string, unknown, unknown][] = []
  v.nodes.forEach((n: unknown, i) => {
    const p = `nodes[${i}]`
    if (!isObj(n)) return void e.push(`${p}: must be an object`)
    if (!isId(n.id)) e.push(`${p}: invalid id`)
    else if (ids.has(n.id)) e.push(`${p}: duplicate id ${n.id}`)
    else ids.add(n.id)
    const t = n.type as string
    if (!NODE_TYPES.has(t)) e.push(`${p}: unknown type ${String(t)}`)
    if (!isNum(n.x) || !isNum(n.y)) e.push(`${p}: x and y required`)
    if (n.w !== undefined && !(isNum(n.w) && n.w > 0)) e.push(`${p}: invalid w`)
    if (n.group !== undefined) groupRefs.push([p, n.group, n.id])
    if ((t === 'screen' || t === 'card' || t === 'group') && !isStr(n.title)) e.push(`${p}: title required`)
    if ((t === 'text' || t === 'note') && !isStr(n.text)) e.push(`${p}: text required`)
    if (t === 'group') {
      if (!isNum(n.w) || !isNum(n.h)) e.push(`${p}: group needs w and h`)
      if (isStr(n.id)) groups.add(n.id)
    }
    if (t === 'card') {
      if (!CARD_KINDS.has(n.kind as string)) e.push(`${p}: invalid kind`)
      if (n.status !== undefined && !STATUSES.has(n.status as string)) e.push(`${p}: invalid status`)
      if (n.progress !== undefined && !(Array.isArray(n.progress) && n.progress.length === 2 && n.progress.every(isNum)))
        e.push(`${p}: invalid progress`)
      if (n.breakdown !== undefined && !isId(n.breakdown)) e.push(`${p}: invalid breakdown`)
    }
    if (t === 'ref' && !isRef(n.ref)) e.push(`${p}: invalid ref`)
    if (t === 'screen') {
      if (n.image !== undefined) checkImage(n.image, `${p}.image`, e)
      if (n.variants !== undefined) {
        if (!Array.isArray(n.variants)) e.push(`${p}: variants must be an array`)
        else
          n.variants.forEach((va: unknown, j) => {
            if (!isObj(va) || !isStr(va.label)) return void e.push(`${p}.variants[${j}]: label required`)
            checkImage(va.image, `${p}.variants[${j}].image`, e)
          })
      }
    }
    checkLinks(n.links, p, e)
  })
  for (const [p, g, self] of groupRefs) {
    if (!isStr(g) || !groups.has(g) || g === self) e.push(`${p}: group must reference another group node`)
  }

  const edgeIds = new Set<string>()
  v.edges.forEach((ed: unknown, i) => {
    const p = `edges[${i}]`
    if (!isObj(ed)) return void e.push(`${p}: must be an object`)
    if (!isId(ed.id) || edgeIds.has(ed.id)) e.push(`${p}: invalid or duplicate id`)
    else edgeIds.add(ed.id)
    if (!isStr(ed.from) || !ids.has(ed.from)) e.push(`${p}: unknown from`)
    if (!isStr(ed.to) || !ids.has(ed.to)) e.push(`${p}: unknown to`)
    if (!EDGE_KINDS.has(ed.kind as string)) e.push(`${p}: invalid kind`)
    for (const s of [ed.fromSide, ed.toSide]) if (s !== undefined && !SIDES.has(s as string)) e.push(`${p}: invalid side`)
    if (ed.label !== undefined && !isStr(ed.label)) e.push(`${p}: invalid label`)
  })
  return e
}
