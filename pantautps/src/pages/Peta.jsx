import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Box, Square, X } from 'lucide-react'
import PetaKota from '../components/PetaKota.jsx'
import BangunanTPS from '../components/BangunanTPS.jsx'
import { Status } from '../components/ui.jsx'
import { HEX, statusOf, useSim } from '../store/sim.js'
import { DAFTAR_KATEGORI, KATEGORI } from '../lib/iotAdapter.js'
import { jam, n0, pct } from '../lib/fmt.js'

export default function Peta() {
  const [mode, setMode] = useState('3d')
  const [pilih, setPilih] = useState(null)
  const tps = useSim((s) => s.tps)
  const ambang = useSim((s) => s.ambangPenuh)
  const trucks = useSim((s) => s.trucks)
  const laporan = useSim((s) => s.laporan)
  const tugaskan = useSim((s) => s.tugaskan)
  const t = tps.find((x) => x.id === pilih)
  const k = t && trucks.find((x) => x.tpsId === t.id)
  const urut = [...tps].sort((a, b) => b.level - a.level)
  return (
    <div className="hal-peta">
      <PetaKota geser={300} mode={mode} pilih={pilih} onPilih={setPilih} laporan={laporan.filter((l) => l.status !== 'selesai' && l.lat)} />
      <aside className="peta-panel">
        <div className="seg" role="group" aria-label="Tampilan peta">
          <button aria-pressed={mode === '3d'} onClick={() => setMode('3d')}><Box size={14} /> 3D</button>
          <button aria-pressed={mode === '2d'} onClick={() => setMode('2d')}><Square size={14} /> 2D</button>
        </div>
        <h1>Peta Fasilitas TPS</h1>
        <p className="redup">{mode === '3d' ? 'Tapak bangunan 3D mencerminkan tingkat kepenuhan TPS.' : 'Warna menunjukkan status kepenuhan.'} Titik kuning adalah truk, segitiga adalah laporan warga. Lokasi perkiraan.</p>
        <ul>
          {urut.map((x) => (
            <li key={x.id}>
              <button className={x.id === pilih ? 'aktif' : ''} onClick={() => setPilih(x.id)}>
                <span>{x.kec}</span><em><i style={{ width: `${Math.min(100, x.level * 100)}%`, background: HEX[statusOf(x.level, ambang)] }} /></em><b>{pct(x.level)}</b>
              </button>
            </li>
          ))}
        </ul>
      </aside>
      {t && (
        <div className="peta-kartu peta-kartu-lebar">
          <button className="tutup" onClick={() => setPilih(null)} aria-label="Tutup"><X size={18} /></button>
          <h2>{t.nama}</h2>
          <Status level={t.level} />
          <div className="peta-bangunan-mini">
            <BangunanTPS tps={t} ambang={ambang} compact tinggi="auto" />
          </div>
          <p className="besar">{pct(t.level)} <small>{n0(t.level * t.cap)} dari {n0(t.cap)} ton</small></p>
          <div className="zona-mini-grid">
            {DAFTAR_KATEGORI.map((kat) => (
              <div key={kat} className="zona-mini-item">
                <span><i style={{ background: KATEGORI[kat].warna }} />{KATEGORI[kat].label}</span>
                <b>{pct(t.zona[kat].level)}</b>
              </div>
            ))}
          </div>
          <p className="redup kecil">EM400-UDL: {t.sensors.map((sn) => `${sn.id.slice(-1)} ${pct(sn.level)}`).join(' · ')}</p>
          <p className="redup">{k ? `Truk ${k.id} tiba pukul ${jam(k.t1)}.` : t.angkut != null ? `Terakhir diangkut pukul ${jam(t.angkut)}.` : 'Belum diangkut hari ini.'}</p>
          <div className="aksi">
            <button className="btn btn-kecil btn-kuning" disabled={!!k} onClick={() => tugaskan(t.id)}>Tugaskan truk</button>
            <Link className="btn btn-kecil btn-tipis" to={`/dasbor/tps/${t.id}`}>Rincian <ArrowRight size={15} /></Link>
          </div>
        </div>
      )}
    </div>
  )
}
