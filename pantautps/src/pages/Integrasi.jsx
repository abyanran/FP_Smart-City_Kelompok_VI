import { useState } from 'react'
import { Check, Cpu, Layers, Radio, Server, TriangleAlert, Users } from 'lucide-react'
import { jarakCm, useSim } from '../store/sim.js'
import { SUMBER } from '../data/tps.js'
import { INTEGRASI_PRODUKSI } from '../lib/iotAdapter.js'
import { iso, n1, pct } from '../lib/fmt.js'

const IKON_LAPIS = [Cpu, Radio, Server, Users]

export default function Integrasi() {
  const [a, setA] = useState('sensor')
  const now = useSim((s) => Math.floor(s.now / 15) * 15)
  const t = useSim((s) => s.tps[6])
  const timbangan = useSim((s) => s.timbangan)
  const recContoh = timbangan[0]
  const s = SUMBER.find((x) => x.id === a) || SUMBER[0]

  const mentah = {
    sensor: [
      ['device_id', t.sensors[0].id],
      ['model', 'Milesight EM400-UDL'],
      ['distance_cm', t.sensors[0].jarakCm],
      ['fill_pct', Math.round(t.sensors[0].level * 100)],
      ['bat_pct', Math.round(t.sensors[0].baterai)],
      ['gateway', t.gatewayId],
    ],
    uc300: [
      ['device_id', recContoh?.deviceId || t.uc300.id],
      ['protokol', 'RS485 → LoRaWAN AS923-2'],
      ['berat_kg', recContoh?.beratKg ?? 84.5],
      ['kategori_petugas', recContoh?.kategori ?? 'organik'],
      ['status_konfirmasi', recContoh?.status ?? 'dikonfirmasi'],
    ],
    dlh: [
      ['NoPol', 'D 8412 SIM'],
      ['Tonase_Residu', '6,0'],
      ['Sumber', 'WIS DLH (Jembatan Timbang TPA)'],
      ['Tgl Buang', '30/11/26'],
    ],
    kec: [
      ['Nama TPS', 'tps bdg kulon'],
      ['Vol (m3)', '± 41'],
      ['Tanggal', 'Senin kemarin'],
    ],
    bank: [
      ['Unit', 'BS Melati (contoh)'],
      ['Berat_Anorganik', '128,5 kg'],
      ['Minggu ke', '48'],
    ],
  }[a]

  const baku = {
    sensor: [
      ['kode_tps', '3273-TPS-07'],
      ['waktu', iso(now)],
      ['isi_persen', Math.round(t.level * 100)],
      ['berat_ton', n1(t.level * t.cap)],
      ['sumber', 'em400_udl_simulasi'],
      ['mutu', 'terukur (simulasi)'],
    ],
    uc300: [
      ['kode_tps', recContoh?.tpsId || 'TPS-07'],
      ['waktu', iso(now)],
      ['kategori', recContoh?.kategori ?? 'organik'],
      ['berat_kg', recContoh?.beratKg ?? 84.5],
      ['sumber', 'uc300_simulasi'],
      ['mutu', recContoh?.status === 'dikonfirmasi' ? 'terkonfirmasi' : 'menunggu_konfirmasi'],
    ],
    dlh: [
      ['kode_tps', '3273-TPS-07'],
      ['waktu', '2026-11-30T07:40:00+07:00'],
      ['kategori', 'residu'],
      ['berat_ton', '6,0'],
      ['sumber', 'wis_dlh'],
      ['mutu', 'tercocokkan (simulasi)'],
    ],
    kec: [
      ['kode_tps', '3273-TPS-07'],
      ['waktu', '2026-11-29T00:00:00+07:00'],
      ['isi_persen', null],
      ['berat_ton', '10,3'],
      ['sumber', 'kecamatan'],
      ['mutu', 'perkiraan'],
    ],
    bank: [
      ['kode_tps', null],
      ['waktu', '2026-11-29T00:00:00+07:00'],
      ['kategori', 'anorganik'],
      ['berat_ton', '0,13'],
      ['sumber', 'bank_sampah'],
      ['mutu', 'terukur'],
    ],
  }[a]

  return (
    <>
      <div className="judul-hal">
        <div>
          <h1>Arsitektur IoT &amp; Satu Data</h1>
          <p className="redup">Evaluasi arsitektur Paket T2.3 (Private LoRaWAN + Open-Source IoT Platform) serta penyeragaman data sesuai Perpres 39/2019.</p>
        </div>
        <span className="pill-simulasi">Adapter Simulasi Aktif · Infrastruktur Produksi Siap Integrasi</span>
      </div>

      {/* Arsitektur IoT 4 Lapisan + Pengguna (Mengacu Gambar Referensi Pertama) */}
      <section className="kartu">
        <header className="baris-judul">
          <div>
            <h2><Layers size={17} style={{ verticalAlign: 'middle', marginRight: 6 }} />Arsitektur Sistem IoT PantauTPS (Paket T2.3)</h2>
            <p className="redup">Prototype saat ini memakai lapisan adapter simulasi (`src/lib/iotAdapter.js`) agar tetap ringan tanpa memaksakan server ChirpStack, ThingsBoard, dan PostgreSQL di sisi klien, sembari menjaga kontrak data siap dihubungkan ke infrastruktur produksi.</p>
          </div>
        </header>

        <div className="arsi-grid">
          {INTEGRASI_PRODUKSI.lapisan.map((lap, idx) => {
            const Icon = IKON_LAPIS[idx] || Layers
            return (
              <div key={lap.tahap} className={`arsi-kolom arsi-${idx}`}>
                <header>
                  <Icon size={17} />
                  <h3>{lap.tahap}</h3>
                </header>
                <ul>
                  {lap.komponen.map((k) => (
                    <li key={k.nama}>
                      <div className="arsi-head">
                        <b>{k.nama}</b>
                        <span className={`badge-st ${k.status.includes('Diimplementasikan') || k.status.includes('aktif') ? 'b-ok' : k.status.includes('Logika') || k.status.includes('Simulasi') ? 'b-warn' : 'b-info'}`}>
                          {k.status}
                        </span>
                      </div>
                      <p>{k.detail}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
        <p className="redup kecil" style={{ marginTop: 12 }}>
          Catatan transparansi: Sensor EM400-UDL, Timbangan + UC300, Gateway UG65, ChirpStack v4, ThingsBoard CE, PostgreSQL, notifikasi Telegram/Email, dan API WIS DLH <b>belum terhubung ke perangkat keras atau server eksternal nyata</b> pada prototype ini. Seluruh alur telemetri, ambang alert, dan pencocokan dijalankan melalui adapter simulasi lokal.
        </p>
      </section>

      {/* Penyeragaman Satu Data */}
      <div className="alir">
        <div className="sumber-daftar">
          {SUMBER.map((x) => (
            <button key={x.id} aria-pressed={a === x.id} onClick={() => setA(x.id)}>
              <b>{x.nama}</b><span>{x.pihak}, {x.irama.toLowerCase()}</span>
              <em><i style={{ width: pct(x.lengkap) }} /></em><small>Kelengkapan {pct(x.lengkap)}</small>
            </button>
          ))}
        </div>
        <svg className="alir-garis" viewBox="0 0 120 460" preserveAspectRatio="none" aria-hidden="true">
          {SUMBER.map((x, i) => {
            const y = 46 + i * 92
            const d = `M0 ${y}C60 ${y} 60 230 120 230`
            return (
              <g key={x.id}>
                <path d={d} fill="none" stroke={x.id === a ? 'var(--kuning-tua)' : 'var(--line-2)'} strokeWidth={x.id === a ? 3 : 1.5} vectorEffect="non-scaling-stroke" />
                {x.id === a && (
                  <circle r="5" fill="var(--kuning-tua)">
                    <animateMotion dur="1.4s" repeatCount="indefinite" path={d} />
                  </circle>
                )}
              </g>
            )
          })}
        </svg>
        <div className="kartu ubah">
          <div><h2>Dari {s.pihak}</h2><dl className="kv">{mentah.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>
          <div><h2>Menjadi catatan baku</h2><dl className="kv baku">{baku.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v ?? <em>kosong</em>}</dd></div>)}</dl></div>
        </div>
      </div>

      <div className="kartu tabel-bungkus">
        <table className="tabel">
          <caption>Pemeriksaan mutu &amp; kesiapan integrasi (simulasi)</caption>
          <thead><tr><th>Sumber</th><th>Kode TPS baku</th><th>Waktu baku</th><th>Satuan berat</th><th>Kelengkapan</th></tr></thead>
          <tbody>
            {SUMBER.map((x) => {
              const L = (ok, n) => <span className={`st st-${ok ? 'good' : 'serious'}`}>{ok ? <Check size={15} /> : <TriangleAlert size={15} />} {n}</span>
              return (
                <tr key={x.id}>
                  <td><b>{x.nama}</b></td>
                  <td>{L(x.id !== 'bank', x.id === 'bank' ? 'Belum dipetakan' : 'Sesuai')}</td>
                  <td>{L(x.id !== 'kec', x.id === 'kec' ? 'Perlu dirapikan' : 'Sesuai')}</td>
                  <td>{L(x.id !== 'kec', x.id === 'kec' ? 'Konversi dari m³' : 'Sesuai')}</td>
                  <td>{pct(x.lengkap)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}
