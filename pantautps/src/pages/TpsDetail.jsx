import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, BatteryMedium, Clock, Radio, Ruler, Truck } from 'lucide-react'
import Bak from '../components/Bak.jsx'
import PetaKota from '../components/PetaKota.jsx'
import { Angka, Ikon, Status } from '../components/ui.jsx'
import { Garis } from '../components/Charts.jsx'
import { PESAN, diurnal, jarakCm, useSim } from '../store/sim.js'
import { KOTA } from '../data/tps.js'
import { jam, lalu, n0, n1, pct, tglPendek } from '../lib/fmt.js'

// Perkiraan kapan penuh bila tidak diangkut, mengikuti pola buangan harian
const kapanPenuh = (t, sc, now) => {
  let lv = t.level, m = now
  const bersih = 1 - Math.min(1, sc.mandiri / (KOTA.timbulan * sc.timbulan))
  while (lv < 1 && m < now + 2880) {
    lv += ((t.rate * sc.timbulan * diurnal(m) * 10) / 1440 / t.cap) * bersih
    m += 10
  }
  return lv >= 1 ? m : null
}

export default function TpsDetail() {
  const { id } = useParams()
  const t = useSim((s) => s.tps.find((x) => x.id === id))
  const sc = useSim((s) => s.sc)
  const now = useSim((s) => s.now)
  const truk = useSim((s) => s.trucks.find((x) => x.tpsId === id))
  const tugas = useSim((s) => s.tugas.includes(id))
  const tugaskan = useSim((s) => s.tugaskan)
  const semua = useSim((s) => s.alerts)
  if (!t) return <Navigate to="/dasbor/tps" replace />
  const alerts = semua.filter((a) => a.tpsId === id).slice(0, 5)
  const hist = [...t.hist.filter((h) => h.t > now - 2160 && h.t < now - 1), { t: now, level: t.level }]
  const penuh = kapanPenuh(t, sc, now)
  const x0 = hist[0].t
  const langkah = 360
  const xt = []
  for (let x = Math.ceil(x0 / langkah) * langkah; x <= now; x += langkah) xt.push(x)
  return (
    <>
      <Link to="/dasbor/tps" className="tautan"><ArrowLeft size={15} /> Daftar TPS</Link>
      <div className="judul-hal">
        <h1>{t.nama}</h1>
        {truk ? <span className="redup kecil"><Truck size={16} /> {truk.id} tiba pukul {jam(truk.t1)}</span> : <button className="btn btn-kuning" disabled={tugas} onClick={() => tugaskan(id)}><Truck size={17} /> {tugas ? 'Menunggu truk' : 'Tugaskan truk'}</button>}
      </div>
      <div className="detail">
        <section className="detail-bak">
          <Bak level={t.level} tinggi="auto" />
          <div className="detail-angka">
            <p className="hero-angka"><Angka v={t.level * 100} f={(x) => Math.round(x)} /><small>%</small></p>
            <Status level={t.level} />
            <p>{n1(t.level * t.cap)} dari {n1(t.cap)} ton</p>
          </div>
        </section>
        <div className="detail-kanan">
          <section className="kartu">
            <header className="baris-judul">
              <div><h2>{t.level >= 1 ? 'Bak sudah penuh' : penuh ? `Penuh sekitar pukul ${jam(penuh)}${Math.floor(penuh / 1440) > Math.floor(now / 1440) ? `, ${tglPendek(penuh)}` : ''}` : 'Belum akan penuh dalam dua hari'}</h2><p className="redup">Perkiraan bila tidak ada pengangkutan. Grafik: isi 36 jam terakhir.</p></div>
            </header>
            <Garis x0={x0} x1={now + 1} ymax={130} tinggi={240} unit="%" fy={(v) => n0(v)} fx={(x, p) => (p ? `${tglPendek(x)}, ${jam(x)}` : jam(x))} xticks={xt}
              acuan={[{ nama: 'Bak penuh 100%', y: 100 }]} seri={[{ nama: 'isi bak', warna: 'var(--s1)', area: true, data: hist.map((h) => ({ x: h.t, y: h.level * 100 })) }]} />
          </section>
          {now - t.terakhir > 60 && <p className="data-lama-info">Perangkat tidak mengirim data sejak {lalu(now, t.terakhir)}. Isi yang tampil adalah bacaan terakhir, bukan kondisi bak sekarang. Lihat <Link to="/dasbor/rawat">Perawatan</Link>.</p>}
          <dl className="sensor">
            <div><Ruler size={18} /><dt>Jarak ultrasonik</dt><dd>{jarakCm(t.level)} cm</dd></div>
            <div><Radio size={18} /><dt>Sinyal NB-IoT</dt><dd>{n0(t.rssi)} dBm</dd></div>
            <div><BatteryMedium size={18} /><dt>Baterai</dt><dd>{Math.round(t.baterai)}%</dd></div>
            <div><Clock size={18} /><dt>Data terakhir</dt><dd>{lalu(now, t.terakhir)}</dd></div>
          </dl>
          <div className="detail-bawah">
            <section className="kartu umpan">
              <header className="baris-judul"><h2>Riwayat peringatan</h2></header>
              {alerts.length ? <ul>{alerts.map((a) => { const [j, s, v] = PESAN[a.kind](a); return <li key={a.id}><Ikon v={v} /><div><b>{j}</b><span>{s}</span></div><small>{lalu(now, a.t)}</small></li> })}</ul> : <p className="kosong">Belum ada peringatan untuk TPS ini.</p>}
            </section>
            <section className="kartu tanpa-isi"><PetaKota mode="2d" fokus={t} pilih={id} truk /></section>
          </div>
        </div>
      </div>
    </>
  )
}
