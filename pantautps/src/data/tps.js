import { rng } from '../lib/fmt.js'
import { hitungLevelSensor, hitungLevelTps, jarakEM400 } from '../lib/iotAdapter.js'

// Angka kota berasal dari proposal. Selebihnya (isi TPS, sensor EM400-UDL, timbangan UC300, truk, laporan) adalah simulasi.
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

// Proporsi kapasitas standar bangunan TPS 3R: 45% Organik, 30% Anorganik, 25% Residu
const PORSI_ZONA = { organik: 0.45, anorganik: 0.3, residu: 0.25 }

export const TPS0 = RAW.map(([kec, lat, lng, w], i) => {
  const id = `TPS-${String(i + 1).padStart(2, '0')}`
  const rate = (w / total) * KOTA.timbulan // ton per hari
  const cap = rate * (0.72 + r() * 0.3) // ton kapasitas total bangunan TPS
  const baseLv = 0.28 + r() * 0.72
  const baterai = 62 + r() * 37
  const rssi = -(78 + r() * 30)

  const zona = {
    organik: {
      cap: +(cap * PORSI_ZONA.organik).toFixed(2),
      level: Math.max(0.12, Math.min(1.12, baseLv * (0.86 + r() * 0.28))),
      beratKg: 0,
    },
    anorganik: {
      cap: +(cap * PORSI_ZONA.anorganik).toFixed(2),
      level: Math.max(0.1, Math.min(1.08, baseLv * (0.82 + r() * 0.3))),
      beratKg: 0,
    },
    residu: {
      cap: +(cap * PORSI_ZONA.residu).toFixed(2),
      level: Math.max(0.14, Math.min(1.15, baseLv * (0.88 + r() * 0.32))),
      beratKg: 0,
    },
  }

  const areaA = ['organik', 'anorganik']
  const areaB = ['anorganik', 'residu']
  const lvA = hitungLevelSensor(zona, areaA)
  const lvB = hitungLevelSensor(zona, areaB)

  const sensors = [
    {
      id: `EM400-${String(i + 1).padStart(2, '0')}-A`,
      model: 'Milesight EM400-UDL',
      tpsId: id,
      lokasi: 'Dinding Timur (Area Organik & Pemilahan)',
      areaPantau: areaA,
      level: lvA,
      jarakCm: jarakEM400(lvA),
      baterai: Math.min(100, baterai + 2),
      rssi,
      status: 'simulasi',
      terakhir: 0,
    },
    {
      id: `EM400-${String(i + 1).padStart(2, '0')}-B`,
      model: 'Milesight EM400-UDL',
      tpsId: id,
      lokasi: 'Dinding Barat (Area Anorganik & Residu)',
      areaPantau: areaB,
      level: lvB,
      jarakCm: jarakEM400(lvB),
      baterai: Math.max(15, baterai - 3),
      rssi: rssi - 2,
      status: 'simulasi',
      terakhir: 0,
    },
  ]

  return {
    id,
    nama: `TPS 3R ${kec}`,
    kec,
    lat,
    lng,
    rate,
    cap,
    level: hitungLevelTps(zona),
    baterai,
    rssi,
    zona,
    sensors,
    gatewayId: i % 2 === 0 ? 'UG65-BDG-BARAT' : 'UG65-BDG-TIMUR',
    uc300: {
      id: `UC300-${String(i + 1).padStart(2, '0')}`,
      model: 'Timbangan Digital + Milesight UC300',
      protokol: 'RS485 → LoRaWAN AS923-2',
      mode: 'simulasi',
      terakhir: 0,
    },
  }
})

export const PUL = { nama: 'Pul truk (contoh)', lat: -6.9385, lng: 107.636 }
export const STATUS = {
  longgar: { label: 'Longgar', v: 'good' },
  terisi: { label: 'Terisi', v: 'warning' },
  hampir: { label: 'Hampir penuh', v: 'serious' },
  penuh: { label: 'Penuh', v: 'critical' },
}
export const statusOf = (lv, ambang = 0.8) => (lv >= 1 ? 'penuh' : lv >= ambang ? 'hampir' : lv >= 0.6 ? 'terisi' : 'longgar')
export const HEX = { longgar: '#0aac23', terisi: '#fbb315', hampir: '#f18a59', penuh: '#dc3c3d' }

// Sensor EM400-UDL dipasang di dinding bangunan TPS (ketinggian ~260 cm dari lantai penampungan).
export const jarakCm = (lv) => jarakEM400(lv)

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
  { id: 'sensor', nama: 'Sensor EM400-UDL', pihak: 'Milesight EM400-UDL (2/TPS · LoRaWAN)', irama: 'Tiap 15 menit', lengkap: 0.985, kolom: ['device_id', 'distance_cm', 'fill_pct', 'bat_pct'] },
  { id: 'uc300', nama: 'Timbangan + UC300', pihak: 'Milesight UC300 RS485 + Konfirmasi Petugas', irama: 'Per penimbangan', lengkap: 0.96, kolom: ['device_id', 'berat_kg', 'kategori', 'status_konfirmasi'] },
  { id: 'dlh', nama: 'WIS DLH (TPA)', pihak: 'Jembatan Timbang TPA & Ritase DLH', irama: 'Per rit', lengkap: 0.94, kolom: ['NoPol', 'Tonase_Residu', 'Tgl Buang'] },
  { id: 'kec', nama: 'Rekap kecamatan', pihak: '30 kecamatan', irama: 'Harian', lengkap: 0.81, kolom: ['Nama TPS', 'Vol (m3)', 'Tanggal'] },
  { id: 'bank', nama: 'Setoran anorganik', pihak: 'Bank sampah & mitra daur ulang', irama: 'Mingguan', lengkap: 0.76, kolom: ['Unit', 'Berat_Anorganik', 'Minggu ke'] },
]
