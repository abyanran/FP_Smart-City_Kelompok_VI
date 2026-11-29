import { useEffect } from 'react'
import { Pause, Presentation, RotateCcw, X } from 'lucide-react'
import { SKENARIO, useSim, useUI } from '../store/sim.js'

// Panel tersembunyi untuk pembawa demo: Shift+D di halaman mana pun, atau klik jam dasbor 3 kali.
const LAJU = [[0, <Pause size={14} key="p" />, 'Jeda'], [1 / 60, 'Nyata', 'Waktu nyata'], [1, '1×', 'Satu menit per detik'], [5, '5×', 'Lima menit per detik'], [20, '20×', 'Dua puluh menit per detik']]

export default function PanelDemo() {
  const buka = useUI((s) => s.panel)
  const set = useUI((s) => s.set)
  const sken = useSim((s) => s.skenario)
  const laju = useSim((s) => s.kecepatan)
  const { setSkenario, setKecepatan, reset } = useSim.getState()

  useEffect(() => {
    const f = (e) => {
      const ngetik = /^(TEXTAREA|SELECT)$/.test(e.target.tagName) || (e.target.tagName === 'INPUT' && e.target.type !== 'range')
      if (ngetik) return
      if (e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && e.code === 'KeyD') {
        e.preventDefault()
        set((s) => ({ panel: !s.panel }))
      }
      if (e.key === 'Escape') set({ panel: false })
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [set])

  if (!buka) return null
  return (
    <aside className="panel-demo" aria-label="Panel demo">
      <header>
        <h2>Panel demo</h2>
        <button onClick={() => set({ panel: false })} aria-label="Tutup panel demo"><X size={18} /></button>
      </header>
      <div className="seg" role="group" aria-label="Kecepatan waktu">
        {LAJU.map(([v, l, t]) => <button key={v} aria-pressed={laju === v} aria-label={t} title={t} onClick={() => setKecepatan(v)}>{l}</button>)}
      </div>
      <ul>
        {Object.entries(SKENARIO).map(([k, s]) => (
          <li key={k}><button aria-pressed={sken === k} onClick={() => setSkenario(k)}><b>{s.nama}</b><span>{s.ket}</span></button></li>
        ))}
      </ul>
      <footer>
        <button className="btn btn-kecil btn-tipis" onClick={() => set({ panel: false, tur: 0 })}><Presentation size={15} /> Tur demo</button>
        <button className="btn btn-kecil btn-tipis" onClick={reset}><RotateCcw size={15} /> Mulai ulang</button>
      </footer>
    </aside>
  )
}
