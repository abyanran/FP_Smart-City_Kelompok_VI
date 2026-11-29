import { rng } from '../lib/fmt.js'

// Angka kota berasal dari proposal. Selebihnya (isi TPS, truk, laporan) adalah simulasi.
export const KOTA = { timbulan: 1496, kuota: 981, mandiri: 300 }

// [kecamatan, lat, lng (perkiraan), bobot timbulan]
const RAW = [
  ['Andir', -6.912, 107.579, 38], ['Antapani', -6.917, 107.66, 30], ['Arcamanik', -6.918, 107.675, 31],
  ['Astana Anyar', -6.929, 107.599, 27], ['Babakan Ciparay', -6.94, 107.576, 56], ['Bandung Kidul', -6.956, 107.629, 24],
  ['Bandung Kulon', -6.93, 107.566, 54], ['Bandung Wetan', -6.905, 107.618, 15], ['Batununggal', -6.923, 107.637, 47],
  ['Bojongloa Kaler', -6.93, 107.589, 48], ['Bojongloa Kidul', -6.95, 107.596, 34], ['Buahbatu', -6.953, 107.653, 40],
  ['Cibeunying Kaler', -6.888, 107.63, 28], ['Cibeunying Kidul', -6.902, 107.646, 44], ['Cibiru', -6.918, 107.722, 28],
  ['Cicendo', -6.904, 107.588, 38], ['Cidadap', -6.866, 107.607, 21], ['Cinambo', -6.929, 107.691, 10],
  ['Coblong', -6.888, 107.614, 45], ['Gedebage', -6.95, 107.695, 17], ['Kiaracondong', -6.924, 107.648, 51],
  ['Lengkong', -6.934, 107.622, 28], ['Mandalajati', -6.896, 107.674, 28], ['Panyileukan', -6.932, 107.707, 15],
  ['Rancasari', -6.954, 107.673, 33], ['Regol', -6.937, 107.611, 32], ['Sukajadi', -6.889, 107.59, 41],
  ['Sukasari', -6.87, 107.587, 31], ['Sumur Bandung', -6.914, 107.613, 14], ['Ujung Berung', -6.905, 107.701, 34],
]
const total = RAW.reduce((s, r) => s + r[3], 0)
const r = rng(17)

export const TPS0 = RAW.map(([kec, lat, lng, w], i) => {
  const rate = (w / total) * KOTA.timbulan // ton per hari
  return {
    id: `TPS-${String(i + 1).padStart(2, '0')}`,
    nama: `TPS ${kec}`,
    kec, lat, lng, rate,
    cap: rate * (0.72 + r() * 0.3), // ton
    level: 0.28 + r() * 0.72,
    baterai: 62 + r() * 37,
    rssi: -(78 + r() * 30),
  }
})

export const PUL = { nama: 'Pul truk (contoh)', lat: -6.9385, lng: 107.636 }
export const STATUS = {
  longgar: { label: 'Longgar', v: 'good' },
  terisi: { label: 'Terisi', v: 'warning' },
  hampir: { label: 'Hampir penuh', v: 'serious' },
  penuh: { label: 'Penuh', v: 'critical' },
}
export const statusOf = (lv) => (lv >= 1 ? 'penuh' : lv >= 0.8 ? 'hampir' : lv >= 0.6 ? 'terisi' : 'longgar')
export const HEX = { longgar: '#0aac23', terisi: '#fbb315', hampir: '#f18a59', penuh: '#dc3c3d' }
// Sensor dipasang 20 cm di atas bibir bak sedalam 180 cm (jangkauan HC-SR04 2-400 cm).
export const jarakCm = (lv) => Math.max(4, Math.round(20 + (1 - lv) * 180))

// 30 hari riwayat kota, dibuat dari bilangan acak berbenih (bukan data nyata).
const rh = rng(2026)
export const HARIAN = Array.from({ length: 30 }, (_, i) => {
  const akhir = [5, 6].includes((i + 5) % 7)
  return {
    hari: i - 30,
    timbulan: Math.round(1496 + (rh() - 0.4) * 110 + (akhir ? 55 : 0)),
    tpa: Math.round(981 - rh() * 34),
    mandiri: Math.round(262 + i * 1.3 + rh() * 26),
  }
})

const ru = rng(99)
export const UJI = {
  akurasi: Array.from({ length: 64 }, () => {
    const manual = 8 + ru() * 90
    const g = (ru() + ru() + ru() - 1.5) / 1.5
    return { manual, sensor: Math.max(2, Math.min(104, manual + g * 17)) }
  }),
  latensi: Array.from({ length: 240 }, () => Math.max(0.4, 1 + Math.pow(ru(), 2.4) * 12.6)),
  uptime: Array.from({ length: 30 }, () =>
    Array.from({ length: 30 }, () => {
      const x = ru()
      return x > 0.988 ? 0.82 + ru() * 0.1 : x > 0.95 ? 0.965 + ru() * 0.02 : 0.995 + ru() * 0.005
    }),
  ),
}
UJI.meanErr = UJI.akurasi.reduce((s, p) => s + Math.abs(p.sensor - p.manual), 0) / UJI.akurasi.length
UJI.dalam = UJI.akurasi.filter((p) => Math.abs(p.sensor - p.manual) <= 10).length
UJI.p95 = [...UJI.latensi].sort((a, b) => a - b)[Math.floor(UJI.latensi.length * 0.95)]
UJI.maxLat = Math.max(...UJI.latensi)
UJI.up = UJI.uptime.flat().reduce((s, x) => s + x, 0) / 900

export const SUMBER = [
  { id: 'sensor', nama: 'Sensor TPS', pihak: 'Perangkat NB-IoT', irama: 'Tiap 15 menit', lengkap: 0.985, kolom: ['dist_cm', 'bat_pct', 'ts'] },
  { id: 'dlh', nama: 'Ritase truk', pihak: 'DLH Kota Bandung', irama: 'Per rit', lengkap: 0.94, kolom: ['NoPol', 'Tonase', 'Tgl Buang'] },
  { id: 'kec', nama: 'Rekap kecamatan', pihak: '30 kecamatan', irama: 'Harian', lengkap: 0.81, kolom: ['Nama TPS', 'Vol (m3)', 'Tanggal'] },
  { id: 'bank', nama: 'Setoran terpilah', pihak: 'Bank sampah', irama: 'Mingguan', lengkap: 0.72, kolom: ['Unit', 'Berat', 'Minggu ke'] },
]
