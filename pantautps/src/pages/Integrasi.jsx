import { useState } from 'react'
import { Check, TriangleAlert } from 'lucide-react'
import { jarakCm, useSim } from '../store/sim.js'
import { SUMBER } from '../data/tps.js'
import { iso, n1, pct } from '../lib/fmt.js'

export default function Integrasi() {
  const [a, setA] = useState('sensor')
  const now = useSim((s) => Math.floor(s.now / 15) * 15)
  const t = useSim((s) => s.tps[6])
  const s = SUMBER.find((x) => x.id === a)
  const mentah = {
    sensor: [['dist_cm', jarakCm(t.level)], ['bat_pct', Math.round(t.baterai)], ['ts', Math.round(1796000000 + now * 60)]],
    dlh: [['NoPol', 'D 8412 SIM'], ['Tonase', '6,0'], ['Tgl Buang', '30/11/26']],
    kec: [['Nama TPS', 'tps bdg kulon'], ['Vol (m3)', '± 41'], ['Tanggal', 'Senin kemarin']],
    bank: [['Unit', 'BS Melati (contoh)'], ['Berat', '128,5 kg'], ['Minggu ke', '48']],
  }[a]
  const baku = {
    sensor: [['kode_tps', '3273-TPS-07'], ['waktu', iso(now)], ['isi_persen', Math.round(t.level * 100)], ['berat_ton', n1(t.level * t.cap)], ['sumber', 'sensor'], ['mutu', 'terukur']],
    dlh: [['kode_tps', '3273-TPS-07'], ['waktu', '2026-11-30T07:40:00+07:00'], ['isi_persen', null], ['berat_ton', '6,0'], ['sumber', 'dlh'], ['mutu', 'terukur']],
    kec: [['kode_tps', '3273-TPS-07'], ['waktu', '2026-11-29T00:00:00+07:00'], ['isi_persen', null], ['berat_ton', '10,3'], ['sumber', 'kecamatan'], ['mutu', 'perkiraan']],
    bank: [['kode_tps', null], ['waktu', '2026-11-29T00:00:00+07:00'], ['isi_persen', null], ['berat_ton', '0,1'], ['sumber', 'bank_sampah'], ['mutu', 'terukur']],
  }[a]
  return (
    <>
      <div className="judul-hal"><h1>Satu data</h1></div>
      <p className="pengantar">Empat sumber dengan format berbeda diubah menjadi satu catatan baku. Mengacu pada Perpres Nomor 39 Tahun 2019 tentang Satu Data Indonesia.</p>
      <div className="alir">
        <div className="sumber-daftar">
          {SUMBER.map((x) => (
            <button key={x.id} aria-pressed={a === x.id} onClick={() => setA(x.id)}>
              <b>{x.nama}</b><span>{x.pihak}, {x.irama.toLowerCase()}</span>
              <em><i style={{ width: pct(x.lengkap) }} /></em><small>Kelengkapan {pct(x.lengkap)}</small>
            </button>
          ))}
        </div>
        <svg className="alir-garis" viewBox="0 0 120 400" preserveAspectRatio="none" aria-hidden="true">
          {SUMBER.map((x, i) => {
            const y = 50 + i * 100, d = `M0 ${y}C60 ${y} 60 200 120 200`
            return <g key={x.id}><path d={d} fill="none" stroke={x.id === a ? 'var(--kuning-tua)' : 'var(--line-2)'} strokeWidth={x.id === a ? 3 : 1.5} vectorEffect="non-scaling-stroke" />{x.id === a && <circle r="5" fill="var(--kuning-tua)"><animateMotion dur="1.4s" repeatCount="indefinite" path={d} /></circle>}</g>
          })}
        </svg>
        <div className="kartu ubah">
          <div><h2>Dari {s.pihak}</h2><dl className="kv">{mentah.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>
          <div><h2>Menjadi catatan baku</h2><dl className="kv baku">{baku.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v ?? <em>kosong</em>}</dd></div>)}</dl></div>
        </div>
      </div>
      <div className="kartu tabel-bungkus">
        <table className="tabel">
          <caption>Pemeriksaan mutu (simulasi)</caption>
          <thead><tr><th>Sumber</th><th>Kode TPS baku</th><th>Waktu baku</th><th>Satuan ton</th><th>Kelengkapan</th></tr></thead>
          <tbody>{SUMBER.map((x) => {
            const L = (ok, n) => <span className={`st st-${ok ? 'good' : 'serious'}`}>{ok ? <Check size={15} /> : <TriangleAlert size={15} />} {n}</span>
            return <tr key={x.id}><td><b>{x.nama}</b></td><td>{L(x.id !== 'bank', x.id === 'bank' ? 'Belum dipetakan' : 'Sesuai')}</td><td>{L(x.id !== 'kec', x.id === 'kec' ? 'Perlu dirapikan' : 'Sesuai')}</td><td>{L(x.id !== 'kec', x.id === 'kec' ? 'Konversi dari m³' : 'Sesuai')}</td><td>{pct(x.lengkap)}</td></tr>
          })}</tbody>
        </table>
      </div>
    </>
  )
}
