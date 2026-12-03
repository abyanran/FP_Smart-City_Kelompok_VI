import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BatteryLow, Radio, WifiOff, Wrench } from 'lucide-react'
import { Ikon } from '../components/ui.jsx'
import { useSim } from '../store/sim.js'
import { diagnosa } from '../lib/diag.js'
import { jam, lalu } from '../lib/fmt.js'

const IKON = { offline: WifiOff, baterai: BatteryLow, sinyal: Radio }
const TAHAP = { dibuat: 'Menunggu dikerjakan', dikerjakan: 'Sedang dikerjakan', selesai: 'Selesai' }
const JADWAL = [
  ['Harian', 'Memeriksa perangkat tidak aktif, baterai lemah, dan data tidak wajar.', 'Operator dashboard'],
  ['Dua mingguan', 'Membersihkan sensor dan memeriksa dudukan.', 'Petugas lapangan'],
  ['Bulanan', 'Kalibrasi dengan sampling manual dan rekap kinerja.', 'Tim teknis'],
]

function Tugas({ r, t, tindakan }) {
  const mulai = useSim((s) => s.mulaiRawat)
  const selesai = useSim((s) => s.selesaiRawat)
  const [pilih, setPilih] = useState([])
  const ganti = (k) => setPilih((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]))
  const gagal = r.log.at(-1) && !r.log.at(-1).pulih
  return (
    <article className="rawat-tugas">
      <header><b>{t.nama}</b><span className="mono">{r.id}</span></header>
      <p>{r.judul} · {TAHAP[r.status]}</p>
      {r.status === 'dibuat' && <button className="btn btn-kecil btn-tipis" onClick={() => mulai(r.id)}>Mulai kerjakan</button>}
      {r.status === 'dikerjakan' && (
        <>
          <fieldset>
            <legend>Tindakan yang sudah dilakukan</legend>
            {tindakan.map((x) => (
              <label key={x.k}><input type="checkbox" checked={pilih.includes(x.k)} onChange={() => ganti(x.k)} /> {x.label}</label>
            ))}
          </fieldset>
          {gagal && <p className="rawat-gagal">Pemeriksaan ulang: masalah masih ada. Tindakan sebelumnya belum menyelesaikan penyebabnya.</p>}
          <button className="btn btn-kecil btn-tipis" disabled={!pilih.length} onClick={() => { selesai(r.id, pilih); setPilih([]) }}>Catat tindakan dan periksa ulang</button>
        </>
      )}
    </article>
  )
}

