import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Check, Truck } from 'lucide-react'
import { Ikon, Logo, Status } from '../components/ui.jsx'
import { HEX, PESAN, statusOf, useSim } from '../store/sim.js'
import { jam, lalu, n0, n1, pct, tanggal } from '../lib/fmt.js'

export default function Petugas() {
  const [tab, setTab] = useState('tugas')
  const [baru, setBaru] = useState([])
  const tps = useSim((s) => s.tps)
  const trucks = useSim((s) => s.trucks)
  const now = useSim((s) => s.now)
  const kota = useSim((s) => s.kota)
  const sc = useSim((s) => s.sc)
  const alerts = useSim((s) => s.alerts)
  const selesaikan = useSim((s) => s.selesaikan)
  const tugas = [...tps].filter((t) => t.level >= 0.7).sort((a, b) => b.level - a.level).slice(0, 8)
  const sisa = Math.max(0, sc.kuota - kota.tpa)
  const angkut = (t) => { selesaikan(t.id); setBaru([t.id, ...baru]) }
  return (
    <div className="ptg">
      <aside>
        <Link to="/dasbor" className="tautan"><ArrowLeft size={15} /> Kembali ke dasbor</Link>
        <h1>Yang dilihat petugas di lapangan</h1>
        <p>Daftar tugas terurut dari TPS paling penuh. Saat petugas menekan “Sudah diangkut”, isi TPS dan sisa kuota di dasbor ikut berubah.</p>
        <Logo />
      </aside>
      <div className="hp">
        <header><span>{jam(now)}</span><span>{tanggal(now)}</span></header>
        <div className="hp-isi">
          {tab === 'tugas' ? (
            <>
              <h2>{tugas.length ? `${tugas.length} TPS menunggu` : 'Semua aman'}</h2>
              <p className="hp-kuota"><span>Sisa kuota TPA</span><b>{n0(sisa)} ton</b></p>
              {sisa < 1 && <p className="hp-habis">Kuota hari ini habis. Jangan berangkat ke Sarimukti sampai pukul 00.00.</p>}
              <ul>
                {tugas.map((t) => {
                  const k = trucks.find((x) => x.tpsId === t.id)
                  return (
                    <li key={t.id}>
                      <div className="hp-bak" aria-hidden="true"><i style={{ height: `${Math.min(100, t.level * 100)}%`, background: HEX[statusOf(t.level)] }} /></div>
                      <div><b>{t.nama}</b><Status level={t.level} /><small>{pct(t.level)}, {n1(t.level * t.cap)} ton{k ? `. Truk tiba ${jam(k.t1)}` : ''}</small></div>
                      <button disabled={sisa < 1} onClick={() => angkut(t)}><Truck size={16} /> Sudah diangkut</button>
                    </li>
                  )
                })}
              </ul>
              {!tugas.length && <p className="hp-kosong">Tidak ada TPS di atas 70%.</p>}
              {baru.length > 0 && <p className="hp-baru"><Check size={15} /> {baru.length} TPS kamu selesaikan</p>}
            </>
          ) : (
            <>
              <h2>Notifikasi</h2>
              <ul className="hp-notif">{alerts.filter((a) => a.kind !== 'angkut').slice(0, 12).map((a) => { const [j, s, v] = PESAN[a.kind](a); return <li key={a.id}><Ikon v={v} /><div><b>{j}</b><span>{s}</span><small>{lalu(now, a.t)}</small></div></li> })}</ul>
            </>
          )}
        </div>
        <nav>{[['tugas', 'Tugas'], ['notif', 'Notifikasi']].map(([k, n]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{n}</button>)}</nav>
      </div>
    </div>
  )
}
