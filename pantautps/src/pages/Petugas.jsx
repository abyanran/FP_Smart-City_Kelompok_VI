import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Bell, Check, CheckCircle2, Scale, Truck } from 'lucide-react'
import { Ikon, Logo, Status } from '../components/ui.jsx'
import { HEX, PESAN, statusOf, useSim } from '../store/sim.js'
import { ALERT_STATUS, DAFTAR_KATEGORI, KATEGORI } from '../lib/iotAdapter.js'
import { jam, lalu, n0, n1, pct, tanggal } from '../lib/fmt.js'

export default function Petugas() {
  const [tab, setTab] = useState('timbang')
  const [baru, setBaru] = useState([])
  const [tpsPilih, setTpsPilih] = useState('TPS-01')
  const [operator, setOperator] = useState('Rudi Santoso')
  const [beratInput, setBeratInput] = useState('')
  const [katPilihMap, setKatPilihMap] = useState({})

  const tps = useSim((s) => s.tps)
  const trucks = useSim((s) => s.trucks)
  const now = useSim((s) => s.now)
  const kota = useSim((s) => s.kota)
  const sc = useSim((s) => s.sc)
  const ambang = useSim((s) => s.ambangPenuh)
  const alerts = useSim((s) => s.alerts)
  const timbangan = useSim((s) => s.timbangan)
  const selesaikan = useSim((s) => s.selesaikan)
  const terimaTimbanganUC300 = useSim((s) => s.terimaTimbanganUC300)
  const konfirmasiTimbangan = useSim((s) => s.konfirmasiTimbangan)
  const akuiAlert = useSim((s) => s.akuiAlert)
  const selesaikanAlert = useSim((s) => s.selesaikanAlert)

  const tugas = [...tps].filter((t) => t.level >= 0.7).sort((a, b) => b.level - a.level).slice(0, 8)
  const sisa = Math.max(0, sc.kuota - kota.tpa)
  const angkut = (t) => { selesaikan(t.id); setBaru([t.id, ...baru]) }

  const menunggu = timbangan.filter((r) => r.status === 'menunggu')
  const riwayat = timbangan.filter((r) => r.status === 'dikonfirmasi').slice(0, 10)
  const alertSensor = alerts.filter((a) => a.kind !== 'angkut').slice(0, 14)
  const aktifCount = alertSensor.filter((a) => a.status === 'active').length

  return (
    <div className="ptg">
      <aside>
        <Link to="/dasbor" className="tautan"><ArrowLeft size={15} /> Kembali ke dasbor</Link>
        <h1>Aplikasi Petugas TPS 3R</h1>
        <p>Petugas menerima nilai berat dari <b>Timbangan Digital + Milesight UC300</b>, memeriksa atau mengoreksi kategori sampah (Organik, Anorganik, Residu), mengonfirmasi pencatatan resmi, serta menindaklanjuti alert sensor dinding <b>EM400-UDL</b>.</p>
        <p className="kecil" style={{ opacity: 0.8 }}>Setiap konfirmasi dan penanganan alert langsung memperbarui Dasbor DLH dan Ekonomi Sirkular.</p>
        <Logo />
      </aside>
      <div className="hp">
        <header><span>{jam(now)}</span><span>{tanggal(now)}</span></header>
        <div className="hp-isi">
          {tab === 'timbang' && (
            <>
              <h2>Timbangan UC300</h2>
              <p className="redup kecil" style={{ marginTop: 4 }}>Proses semi-manual: berat masuk dari perangkat UC300, kategori dikonfirmasi petugas.</p>

              <div className="hp-box">
                <label className="hp-field">
                  <span>Lokasi TPS</span>
                  <select value={tpsPilih} onChange={(e) => setTpsPilih(e.target.value)}>
                    {tps.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}
                  </select>
                </label>
                <div className="hp-row2">
                  <label className="hp-field">
                    <span>Petugas</span>
                    <input value={operator} onChange={(e) => setOperator(e.target.value)} />
                  </label>
                  <label className="hp-field">
                    <span>Berat uji (kg)</span>
                    <input
                      type="number"
                      min="1"
                      placeholder="Acak"
                      value={beratInput}
                      onChange={(e) => setBeratInput(e.target.value)}
                    />
                  </label>
                </div>
                <button
                  type="button"
                  className="hp-btn-utama"
                  onClick={() => {
                    terimaTimbanganUC300(tpsPilih, {
                      beratKg: beratInput ? Number(beratInput) : undefined,
                      petugas: operator || 'Petugas TPS',
                    })
                    setBeratInput('')
                  }}
                >
                  <Scale size={16} /> Terima Bacaan Timbangan (Simulasi UC300)
                </button>
              </div>

              <h3 className="hp-sub">Menunggu Konfirmasi ({menunggu.length})</h3>
              {menunggu.length === 0 && <p className="hp-kosong">Semua bacaan timbangan sudah dikonfirmasi.</p>}
              <ul className="hp-timbang-list">
                {menunggu.map((r) => {
                  const kat = katPilihMap[r.id] || r.kategori
                  return (
                    <li key={r.id} className="hp-timbang-card">
                      <div className="hp-timbang-head">
                        <b>{r.tpsNama}</b>
                        <span className="mono">{r.beratKg} kg</span>
                      </div>
                      <small>{r.id} · {r.deviceId} · {lalu(now, r.waktu)}</small>
                      <div className="hp-kat-pilih" role="group" aria-label="Pilih kategori sampah">
                        {DAFTAR_KATEGORI.map((k) => (
                          <button
                            key={k}
                            type="button"
                            aria-pressed={kat === k}
                            style={kat === k ? { background: KATEGORI[k].warna, color: '#fff', borderColor: KATEGORI[k].warna } : undefined}
                            onClick={() => setKatPilihMap((m) => ({ ...m, [r.id]: k }))}
                          >
                            {KATEGORI[k].label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="hp-btn-utama"
                        onClick={() => konfirmasiTimbangan(r.id, { kategori: kat, petugas: operator || r.petugas })}
                      >
                        <Check size={15} /> Konfirmasi sebagai {KATEGORI[kat].label}
                      </button>
                    </li>
                  )
                })}
              </ul>

              <h3 className="hp-sub">Riwayat Resmi ({riwayat.length})</h3>
              <ul className="hp-riwayat-list">
                {riwayat.map((r) => (
                  <li key={r.id}>
                    <div>
                      <b>{r.tpsNama}</b>
                      <small>{r.id} · {r.petugas} · {jam(r.waktu)}</small>
                    </div>
                    <div className="hp-riwayat-kanan">
                      <span className="pill-kat" style={{ background: KATEGORI[r.kategori].bg, color: KATEGORI[r.kategori].warna }}>
                        {KATEGORI[r.kategori].label}
                      </span>
                      <b>{r.beratKg} kg</b>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}

          {tab === 'tugas' && (
            <>
              <h2>{tugas.length ? `${tugas.length} TPS menunggu` : 'Semua aman'}</h2>
              <p className="hp-kuota"><span>Sisa kuota TPA</span><b>{n0(sisa)} ton</b></p>
              {sisa < 1 && <p className="hp-habis">Kuota hari ini habis. Jangan berangkat ke Sarimukti sampai pukul 00.00.</p>}
              <ul>
                {tugas.map((t) => {
                  const k = trucks.find((x) => x.tpsId === t.id)
                  return (
                    <li key={t.id}>
                      <div className="hp-bak" aria-hidden="true"><i style={{ height: `${Math.min(100, t.level * 100)}%`, background: HEX[statusOf(t.level, ambang)] }} /></div>
                      <div><b>{t.nama}</b><Status level={t.level} /><small>{pct(t.level)}, {n1(t.level * t.cap)} ton{k ? `. Truk tiba ${jam(k.t1)}` : ''}</small></div>
                      <button disabled={sisa < 1} onClick={() => angkut(t)}><Truck size={16} /> Sudah diangkut</button>
                    </li>
                  )
                })}
              </ul>
              {!tugas.length && <p className="hp-kosong">Tidak ada TPS di atas 70%.</p>}
              {baru.length > 0 && <p className="hp-baru"><Check size={15} /> {baru.length} TPS kamu selesaikan</p>}
            </>
          )}

          {tab === 'notif' && (
            <>
              <h2>Alert EM400-UDL</h2>
              <p className="redup kecil" style={{ marginTop: 4 }}>Ambang aktif {Math.round(ambang * 100)}% · {aktifCount} alert berstatus Active.</p>
              <ul className="hp-notif">
                {alertSensor.map((a) => {
                  const [j, s, v] = PESAN[a.kind](a)
                  const st = ALERT_STATUS[a.status] || ALERT_STATUS.resolved
                  return (
                    <li key={a.id} className="hp-alert-card">
                      <div className="hp-alert-top">
                        <Ikon v={v} />
                        <div>
                          <b>{j}</b>
                          <span>{s}</span>
                          <small>{lalu(now, a.t)} · Status: <b>{st.label}</b></small>
                        </div>
                      </div>
                      {a.status !== 'resolved' && (
                        <div className="hp-alert-btn">
                          {a.status === 'active' && (
                            <button type="button" onClick={() => akuiAlert(a.id, operator || 'Petugas TPS')}>Akui (Acknowledge)</button>
                          )}
                          <button type="button" className="selesai" onClick={() => selesaikanAlert(a.id, operator || 'Petugas TPS')}>
                            <CheckCircle2 size={14} /> Selesaikan
                          </button>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </div>
        <nav className="hp-nav-3">
          <button aria-pressed={tab === 'timbang'} onClick={() => setTab('timbang')}>
            <Scale size={16} /> Timbang {menunggu.length > 0 && <em>{menunggu.length}</em>}
          </button>
          <button aria-pressed={tab === 'tugas'} onClick={() => setTab('tugas')}>
            <Truck size={16} /> Tugas
          </button>
          <button aria-pressed={tab === 'notif'} onClick={() => setTab('notif')}>
            <Bell size={16} /> Alert {aktifCount > 0 && <em>{aktifCount}</em>}
          </button>
        </nav>
      </div>
    </div>
  )
}
