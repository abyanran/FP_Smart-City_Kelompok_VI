import { create } from 'zustand'
import { TPS0, KOTA, HEX, statusOf, jarakCm, PUL } from '../data/tps.js'
import { km } from '../lib/route.js'
import { rng } from '../lib/fmt.js'
import { diagnosa, mati, terapkan } from '../lib/diag.js'
import {
  DAFTAR_KATEGORI,
  hitungLevelSensor,
  hitungLevelTps,
  jarakEM400,
  simulasiBacaanUC300,
} from '../lib/iotAdapter.js'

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
  { id: 'LP-1041', jenis: 'TPS penuh', kec: 'Babakan Ciparay', teks: 'Sampah sudah keluar dari area residu sejak subuh, menutup setengah jalan.', t: 372, status: 'dijadwalkan', lat: -6.9408, lng: 107.5745 },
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
let timbangSeq = 1000
let rand = rng(7)
// Muatan satu penugasan (ton). Kuota dibagi rata sepanjang jam kerja 04.30-22.00.
const MUATAN = 6
const mnt = (m) => ((m % DAY) + DAY) % DAY
const jatah = (m) => Math.min(1, Math.max(0, (mnt(m) - 250) / 1010))

const alertOf = (t, kind, tps, lv, extra = {}) => ({
  id: ++seq,
  t,
  kind,
  tpsId: tps?.id,
  nama: tps?.nama,
  level: lv,
  latensi: +(0.6 + rand() * rand() * 7).toFixed(1),
  baca: false,
  status: ['hampir', 'penuh', 'tolak', 'kuota80', 'kuota100'].includes(kind) ? 'active' : 'resolved',
  ditanganiOleh: null,
  waktuAkui: null,
  waktuSelesai: null,
  ...extra,
})

function sinkronkanSensor(tps, now, lapor) {
  const sensors = tps.sensors.map((sn, idx) => {
    const lv = hitungLevelSensor(tps.zona, sn.areaPantau)
    return {
      ...sn,
      level: lv,
      jarakCm: jarakEM400(lv),
      baterai: Math.max(0, idx === 0 ? Math.min(100, tps.baterai + 2) : Math.max(0, tps.baterai - 3)),
      rssi: idx === 0 ? tps.rssi : tps.rssi - 2,
      status: mati(tps) ? 'gangguan' : 'simulasi',
      terakhir: lapor && !mati(tps) ? now : sn.terakhir,
    }
  })
  return sensors
}

