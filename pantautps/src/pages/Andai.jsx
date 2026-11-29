import { useState } from 'react'
import { Angka } from '../components/ui.jsx'
import { BarBagi, Garis, Legenda } from '../components/Charts.jsx'
import { SKENARIO, useSim } from '../store/sim.js'
import { KOTA } from '../data/tps.js'
import { n0 } from '../lib/fmt.js'

export default function Andai() {
  const aktif = useSim((s) => s.skenario)
  const dari = (k) => ({ timbulan: Math.round(KOTA.timbulan * SKENARIO[k].timbulan), kuota: SKENARIO[k].kuota, mandiri: SKENARIO[k].mandiri, hari: k === 'tutup' ? 7 : 14 })
  const [v, setV] = useState(() => dari(aktif))
  const [dasar, setDasar] = useState(aktif)
  const [terakhir, setTerakhir] = useState(aktif)
  if (terakhir !== aktif) {
    setTerakhir(aktif)
    setDasar(aktif)
    setV(dari(aktif))
  }
  const d = v.timbulan - v.kuota - v.mandiri
  const defisit = Math.max(0, d)
  const data = Array.from({ length: v.hari + 1 }, (_, i) => ({ x: i, y: defisit * i }))
  const kapTps = 1300
  const hariPenuh = defisit > 0 ? (kapTps * 0.35) / defisit : null
  const total = defisit * v.hari
  const geser = [['timbulan', 'Timbulan harian', 1000, 2000, 'ton'], ['kuota', 'Kuota TPA', 0, 1300, 'ton'], ['mandiri', 'Olah mandiri', 0, 900, 'ton'], ['hari', 'Lama kejadian', 1, 30, 'hari']]
  return (
    <>
      <div className="judul-hal"><h1>Uji skenario</h1></div>
      <div className="sken">
        {Object.entries(SKENARIO).map(([k, s]) => (
          <button key={k} aria-pressed={dasar === k} onClick={() => { setDasar(k); setV(dari(k)) }}><b>{s.nama}</b><span>{s.ket}</span></button>
        ))}
      </div>
      <div className="andai">
        <section className="kartu">
          <h2>Ubah angkanya</h2>
          {geser.map(([k, n, a, b, u]) => (
            <label className="geser2" key={k}><span>{n} <b>{n0(v[k])} {u}</b></span><input type="range" min={a} max={b} step={u === 'hari' ? 1 : 5} value={v[k]} onChange={(e) => setV({ ...v, [k]: +e.target.value })} /></label>
          ))}
        </section>
        <section className="kartu">
          <h2>{defisit > 0 ? `Menumpuk setelah ${v.hari} hari` : 'Tidak ada tumpukan baru'}</h2>
          <p className="hero-angka"><Angka v={total} f={n0} /> <small>ton</small></p>
          <p className="redup">{defisit > 0 ? `${n0(defisit)} ton per hari tanpa tempat. ${hariPenuh < 1 ? 'Ruang kosong 30 TPS contoh habis dalam kurang dari sehari.' : `Ruang kosong 30 TPS contoh habis dalam sekitar ${n0(hariPenuh)} hari.`}` : `Kapasitas masih tersisa ${n0(-d)} ton per hari.`}</p>
          <Garis x0={0} x1={v.hari} ymax={Math.max(500, total * 1.1)} tinggi={260} unit=" ton" fx={(x, p) => (p ? `Hari ke-${x}` : x)} xticks={Array.from({ length: v.hari + 1 }, (_, i) => i).filter((i) => i % Math.ceil(v.hari / 8) === 0)}
            acuan={total * 1.1 > kapTps * 0.35 ? [{ nama: `Ruang kosong TPS ±${n0(kapTps * 0.35)} ton`, y: kapTps * 0.35, kanan: true }] : []} seri={[{ nama: 'menumpuk', warna: 'var(--s2)', area: true, data }]} />
          <BarBagi label="Tujuan sampah per hari" bagian={[
            { nama: 'Kuota TPA', v: Math.min(v.kuota, v.timbulan), warna: 'var(--s1)' },
            { nama: 'Olah mandiri', v: Math.max(0, Math.min(v.mandiri, v.timbulan - v.kuota)), warna: 'var(--s3)', teks: '#10201b' },
            { nama: 'Tanpa tempat', v: defisit, warna: 'var(--s2)', teks: '#10201b' },
          ]} />
          <Legenda items={[{ nama: 'Kuota TPA', warna: 'var(--s1)' }, { nama: 'Olah mandiri', warna: 'var(--s3)' }, { nama: 'Tanpa tempat', warna: 'var(--s2)' }]} />
        </section>
      </div>
    </>
  )
}
