import { create } from 'zustand'
import { TPS0, KOTA, HEX, statusOf, jarakCm, PUL } from '../data/tps.js'
import { km } from '../lib/route.js'
import { rng } from '../lib/fmt.js'
import { diagnosa, mati, terapkan } from '../lib/diag.js'

const DAY = 1440
// Pola buangan harian: puncak pagi dan malam, rata-rata 1.
const RAWD = [0.35, 0.25, 0.2, 0.25, 0.5, 1.1, 1.7, 1.8, 1.5, 1.2, 1.05, 1, 1.05, 0.95, 0.9, 0.95, 1.1, 1.35, 1.6, 1.6, 1.35, 1.05, 0.75, 0.45]
const MEAN = RAWD.reduce((a, b) => a + b) / 24
export const diurnal = (m) => RAWD[Math.floor((((m % DAY) + DAY) % DAY) / 60)] / MEAN

export const SKENARIO = {
  normal: { nama: 'Hari biasa', ket: 'Kuota 981 ton, 300 ton diolah mandiri.', timbulan: 1, kuota: 981, mandiri: 300 },
  raya: { nama: 'Libur panjang', ket: 'Timbulan naik 25%, kuota tetap.', timbulan: 1.25, kuota: 981, mandiri: 300 },
  pangkas: { nama: 'Kuota dipangkas', ket: 'Kuota TPA turun ke 750 ton per hari.', timbulan: 1, kuota: 750, mandiri: 300 },
  tutup: { nama: 'TPA tutup', ket: 'Tidak ada truk yang boleh masuk Sarimukti.', timbulan: 1, kuota: 0, mandiri: 300 },
  olah: { nama: 'Olah 500 ton', ket: 'Pengolahan mandiri mencapai 500 ton per hari.', timbulan: 1, kuota: 981, mandiri: 500 },
}

const LS = 'ptps-laporan'
const LAP0 = [
  { id: 'LP-1041', jenis: 'TPS penuh', kec: 'Babakan Ciparay', teks: 'Sampah sudah keluar dari bak sejak subuh, menutup setengah jalan.', t: 372, status: 'dijadwalkan', lat: -6.9408, lng: 107.5745 },
  { id: 'LP-1040', jenis: 'Tumpukan liar', kec: 'Kiaracondong', teks: 'Ada karung bekas renovasi dibuang di pinggir rel.', t: 305, status: 'diterima', lat: -6.9262, lng: 107.6465 },
  { id: 'LP-1039', jenis: 'Bau menyengat', kec: 'Coblong', teks: 'Air lindi mengalir ke selokan depan warung.', t: 240, status: 'diterima', lat: -6.889, lng: 107.6152 },
  { id: 'LP-1038', jenis: 'TPS penuh', kec: 'Bandung Kulon', teks: 'Dua hari belum diangkut.', t: -190, status: 'selesai', lat: -6.9311, lng: 107.5672 },
]
const loadLap = () => {
  try {
    const a = JSON.parse(localStorage.getItem(LS))
    if (Array.isArray(a)) return [...a, ...LAP0.filter((x) => !a.some((y) => y.id === x.id))]
  } catch {}
  return LAP0
}
const saveLap = (a) => {
  try {
    localStorage.setItem(LS, JSON.stringify(a))
  } catch {}
}

let seq = 0
let rand = rng(7)
// Muatan satu penugasan (ton). Kuota dibagi rata sepanjang jam kerja 04.30-22.00.
const MUATAN = 6
const mnt = (m) => ((m % DAY) + DAY) % DAY
const jatah = (m) => Math.min(1, Math.max(0, (mnt(m) - 250) / 1010))
const alertOf = (t, kind, tps, lv) => ({
  id: ++seq, t, kind, tpsId: tps?.id, nama: tps?.nama, level: lv,
  latensi: +(0.6 + rand() * rand() * 7).toFixed(1), baca: false,
})