// Satu langkah simulasi (dt dalam menit).
function step(s, dt) {
  const sc = s.sc
  const ambang = s.ambangPenuh ?? 0.8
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
    const bersihTon = buang - olah

    if (mati(t)) {
      const nextNyata = Math.min(1.3, (t.nyata ?? t.level) + bersihTon / t.cap)
      return {
        ...t,
        nyata: nextNyata,
        baterai: Math.max(0, t.baterai - dt * (t.kuras ?? 0.0004)),
        sensors: t.sensors.map((sn) => ({ ...sn, status: 'gangguan' })),
      }
    }

    // Distribusikan tambahan ke 3 zona fisik TPS
    const zonaBaru = {
      organik: { ...t.zona.organik },
      anorganik: { ...t.zona.anorganik },
      residu: { ...t.zona.residu },
    }
    const porsi = { organik: 0.44, anorganik: 0.28, residu: 0.28 }
    for (const k of DAFTAR_KATEGORI) {
      let zLv = zonaBaru[k].level + (bersihTon * porsi[k]) / zonaBaru[k].cap
      if (zLv > 1.3) {
        stacked += (zLv - 1.3) * zonaBaru[k].cap
        zLv = 1.3
      }
      zonaBaru[k].level = zLv
    }

    const level = hitungLevelTps(zonaBaru)
    const lapor = Math.floor(now / 15) !== Math.floor(s.now / 15)
    const nextBaterai = Math.max(0, t.baterai - dt * (t.kuras ?? 0.0004))

    // Evaluasi kedua sensor EM400-UDL terhadap ambang batas yang dapat dikonfigurasi
    const nextSensors = t.sensors.map((sn, idx) => {
      const nextLv = hitungLevelSensor(zonaBaru, sn.areaPantau)
      if (sn.level < ambang && nextLv >= ambang) {
        alerts.push(
          alertOf(now, 'hampir', t, nextLv, {
            sensorId: sn.id,
            lokasiSensor: sn.lokasi,
            areaPantau: sn.areaPantau,
            ambang,
          }),
        )
      }
      if (sn.level < 1 && nextLv >= 1) {
        alerts.push(
          alertOf(now, 'penuh', t, nextLv, {
            sensorId: sn.id,
            lokasiSensor: sn.lokasi,
            areaPantau: sn.areaPantau,
            ambang,
          }),
        )
      }
      return {
        ...sn,
        level: nextLv,
        jarakCm: jarakEM400(nextLv),
        baterai: Math.max(0, idx === 0 ? Math.min(100, nextBaterai + 2) : Math.max(0, nextBaterai - 3)),
        status: 'simulasi',
        terakhir: lapor ? now : sn.terakhir,
      }
    })

    return {
      ...t,
      zona: zonaBaru,
      level,
      sensors: nextSensors,
      terakhir: lapor ? now : t.terakhir,
      baterai: nextBaterai,
    }
  })

  if (hariBaru) kota.timbulan = kota.mandiri = 0

  // Truk yang sudah tiba memuat selama kuota TPA masih ada.
  const sibuk = new Set()
  for (const k of s.trucks) {
    if (now >= k.t1) {
      const i = tps.findIndex((t) => t.id === k.tpsId)
      const t = tps[i]
      const muat = Math.min(k.ton, Math.max(0, (t.level - 0.04) * t.cap))
      const boleh = Math.min(muat, Math.max(0, sc.kuota - kota.tpa))
      kota.tpa += boleh
      if (boleh > 0.5) {
        const faktorKurang = Math.max(0.05, 1 - boleh / Math.max(0.1, t.level * t.cap))
        const zonaBaru = {
          organik: { ...t.zona.organik, level: Math.max(0.05, t.zona.organik.level * faktorKurang) },
          anorganik: { ...t.zona.anorganik, level: Math.max(0.05, t.zona.anorganik.level * faktorKurang) },
          residu: { ...t.zona.residu, level: Math.max(0.04, t.zona.residu.level * Math.max(0.05, faktorKurang - 0.08)) },
        }
        const tBaru = {
          ...t,
          zona: zonaBaru,
          level: hitungLevelTps(zonaBaru),
          ...(t.nyata != null ? { nyata: Math.max(0, t.nyata - boleh / t.cap) } : {}),
          angkut: now,
        }
        tBaru.sensors = sinkronkanSensor(tBaru, now, false)
        tps[i] = tBaru
      }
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
    trucks.push({
      id: `D 8${String(100 + s.plat.n).padStart(3, '0')} SIM`,
      tpsId: t.id,
      t0: now,
      t1: now + 22 + (km(PUL, t) / 18) * 60 + (s.plat.n % 13),
      ton: Math.min(MUATAN, t.level * t.cap),
    })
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
    now,
    tps,
    trucks,
    tugas,
    kota,
    stacked,
    kuotaAlert,
    alerts: alerts.length ? [...alerts.reverse(), ...s.alerts].slice(0, 140) : s.alerts,
  }
}

const PETUGAS_CONTOH = [
  'Rudi Santoso',
  'Dedi Kurniawan',
  'Siti Rahmawati',
  'Agus Permana',
  'Nadia Putri',
]

