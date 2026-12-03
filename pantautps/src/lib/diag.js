// Diagnosis kesehatan perangkat dari data yang dikirim sensor. Ambang adalah asumsi
// rancangan (belum diuji di lapangan): data hilang > 60 menit, baterai < 20%, sinyal < -105 dBm.
export const AMBANG = { hilang: 60, bateraiLemah: 20, bateraiKritis: 10, sinyal: -105, sinyalPutus: -115 }

// Perangkat mati bila baterai habis, sinyal terlalu lemah untuk mengirim, atau ditandai rusak (simulasi).
// Saat mati, dashboard berhenti menerima data dan hanya memegang bacaan terakhir.
export const mati = (t) => t.gangguan === 'offline' || t.baterai <= 0 || t.rssi < AMBANG.sinyalPutus

const T = {
  offline: [
    { k: 'cek_sim', label: 'Periksa kartu SIM dan jangkauan operator', selesai: true },
    { k: 'nyala_ulang', label: 'Nyalakan ulang perangkat', selesai: true },
    { k: 'bersih_sensor', label: 'Bersihkan sensor dan periksa dudukan', selesai: false },
  ],
  baterai: [
    { k: 'ganti_baterai', label: 'Ganti atau isi ulang baterai', selesai: true },
    { k: 'periksa_panel', label: 'Periksa panel surya dan kabelnya', selesai: false },
  ],
  sinyal: [
    { k: 'arah_antena', label: 'Ubah posisi atau arah antena', selesai: true },
    { k: 'bersih_sensor', label: 'Bersihkan sensor dan periksa dudukan', selesai: false },
  ],
}

// Mengembalikan daftar masalah; kosong berarti perangkat sehat.
export function diagnosa(t, now) {
  const m = []
  const sunyi = now - (t.terakhir ?? now)
  if (sunyi > AMBANG.hilang) m.push({ kode: 'offline', tingkat: 'kritis', judul: 'Tidak mengirim data', sebab: `${t.baterai <= 0 ? 'Baterai habis, perangkat mati. ' : t.rssi < AMBANG.sinyalPutus ? 'Sinyal terlalu lemah untuk mengirim data. ' : ''}Data terakhir ${Math.round(sunyi / 60 * 10) / 10 >= 1 ? `${(sunyi / 60).toFixed(1).replace('.', ',')} jam` : `${Math.round(sunyi)} menit`} lalu. Perangkat dijadwalkan mengirim tiap 15 menit.`, tindakan: T.offline })
  if (t.baterai < AMBANG.bateraiLemah) m.push({ kode: 'baterai', tingkat: t.baterai < AMBANG.bateraiKritis ? 'kritis' : 'perlu', judul: t.baterai <= 0 ? 'Baterai habis' : t.baterai < AMBANG.bateraiKritis ? 'Baterai hampir habis' : 'Baterai lemah', sebab: `Sisa baterai ${Math.round(t.baterai)}%.`, tindakan: T.baterai })
  if (t.rssi < AMBANG.sinyal) m.push({ kode: 'sinyal', tingkat: t.rssi < AMBANG.sinyalPutus ? 'kritis' : 'perlu', judul: t.rssi < AMBANG.sinyalPutus ? 'Sinyal NB-IoT putus' : 'Sinyal NB-IoT lemah', sebab: `Kekuatan sinyal ${Math.round(t.rssi)} dBm, di bawah batas ${AMBANG.sinyal} dBm.`, tindakan: T.sinyal })
  return m
}

// Efek tindakan pada perangkat simulasi. Tindakan yang tidak menyelesaikan penyebabnya tidak mengubah apa pun.
// Bila perangkat hidup lagi, bacaan yang tertahan (nyata) langsung menggantikan bacaan lama dan data masuk lagi.
export function terapkan(t, kode, tindakan, now) {
  if (!tindakan.some((k) => T[kode].find((x) => x.k === k)?.selesai)) return t
  let n = { ...t }
  if (kode === 'offline') n.gangguan = null
  if (kode === 'baterai') n.baterai = 100
  if (kode === 'sinyal') n.rssi = -92
  if (!mati(n)) {
    if (n.nyata != null) { n.level = n.nyata; n.nyata = undefined }
    if (t.nyata != null || kode === 'offline') n.terakhir = now
  }
  return n
}
