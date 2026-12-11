import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowDown, ArrowUp, Download } from 'lucide-react'
import { Status } from '../components/ui.jsx'
import { HEX, statusOf, useSim } from '../store/sim.js'
import { STATUS } from '../data/tps.js'
import { KATEGORI } from '../lib/iotAdapter.js'
import { lalu, n0, n1, pct } from '../lib/fmt.js'
import { unduhCSV } from '../lib/csv.js'

const KOL = [
  ['nama', 'Fasilitas TPS'],
  ['level', 'Kepenuhan'],
  ['status', 'Status'],
  ['zona', '3 Zona (Org / Anorg / Res)'],
  ['sensors', '2× EM400-UDL'],
  ['ton', 'Muatan'],
  ['baterai', 'Baterai'],
  ['terakhir', 'Uplink'],
]

export default function TpsList() {
  const tps = useSim((s) => s.tps)
  const ambang = useSim((s) => s.ambangPenuh)
  const now = useSim((s) => Math.floor(s.now))
  const [q, setQ] = useState('')
  const [f, setF] = useState('semua')
  const [urut, setUrut] = useState(['level', -1])
  const nav = useNavigate()
  const nilai = (t, k) => ({ status: t.level, ton: t.level * t.cap, zona: t.zona.organik.level, sensors: Math.max(t.sensors[0].level, t.sensors[1].level) })[k] ?? t[k]
  const baris = tps
    .filter((t) => (f === 'semua' || statusOf(t.level, ambang) === f) && t.nama.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (nilai(a, urut[0]) > nilai(b, urut[0]) ? 1 : -1) * urut[1])
  const csv = () =>
    unduhCSV(
      'pantautps-tps.csv',
      ['kode_tps', 'nama', 'isi_persen', 'organik_pct', 'anorganik_pct', 'residu_pct', 'em400_a_pct', 'em400_b_pct', 'muatan_ton', 'baterai_persen'],
      baris.map((t) => [
        t.id,
        t.nama,
        Math.round(t.level * 100),
        Math.round(t.zona.organik.level * 100),
        Math.round(t.zona.anorganik.level * 100),
        Math.round(t.zona.residu.level * 100),
        Math.round(t.sensors[0].level * 100),
        Math.round(t.sensors[1].level * 100),
        (t.level * t.cap).toFixed(1),
        Math.round(t.baterai),
      ]),
    )
  return (
    <>
      <div className="judul-hal"><h1>Daftar Fasilitas TPS 3R</h1><button className="btn btn-kecil btn-tipis" onClick={csv}><Download size={15} /> Unduh CSV</button></div>
      <div className="saring">
        <input className="isian" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama TPS" aria-label="Cari nama TPS" />
        <div className="seg" role="group" aria-label="Saring status">
          {[['semua', 'Semua'], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])].map(([k, n]) => (
            <button key={k} aria-pressed={f === k} onClick={() => setF(k)}>{n} <small>{k === 'semua' ? tps.length : tps.filter((t) => statusOf(t.level, ambang) === k).length}</small></button>
          ))}
        </div>
      </div>
      <div className="kartu tabel-bungkus">
        <table className="tabel">
          <thead>
            <tr>
              {KOL.map(([k, n]) => (
                <th key={k} aria-sort={urut[0] === k ? (urut[1] > 0 ? 'ascending' : 'descending') : 'none'}>
                  <button onClick={() => setUrut([k, urut[0] === k ? -urut[1] : -1])}>{n} {urut[0] === k && (urut[1] > 0 ? <ArrowUp size={13} /> : <ArrowDown size={13} />)}</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {baris.map((t) => (
              <tr key={t.id} tabIndex={0} onClick={() => nav(`/dasbor/tps/${t.id}`)} onKeyDown={(e) => e.key === 'Enter' && nav(`/dasbor/tps/${t.id}`)}>
                <td><b>{t.nama}</b><br /><small className="redup mono">{t.id} · {t.uc300.id}</small></td>
                <td><span className="isi-bar"><em><i style={{ width: `${Math.min(100, t.level * 100)}%`, background: HEX[statusOf(t.level, ambang)] }} /></em>{pct(t.level)}{now - t.terakhir > 60 && <small className="data-lama">data lama</small>}</span></td>
                <td><Status level={t.level} /></td>
                <td>
                  <span className="mono" style={{ fontSize: '0.75rem' }}>
                    <b style={{ color: KATEGORI.organik.warna }}>{n0(t.zona.organik.level * 100)}%</b> / <b style={{ color: KATEGORI.anorganik.warna }}>{n0(t.zona.anorganik.level * 100)}%</b> / <b style={{ color: KATEGORI.residu.warna }}>{n0(t.zona.residu.level * 100)}%</b>
                  </span>
                </td>
                <td className="mono" style={{ fontSize: '0.75rem' }}>A: {pct(t.sensors[0].level)} · B: {pct(t.sensors[1].level)}</td>
                <td>{n1(t.level * t.cap)} ton</td>
                <td>{Math.round(t.baterai)}%</td>
                <td>{lalu(now, t.terakhir)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!baris.length && <p className="kosong">Tidak ada TPS yang cocok. Ubah kata kunci atau saringan status.</p>}
      </div>
    </>
  )
}