function seedTimbangan(tpsList, now) {
  const r = rng(300)
  const list = []
  // 28 catatan resmi terkonfirmasi dari beberapa TPS untuk mengisi statistik & siklus sirkular
  for (let i = 0; i < 28; i++) {
    const t = tpsList[i % 12]
    const katRoll = r()
    const kategori = katRoll < 0.48 ? 'organik' : katRoll < 0.77 ? 'anorganik' : 'residu'
    const beratKg = Math.round((45 + r() * 195) * 10) / 10
    const waktu = now - Math.round((i + 1) * 18 + r() * 14)
    const id = `TMB-${++timbangSeq}`
    list.push({
      id,
      tpsId: t.id,
      tpsNama: t.nama,
      kategori,
      kategoriAwal: kategori,
      beratKg,
      waktu,
      deviceId: t.uc300.id,
      gatewayId: t.gatewayId,
      petugas: PETUGAS_CONTOH[i % PETUGAS_CONTOH.length],
      status: 'dikonfirmasi',
      sumber: 'simulasi-uc300',
      wisCocok: kategori === 'residu' ? (i % 3 === 0 ? 'menunggu_wis' : 'tercocokkan') : null,
      waktuKonfirmasi: waktu + 2,
    })
  }
  // 4 catatan sementara dari UC300 yang menunggu pemeriksaan & konfirmasi kategori petugas
  for (let i = 0; i < 4; i++) {
    const t = tpsList[(i * 2) % 10]
    const kat = DAFTAR_KATEGORI[i % 3]
    const beratKg = Math.round((32 + r() * 110) * 10) / 10
    const waktu = now - Math.round((i + 1) * 6)
    list.unshift({
      id: `TMB-${++timbangSeq}`,
      tpsId: t.id,
      tpsNama: t.nama,
      kategori: kat,
      kategoriAwal: kat,
      beratKg,
      waktu,
      deviceId: t.uc300.id,
      gatewayId: t.gatewayId,
      petugas: PETUGAS_CONTOH[i % PETUGAS_CONTOH.length],
      status: 'menunggu',
      sumber: 'simulasi-uc300',
      wisCocok: kat === 'residu' ? 'menunggu_wis' : null,
      waktuKonfirmasi: null,
    })
  }
  return list.sort((a, b) => b.waktu - a.waktu)
}