// Satu langkah simulasi (dt dalam menit).
function step(s, dt) {
  const sc = s.sc
  const now = s.now + dt
  const hariBaru = Math.floor(now / DAY) !== Math.floor(s.now / DAY)
  const kota = hariBaru ? { timbulan: 0, tpa: 0, mandiri: 0, jejak: [] } : { ...s.kota }
  const dv = diurnal(s.now)
  const bagianMandiri = Math.min(1, sc.mandiri / (KOTA.timbulan * sc.timbulan))
  const alerts = []
  const trucks = []
  let stacked = s.stacked

  let tps = s.tps.map((t) => {
    const buang = (t.rate * sc.timbulan * dv * dt) / DAY
    const olah = buang * bagianMandiri
    kota.timbulan += buang
    kota.mandiri += olah
    if (mati(t)) {
      // Perangkat mati: bak tetap terisi, tetapi dashboard tidak menerima data. level (yang tampil)
      // tertahan di bacaan terakhir, nyata menyimpan isi sebenarnya sampai perangkat hidup lagi.
      return { ...t, nyata: Math.min(1.3, (t.nyata ?? t.level) + (buang - olah) / t.cap), baterai: Math.max(0, t.baterai - dt * (t.kuras ?? 0.0004)) }
    }
    let level = t.level + (buang - olah) / t.cap
    if (level > 1.3) {
      stacked += (level - 1.3) * t.cap
      level = 1.3
    }
    if (t.level < 0.8 && level >= 0.8) alerts.push(alertOf(now, 'hampir', t, level))
    if (t.level < 1 && level >= 1) alerts.push(alertOf(now, 'penuh', t, level))
    const lapor = Math.floor(now / 15) !== Math.floor(s.now / 15)
    return { ...t, level, terakhir: lapor ? now : t.terakhir, baterai: Math.max(0, t.baterai - dt * (t.kuras ?? 0.0004)) }
  })

  if (hariBaru) kota.timbulan = kota.mandiri = 0 // buangan langkah ini milik hari kemarin

  // Truk yang sudah tiba memuat selama kuota TPA masih ada.
  const sibuk = new Set()
  for (const k of s.trucks) {
    if (now >= k.t1) {
      const i = tps.findIndex((t) => t.id === k.tpsId)
      const t = tps[i]
      const muat = Math.min(k.ton, Math.max(0, (t.level - 0.04) * t.cap))
      const boleh = Math.min(muat, Math.max(0, sc.kuota - kota.tpa))
      kota.tpa += boleh
      if (boleh > 0.5) tps[i] = { ...t, level: t.level - boleh / t.cap, ...(t.nyata != null ? { nyata: Math.max(0, t.nyata - boleh / t.cap) } : {}), angkut: now }
      alerts.push({ ...alertOf(now, boleh > 0.5 ? 'angkut' : 'tolak', t, t.level), ton: boleh })
    } else {
      trucks.push(k)
      sibuk.add(k.tpsId)
    }
  }

  // Penugasan: perintah manual dulu, lalu TPS paling penuh.
  const antre = tps
    .filter((t) => !sibuk.has(t.id) && (s.tugas.includes(t.id) || t.level >= 0.6))
    .sort((a, b) => s.tugas.includes(b.id) - s.tugas.includes(a.id) || b.level - a.level)
  for (const t of antre) {
    if (trucks.length >= 22) break
    const manual = s.tugas.includes(t.id)
    const dipesan = trucks.reduce((a, k) => a + k.ton, 0)
    const jamKerja = mnt(now) >= 270 && mnt(now) <= 1320
    if (!manual && (!jamKerja || kota.tpa + dipesan + MUATAN > sc.kuota * jatah(now))) continue
    s.plat.n = (s.plat.n * 37 + 11) % 870
    trucks.push({ id: `D 8${String(100 + s.plat.n).padStart(3, '0')} SIM`, tpsId: t.id, t0: now, t1: now + 22 + (km(PUL, t) / 18) * 60 + (s.plat.n % 13), ton: Math.min(MUATAN, t.level * t.cap) })
  }
  const tugas = s.tugas.filter((id) => !trucks.some((k) => k.tpsId === id) && !alerts.some((a) => a.kind === 'angkut' && a.tpsId === id))

  // Peringatan kuota tingkat kota.
  let kuotaAlert = hariBaru ? 0 : s.kuotaAlert
  const rasio = sc.kuota ? kota.tpa / sc.kuota : 1
  if (kuotaAlert < 1 && rasio >= 0.8 && rasio < 0.985) {
    kuotaAlert = 1
    alerts.push(alertOf(now, 'kuota80', null, rasio))
  }
  if (kuotaAlert < 2 && rasio >= 0.985) {
    kuotaAlert = 2
    alerts.push(alertOf(now, 'kuota100', null, rasio))
  }

  const last = kota.jejak.at(-1)
  if (!last || now - last.t >= 20) {
    kota.jejak = [...kota.jejak, { t: now, timbulan: kota.timbulan, tpa: kota.tpa, mandiri: kota.mandiri }]
  }
  if (Math.floor(now / 30) !== Math.floor(s.now / 30)) {
    tps = tps.map((t) => (mati(t) ? t : { ...t, hist: [...t.hist.slice(-95), { t: now, level: t.level }] }))
  }
  return {
    now, tps, trucks, tugas, kota, stacked, kuotaAlert,
    alerts: alerts.length ? [...alerts.reverse(), ...s.alerts].slice(0, 120) : s.alerts,
  }
}

