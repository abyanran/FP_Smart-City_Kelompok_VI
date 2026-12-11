// Lapisan adapter IoT: memisahkan sumber data simulasi dari jalur integrasi perangkat nyata
// (ChirpStack v4 -> ThingsBoard CE -> PostgreSQL / WIS DLH) sesuai arsitektur Paket T2.3.

export const KATEGORI = {
  organik: {
    id: 'organik',
    label: 'Organik',
    singkat: 'ORG',
    warna: '#16a34a',
    bg: 'rgba(22, 163, 74, 0.14)',
    ket: 'Sisa makanan, daun, dan sampah kebun untuk maggot BSF & kompos.',
  },
  anorganik: {
    id: 'anorganik',
    label: 'Anorganik',
    singkat: 'ANORG',
    warna: '#257de0',
    bg: 'rgba(37, 125, 224, 0.14)',
    ket: 'Plastik, kertas, logam, dan kaca terpilah untuk bank sampah / daur ulang.',
  },
  residu: {
    id: 'residu',
    label: 'Residu',
    singkat: 'RES',
    warna: '#e06d3b',
    bg: 'rgba(224, 109, 59, 0.14)',
    ket: 'Sampah non-organik tak terolah yang ditimbang dan dicocokkan WIS DLH ke TPA.',
  },
}

export const DAFTAR_KATEGORI = ['organik', 'anorganik', 'residu']

export const ALERT_STATUS = {
  active: { id: 'active', label: 'Active', v: 'critical' },
  acknowledged: { id: 'acknowledged', label: 'Acknowledged', v: 'warning' },
  resolved: { id: 'resolved', label: 'Resolved', v: 'good' },
}

// Konfigurasi default untuk jarak ultrasonik Milesight EM400-UDL (tinggi pemasangan dinding 260 cm)
export const jarakEM400 = (lv) => Math.max(12, Math.round(25 + (1 - Math.min(1.15, Math.max(0, lv))) * 235))

/**
 * Menghitung rata-rata kepenuhan area yang dipantau oleh satu sensor EM400-UDL.
 * Relasi sensor ke zona bersifat fleksibel dan dapat dikonfigurasi.
 */
export function hitungLevelSensor(zona, areaPantau = ['organik', 'anorganik']) {
  const valid = (areaPantau || []).filter((k) => zona?.[k])
  if (!valid.length) {
    const vals = DAFTAR_KATEGORI.map((k) => zona?.[k]?.level ?? 0)
    return vals.reduce((a, b) => a + b, 0) / vals.length
  }
  return valid.reduce((sum, k) => sum + zona[k].level, 0) / valid.length
}

/**
 * Menghitung level keseluruhan TPS dari 3 zona pemilahan berdasarkan proporsi kapasitasnya.
 */
export function hitungLevelTps(zona) {
  let isi = 0
  let cap = 0
  for (const k of DAFTAR_KATEGORI) {
    const z = zona[k]
    if (!z) continue
    isi += z.level * z.cap
    cap += z.cap
  }
  return cap > 0 ? isi / cap : 0
}

/**
 * Adapter Simulasi: menghasilkan paket pembacaan berat dari Timbangan Digital + Milesight UC300 (RS485 -> LoRaWAN).
 */
export function simulasiBacaanUC300({ tps, now, beratKg, kategoriAwal, petugas = 'Rudi Santoso (Petugas TPS)' }) {
  const berat = beratKg != null && !Number.isNaN(Number(beratKg))
    ? Math.max(1, Math.round(Number(beratKg) * 10) / 10)
    : Math.round((18 + Math.random() * 145) * 10) / 10
  const kat = kategoriAwal && KATEGORI[kategoriAwal]
    ? kategoriAwal
    : DAFTAR_KATEGORI[Math.floor(Math.random() * DAFTAR_KATEGORI.length)]
  return {
    tpsId: tps.id,
    tpsNama: tps.nama,
    kategori: kat,
    kategoriAwal: kat,
    beratKg: berat,
    waktu: now,
    deviceId: tps.uc300?.id || `UC300-${tps.id}`,
    gatewayId: tps.gatewayId || 'UG65-BDG-01',
    petugas,
    status: 'menunggu', // Belum resmi sampai dikonfirmasi petugas
    sumber: 'simulasi-uc300',
    wisCocok: kat === 'residu' ? 'menunggu_wis' : null,
  }
}

