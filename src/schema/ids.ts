const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz'

/** Random, prefixed, URL- and file-safe ID, e.g. n_7k2q9x0bta. */
export function newId(prefix: 'n' | 'e' | 'b'): string {
  const bytes = crypto.getRandomValues(new Uint8Array(10))
  let s = ''
  for (const b of bytes) s += ALPHABET[b % 36]
  return `${prefix}_${s}`
}
