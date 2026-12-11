// Development-only: press Shift+Z to toggle between the saved "before" screenshot and the live "after" canvas.
import { useEffect, useState } from 'react'
const shots = import.meta.glob('../../screenshots/before/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
export function BeforeAfter({ board }: { board: string }) {
  const [before, setBefore] = useState(false)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.shiftKey && e.key.toLowerCase() === 'z' && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA|SELECT/.test(t.tagName) && !t.isContentEditable) { e.preventDefault(); setBefore(v => !v) }
    }
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey)
  }, [])
  const src = shots[`../../screenshots/before/${board}.png`]
  return <>
    {before && src && <img src={src} alt="Before" style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', objectFit: 'contain', objectPosition: 'top left', background: '#151617', zIndex: 100 }} />}
    <span style={{ position: 'fixed', zIndex: 101, left: 16, bottom: 16, font: '10px Geist, sans-serif', color: '#929394', background: '#1a1b1c', padding: '4px 8px', borderRadius: 6, border: '1px solid #262729' }}>{before ? 'Before' : 'After'} · Shift+Z</span>
  </>
}
