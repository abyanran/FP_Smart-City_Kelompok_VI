import { useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import PetaKota from '../components/PetaKota.jsx'
import { useSim } from '../store/sim.js'
import { dinamis, panjang, statis } from '../lib/route.js'
import { n0, n1, pct } from '../lib/fmt.js'

export default function Rute() {
  const [potret, setPotret] = useState(() => useSim.getState().tps)
  const [ambang, setAmbang] = useState(0.7)
  const [k, setK] = useState(6)
  const [lihat, setLihat] = useState('data')
  const [fokus, setFokus] = useState(null)
  const a = useMemo(() => statis(potret, k), [potret, k])
  const b = useMemo(() => dinamis(potret, k, ambang), [potret, k, ambang])
  const h = lihat === 'data' ? b : a
  const rute = useMemo(() => h.rutes.map((r, i) => ({ titik: r, warna: fokus === i ? '#ffc629' : lihat === 'data' ? '#338ced' : '#8a968f' })).sort((x, y) => (x.warna === '#ffc629') - (y.warna === '#ffc629')), [h, fokus, lihat])
  const beda = (x, y) => (x ? Math.round((1 - y / x) * 100) : 0)
  const baris = [
    ['Jarak tempuh', `${n0(a.jarak)} km`, `${n0(b.jarak)} km`, beda(a.jarak, b.jarak)], ['TPS dikunjungi', a.kunj, b.kunj, beda(a.kunj, b.kunj)],
    ['Waktu truk', `${n0(a.jam)} jam`, `${n0(b.jam)} jam`, beda(a.jam, b.jam)], ['Solar', `${n0(a.bbm)} liter`, `${n0(b.bbm)} liter`, beda(a.bbm, b.bbm)],
    ['Datang ke bak <40%', a.sia, b.sia, null], ['TPS ≥80% terlewat', a.terlewat, b.terlewat, null],
  ]
  return (
    <>
      <div className="judul-hal"><h1>Rute angkut</h1><button className="btn btn-kecil btn-tipis" onClick={() => setPotret(useSim.getState().tps)}><RefreshCw size={15} /> Pakai kondisi terbaru</button></div>
      <div className="saring rute-saring">
        <label className="geser2"><span>Ambang isi <b>{pct(ambang)}</b></span><input type="range" min="0.3" max="0.95" step="0.05" value={ambang} onChange={(e) => { setAmbang(+e.target.value); setLihat('data'); setFokus(null) }} /></label>
        <label className="geser2"><span>Jumlah truk <b>{k}</b></span><input type="range" min="2" max="10" value={k} onChange={(e) => { setK(+e.target.value); setFokus(null) }} /></label>
        <div className="seg" role="group" aria-label="Rute yang ditampilkan">
          <button aria-pressed={lihat === 'tetap'} onClick={() => { setLihat('tetap'); setFokus(null) }}>Jadwal tetap</button>
          <button aria-pressed={lihat === 'data'} onClick={() => { setLihat('data'); setFokus(null) }}>Berbasis data</button>
        </div>
      </div>
      <div className="rute-grid">
        <section className="kartu tanpa-isi rute-peta"><PetaKota mode="2d" rute={rute} truk={false} /></section>
        <div className="rute-kanan">
          <section className="kartu">
            <p className="hero-angka">{beda(a.jarak, b.jarak)}<small>% jarak lebih pendek</small></p>
            <table className="tabel ramping">
              <thead><tr><th>Ukuran</th><th>Tetap</th><th>Data</th><th>Hemat</th></tr></thead>
              <tbody>{baris.map(([n, x, y, s]) => <tr key={n}><td>{n}</td><td>{x}</td><td><b>{y}</b></td><td>{s == null ? '' : `${s}%`}</td></tr>)}</tbody>
            </table>
          </section>
          <section className="kartu">
            <h2>{lihat === 'data' ? 'Rute berbasis data' : 'Rute jadwal tetap'}</h2>
            <ul className="daftar-rute" onPointerLeave={() => setFokus(null)}>
              {h.rutes.map((r, i) => (
                <li key={i}><button onPointerEnter={() => setFokus(i)} onFocus={() => setFokus(i)} className={fokus === i ? 'aktif' : ''}>
                  <b>Truk {i + 1}</b><span>{r.map((t) => t.kec).join(' → ')}</span><small>{n1(panjang(r))} km</small>
                </button></li>
              ))}
              {!h.rutes.length && <li className="kosong">Tidak ada TPS di atas ambang ini. Turunkan ambangnya.</li>}
            </ul>
          </section>
          <p className="redup kecil">Asumsi: jarak garis lurus × 1,35, kecepatan 22 km/jam, 21 menit per TPS, 2,8 km per liter. Kapasitas truk dan kemacetan belum dihitung.</p>
        </div>
      </div>
    </>
  )
}
