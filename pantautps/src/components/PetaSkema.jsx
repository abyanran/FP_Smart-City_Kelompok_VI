import { HEX, PUL, statusOf } from '../data/tps.js'
import { useSim } from '../store/sim.js'

// Peta skematik tanpa internet: dipakai bila peta dasar gagal dimuat.
// Posisi dihitung dari koordinat perkiraan TPS contoh, jadi hanya menggambarkan sebaran.
const B = { w0: 107.555, w1: 107.735, s0: -6.965, s1: -6.855 }
const W = 100, H = 62
const px = (lng) => ((lng - B.w0) / (B.w1 - B.w0)) * W
const py = (lat) => ((B.s1 - lat) / (B.s1 - B.s0)) * H

export default function PetaSkema({ pilih, onPilih, rute, laporan, truk = true }) {
  const tps = useSim((s) => s.tps)
  const trucks = useSim((s) => s.trucks)
  const now = useSim((s) => s.now)
  const posisi = (k) => {
    const b = tps.find((x) => x.id === k.tpsId)
    const p = Math.min(1, Math.max(0, (now - k.t0) / (k.t1 - k.t0)))
    return { x: px(PUL.lng + (b.lng - PUL.lng) * p), y: py(PUL.lat + (b.lat - PUL.lat) * p) }
  }
  return (
    <div className="peta-skema">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Sebaran TPS contoh di Kota Bandung (skematik, tanpa peta dasar)" preserveAspectRatio="xMidYMid meet">
        <rect width={W} height={H} fill="none" />
        {(rute || []).map((r, i) => (
          <polyline key={i} fill="none" stroke={r.warna} strokeWidth="0.5" strokeLinejoin="round" opacity="0.9"
            points={[PUL, ...r.titik, PUL].map((p) => `${px(p.lng)},${py(p.lat)}`).join(' ')} />
        ))}
        <rect x={px(PUL.lng) - 1} y={py(PUL.lat) - 1} width="2" height="2" fill="#10201b" />
        {tps.map((t) => (
          <g key={t.id} onClick={() => onPilih?.(t.id)} style={{ cursor: onPilih ? 'pointer' : 'default' }}>
            <circle cx={px(t.lng)} cy={py(t.lat)} r={t.id === pilih ? 2.4 : 1.7} fill={HEX[statusOf(t.level)]} stroke={t.id === pilih ? '#5cc8ff' : 'var(--surface)'} strokeWidth="0.5" strokeDasharray={now - t.terakhir > 60 ? '0.8 0.6' : undefined}>
              <title>{`${t.nama}: ${Math.round(t.level * 100)}%`}</title>
            </circle>
          </g>
        ))}
        {truk && trucks.map((k) => { const p = posisi(k); return <circle key={k.id} cx={p.x} cy={p.y} r="1" fill="#ffc629" stroke="#10201b" strokeWidth="0.4" /> })}
        {(laporan || []).map((l) => <polygon key={l.id} points={`${px(l.lng)},${py(l.lat) - 1.6} ${px(l.lng) - 1.4},${py(l.lat) + 1.1} ${px(l.lng) + 1.4},${py(l.lat) + 1.1}`} fill="#fff" stroke="#10201b" strokeWidth="0.35"><title>{`${l.id} ${l.jenis}`}</title></polygon>)}
      </svg>
      <p className="peta-info-kecil">Peta dasar tidak termuat (butuh internet). Ini gambar skematik sebaran TPS contoh; sambungkan internet lalu muat ulang untuk peta jalan.</p>
    </div>
  )
}
