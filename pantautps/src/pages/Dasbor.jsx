import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Bell, Database, Gauge, LayoutDashboard, Map, Menu, MessageSquareWarning, Moon, Recycle, Route, Search, Smartphone, SlidersHorizontal, Sun, Trash2, Wrench, X } from 'lucide-react'
import { Logo, Ikon } from '../components/ui.jsx'
import { PESAN, useSim, useTema, useUI } from '../store/sim.js'
import { jam, lalu, tanggal } from '../lib/fmt.js'

const MENU = [
  ['/dasbor', LayoutDashboard, 'Ringkasan'], ['/dasbor/peta', Map, 'Peta 3D'], ['/dasbor/tps', Trash2, 'Daftar TPS'], ['/dasbor/sirkular', Recycle, 'Ekonomi sirkular'], ['/dasbor/rute', Route, 'Rute angkut'],
  ['/dasbor/andai', SlidersHorizontal, 'Uji skenario'], ['/dasbor/laporan', MessageSquareWarning, 'Laporan warga'], ['/dasbor/rawat', Wrench, 'Perawatan'], ['/dasbor/data', Database, 'IoT & Satu data'], ['/dasbor/uji', Gauge, 'Uji kinerja'],
]

function Jam() {
  const now = useSim((s) => s.now)
  return <div className="jam" onClick={(e) => e.detail === 3 && useUI.getState().set({ panel: true })}><b>{jam(now)}</b><span>{tanggal(now)}</span></div>
}

function Lonceng() {
  const [buka, setBuka] = useState(false)
  const alerts = useSim((s) => s.alerts)
  const now = useSim((s) => Math.floor(s.now))
  const baca = useSim((s) => s.bacaSemua)
  const baru = alerts.filter((a) => !a.baca).length
  return (
    <div className="lonceng" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setBuka(false)}>
      <button className="kotak" onClick={() => { setBuka(!buka); if (buka) baca() }} aria-expanded={buka} aria-label={`Notifikasi, ${baru} baru`}>
        <Bell size={18} />{baru > 0 && <i>{Math.min(99, baru)}</i>}
      </button>
      {buka && (
        <div className="lonceng-isi" tabIndex={-1}>
          <header><h3>Notifikasi</h3><button onClick={baca}>Tandai dibaca</button></header>
          <ul>
            {alerts.slice(0, 14).map((a) => {
              const [j, s, v] = PESAN[a.kind](a)
              return (
                <li key={a.id} className={a.baca ? '' : 'baru'}>
                  <Ikon v={v} />
                  <Link to={a.tpsId ? `/dasbor/tps/${a.tpsId}` : '/dasbor'} onClick={() => setBuka(false)}><b>{j}</b><span>{s}</span><small>{lalu(now, a.t)}, terkirim dalam {String(a.latensi).replace('.', ',')} menit</small></Link>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}

export default function Dasbor() {
  const [buka, setBuka] = useState(false)
  const tema = useTema()
  const sken = useSim((s) => s.skenario)
  const stacked = useSim((s) => Math.round(s.stacked))
  const loc = useLocation()
  return (
    <div className="kerangka">
      <aside className={`samping ${buka ? 'buka' : ''}`}>
        <div className="samping-atas">
          <Link to="/" aria-label="Halaman depan"><Logo size={28} /></Link>
          <button className="tutup" onClick={() => setBuka(false)} aria-label="Tutup menu"><X /></button>
        </div>
        <nav aria-label="Dasbor">
          {MENU.map(([p, I, n]) => (
            <NavLink key={p} to={p} end={p === '/dasbor'} onClick={() => setBuka(false)}><I size={18} /> {n}</NavLink>
          ))}
        </nav>
        <div className="samping-bawah">
          <Link to="/petugas"><Smartphone size={18} /> Aplikasi petugas</Link>
          <p>Data simulasi untuk demo konsep. 30 TPS contoh, satu per kecamatan.</p>
        </div>
      </aside>
      <div className="utama">
        <header className="kontrol">
          <button className="kotak menu" onClick={() => setBuka(true)} aria-label="Buka menu"><Menu size={18} /></button>
          <Jam />
          <button className="cari" onClick={() => useUI.getState().set({ palet: true })}><Search size={16} /> <span>Cari</span> <kbd>Ctrl K</kbd></button>
          <Lonceng />
          <button className="kotak" onClick={tema.ganti} aria-label="Ganti mode terang atau gelap">{tema.tema === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
        </header>
        {sken === 'tutup' && (
          <div className="darurat" role="status"><b>TPA Sarimukti tutup (simulasi).</b> {stacked > 0 ? `${stacked.toLocaleString('id-ID')} ton sudah meluber dari TPS.` : 'Truk tidak dapat membuang. TPS akan terisi sampai meluber.'}</div>
        )}
        <main className={`isi ${loc.pathname === '/dasbor/peta' ? 'penuh' : ''}`}><Outlet /></main>
      </div>
    </div>
  )
}