const awal = () => {
  seq = 0
  rand = rng(7)
  let s = {
    now: -2 * DAY, sc: SKENARIO.normal, skenario: 'normal', plat: { n: 3 },
    tps: TPS0.map((t) => ({ ...t, hist: [], terakhir: 0, angkut: null })),
    trucks: [], tugas: [], alerts: [], kota: { timbulan: 0, tpa: 0, mandiri: 0, jejak: [] }, stacked: 0, kuotaAlert: 0,
  }
  // Pemanasan dua hari supaya riwayat, truk, dan peringatan sudah terisi.
  const longgar = { ...SKENARIO.normal, kuota: 1400 }
  while (s.now < 9 * 60 + 40) s = { ...s, ...step({ ...s, sc: s.now < 0 ? longgar : SKENARIO.normal }, 5) }
  // Sebar kondisi awal supaya demo langsung menampilkan semua status.
  const sebar = rng(41)
  s.tps = s.tps.map((t) => {
    const f = Math.min(1.12 / t.level, 0.45 + sebar() * 1.25)
    return { ...t, level: t.level * f, hist: t.hist.map((h) => ({ ...h, level: Math.min(1.2, h.level * f) })) }
  })
  // Beberapa perangkat sengaja diberi gangguan supaya halaman Perawatan ada isinya (simulasi).
  // TPS-06: bacaan tertahan sejak 190 menit lalu (level lama), isi sebenarnya terus naik.
  // TPS-04: baterai 7% dan dibuat terkuras cepat (simulasi) supaya habis saat demo.
  const rusak = {
    'TPS-06': (t) => ({ gangguan: 'offline', terakhir: s.now - 190, level: t.hist.at(-7)?.level ?? t.level, nyata: t.level }),
    'TPS-12': () => ({ baterai: 13 }), 'TPS-04': () => ({ baterai: 7, kuras: 0.012 }), 'TPS-21': () => ({ rssi: -113 }),
  }
  s.tps = s.tps.map((t) => (rusak[t.id] ? { ...t, ...rusak[t.id](t) } : t))
  for (const t of s.tps) {
    if (t.level >= 0.8) s.alerts = [alertOf(s.now - Math.round(sebar() * 55), t.level >= 1 ? 'penuh' : 'hampir', t, t.level), ...s.alerts]
  }
  s.alerts = s.alerts.sort((a, b) => b.t - a.t).slice(0, 80).map((a, i) => ({ ...a, baca: i > 4 }))
  return { ...s, stacked: 0 }
}

