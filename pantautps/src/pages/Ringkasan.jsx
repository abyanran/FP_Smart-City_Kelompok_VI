import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Download, Printer, Truck } from 'lucide-react'
import { Angka, Ikon, Status } from '../components/ui.jsx'
import { BarBagi, Garis, Legenda, Tumpuk } from '../components/Charts.jsx'
import { HEX, PESAN, proyeksi, statusOf, useSim } from '../store/sim.js'
import { HARIAN } from '../data/tps.js'
import { jam, lalu, n0, pct, tglPendek } from '../lib/fmt.js'
import { unduhCSV } from '../lib/csv.js'

function Neraca() {
  const kota = useSim((s) => s.kota)
  const now = useSim((s) => s.now)
  const sc = useSim((s) => s.sc)
  const p = proyeksi({ sc, kota, now })
  const awal = Math.floor(now / 1440) * 1440
  const j = kota.jejak
  const akhir = { t: now, timbulan: kota.timbulan, tpa: kota.tpa, mandiri: kota.mandiri }
  const data = [...j.filter((x) => x.t < now - 1), akhir]
  const kapasitas = p.kuota + p.mandiri
  const ymax = Math.max(1600, p.timbulan * 1.08)
  return (
    <section className="kartu neraca">
      <header>
        <div>
          <h2>{p.defisit > 0 ? 'Sampah tanpa tempat hari ini' : 'Kapasitas tersisa hari ini'}</h2>
          <p className="hero-angka"><Angka v={p.defisit > 0 ? p.defisit : p.sisa} f={n0} /> <small>ton</small></p>
          <p className="redup">Perkiraan sampai pukul 24.00: timbulan {n0(p.timbulan)} ton, {sc.kuota ? `kuota TPA ${n0(p.kuota)} ton` : `TPA tutup setelah ${n0(p.kuota)} ton masuk`}, olah mandiri {n0(p.mandiri)} ton.</p>
        </div>
        <Legenda items={[{ nama: 'Timbulan', warna: 'var(--s2)', garis: true }, { nama: 'Masuk TPA dan olah mandiri', warna: 'var(--s1)', garis: true }]} />
      </header>
      <Garis
        x0={awal} x1={awal + 1440} ymax={ymax} tinggi={300} unit=" ton" fx={(t, p2) => (p2 ? `Pukul ${jam(t)}` : t === awal + 1440 ? '24' : jam(t).slice(0, 2))}
        xticks={[0, 4, 8, 12, 16, 20].map((h) => awal + h * 60).concat(awal + 1440)}
        acuan={[{ nama: `${sc.kuota ? 'Kuota TPA' : 'Sudah masuk TPA'} + olah mandiri ${n0(kapasitas)} ton`, y: kapasitas }]}
        seri={[
          { nama: 'timbulan', warna: 'var(--s2)', data: data.map((d) => ({ x: d.t, y: d.timbulan })), proyeksi: { x: awal + 1440, y: p.timbulan } },
          { nama: 'tertangani', warna: 'var(--s1)', area: true, data: data.map((d) => ({ x: d.t, y: d.tpa + d.mandiri })), proyeksi: { x: awal + 1440, y: p.tertangani } },
        ]}
      />
      <BarBagi label="Pembagian timbulan harian" bagian={[
        { nama: 'Kuota TPA', v: Math.min(p.kuota, p.timbulan), warna: 'var(--s1)' },
        { nama: 'Olah mandiri', v: Math.min(p.mandiri, Math.max(0, p.timbulan - p.kuota)), warna: 'var(--s3)', teks: '#10201b' },
        { nama: 'Tanpa tempat', v: p.defisit, warna: 'var(--s2)', teks: '#10201b' },
      ]} />
      <Legenda items={[{ nama: 'Kuota TPA', warna: 'var(--s1)' }, { nama: 'Olah mandiri', warna: 'var(--s3)' }, { nama: 'Tanpa tempat', warna: 'var(--s2)' }]} />
    </section>
  )
}

