import { useState } from 'react'
import { Ikon } from '../components/ui.jsx'
import { Histogram, Sebar, Legenda } from '../components/Charts.jsx'
import { TPS0, UJI } from '../data/tps.js'
import { n1 } from '../lib/fmt.js'

const koma = (x, d) => x.toFixed(d).replace('.', ',')
// Satu rona biru, makin gelap makin sering aktif; di bawah target diberi warna status.
const warna = (u) => (u < 0.95 ? '#dc3c3d' : u < 0.99 ? '#f18a59' : u < 0.9975 ? '#84b9f3' : '#257de0')

export default function Uji() {
  const [h, setH] = useState(null)
  const bawah = UJI.uptime.map((r) => r.reduce((s, x) => s + x, 0) / 30).filter((x) => x < 0.99).length
  const target = [ // ok tidak ditampilkan: angka simulasi tidak boleh terbaca sebagai target tercapai
   
    ['Selisih rata-rata', `${koma(UJI.meanErr, 1)}%`, 'Target maksimal 10%', UJI.meanErr <= 10], ['Notifikasi terlama', `${koma(UJI.maxLat, 1)} menit`, 'Target maksimal 15 menit', UJI.maxLat <= 15],
    ['Uptime 30 hari', `${koma(UJI.up * 100, 2)}%`, 'Target minimal 99%', UJI.up >= 0.99],
  ]
  return (
    <>
      <div className="judul-hal"><h1>Uji kinerja</h1></div>
      <p className="pengantar">Contoh tampilan hasil uji. Semua angka di halaman ini simulasi dan akan diganti data pengujian lapangan.</p>
      <div className="ubin tiga">
        {target.map(([n, v, t, ok]) => <div key={n}><span>{n}</span><b>{v}</b><small className="redup">{t} · nilai simulasi</small></div>)}
      </div>
      <div className="dua-sama">
        <section className="kartu">
          <header className="baris-judul"><div><h2>Sensor dibanding sampling manual</h2><p className="redup">{UJI.dalam} dari {UJI.akurasi.length} pengukuran berada dalam batas ±10 poin.</p></div>
            <Legenda items={[{ nama: 'Dalam batas', warna: 'var(--s1)' }, { nama: 'Di luar batas (segitiga)', warna: 'var(--critical)' }]} /></header>
          <Sebar data={UJI.akurasi} />
        </section>
        <section className="kartu">
          <header className="baris-judul"><div><h2>Lama notifikasi sampai ke petugas</h2><p className="redup">95% dari 240 notifikasi sampai dalam {n1(UJI.p95)} menit.</p></div></header>
          <Histogram data={UJI.latensi} langkah={1} max={17} batas={15} unit="menit" tinggi={300} />
        </section>
      </div>
      <section className="kartu">
        <header className="baris-judul">
          <div><h2>Uptime 30 perangkat selama 30 hari</h2><p className="redup">{h ? <><b>{TPS0[h[0]].nama}</b>, hari ke-{h[1] + 1}: {koma(UJI.uptime[h[0]][h[1]] * 100, 1)}%</> : `${bawah} perangkat rata-ratanya di bawah 99% dan perlu diperiksa.`}</p></div>
          <Legenda items={[{ nama: '≥99,75%', warna: '#257de0' }, { nama: '99–99,75%', warna: '#84b9f3' }, { nama: '95–99%', warna: '#f18a59' }, { nama: '<95%', warna: '#dc3c3d' }]} />
        </header>
        <div className="panas" onPointerLeave={() => setH(null)}>
          {UJI.uptime.map((r, i) => (
            <div key={i}><span>{TPS0[i].kec}</span>{r.map((u, j) => <i key={j} style={{ background: warna(u) }} onPointerEnter={() => setH([i, j])} title={`${TPS0[i].nama}, hari ke-${j + 1}: ${koma(u * 100, 1)}%`} />)}</div>
          ))}
        </div>
      </section>
    </>
  )
}