const awal = () => {
  seq = 0
  timbangSeq = 1000
  rand = rng(7)
  let s = {
    now: -2 * DAY,
    sc: SKENARIO.normal,
    skenario: 'normal',
    ambangPenuh: 0.8,
    plat: { n: 3 },
    tps: TPS0.map((t) => ({
      ...t,
      zona: {
        organik: { ...t.zona.organik },
        anorganik: { ...t.zona.anorganik },
        residu: { ...t.zona.residu },
      },
      sensors: t.sensors.map((sn) => ({ ...sn, areaPantau: [...sn.areaPantau] })),
      uc300: { ...t.uc300 },
      hist: [],
      terakhir: 0,
      angkut: null,
    })),
    trucks: [],
    tugas: [],
    alerts: [],
    kota: { timbulan: 0, tpa: 0, mandiri: 0, jejak: [] },
    stacked: 0,
    kuotaAlert: 0,
  }
  // Pemanasan dua hari supaya riwayat, truk, dan peringatan sudah terisi.
  const longgar = { ...SKENARIO.normal, kuota: 1400 }
  while (s.now < 9 * 60 + 40) s = { ...s, ...step({ ...s, sc: s.now < 0 ? longgar : SKENARIO.normal }, 5) }

  // Sebar kondisi awal supaya demo langsung menampilkan semua status.
  const sebar = rng(41)
  s.tps = s.tps.map((t) => {
    const f = Math.min(1.12 / Math.max(0.1, t.level), 0.45 + sebar() * 1.25)
    const zona = {
      organik: { ...t.zona.organik, level: Math.min(1.18, t.zona.organik.level * f * (0.9 + sebar() * 0.2)) },
      anorganik: { ...t.zona.anorganik, level: Math.min(1.15, t.zona.anorganik.level * f * (0.9 + sebar() * 0.2)) },
      residu: { ...t.zona.residu, level: Math.min(1.2, t.zona.residu.level * f * (0.92 + sebar() * 0.2)) },
    }
    const nextT = {
      ...t,
      zona,
      level: hitungLevelTps(zona),
      hist: t.hist.map((h) => ({ ...h, level: Math.min(1.2, h.level * f) })),
    }
    nextT.sensors = sinkronkanSensor(nextT, s.now, true)
    return nextT
  })

  // Seed data penimbangan UC300 dan sinkronkan akumulasi beratKg resmi ke zona TPS
  const timbangan = seedTimbangan(s.tps, s.now)
  const beratPerTps = {}
  for (const rec of timbangan) {
    if (rec.status !== 'dikonfirmasi') continue
    beratPerTps[rec.tpsId] ||= { organik: 0, anorganik: 0, residu: 0 }
    beratPerTps[rec.tpsId][rec.kategori] += rec.beratKg
  }
  s.tps = s.tps.map((t) => {
    const b = beratPerTps[t.id]
    if (!b) return t
    return {
      ...t,
      uc300: { ...t.uc300, terakhir: s.now - 12 },
      zona: {
        organik: { ...t.zona.organik, beratKg: +b.organik.toFixed(1) },
        anorganik: { ...t.zona.anorganik, beratKg: +b.anorganik.toFixed(1) },
        residu: { ...t.zona.residu, beratKg: +b.residu.toFixed(1) },
      },
    }
  })

  // Beberapa perangkat sengaja diberi gangguan supaya halaman Perawatan ada isinya (simulasi).
  const rusak = {
    'TPS-06': (t) => ({
      gangguan: 'offline',
      terakhir: s.now - 190,
      level: t.hist.at(-7)?.level ?? t.level,
      nyata: t.level,
      sensors: t.sensors.map((sn) => ({ ...sn, status: 'gangguan', terakhir: s.now - 190 })),
    }),
    'TPS-12': (t) => ({ baterai: 13, sensors: t.sensors.map((sn) => ({ ...sn, baterai: 13 })) }),
    'TPS-04': (t) => ({ baterai: 7, kuras: 0.012, sensors: t.sensors.map((sn) => ({ ...sn, baterai: 7 })) }),
    'TPS-21': (t) => ({ rssi: -113, sensors: t.sensors.map((sn) => ({ ...sn, rssi: -113 })) }),
  }
  s.tps = s.tps.map((t) => (rusak[t.id] ? { ...t, ...rusak[t.id](t) } : t))

  // Buat alert EM400-UDL awal untuk sensor yang sudah melewati ambang 80%
  for (const t of s.tps) {
    for (const sn of t.sensors) {
      if (sn.level >= s.ambangPenuh) {
        s.alerts = [
          alertOf(s.now - Math.round(sebar() * 55), sn.level >= 1 ? 'penuh' : 'hampir', t, sn.level, {
            sensorId: sn.id,
            lokasiSensor: sn.lokasi,
            areaPantau: sn.areaPantau,
            ambang: s.ambangPenuh,
          }),
          ...s.alerts,
        ]
      }
    }
  }
  s.alerts = s.alerts
    .sort((a, b) => b.t - a.t)
    .slice(0, 90)
    .map((a, i) => ({
      ...a,
      baca: i > 4,
      status: a.status === 'active' && i > 8 ? 'acknowledged' : a.status,
    }))

  return { ...s, timbangan, stacked: 0 }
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
    const baru = st.alerts.filter((a) => a.id > before && ['hampir', 'penuh', 'kuota80', 'kuota100'].includes(a.kind))
    const { now, tps, trucks, tugas, kota, stacked, kuotaAlert, alerts } = st
    set({
      now,
      tps,
      trucks,
      tugas,
      kota,
      stacked,
      kuotaAlert,
      alerts,
      ...(baru.length ? { toasts: [...s.toasts, ...baru.slice(0, 2).map((a) => ({ key: 'a' + a.id, alert: a }))].slice(-3) } : {}),
    })
  },
  setKecepatan: (k) => set({ kecepatan: k }),
  setSkenario: (k) => set({ skenario: k, sc: SKENARIO[k], stacked: 0, kuotaAlert: 0 }),
  setAmbangPenuh: (nilai) => {
    const ambangPenuh = Math.min(0.98, Math.max(0.5, Number(nilai) || 0.8))
    set((s) => {
      const baru = []
      for (const t of s.tps) {
        if (mati(t)) continue
        for (const sn of t.sensors) {
          const sudahAda = s.alerts.some((a) => a.sensorId === sn.id && a.status === 'active')
          if (sn.level >= ambangPenuh && !sudahAda) {
            baru.push(
              alertOf(s.now, sn.level >= 1 ? 'penuh' : 'hampir', t, sn.level, {
                sensorId: sn.id,
                lokasiSensor: sn.lokasi,
                areaPantau: sn.areaPantau,
                ambang: ambangPenuh,
              }),
            )
          }
        }
      }
      return {
        ambangPenuh,
        alerts: baru.length ? [...baru, ...s.alerts].slice(0, 140) : s.alerts,
        toasts: [
          ...s.toasts,
          {
            key: 'amb' + Date.now(),
            teks: `Ambang batas alert diatur ke ${Math.round(ambangPenuh * 100)}%`,
            sub: baru.length ? `${baru.length} peringatan sensor EM400-UDL baru dibuat` : 'Semua sensor dievaluasi ulang',
          },
        ].slice(-3),
      }
    })
  },
  reset: () => set({ ...awal(), kecepatan: 1, toasts: [], rawat: [] }),

  // Konfigurasi fleksibel area pemantauan untuk masing-masing sensor EM400-UDL
  konfigurasiSensor: (tpsId, sensorId, areaPantau) =>
    set((s) => {
      const valid = areaPantau.length ? areaPantau : ['organik']
      return {
        tps: s.tps.map((t) => {
          if (t.id !== tpsId) return t
          const sensors = t.sensors.map((sn) => {
            if (sn.id !== sensorId) return sn
            const lv = hitungLevelSensor(t.zona, valid)
            return { ...sn, areaPantau: valid, level: lv, jarakCm: jarakEM400(lv) }
          })
          return { ...t, sensors }
        }),
        toasts: [...s.toasts, { key: 'cfg' + Date.now(), teks: 'Konfigurasi sensor diperbarui', sub: `${sensorId} memantau ${valid.join(', ')}` }].slice(-3),
      }
    }),

  // Simulasi pembacaan langsung sensor EM400-UDL (untuk pengujian threshold & alert)
  simulasiBacaanSensor: (tpsId, sensorId, targetLevel) =>
    set((s) => {
      const lvBaru = Math.min(1.15, Math.max(0.05, Number(targetLevel)))
      const t = s.tps.find((x) => x.id === tpsId)
      if (!t) return {}
      const sn = t.sensors.find((x) => x.id === sensorId)
      if (!sn) return {}
      const zonaBaru = {
        organik: { ...t.zona.organik },
        anorganik: { ...t.zona.anorganik },
        residu: { ...t.zona.residu },
      }
      for (const k of sn.areaPantau) {
        if (zonaBaru[k]) zonaBaru[k].level = lvBaru
      }
      const nextT = {
        ...t,
        zona: zonaBaru,
        level: hitungLevelTps(zonaBaru),
        terakhir: s.now,
      }
      nextT.sensors = sinkronkanSensor(nextT, s.now, true)
      const snBaru = nextT.sensors.find((x) => x.id === sensorId)

      let nextAlerts = s.alerts
      let newToast = { key: 'em' + Date.now(), teks: `Uplink ${sensorId} (simulasi)`, sub: `${t.nama}: kepenuhan ${Math.round(snBaru.level * 100)}% (${snBaru.jarakCm} cm)` }
      if (snBaru.level >= s.ambangPenuh) {
        const a = alertOf(s.now, snBaru.level >= 1 ? 'penuh' : 'hampir', nextT, snBaru.level, {
          sensorId: snBaru.id,
          lokasiSensor: snBaru.lokasi,
          areaPantau: snBaru.areaPantau,
          ambang: s.ambangPenuh,
        })
        nextAlerts = [a, ...s.alerts].slice(0, 140)
        newToast = { key: 'ema' + a.id, alert: a }
      }
      return {
        tps: s.tps.map((x) => (x.id === tpsId ? nextT : x)),
        alerts: nextAlerts,
        toasts: [...s.toasts, newToast].slice(-3),
      }
    }),

  // Lifecycle alert: Active -> Acknowledged -> Resolved
  akuiAlert: (id, petugas = 'Petugas Lapangan') =>
    set((s) => ({
      alerts: s.alerts.map((a) =>
        a.id === id ? { ...a, status: 'acknowledged', baca: true, ditanganiOleh: petugas, waktuAkui: s.now } : a,
      ),
      toasts: [...s.toasts, { key: 'ack' + Date.now(), teks: 'Peringatan diakui (Acknowledged)', sub: `Ditangani oleh ${petugas}` }].slice(-3),
    })),

  selesaikanAlert: (id, petugas = 'Petugas Lapangan') =>
    set((s) => ({
      alerts: s.alerts.map((a) =>
        a.id === id
          ? { ...a, status: 'resolved', baca: true, ditanganiOleh: a.ditanganiOleh || petugas, waktuSelesai: s.now }
          : a,
      ),
      toasts: [...s.toasts, { key: 'res' + Date.now(), teks: 'Peringatan diselesaikan (Resolved)', sub: `Ditutup oleh ${petugas}` }].slice(-3),
    })),

  // Sistem Penimbangan Semi-Manual: Timbangan Digital + Milesight UC300
  terimaTimbanganUC300: (tpsId, opts = {}) => {
    const s = get()
    const tps = s.tps.find((x) => x.id === tpsId) || s.tps[0]
    const payload = simulasiBacaanUC300({ tps, now: s.now, ...opts })
    const rec = { ...payload, id: `TMB-${++timbangSeq}` }
    set({
      timbangan: [rec, ...s.timbangan].slice(0, 200),
      tps: s.tps.map((x) => (x.id === tps.id ? { ...x, uc300: { ...x.uc300, terakhir: s.now } } : x)),
      toasts: [
        ...s.toasts,
        {
          key: 'uc' + Date.now(),
          teks: `Timbangan UC300 masuk: ${rec.beratKg} kg`,
          sub: `${tps.nama} (${rec.deviceId}) · Menunggu konfirmasi kategori`,
        },
      ].slice(-3),
    })
    return rec
  },

  konfirmasiTimbangan: (id, { kategori, petugas } = {}) =>
    set((s) => {
      const rec = s.timbangan.find((r) => r.id === id)
      if (!rec || rec.status === 'dikonfirmasi') return {}
      const katFinal = kategori || rec.kategori
      const opFinal = petugas || rec.petugas
      const updatedRec = {
        ...rec,
        kategori: katFinal,
        petugas: opFinal,
        status: 'dikonfirmasi',
        waktuKonfirmasi: s.now,
        wisCocok: katFinal === 'residu' ? 'menunggu_wis' : null,
      }
      const tambahTon = rec.beratKg / 1000
      const nextTps = s.tps.map((t) => {
        if (t.id !== rec.tpsId) return t
        const z = t.zona[katFinal]
        const zonaBaru = {
          ...t.zona,
          [katFinal]: {
            ...z,
            beratKg: +(z.beratKg + rec.beratKg).toFixed(1),
            level: Math.min(1.25, z.level + tambahTon / Math.max(0.5, z.cap)),
          },
        }
        const tBaru = { ...t, zona: zonaBaru, level: hitungLevelTps(zonaBaru) }
        tBaru.sensors = sinkronkanSensor(tBaru, s.now, false)
        return tBaru
      })
      return {
        timbangan: s.timbangan.map((r) => (r.id === id ? updatedRec : r)),
        tps: nextTps,
        toasts: [
          ...s.toasts,
          {
            key: 'kfm' + Date.now(),
            teks: `Data timbangan ${rec.id} dikonfirmasi`,
            sub: `${rec.beratKg} kg · ${katFinal.toUpperCase()} (${rec.tpsNama}) masuk statistik resmi`,
          },
        ].slice(-3),
      }
    }),

  cocokkanWIS: (id) =>
    set((s) => ({
      timbangan: s.timbangan.map((r) => (r.id === id && r.kategori === 'residu' ? { ...r, wisCocok: 'tercocokkan' } : r)),
      toasts: [...s.toasts, { key: 'wis' + Date.now(), teks: 'Residu dicocokkan dengan WIS DLH', sub: `Catatan ${id} terverifikasi (simulasi)` }].slice(-3),
    })),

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
        tps: s.tps.map((x) => {
          if (x.id !== id || !ok) return x
          const faktor = Math.max(0.06, 1 - boleh / Math.max(0.1, x.level * x.cap))
          const zona = {
            organik: { ...x.zona.organik, level: Math.max(0.05, x.zona.organik.level * faktor) },
            anorganik: { ...x.zona.anorganik, level: Math.max(0.05, x.zona.anorganik.level * faktor) },
            residu: { ...x.zona.residu, level: Math.max(0.04, x.zona.residu.level * Math.max(0.04, faktor - 0.08)) },
          }
          const nextX = { ...x, zona, level: hitungLevelTps(zona), angkut: s.now }
          nextX.sensors = sinkronkanSensor(nextX, s.now, false)
          return nextX
        }),
        trucks: s.trucks.filter((k) => k.tpsId !== id),
        tugas: s.tugas.filter((x) => x !== id),
        kota: { ...s.kota, tpa: s.kota.tpa + boleh },
        alerts: [{ ...alertOf(s.now, ok ? 'angkut' : 'tolak', t, t.level), ton: boleh }, ...s.alerts],
      }
    }),
  buatRawat: (tpsId, kode, judul) =>
    set((s) =>
      s.rawat.some((r) => r.tpsId === tpsId && r.kode === kode && r.status !== 'selesai')
        ? {}
        : {
            rawat: [{ id: 'WO-' + (101 + s.rawat.length), tpsId, kode, judul, status: 'dibuat', t: s.now, log: [] }, ...s.rawat],
            toasts: [...s.toasts, { key: 'w' + Date.now(), teks: 'Tugas perawatan dibuat', sub: `${s.tps.find((t) => t.id === tpsId).nama}: ${judul}` }].slice(-3),
          },
    ),
  mulaiRawat: (id) => set((s) => ({ rawat: s.rawat.map((r) => (r.id === id ? { ...r, status: 'dikerjakan', mulai: s.now } : r)) })),
  selesaiRawat: (id, tindakan) =>
    set((s) => {
      const r = s.rawat.find((x) => x.id === id)
      const t0 = s.tps.find((x) => x.id === r.tpsId)
      const t1 = terapkan(t0, r.kode, tindakan, s.now)
      t1.sensors = sinkronkanSensor(t1, s.now, !mati(t1))
      const pulih = !diagnosa(t1, s.now).some((m) => m.kode === r.kode)
      return {
        tps: s.tps.map((x) => (x.id === r.tpsId ? t1 : x)),
        rawat: s.rawat.map((x) =>
          x.id === id
            ? { ...x, status: pulih ? 'selesai' : 'dikerjakan', selesai: pulih ? s.now : undefined, log: [...x.log, { t: s.now, tindakan, pulih }] }
            : x,
        ),
        toasts: [
          ...s.toasts,
          {
            key: 'w' + Date.now(),
            teks: pulih ? 'Perangkat pulih' : 'Masalah belum teratasi',
            sub: pulih ? t0.nama : `${t0.nama}: tindakan itu belum menyelesaikan penyebabnya`,
          },
        ].slice(-3),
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
  hampir: (a) => [
    `${a.nama}${a.sensorId ? ` · ${a.sensorId}` : ''} melewati ambang`,
    `Kepenuhan ${Math.floor(a.level * 100 + 1e-6)}%${a.lokasiSensor ? ` (${a.lokasiSensor})` : ''}. Ambang ${Math.round((a.ambang ?? 0.8) * 100)}%.`,
    'serious',
  ],
  penuh: (a) => [
    `${a.nama}${a.sensorId ? ` · ${a.sensorId}` : ''} penuh`,
    `Kepenuhan ${Math.floor(a.level * 100 + 1e-6)}%${a.lokasiSensor ? ` (${a.lokasiSensor})` : ''}. Segera tindak lanjuti.`,
    'critical',
  ],
  angkut: (a) => [`${a.nama} selesai diangkut`, `${(a.ton || 0).toFixed(1).replace('.', ',')} ton menuju Sarimukti.`, 'good'],
  tolak: (a) => [`${a.nama} gagal diangkut`, 'Kuota TPA hari ini sudah habis.', 'critical'],
  kuota80: () => ['Kuota TPA terpakai 80%', 'Sisa kuota untuk TPS paling penuh.', 'warning'],
  kuota100: () => ['Kuota TPA hari ini habis', 'Pengangkutan ditahan sampai pukul 00.00.', 'critical'],
}

export const proyeksi = ({ sc, kota, now }) => {
  const akhir = (Math.floor(now / DAY) + 1) * DAY
  let sisaHari = 0
  for (let m = now; m < akhir; m++) sisaHari += (diurnal(m) * Math.min(1, akhir - m)) / DAY
  const timbulan = kota.timbulan + KOTA.timbulan * sc.timbulan * sisaHari
  const mandiri = kota.mandiri + sc.mandiri * sisaHari
  const kuota = Math.max(kota.tpa, sc.kuota)
  const selisih = timbulan - kuota - mandiri
  return { timbulan, mandiri, kuota, tertangani: Math.min(timbulan, kuota + mandiri), defisit: Math.max(0, selisih), sisa: Math.max(0, -selisih) }
}
export { HEX, statusOf, jarakCm }
