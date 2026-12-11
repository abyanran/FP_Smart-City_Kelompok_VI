import { useId } from 'react'
import { HEX, statusOf } from '../data/tps.js'
import { KATEGORI, jarakEM400 } from '../lib/iotAdapter.js'

/**
 * Visualisasi arsitektural bangunan fasilitas TPS 3R / TPST:
 * - Struktur bangunan proper: atap pelana industri, ventilasi, kolom baja, lantai beton, sekat 3 zona.
 * - Area penerimaan & penimbangan digital (Milesight UC300).
 * - 3 zona pemilahan fisik: Organik, Anorganik, dan Residu.
 * - 2 sensor ultrasonik Milesight EM400-UDL terpasang pada dinding kiri & kanan bangunan.
 */
export default function BangunanTPS({
  tps,
  level = 0.65,
  ambang = 0.8,
  tinggi = 'auto',
  compact = false,
  zonaAktif = null,
  onPilihZona,
}) {
  const uid = useId().replace(/[^a-z0-9]/gi, '')

  // Normalisasi data dari objek TPS penuh atau prop level tunggal (mis. halaman Landing)
  const zona = tps?.zona || {
    organik: { level: Math.min(1.15, level * 1.05), cap: 18, beratKg: Math.round(level * 420) },
    anorganik: { level: Math.min(1.15, level * 0.92), cap: 12, beratKg: Math.round(level * 260) },
    residu: { level: Math.min(1.15, level * 1.02), cap: 10, beratKg: Math.round(level * 210) },
  }
  const lvTotal = tps ? tps.level : level
  const st = statusOf(lvTotal, ambang)
  const sensors = tps?.sensors || [
    { id: 'EM400-A', lokasi: 'Dinding Timur', level: (zona.organik.level + zona.anorganik.level) / 2, areaPantau: ['organik', 'anorganik'], status: 'simulasi' },
    { id: 'EM400-B', lokasi: 'Dinding Barat', level: (zona.anorganik.level + zona.residu.level) / 2, areaPantau: ['anorganik', 'residu'], status: 'simulasi' },
  ]
  const nama = tps?.nama || 'Fasilitas TPS 3R / TPST'
  const uc300Id = tps?.uc300?.id || 'UC300-SIM'

  // Koordinat 3 kompartemen pemilahan di dalam hangar utama
  const bays = [
    { key: 'organik', x: 186, w: 144, meta: KATEGORI.organik, data: zona.organik },
    { key: 'anorganik', x: 344, w: 144, meta: KATEGORI.anorganik, data: zona.anorganik },
    { key: 'residu', x: 502, w: 144, meta: KATEGORI.residu, data: zona.residu },
  ]

  const bayTop = 166
  const bayBottom = 356
  const bayH = bayBottom - bayTop // 190px
  const ambangY = bayBottom - Math.min(1.0, ambang) * bayH

  const snA = sensors[0]
  const snB = sensors[1]
  const snAAlert = snA.level >= ambang
  const snBAlert = snB.level >= ambang

  return (
    <svg
      className="bangunan-tps"
      viewBox="0 0 680 412"
      style={{ height: tinggi, width: '100%', display: 'block' }}
      role="img"
      aria-label={`Visualisasi bangunan ${nama}: Organik ${Math.round(zona.organik.level * 100)}%, Anorganik ${Math.round(zona.anorganik.level * 100)}%, Residu ${Math.round(zona.residu.level * 100)}%`}
    >
      <defs>
        <linearGradient id={`roof-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#263f36" />
          <stop offset="100%" stopColor="#162721" />
        </linearGradient>
        <linearGradient id={`wall-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#13241e" />
          <stop offset="100%" stopColor="#0d1a15" />
        </linearGradient>
        <pattern id={`hatch-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#ffffff" strokeOpacity="0.06" strokeWidth="2" />
        </pattern>
      </defs>

      {/* Latar pelataran & lantai beton */}
      <rect x="8" y="362" width="664" height="18" rx="2" fill="#233730" />
      <rect x="14" y="378" width="652" height="10" rx="2" fill="#172621" />
      {/* Marka jalan / akses truk */}
      <line x1="24" y1="395" x2="656" y2="395" stroke="#476056" strokeWidth="1.5" strokeDasharray="10 8" />

      {/* Struktur Atap Pelana Industri & Skylight Ventilasi */}
      <polygon points="18,108 340,26 662,108" fill={`url(#roof-${uid})`} stroke="#5a766b" strokeWidth="2.2" strokeLinejoin="round" />
      {/* Ventilasi bubungan (ridge vent) */}
      <polygon points="278,42 340,18 402,42" fill="#2b483d" stroke="#7d9b8f" strokeWidth="1.8" />
      <line x1="296" y1="38" x2="384" y2="38" stroke="#ffc629" strokeOpacity="0.55" strokeWidth="2" />

      {/* Antena LoRaWAN di atap */}
      <g transform="translate(612, 24)">
        <line x1="0" y1="62" x2="0" y2="10" stroke="#9eb5ab" strokeWidth="2.5" />
        <circle cx="0" cy="8" r="3.5" fill="#ffc629" />
        <path d="M-9 12 A11 11 0 0 1 9 12" fill="none" stroke="#ffc629" strokeWidth="1.8" strokeOpacity="0.8" />
        <path d="M-15 6 A18 18 0 0 1 15 6" fill="none" stroke="#ffc629" strokeWidth="1.5" strokeOpacity="0.45" />
      </g>

      {/* Papan Nama Fasilitas TPS 3R */}
      <rect x="176" y="64" width="328" height="30" rx="3" fill="#0d1915" stroke="#4c675d" strokeWidth="1.5" />
      <circle cx="194" cy="79" r="5" fill={HEX[st]} />
      <text x="208" y="83" fill="#f0f4ee" fontSize="12.5" fontWeight="700" fontFamily="var(--sans)">
        {nama.toUpperCase()}
      </text>
      <text x="492" y="83" textAnchor="end" fill={HEX[st]} fontSize="11" fontWeight="700" fontFamily="var(--mono)">
        {Math.round(lvTotal * 100)}%
      </text>

      {/* Dinding Utama Bangunan */}
      <rect x="28" y="108" width="624" height="254" fill={`url(#wall-${uid})`} stroke="#5a766b" strokeWidth="2" />
      {/* Rangka kolom baja vertikal */}
      {[28, 174, 337, 495, 652].map((cx) => (
        <rect key={cx} x={cx - 4} y="108" width="8" height="254" fill="#2d463d" stroke="#4f6c61" strokeWidth="1" />
      ))}
      {/* Balok baja horizontal atas */}
      <rect x="28" y="108" width="624" height="12" fill="#253b33" stroke="#4f6c61" strokeWidth="1" />

      {/* ===== SAYAP KIRI: AREA PENERIMAAN & TIMBANGAN DIGITAL + UC300 ===== */}
      <g>
        <rect x="36" y="128" width="130" height="228" rx="3" fill="#10201a" stroke="#314a40" strokeWidth="1.2" />
        <text x="101" y="146" textAnchor="middle" fill="#a8bdb3" fontSize="10" fontWeight="700" fontFamily="var(--mono)">
          PENERIMAAN &amp;
        </text>
        <text x="101" y="159" textAnchor="middle" fill="#ffc629" fontSize="10" fontWeight="700" fontFamily="var(--mono)">
          TIMBANGAN UC300
        </text>

        {/* Pintu gerbang masuk (rolling door motif) */}
        <rect x="48" y="172" width="106" height="82" rx="2" fill="#182c25" stroke="#3b574c" strokeWidth="1.2" />
        {[186, 200, 214, 228, 242].map((gy) => (
          <line key={gy} x1="50" y1={gy} x2="152" y2={gy} stroke="#284138" strokeWidth="1.5" />
        ))}
        <text x="101" y="216" textAnchor="middle" fill="#7c968b" fontSize="9.5" fontWeight="600" fontFamily="var(--sans)">
          Akses Gerobak / Pilah
        </text>

        {/* Kotak controller Milesight UC300 di dinding */}
        <rect x="48" y="264" width="46" height="32" rx="3" fill="#ffc629" stroke="#10201b" strokeWidth="1.5" />
        <text x="71" y="279" textAnchor="middle" fill="#10201b" fontSize="8.5" fontWeight="800" fontFamily="var(--mono)">
          UC300
        </text>
        <text x="71" y="290" textAnchor="middle" fill="#10201b" fontSize="7" fontWeight="700" fontFamily="var(--mono)">
          RS485
        </text>
        {/* Kabel RS485 ke platform timbangan */}
        <path d="M71 296 V330 H96" fill="none" stroke="#ffc629" strokeWidth="2" strokeDasharray="3 2" />

        {/* Platform timbangan digital */}
        <rect x="96" y="324" width="58" height="14" rx="2" fill="#3a594e" stroke="#8fb3a4" strokeWidth="1.5" />
        <rect x="104" y="302" width="42" height="20" rx="2" fill="#213830" stroke="#5b7e71" strokeWidth="1.2" />
        <text x="125" y="315" textAnchor="middle" fill="#ffc629" fontSize="9" fontWeight="700" fontFamily="var(--mono)">
          KG
        </text>
        <text x="101" y="350" textAnchor="middle" fill="#8fa89d" fontSize="8.5" fontFamily="var(--mono)">
          {uc300Id}
        </text>
      </g>

      {/* ===== 3 ZONA PEMILAHAN FISIK: ORGANIK, ANORGANIK, RESIDU ===== */}
      {bays.map((b) => {
        const lv = Math.max(0, Math.min(1.15, b.data.level))
        const fillH = Math.min(bayH, lv * bayH)
        const yTop = bayBottom - fillH
        const isSel = zonaAktif === b.key
        const isOver = lv >= ambang
        return (
          <g
            key={b.key}
            style={{ cursor: onPilihZona ? 'pointer' : 'default' }}
            onClick={() => onPilihZona?.(b.key)}
          >
            {/* Dinding ruang kompartemen */}
            <rect
              x={b.x}
              y={bayTop}
              width={b.w}
              height={bayH}
              rx="2"
              fill="#0c1814"
              stroke={isSel ? '#ffc629' : isOver ? '#f18a59' : '#324d42'}
              strokeWidth={isSel ? 2.5 : 1.4}
            />
            <rect x={b.x} y={bayTop} width={b.w} height={bayH} fill={`url(#hatch-${uid})`} />

            {/* Header label kategori zona */}
            <rect x={b.x} y={136} width={b.w} height="24" rx="2" fill={b.meta.warna} fillOpacity="0.22" stroke={b.meta.warna} strokeWidth="1.2" />
            <circle cx={b.x + 12} cy={148} r="4" fill={b.meta.warna} />
            <text x={b.x + 22} y={152} fill="#f1f5f0" fontSize="11" fontWeight="700" fontFamily="var(--sans)">
              {b.meta.label}
            </text>
            <text x={b.x + b.w - 8} y={152} textAnchor="end" fill="#f1f5f0" fontSize="10.5" fontWeight="700" fontFamily="var(--mono)">
              {Math.round(b.data.level * 100)}%
            </text>

            {/* Isi sampah di dalam kompartemen (dengan permukaan bergelombang) */}
            {fillH > 4 && (
              <g>
                <path
                  d={`M ${b.x + 2} ${bayBottom - 1} L ${b.x + 2} ${yTop + 6} Q ${b.x + b.w * 0.28} ${Math.max(bayTop + 2, yTop - 5)}, ${b.x + b.w * 0.52} ${yTop + 4} T ${b.x + b.w - 2} ${yTop + 3} L ${b.x + b.w - 2} ${bayBottom - 1} Z`}
                  fill={b.meta.warna}
                  fillOpacity="0.68"
                />
                <path
                  d={`M ${b.x + 2} ${yTop + 6} Q ${b.x + b.w * 0.28} ${Math.max(bayTop + 2, yTop - 5)}, ${b.x + b.w * 0.52} ${yTop + 4} T ${b.x + b.w - 2} ${yTop + 3}`}
                  fill="none"
                  stroke={b.meta.warna}
                  strokeWidth="2.5"
                />
              </g>
            )}

            {/* Info kapasitas & berat terkonfirmasi di bagian bawah kompartemen */}
            {!compact && (
              <g>
                <rect x={b.x + 6} y={bayBottom - 36} width={b.w - 12} height="30" rx="2" fill="#09130f" fillOpacity="0.82" />
                <text x={b.x + b.w / 2} y={bayBottom - 23} textAnchor="middle" fill="#e6efe9" fontSize="10" fontWeight="700" fontFamily="var(--mono)">
                  {(b.data.level * b.data.cap).toFixed(1)} / {b.data.cap.toFixed(1)} t
                </text>
                <text x={b.x + b.w / 2} y={bayBottom - 11} textAnchor="middle" fill="#a8bdb3" fontSize="8.5" fontFamily="var(--mono)">
                  UC300: {Math.round(b.data.beratKg || 0)} kg
                </text>
              </g>
            )}
          </g>
        )
      })}

      {/* Garis Ambang Batas Kepenuhan (Configurable, default 80%) */}
      <line x1="182" y1={ambangY} x2="648" y2={ambangY} stroke="#ffc629" strokeWidth="1.5" strokeDasharray="5 4" strokeOpacity="0.85" />
      <rect x="572" y={ambangY - 16} width="74" height="15" rx="2" fill="#10201b" stroke="#ffc629" strokeWidth="1" />
      <text x="609" y={ambangY - 5.5} textAnchor="middle" fill="#ffc629" fontSize="8.5" fontWeight="700" fontFamily="var(--mono)">
        Batas {Math.round(ambang * 100)}%
      </text>

      {/* ===== 2 SENSOR ULTRASONIK MILESIGHT EM400-UDL TERPASANG DI DINDING ===== */}
      {/* Sensor A (Dinding Timur / kiri area pemilahan) */}
      <g>
        {/* Dudukan dinding */}
        <rect x="174" y="170" width="12" height="24" rx="2" fill={snAAlert ? '#dc3c3d' : '#ffc629'} stroke="#10201b" strokeWidth="1.4" />
        <circle cx="186" cy="182" r="3" fill="#10201b" />
        {/* Pancaran gelombang ultrasonik ke area pantau */}
        <path d="M190 182 L254 222 M190 182 L272 204 M190 182 L236 242" stroke={snAAlert ? '#f18a59' : '#ffc629'} strokeWidth="1.2" strokeOpacity="0.45" strokeDasharray="3 3" />
        {/* Badge pembacaan EM400-A */}
        <rect x="188" y="114" width="144" height="19" rx="2" fill={snAAlert ? '#4a1818' : '#132720'} stroke={snAAlert ? '#dc3c3d' : '#ffc629'} strokeWidth="1" />
        <text x="195" y="127" fill={snAAlert ? '#ffb4b4' : '#ffc629'} fontSize="8.5" fontWeight="700" fontFamily="var(--mono)">
          {snA.id.replace('EM400-', 'EM400 ')} · {Math.round(snA.level * 100)}% ({jarakEM400(snA.level)}cm)
        </text>
      </g>

      {/* Sensor B (Dinding Barat / kanan area pemilahan) */}
      <g>
        {/* Dudukan dinding */}
        <rect x="640" y="170" width="12" height="24" rx="2" fill={snBAlert ? '#dc3c3d' : '#ffc629'} stroke="#10201b" strokeWidth="1.4" />
        <circle cx="640" cy="182" r="3" fill="#10201b" />
        {/* Pancaran gelombang ultrasonik ke area pantau */}
        <path d="M636 182 L566 222 M636 182 L550 204 M636 182 L584 242" stroke={snBAlert ? '#f18a59' : '#ffc629'} strokeWidth="1.2" strokeOpacity="0.45" strokeDasharray="3 3" />
        {/* Badge pembacaan EM400-B */}
        <rect x="502" y="114" width="144" height="19" rx="2" fill={snBAlert ? '#4a1818' : '#132720'} stroke={snBAlert ? '#dc3c3d' : '#ffc629'} strokeWidth="1" />
        <text x="509" y="127" fill={snBAlert ? '#ffb4b4' : '#ffc629'} fontSize="8.5" fontWeight="700" fontFamily="var(--mono)">
          {snB.id.replace('EM400-', 'EM400 ')} · {Math.round(snB.level * 100)}% ({jarakEM400(snB.level)}cm)
        </text>
      </g>

      {/* Keterangan bawah */}
      <text x="340" y="408" textAnchor="middle" fill="#8fa89d" fontSize="9.5" fontFamily="var(--sans)">
        Bangunan TPS 3R · 3 Zona Terpilah (Organik · Anorganik · Residu) · 2× EM400-UDL Dinding · Timbangan + UC300 (Simulasi)
      </text>
    </svg>
  )
}
