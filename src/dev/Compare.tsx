// Development-only: /?compare shows a FLORA reference beside the live Flow canvas.
import { useState, type ReactElement } from 'react'
const refs = import.meta.glob('../../references/flora/*.jpg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const names = Object.keys(refs).map(k => k.split('/').pop()!)
export function Compare({ app }: { app: ReactElement }) {
  const [name, setName] = useState('flora-product-canvas.jpg')
  const src = refs[`../../references/flora/${name}`]
  return <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: '100vh', background: '#000', color: '#999', font: '11px Geist, sans-serif' }}>
    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
      <select value={name} onChange={e => setName(e.target.value)} style={{ background: '#111', color: '#bbb', border: 0, padding: 6 }}>{names.map(n => <option key={n}>{n}</option>)}</select>
      <img src={src} alt="FLORA reference" style={{ width: '100%', objectFit: 'contain', objectPosition: 'top' }} />
    </div>
    <div style={{ position: 'relative', minWidth: 0, borderLeft: '1px solid #222' }}>{app}</div>
  </div>
}