/**
 * Adapter Simulasi: membangun payload uplink Milesight EM400-UDL via LoRaWAN AS923-2.
 */
export function formatUplinkEM400(tps, sensor, now) {
  return {
    protocol: 'LoRaWAN AS923-2 (Simulasi)',
    device_id: sensor.id,
    device_model: 'Milesight EM400-UDL',
    tps_id: tps.id,
    mount_location: sensor.lokasi,
    monitored_zones: sensor.areaPantau,
    distance_cm: jarakEM400(sensor.level),
    fill_pct: Math.round(sensor.level * 100),
    battery_pct: Math.round(sensor.baterai),
    rssi_dbm: Math.round(sensor.rssi),
    gateway: tps.gatewayId || 'UG65-BDG-01',
    ts_sim_min: Math.round(now),
    mode: 'simulasi',
  }
}

/**
 * Adapter Produksi (Stub/Blueprint):
 * Mendokumentasikan kontrak integrasi untuk koneksi nyata ke ChirpStack v4, ThingsBoard CE,
 * PostgreSQL, notifikasi Telegram/Email, dan WIS DLH tanpa mengklaim sudah terhubung.
 */
export const INTEGRASI_PRODUKSI = {
  modeAktif: 'simulasi',
  catatan: 'Prototype berjalan menggunakan adapter simulasi lokal. Endpoint perangkat nyata belum terhubung.',
  lapisan: [
    {
      tahap: '1. Perangkat',
      status: 'simulasi',
      komponen: [
        { nama: 'Sensor Ultrasonik Milesight EM400-UDL (2/TPS)', detail: 'Dipasang di dinding TPS, membaca jarak permukaan & tingkat isi.', status: 'Simulasi aktif' },
        { nama: 'Timbangan Digital + Milesight UC300 (RS485)', detail: 'Membaca berat masuk & residu (kg), dikirim via LoRaWAN ke antrean verifikasi.', status: 'Simulasi aktif' },
        { nama: 'Ponsel Petugas TPS', detail: 'Verifikasi kategori (organik/anorganik/residu), koreksi data, dan tangani alert.', status: 'Diimplementasikan' },
      ],
    },
    {
      tahap: '2. Jaringan',
      status: 'blueprint',
      komponen: [
        { nama: 'Gateway LoRaWAN Milesight UG65 (AS923-2)', detail: 'Menerima uplink EM400-UDL & UC300 serta downlink interval & ambang batas.', status: 'Blueprint integrasi' },
        { nama: 'Backhaul Ethernet / 4G (VPN · TLS 1.2+)', detail: 'Koneksi aman dari gateway lapangan menuju pusat data Pemkot.', status: 'Blueprint integrasi' },
        { nama: 'Internet Seluler (HTTPS)', detail: 'Komunikasi aplikasi petugas untuk konfirmasi timbangan & status alert.', status: 'Simulasi lokal' },
      ],
    },
    {
      tahap: '3. Platform',
      status: 'parsial',
      komponen: [
        { nama: 'ChirpStack v4 (LoRaWAN Network Server)', detail: 'Dekode payload perangkat & manajemen downlink ambang batas.', status: 'Siap adapter' },
        { nama: 'ThingsBoard CE (Rule Engine · Alarm ≥80%)', detail: 'Logika ambang batas & alert lifecycle disimulasikan di store aplikasi.', status: 'Logika disimulasikan' },
        { nama: 'PostgreSQL (Telemetri & Entitas)', detail: 'Penyimpanan persisten produksi; saat ini menggunakan state Zustand + localStorage.', status: 'Blueprint integrasi' },
        { nama: 'WIS DLH (Jembatan Timbang TPA)', detail: 'Pencocokan berat residu terkirim ke TPA melalui API / ekspor terjadwal.', status: 'Simulasi pencocokan' },
      ],
    },
    {
      tahap: '4. Aplikasi & Pengguna',
      status: 'aktif',
      komponen: [
        { nama: 'Dasbor Web DLH & Peta 3D', detail: 'Pemantauan kepenuhan, statistik berat terkonfirmasi, alert, & ekonomi sirkular.', status: 'Diimplementasikan' },
        { nama: 'Antarmuka Petugas TPS', detail: 'Konfirmasi timbangan UC300, koreksi kategori, tugas angkut, & manajemen alert.', status: 'Diimplementasikan' },
        { nama: 'Notifikasi Telegram / Email', detail: 'Disimulasikan lewat notifikasi in-app & toast; webhook eksternal belum aktif.', status: 'Blueprint webhook' },
        { nama: 'Laporan CSV / Cetak PDF & Info Publik', detail: 'Ekspor CSV data TPS/timbangan serta pelacakan laporan warga.', status: 'Diimplementasikan' },
      ],
    },
  ],
}