export const useSim = create((set, get) => ({
  ...awal(),
  kecepatan: 1, // menit simulasi per detik
  laporan: loadLap(),
  rawat: [], // tugas perawatan perangkat (hanya di memori; ikut reset bersama simulasi)
  toasts: [],
  tick: (dtReal) => {
    const s = get()
    if (!s.kecepatan) return
    const before = s.alerts.reduce((m, a) => Math.max(m, a.id), 0)
    let st = { ...s }
    let sisa = s.kecepatan * dtReal
    while (sisa > 1e-6) {
      const d = Math.min(5, sisa)
      st = { ...st, ...step(st, d) }
      sisa -= d
    }
    const baru = st.alerts.filter((a) => a.id > before && ['penuh', 'kuota80', 'kuota100'].includes(a.kind))
    const { now, tps, trucks, tugas, kota, stacked, kuotaAlert, alerts } = st
    set({
      now, tps, trucks, tugas, kota, stacked, kuotaAlert, alerts,
      ...(baru.length ? { toasts: [...s.toasts, ...baru.slice(0, 2).map((a) => ({ key: 'a' + a.id, alert: a }))].slice(-3) } : {}),
    })
  },
  setKecepatan: (k) => set({ kecepatan: k }),
  setSkenario: (k) => set({ skenario: k, sc: SKENARIO[k], stacked: 0, kuotaAlert: 0 }),
  reset: () => set({ ...awal(), kecepatan: 1, toasts: [], rawat: [] }),
  tugaskan: (id) =>
    set((s) =>
      s.tugas.includes(id) || s.trucks.some((t) => t.tpsId === id)
        ? {}
        : {
            tugas: [...s.tugas, id],
            toasts: [...s.toasts, { key: 't' + Date.now(), teks: 'Truk ditugaskan', sub: s.tps.find((t) => t.id === id).nama }].slice(-3),
          },
    ),
  selesaikan: (id) =>
    set((s) => {
      const t = s.tps.find((x) => x.id === id)
      const boleh = Math.min(Math.max(0, (t.level - 0.06) * t.cap), Math.max(0, s.sc.kuota - s.kota.tpa))
      const ok = boleh > 0.5
      return {
        tps: s.tps.map((x) => (x.id === id && ok ? { ...x, level: x.level - boleh / x.cap, angkut: s.now } : x)),
        trucks: s.trucks.filter((k) => k.tpsId !== id),
        tugas: s.tugas.filter((x) => x !== id),
        kota: { ...s.kota, tpa: s.kota.tpa + boleh },
        alerts: [{ ...alertOf(s.now, ok ? 'angkut' : 'tolak', t, t.level), ton: boleh }, ...s.alerts],
      }
    }),
  buatRawat: (tpsId, kode, judul) =>
    set((s) => (s.rawat.some((r) => r.tpsId === tpsId && r.kode === kode && r.status !== 'selesai') ? {} : {
      rawat: [{ id: 'WO-' + (101 + s.rawat.length), tpsId, kode, judul, status: 'dibuat', t: s.now, log: [] }, ...s.rawat],
      toasts: [...s.toasts, { key: 'w' + Date.now(), teks: 'Tugas perawatan dibuat', sub: `${s.tps.find((t) => t.id === tpsId).nama}: ${judul}` }].slice(-3),
    })),
  mulaiRawat: (id) => set((s) => ({ rawat: s.rawat.map((r) => (r.id === id ? { ...r, status: 'dikerjakan', mulai: s.now } : r)) })),
  // Tindakan dicatat dulu; tugas hanya selesai bila perangkat benar-benar pulih setelah diperiksa ulang.
  selesaiRawat: (id, tindakan) =>
    set((s) => {
      const r = s.rawat.find((x) => x.id === id)
      const t0 = s.tps.find((x) => x.id === r.tpsId)
      const t1 = terapkan(t0, r.kode, tindakan, s.now)
      const pulih = !diagnosa(t1, s.now).some((m) => m.kode === r.kode)
      return {
        tps: s.tps.map((x) => (x.id === r.tpsId ? t1 : x)),
        rawat: s.rawat.map((x) => (x.id === id ? { ...x, status: pulih ? 'selesai' : 'dikerjakan', selesai: pulih ? s.now : undefined, log: [...x.log, { t: s.now, tindakan, pulih }] } : x)),
        toasts: [...s.toasts, { key: 'w' + Date.now(), teks: pulih ? 'Perangkat pulih' : 'Masalah belum teratasi', sub: pulih ? t0.nama : `${t0.nama}: tindakan itu belum menyelesaikan penyebabnya` }].slice(-3),
      }
    }),
  bacaSemua: () => set((s) => ({ alerts: s.alerts.map((a) => ({ ...a, baca: true })) })),
  buangToast: (key) => set((s) => ({ toasts: s.toasts.filter((t) => t.key !== key) })),
  toast: (teks, sub) => set((s) => ({ toasts: [...s.toasts, { key: 'm' + Date.now(), teks, sub }].slice(-3) })),
  kirimLaporan: (d) => {
    const s = get()
    const id = 'LP-' + (1042 + s.laporan.length - LAP0.length)
    const laporan = [{ ...d, id, t: s.now, status: 'diterima', milikSaya: true }, ...s.laporan]
    saveLap(laporan)
    set({ laporan })
    return id
  },
  ubahLaporan: (id, status) => {
    const laporan = get().laporan.map((l) => (l.id === id ? { ...l, status } : l))
    saveLap(laporan)
    set({ laporan })
  },
}))

