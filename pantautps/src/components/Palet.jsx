import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Database, Gauge, Home, LayoutDashboard, Map, MessageSquareWarning, Moon, Recycle, Route, Search, SlidersHorizontal, Smartphone, Trash2, Truck, Wrench } from 'lucide-react'
import { useSim, useTema, useUI } from '../store/sim.js'
import { pct } from '../lib/fmt.js'

export default function Palet() {
  const buka = useUI((s) => s.palet)
  return buka ? <Isi /> : null
}

function Isi() {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const tutup = () => useUI.getState().set({ palet: false })
  const perintah = useMemo(() => {
    const s = useSim.getState()
    const ke = (p) => () => nav(p)
    const penuh = [...s.tps].sort((a, b) => b.level - a.level)
    return [
      { I: LayoutDashboard, n: 'Ringkasan', f: ke('/dasbor') },
      { I: Map, n: 'Peta 3D', f: ke('/dasbor/peta') },
      { I: Trash2, n: 'Daftar TPS', f: ke('/dasbor/tps') },
      { I: Recycle, n: 'Ekonomi sirkular', k: 'maggot kompos biogas organik residu', f: ke('/dasbor/sirkular') },
      { I: Route, n: 'Rute angkut', f: ke('/dasbor/rute') },
      { I: SlidersHorizontal, n: 'Uji skenario', k: 'andai', f: ke('/dasbor/andai') },
      { I: MessageSquareWarning, n: 'Laporan warga', f: ke('/dasbor/laporan') },
      { I: Wrench, n: 'Perawatan perangkat', k: 'baterai sinyal sensor diagnosis', f: ke('/dasbor/rawat') },
      { I: Database, n: 'Satu data', k: 'integrasi', f: ke('/dasbor/data') },
      { I: Gauge, n: 'Uji kinerja', k: 'akurasi uptime', f: ke('/dasbor/uji') },
      { I: Smartphone, n: 'Aplikasi petugas', f: ke('/petugas') },
      { I: MessageSquareWarning, n: 'Form lapor warga', f: ke('/lapor') },
      { I: Home, n: 'Halaman depan', f: ke('/') },
      { I: Truck, n: `Tugaskan truk ke ${penuh[0].nama}`, k: 'kirim angkut', s: `Isi ${pct(penuh[0].level)}`, f: () => s.tugaskan(penuh[0].id) },
      { I: Moon, n: 'Ganti mode terang/gelap', k: 'tema', f: () => useTema.getState().ganti() },
      ...penuh.map((t) => ({ I: Trash2, n: t.nama, s: `Isi ${pct(t.level)}`, k: t.id, f: ke(`/dasbor/tps/${t.id}`) })),
    ]
  }, [])
  const hasil = perintah.filter((p) => `${p.n} ${p.k || ''}`.toLowerCase().includes(q.toLowerCase())).slice(0, 40)
  useEffect(() => setI(0), [q])
  useEffect(() => { document.getElementById('plt-' + i)?.scrollIntoView({ block: 'nearest' }) }, [i])
  const jalankan = (p) => { tutup(); p?.f() }
  return (
    <div className="palet-latar" onPointerDown={(e) => e.target === e.currentTarget && tutup()}>
      <div className="palet" role="dialog" aria-modal="true" aria-label="Cari dan jalankan perintah"
        onKeyDown={(e) => {
          if (e.key === 'Escape') tutup()
          if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(hasil.length - 1, x + 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - 1)) }
          if (e.key === 'Enter') { e.preventDefault(); jalankan(hasil[i]) }
        }}>
        <label><Search size={18} /><span className="sr">Cari</span>
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari TPS atau halaman" /></label>
        {hasil.length ? (
          <ul role="listbox">
            {hasil.map((p, j) => (
              <li key={p.n + j} id={'plt-' + j} role="option" aria-selected={j === i}>
                <button onClick={() => jalankan(p)} onPointerMove={() => setI(j)} tabIndex={-1}>
                  <p.I size={17} /><span>{p.n}</span><small>{p.s}</small>
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="kosong">Tidak ada yang cocok dengan “{q}”.</p>}
      </div>
    </div>
  )
}
