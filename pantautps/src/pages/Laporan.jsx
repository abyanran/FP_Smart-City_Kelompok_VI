import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, MapPin } from 'lucide-react'
import { useSim } from '../store/sim.js'
import { lalu } from '../lib/fmt.js'

const KOLOM = [['diterima', 'Diterima', 'dijadwalkan', 'Jadwalkan'], ['dijadwalkan', 'Dijadwalkan', 'selesai', 'Tandai selesai'], ['selesai', 'Selesai', null, null]]

export default function Laporan() {
  const lap = useSim((s) => s.laporan)
  const now = useSim((s) => Math.floor(s.now))
  const ubah = useSim((s) => s.ubahLaporan)
  const [seret, setSeret] = useState(null)
  const [atas, setAtas] = useState(null)
  return (
    <>
      <div className="judul-hal"><h1>Laporan warga</h1><Link className="btn btn-kecil btn-tipis" to="/lapor">Buka form warga <ArrowRight size={15} /></Link></div>
      <div className="papan">
        {KOLOM.map(([k, n, lanjut, aksi]) => {
          const isi = lap.filter((l) => l.status === k)
          return (
            <section key={k} className={atas === k ? 'atas' : ''} onDragOver={(e) => { e.preventDefault(); setAtas(k) }} onDragLeave={() => setAtas(null)} onDrop={() => { if (seret) ubah(seret, k); setSeret(null); setAtas(null) }}>
              <h2>{n} <small>{isi.length}</small></h2>
              {isi.map((l) => (
                <article key={l.id} draggable onDragStart={() => setSeret(l.id)} onDragEnd={() => setSeret(null)}>
                  {l.foto && <img src={l.foto} alt={`Foto laporan ${l.id}`} />}
                  <header><b>{l.jenis}</b><span className="mono">{l.id}</span></header>
                  <p>{l.teks}</p>
                  <footer><span><MapPin size={14} /> {l.kec}</span><span>{lalu(now, l.t)}</span></footer>
                  {lanjut && <button className="btn btn-kecil btn-tipis" onClick={() => ubah(l.id, lanjut)}>{aksi}</button>}
                </article>
              ))}
              {!isi.length && <p className="kosong">Belum ada laporan di tahap ini.</p>}
            </section>
          )
        })}
      </div>
    </>
  )
}