// Laporan warga tersinkron antar-tab: buka /lapor dan /dasbor berdampingan saat demo.
window.addEventListener('storage', (e) => {
  if (e.key !== LS) return
  const lama = useSim.getState().laporan.length
  const laporan = loadLap()
  useSim.setState({ laporan })
  if (laporan.length > lama) useSim.getState().toast('Laporan warga masuk', `${laporan[0].jenis} di ${laporan[0].kec}`)
})

export const useTema = create((set, get) => ({
  tema: document.documentElement.dataset.theme || 'light',
  ganti: () => {
    const tema = get().tema === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = tema
    try {
      localStorage.setItem('ptps-theme', tema)
    } catch {}
    set({ tema })
  },
}))

export const useUI = create((set) => ({ palet: false, panel: false, tur: -1, set }))

export const PESAN = {
  hampir: (a) => [`${a.nama} hampir penuh`, `Isi ${Math.floor(a.level * 100 + 1e-6)}%. Petugas sudah diberi tahu.`, 'serious'],
  penuh: (a) => [`${a.nama} penuh`, `Isi ${Math.floor(a.level * 100 + 1e-6)}%. Perlu diangkut sekarang.`, 'critical'],
  angkut: (a) => [`${a.nama} selesai diangkut`, `${(a.ton || 0).toFixed(1).replace('.', ',')} ton menuju Sarimukti.`, 'good'],
  tolak: (a) => [`${a.nama} gagal diangkut`, 'Kuota TPA hari ini sudah habis.', 'critical'],
  kuota80: () => ['Kuota TPA terpakai 80%', 'Sisa kuota untuk TPS paling penuh.', 'warning'],
  kuota100: () => ['Kuota TPA hari ini habis', 'Pengangkutan ditahan sampai pukul 00.00.', 'critical'],
}

// Perkiraan sampai pukul 24.00: yang sudah terjadi ditambah sisa hari menurut pola buangan.
export const proyeksi = ({ sc, kota, now }) => {
  const akhir = (Math.floor(now / DAY) + 1) * DAY
  let sisaHari = 0
  for (let m = now; m < akhir; m++) sisaHari += (diurnal(m) * Math.min(1, akhir - m)) / DAY
  const timbulan = kota.timbulan + KOTA.timbulan * sc.timbulan * sisaHari
  const mandiri = kota.mandiri + sc.mandiri * sisaHari
  const kuota = Math.max(kota.tpa, sc.kuota) // yang telanjur dibuang tetap dihitung
  const selisih = timbulan - kuota - mandiri
  return { timbulan, mandiri, kuota, tertangani: Math.min(timbulan, kuota + mandiri), defisit: Math.max(0, selisih), sisa: Math.max(0, -selisih) }
}
export { HEX, statusOf, jarakCm }
