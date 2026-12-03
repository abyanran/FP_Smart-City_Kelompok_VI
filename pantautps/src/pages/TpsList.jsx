import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowDown, ArrowUp, Download } from 'lucide-react'
import { Status } from '../components/ui.jsx'
import { HEX, jarakCm, statusOf, useSim } from '../store/sim.js'
import { STATUS } from '../data/tps.js'
import { lalu, n1, pct } from '../lib/fmt.js'
import { unduhCSV } from '../lib/csv.js'

const KOL = [['nama', 'TPS'], ['level', 'Isi'], ['status', 'Status'], ['ton', 'Muatan'], ['rate', 'Laju harian'], ['jarak', 'Jarak sensor'], ['baterai', 'Baterai'], ['terakhir', 'Data terakhir']]

export default function TpsList() {
  const tps = useSim((s) => s.tps)
  const now = useSim((s) => Math.floor(s.now))
  const [q, setQ] = useState('')
  const [f, setF] = useState('semua')
  const [urut, setUrut] = useState(['level', -1])
  const nav = useNavigate()
  const nilai = (t, k) => ({ status: t.level, ton: t.level * t.cap, jarak: jarakCm(t.level) })[k] ?? t[k]
  const baris = tps
    .filter((t) => (f === 'semua' || statusOf(t.level) === f) && t.nama.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (nilai(a, urut[0]) > nilai(b, urut[0]) ? 1 : -1) * urut[1])
  const csv = () => unduhCSV('pantautps-tps.csv', ['kode_tps', 'nama', 'isi_persen', 'muatan_ton', 'jarak_cm', 'baterai_persen'], baris.map((t) => [t.id, t.nama, Math.round(t.level * 100), (t.level * t.cap).toFixed(1), jarakCm(t.level), Math.round(t.baterai)]))
  return (
    <>
      <div className="judul-hal"><h1>Daftar TPS</h1><button className="btn btn-kecil btn-tipis" onClick={csv}><Download size={15} /> Unduh CSV</button></div>
      <div className="saring">
        <input className="isian" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama TPS" aria-label="Cari nama TPS" />
        <div className="seg" role="group" aria-label="Saring status">
          {[['semua', 'Semua'], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])].map(([k, n]) => (
            <button key={k} aria-pressed={f === k} onClick={() => setF(k)}>{n} <small>{k === 'semua' ? tps.length : tps.filter((t) => statusOf(t.level) === k).length}</small></button>
          ))}
        </div>
      </div>
      <div className="kartu tabel-bungkus">
        <table className="tabel">
          <thead><tr>{KOL.map(([k, n]) => (
            <th key={k} aria-sort={urut[0] === k ? (urut[1] > 0 ? 'ascending' : 'descending') : 'none'}>
              <button onClick={() => setUrut([k, urut[0] === k ? -urut[1] : -1])}>{n} {urut[0] === k && (urut[1] > 0 ? <ArrowUp size={13} /> : <ArrowDown size={13} />)}</button>
            </th>))}</tr></thead>
          <tbody>
            {baris.map((t) => (
              <tr key={t.id} tabIndex={0} onClick={() => nav(`/dasbor/tps/${t.id}`)} onKeyDown={(e) => e.key === 'Enter' && nav(`/dasbor/tps/${t.id}`)}>
                <td><b>{t.nama}</b></td>
                <td><span className="isi-bar"><em><i style={{ width: `${Math.min(100, t.level * 100)}%`, background: HEX[statusOf(t.level)] }} /></em>{pct(t.level)}{now - t.terakhir > 60 && <small className="data-lama">data lama</small>}</span></td>
                <td><Status level={t.level} /></td>
                <td>{n1(t.level * t.cap)} ton</td><td>{n1(t.rate)} ton</td><td>{jarakCm(t.level)} cm</td><td>{Math.round(t.baterai)}%</td><td>{lalu(now, t.terakhir)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!baris.length && <p className="kosong">Tidak ada TPS yang cocok. Ubah kata kunci atau saringan status.</p>}
      </div>
    </>
  )
}