function Skyline() {
  const tps = useSim((s) => s.tps)
  const nav = useNavigate()
  const [h, setH] = useState(null)
  const urut = [...tps].sort((a, b) => b.level - a.level)
  const aktif = h && tps.find((t) => t.id === h)
  return (
    <section className="kartu">
      <header className="baris-judul">
        <div><h2>30 TPS, dari yang paling penuh</h2><p className="redup">{aktif ? <><b>{aktif.nama}</b> {pct(aktif.level)} atau {n0(aktif.level * aktif.cap)} dari {n0(aktif.cap)} ton</> : 'Garis menandai bak penuh. Pilih kolom untuk membuka rinciannya.'}</p></div>
        <Legenda items={[['longgar', 'Longgar <60%'], ['terisi', 'Terisi 60–79%'], ['hampir', 'Hampir penuh 80–99%'], ['penuh', 'Penuh ≥100%']].map(([k, n]) => ({ nama: n, warna: HEX[k] }))} />
      </header>
      <div className="skyline" onPointerLeave={() => setH(null)}>
        <i className="batas" />
        {urut.map((t) => (
          <button key={t.id} onPointerEnter={() => setH(t.id)} onFocus={() => setH(t.id)} onClick={() => nav(`/dasbor/tps/${t.id}`)} aria-label={`${t.nama}, isi ${pct(t.level)}`} className={h === t.id ? 'aktif' : ''}>
            <span className="kolom"><i style={{ height: `${(Math.min(1.3, t.level) / 1.3) * 100}%`, background: HEX[statusOf(t.level)] }} /></span>
            <span className="nama">{t.kec}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

function Antrean() {
  const tps = useSim((s) => s.tps)
  const trucks = useSim((s) => s.trucks)
  const tugas = useSim((s) => s.tugas)
  const tugaskan = useSim((s) => s.tugaskan)
  const top = [...tps].sort((a, b) => b.level - a.level).slice(0, 6)
  return (
    <section className="kartu">
      <header className="baris-judul"><h2>Perlu diangkut</h2><Link className="tautan" to="/dasbor/rute">Susun rute <ArrowRight size={15} /></Link></header>
      <ul className="antre">
        {top.map((t) => {
          const k = trucks.find((x) => x.tpsId === t.id)
          const a = tugas.includes(t.id)
          return (
            <li key={t.id}>
              <Link to={`/dasbor/tps/${t.id}`}><b>{t.nama}</b><Status level={t.level} /></Link>
              <span className="persen">{pct(t.level)}</span>
              {k ? <span className="redup kecil"><Truck size={15} /> tiba {jam(k.t1)}</span> : <button className="btn btn-kecil btn-tipis" disabled={a} onClick={() => tugaskan(t.id)}>{a ? 'Menunggu truk' : 'Tugaskan truk'}</button>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Umpan() {
  const alerts = useSim((s) => s.alerts)
  const now = useSim((s) => Math.floor(s.now))
  return (
    <section className="kartu umpan">
      <header className="baris-judul"><h2>Peringatan terbaru</h2></header>
      <ul>
        {alerts.slice(0, 8).map((a) => {
          const [j, s, v] = PESAN[a.kind](a)
          return <li key={a.id}><Ikon v={v} /><div><b>{j}</b><span>{s}</span></div><small>{lalu(now, a.t)}</small></li>
        })}
      </ul>
    </section>
  )
}

export default function Ringkasan() {
  const tps = useSim((s) => s.tps)
  const truk = useSim((s) => s.trucks.length)
  const kota = useSim((s) => s.kota)
  const sc = useSim((s) => s.sc)
  const lap = useSim((s) => s.laporan)
  const now = useSim((s) => s.now)
  const penuh = tps.filter((t) => t.level >= 0.8).length
  const isi = tps.reduce((a, t) => a + t.level * t.cap, 0)
  const cap = tps.reduce((a, t) => a + t.cap, 0)
  const ekspor = () => unduhCSV('pantautps-ringkasan.csv', ['kode_tps', 'nama', 'kecamatan', 'isi_persen', 'isi_ton', 'kapasitas_ton', 'status', 'baterai_persen'], tps.map((t) => [t.id, t.nama, t.kec, Math.round(t.level * 100), t.level * t.cap, t.cap, statusOf(t.level), Math.round(t.baterai)].map((x) => (typeof x === 'number' ? +x.toFixed(1) : x))))
  return (
    <>
      <div className="judul-hal">
        <h1>Ringkasan</h1>
        <div className="tak-cetak">
          <button className="btn btn-kecil btn-tipis" onClick={ekspor}><Download size={15} /> Unduh CSV</button>
          <button className="btn btn-kecil btn-tipis" onClick={() => window.print()}><Printer size={15} /> Cetak</button>
        </div>
      </div>
      <div className="ubin">
        <div><span>TPS hampir penuh atau penuh</span><b>{penuh}<small> dari 30</small></b></div>
        <div><span>{sc.kuota ? 'Kuota TPA terpakai' : 'Masuk TPA sebelum tutup'}</span><b><Angka v={kota.tpa} f={n0} /><small> {sc.kuota ? `dari ${n0(sc.kuota)} ton` : 'ton'}</small></b><div className="meter"><i style={{ width: pct(sc.kuota ? Math.min(1, kota.tpa / sc.kuota) : 1) }} /></div></div>
        <div><span>Isi seluruh TPS</span><b>{pct(isi / cap)}<small> dari {n0(cap)} ton</small></b><div className="meter"><i style={{ width: pct(Math.min(1, isi / cap)) }} /></div></div>
        <div><span>Truk sedang jalan</span><b>{truk}<small> dari 22</small></b></div>
        <div><span>Laporan warga terbuka</span><b>{lap.filter((l) => l.status !== 'selesai').length}<small> laporan</small></b></div>
      </div>
      <div className="dua-kolom"><Neraca /><Umpan /></div>
      <Skyline />
      <div className="dua-kolom">
        <section className="kartu">
          <header className="baris-judul"><div><h2>30 hari terakhir</h2><p className="redup">Ton per hari menurut tujuan sampah.</p></div>
            <Legenda items={[{ nama: 'Masuk TPA', warna: 'var(--s1)' }, { nama: 'Olah mandiri', warna: 'var(--s3)' }, { nama: 'Tanpa tempat', warna: 'var(--s2)' }]} /></header>
          <Tumpuk data={HARIAN.map((d) => ({ ...d, sisa: Math.max(0, d.timbulan - d.tpa - d.mandiri) }))} acuan={{ y: 981, nama: 'Kuota TPA 981' }}
            kunci={[{ k: 'tpa', nama: 'masuk TPA', warna: 'var(--s1)' }, { k: 'mandiri', nama: 'olah mandiri', warna: 'var(--s3)' }, { k: 'sisa', nama: 'tanpa tempat', warna: 'var(--s2)' }]}
            fx={(d) => tglPendek(Math.floor(now / 1440) * 1440 + d.hari * 1440)} />
        </section>
        <Antrean />
      </div>
    </>
  )
}