export default function Rawat() {
  const tps = useSim((s) => s.tps)
  const now = useSim((s) => Math.floor(s.now))
  const rawat = useSim((s) => s.rawat)
  const buat = useSim((s) => s.buatRawat)
  const [f, setF] = useState('semua')
  const hasil = tps.map((t) => ({ t, d: diagnosa(t, now) }))
  const bermasalah = hasil.filter((x) => x.d.length)
  const kritis = bermasalah.filter((x) => x.d.some((m) => m.tingkat === 'kritis')).length
  const terbuka = rawat.filter((r) => r.status !== 'selesai')
  const riwayat = rawat.filter((r) => r.status === 'selesai')
  const tampil = bermasalah.filter((x) => f === 'semua' || (f === 'kritis' ? x.d.some((m) => m.tingkat === 'kritis') : !x.d.some((m) => m.tingkat === 'kritis')))
  const cari = (r) => hasil.find((x) => x.t.id === r.tpsId)
  return (
    <>
      <div className="judul-hal"><h1>Perawatan perangkat</h1></div>
      <p className="pengantar">Diagnosis dibuat dari data yang dikirim sensor (data terakhir, baterai, sinyal). Perangkat yang bermasalah ditandai sebelum dikirim petugas, supaya petugas tahu apa yang harus dibawa dan diperiksa. Ambang batas adalah asumsi rancangan dan belum diuji di lapangan; kondisi perangkat di halaman ini simulasi.</p>
      <div className="ubin">
        <div><span>Perangkat sehat</span><b>{tps.length - bermasalah.length} <small>dari {tps.length}</small></b></div>
        <div><span>Perlu perhatian</span><b>{bermasalah.length - kritis}</b></div>
        <div><span>Kritis</span><b>{kritis}</b></div>
        <div><span>Tugas terbuka</span><b>{terbuka.length}</b></div>
        <div><span>Selesai</span><b>{riwayat.length}</b></div>
      </div>
      <div className="dua-sama rawat-grid">
        <section className="kartu">
          <header className="baris-judul"><div><h2>Perangkat bermasalah</h2><p className="redup">Diperiksa ulang setiap data baru masuk.</p></div>
            <div className="seg" role="group" aria-label="Saring tingkat">
              {[['semua', 'Semua'], ['kritis', 'Kritis'], ['perlu', 'Perlu perhatian']].map(([k, n]) => <button key={k} aria-pressed={f === k} onClick={() => setF(k)}>{n}</button>)}
            </div></header>
          {tampil.map(({ t, d }) => (
            <article key={t.id} className="rawat-perangkat">
              <header><Link to={`/dasbor/tps/${t.id}`}><b>{t.nama}</b></Link><span className="mono">{t.id}</span></header>
              {d.map((m) => {
                const I = IKON[m.kode]
                const ada = rawat.some((r) => r.tpsId === t.id && r.kode === m.kode && r.status !== 'selesai')
                return (
                  <div key={m.kode} className="rawat-masalah">
                    <Ikon v={m.tingkat === 'kritis' ? 'critical' : 'serious'} />
                    <div><b><I size={14} aria-hidden="true" /> {m.judul}</b><p>{m.sebab}</p></div>
                    <button className="btn btn-kecil btn-tipis" disabled={ada} onClick={() => buat(t.id, m.kode, m.judul)}>{ada ? 'Sudah ada tugas' : <><Wrench size={14} /> Buat tugas</>}</button>
                  </div>
                )
              })}
            </article>
          ))}
          {!tampil.length && <p className="kosong">Tidak ada perangkat yang cocok dengan saringan ini.</p>}
        </section>
        <section className="kartu">
          <header className="baris-judul"><div><h2>Tugas perawatan</h2><p className="redup">Pilih tindakan yang dilakukan, lalu sistem memeriksa ulang perangkat.</p></div></header>
          {terbuka.map((r) => { const x = cari(r); const m = x?.d.find((y) => y.kode === r.kode); return m ? <Tugas key={r.id} r={r} t={x.t} tindakan={m.tindakan} /> : null })}
          {!terbuka.length && <p className="kosong">Belum ada tugas terbuka. Buat tugas dari daftar perangkat bermasalah.</p>}
          {riwayat.length > 0 && (
            <>
              <h3 className="rawat-sub">Riwayat</h3>
              <ul className="rawat-riwayat">
                {riwayat.map((r) => <li key={r.id}><b>{tps.find((t) => t.id === r.tpsId).nama}</b> {r.judul}, selesai pukul {jam(r.selesai)} <small>({lalu(now, r.selesai)})</small></li>)}
              </ul>
            </>
          )}
        </section>
      </div>
      <section className="kartu">
        <header className="baris-judul"><div><h2>Jadwal rutin</h2><p className="redup">Dari rancangan di proposal (Tabel 8). Belum dijalankan oleh aplikasi ini.</p></div></header>
        <table className="tabel"><thead><tr><th>Waktu</th><th>Kegiatan</th><th>Penanggung jawab</th></tr></thead>
          <tbody>{JADWAL.map(([a, b, c]) => <tr key={a}><td><b>{a}</b></td><td>{b}</td><td>{c}</td></tr>)}</tbody></table>
      </section>
    </>
  )
}
