import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Camera, Check, Search } from 'lucide-react'
import { Logo } from '../components/ui.jsx'
import { Map as GLMap, Marker, setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useSim } from '../store/sim.js'
import { TPS0 } from '../data/tps.js'
import { km } from '../lib/route.js'
import { lalu } from '../lib/fmt.js'

setWorkerUrl(workerUrl)
const JENIS = [['TPS penuh', 'Sampah sudah penuh atau keluar dari bak'], ['Tumpukan liar', 'Sampah dibuang bukan di TPS'], ['Bau menyengat', 'Bau atau air lindi mengganggu'], ['Sampah dibakar', 'Ada pembakaran sampah terbuka']]
const kecDekat = (p) => TPS0.reduce((a, b) => (km(p, b) < km(p, a) ? b : a)).kec

// Perkecil foto di peramban supaya muat di penyimpanan lokal
const kecilkan = (file) => new Promise((ok, err) => {
  const img = new Image()
  img.onload = () => {
    const s = Math.min(1, 640 / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = img.width * s
    c.height = img.height * s
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    URL.revokeObjectURL(img.src)
    ok(c.toDataURL('image/jpeg', 0.7))
  }
  img.onerror = err
  img.src = URL.createObjectURL(file)
})

function PilihLokasi({ v, set }) {
  const el = useRef(null)
  useEffect(() => {
    const m = new GLMap({ container: el.current, style: 'https://tiles.openfreemap.org/styles/positron', center: [v.lng, v.lat], zoom: 13, attributionControl: { compact: true }, maxBounds: [[107.4, -7.05], [107.85, -6.75]] })
    const mk = new Marker({ color: '#10201b', draggable: true }).setLngLat([v.lng, v.lat]).addTo(m)
    const kirim = (l) => set({ lat: +l.lat.toFixed(5), lng: +l.lng.toFixed(5) })
    mk.on('dragend', () => kirim(mk.getLngLat()))
    m.on('click', (e) => { mk.setLngLat(e.lngLat); kirim(e.lngLat) })
    return () => m.remove()
  }, [])
  return <div className="lapor-peta" ref={el} />
}

function Lacak() {
  const lap = useSim((s) => s.laporan)
  const now = useSim((s) => Math.floor(s.now))
  const [q, setQ] = useState('')
  const hasil = q ? lap.filter((l) => l.id.toLowerCase() === q.trim().toLowerCase()) : lap.filter((l) => l.milikSaya)
  const tahap = ['diterima', 'dijadwalkan', 'selesai']
  return (
    <section className="lacak">
      <h2>Lacak laporan</h2>
      <label className="isian-ikon"><Search size={17} /><span className="sr">Nomor laporan</span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nomor laporan, misalnya LP-1041" /></label>
      {hasil.map((l) => {
        const i = tahap.indexOf(l.status)
        return (
          <article key={l.id}>
            <header><b>{l.jenis}, {l.kec}</b><span className="mono">{l.id}</span></header>
            <ol>{tahap.map((t, j) => <li key={t} className={j <= i ? 'lewat' : ''}><i>{j <= i && <Check size={12} />}</i>{t[0].toUpperCase() + t.slice(1)}</li>)}</ol>
            <small>Dikirim {lalu(now, l.t)}</small>
          </article>
        )
      })}
      {!hasil.length && <p className="redup">{q ? 'Nomor itu tidak ditemukan. Periksa kembali nomor laporanmu.' : 'Laporan yang kamu kirim akan muncul di sini.'}</p>}
    </section>
  )
}

export default function Lapor() {
  const [l, setL] = useState(0)
  const [d, setD] = useState({ jenis: '', lat: -6.9147, lng: 107.6098, teks: '', foto: null })
  const [id, setId] = useState(null)
  const [galat, setGalat] = useState('')
  const kirim = useSim((s) => s.kirimLaporan)
  const kec = kecDekat(d)
  const lanjut = () => {
    if (l === 0 && !d.jenis) return setGalat('Pilih jenis laporan dulu.')
    if (l === 2 && d.teks.trim().length < 5) return setGalat('Tulis keterangan singkat, minimal lima huruf.')
    setGalat('')
    if (l < 2) return setL(l + 1)
    setId(kirim({ ...d, teks: d.teks.trim(), kec }))
    setL(3)
  }
  const ulang = () => { setD({ jenis: '', lat: -6.9147, lng: 107.6098, teks: '', foto: null }); setId(null); setL(0) }
  return (
    <div className="lapor">
      <header className="lapor-atas"><Link to="/"><Logo /></Link><Link to="/dasbor/laporan" className="tautan">Lihat antrean DLH <ArrowRight size={15} /></Link></header>
      <main>
        <div className="lapor-form">
          <h1>{['Apa yang kamu lihat?', 'Di mana lokasinya?', 'Ceritakan singkat', 'Laporan terkirim'][l]}</h1>
          <div className="lapor-maju" aria-hidden="true">{[0, 1, 2].map((i) => <i key={i} className={i <= l ? 'on' : ''} />)}</div>
          {l === 0 && <div className="lapor-jenis" role="radiogroup" aria-label="Jenis laporan">{JENIS.map(([n, t]) => <button key={n} role="radio" aria-checked={d.jenis === n} onClick={() => { setD({ ...d, jenis: n }); setGalat('') }}><b>{n}</b><span>{t}</span></button>)}</div>}
          {l === 1 && <><p className="redup">Ketuk peta atau geser pin. Kecamatan terdekat: <b>{kec}</b>.</p><PilihLokasi v={d} set={(p) => setD((x) => ({ ...x, ...p }))} /></>}
          {l === 2 && (
            <div className="lapor-cerita">
              <label><span>Keterangan</span><textarea rows="4" maxLength="240" value={d.teks} onChange={(e) => setD({ ...d, teks: e.target.value })} placeholder="Contoh: sampah menutup setengah jalan sejak pagi" /></label>
              <label className="foto">{d.foto ? <img src={d.foto} alt="Pratinjau foto laporan" /> : <><Camera size={24} /> Tambah foto (opsional)</>}
                <input type="file" accept="image/*" className="sr" onChange={async (e) => { const f = e.target.files[0]; if (!f) return; try { const foto = await kecilkan(f); setD((x) => ({ ...x, foto })) } catch { setGalat('Foto tidak bisa dibaca. Coba format JPG atau PNG.') } }} /></label>
              <p className="redup kecil">Demo: laporan hanya disimpan di peramban ini. Jangan isi data pribadi.</p>
            </div>
          )}
          {l === 3 && <div className="lapor-jadi"><span><Check size={34} /></span><p>Nomor laporanmu <b className="mono">{id}</b></p><p className="redup">{d.jenis} di {kec} sudah masuk ke antrean DLH (simulasi).</p><div><button className="btn btn-ink" onClick={ulang}>Buat laporan lain</button><Link className="btn btn-tipis" to="/dasbor/laporan">Lihat di antrean</Link></div></div>}
          {galat && <p className="galat" role="alert">{galat}</p>}
          {l < 3 && <div className="lapor-aksi">{l > 0 ? <button className="btn btn-tipis" onClick={() => { setL(l - 1); setGalat('') }}><ArrowLeft size={17} /> Kembali</button> : <span />}<button className="btn btn-kuning" onClick={lanjut}>{l === 2 ? 'Kirim laporan' : 'Lanjut'} <ArrowRight className="maju" size={17} /></button></div>}
        </div>
        <Lacak />
      </main>
    </div>
  )
}