/**
 * Menghitung arus material Ekonomi Sirkular Sampah Organik berdasarkan data timbangan yang SUDAH DIKONFIRMASI.
 * Semua koefisien konversi adalah model estimasi simulasi untuk visualisasi edukatif & operasional.
 */
export function hitungSiklusSirkular(timbanganTerkonfirmasi = []) {
  let organikKg = 0
  let anorganikKg = 0
  let residuKg = 0
  let residuCocokKg = 0

  for (const r of timbanganTerkonfirmasi) {
    if (r.status !== 'dikonfirmasi') continue
    if (r.kategori === 'organik') organikKg += r.beratKg
    else if (r.kategori === 'anorganik') anorganikKg += r.beratKg
    else if (r.kategori === 'residu') {
      residuKg += r.beratKg
      if (r.wisCocok === 'tercocokkan') residuCocokKg += r.beratKg
    }
  }

  // Pembagian aliran organik terpilah di TPS 3R / TPST (estimasi simulasi):
  // 65% sisa makanan -> budidaya maggot BSF, 35% daun & sampah kebun -> langsung ke kompos
  const sisaMakananKg = organikKg * 0.65
  const daunKebunKg = organikKg * 0.35

  // Proses Maggot BSF:
  // ~20% massa sisa makanan terkonversi menjadi larva BSF segar (pakan ayam & ikan)
  // ~25% menjadi kasgot (bekas maggot) untuk campuran kompos
  const larvaBsfKg = sisaMakananKg * 0.2
  const kasgotKg = sisaMakananKg * 0.25

  // Peternakan mitra -> kotoran ternak -> biodigester:
  // Estimasi kotoran ternak yang dikumpulkan dari peternakan mitra sebanding dengan suplai pakan
  const kotoranTernakKg = larvaBsfKg * 1.4
  // Biodigester: ~0.06 m³ biogas (CH4) per kg kotoran, ~1.8 kWh listrik per m³ biogas
  const biogasM3 = kotoranTernakKg * 0.06
  const listrikKwh = biogasM3 * 1.8
  // Ampas biogas (digestate): ~70% massa input kotoran
  const digestateKg = kotoranTernakKg * 0.7

  // Kompos: gabungan daun & sampah kebun + kasgot + ampas biogas (digestate), rendemen ~55%
  const bahanKomposKg = daunKebunKg + kasgotKg + digestateKg
  const komposKg = bahanKomposKg * 0.55

  // Estimasi luas RTH / pertanian kota yang terbantu (asumsi 2 kg kompos / m²) & potensi pangan kembali
  const luasRthM2 = komposKg / 2
  const panganKembaliKg = komposKg * 0.45

  const totalKg = organikKg + anorganikKg + residuKg
  const persenTerkelola = totalKg > 0 ? ((organikKg + anorganikKg) / totalKg) * 100 : 0

  return {
    organikKg,
    anorganikKg,
    residuKg,
    residuCocokKg,
    totalKg,
    persenTerkelola,
    sisaMakananKg,
    daunKebunKg,
    larvaBsfKg,
    kasgotKg,
    kotoranTernakKg,
    biogasM3,
    listrikKwh,
    digestateKg,
    bahanKomposKg,
    komposKg,
    luasRthM2,
    panganKembaliKg,
    isSimulasi: true,
  }
}
