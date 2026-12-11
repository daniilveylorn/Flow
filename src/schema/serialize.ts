// Stable JSON for content files: sorted keys (schema, id, type first), 2-space indent,
// undefined dropped. Keeps Git diffs small and reproducible.

const FIRST = ['schema', 'id', 'type']
const rank = (k: string) => {
  const i = FIRST.indexOf(k)
  return i < 0 ? FIRST.length : i
}

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys)
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    const out: Record<string, unknown> = {}
    Object.keys(o)
      .filter((k) => o[k] !== undefined)
      .sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0))
      .forEach((k) => (out[k] = sortKeys(o[k])))
    return out
  }
  return v
}

export function stableStringify(value: unknown): string {
  return JSON.stringify(sortKeys(value), null, 2) + '\n'
}
