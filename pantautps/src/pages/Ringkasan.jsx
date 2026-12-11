import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Check, CheckCircle2, Download, Printer, Recycle, Scale, SlidersHorizontal, Truck } from 'lucide-react'
import { Angka, Ikon, Status } from '../components/ui.jsx'
import { BarBagi, Garis, Legenda, Tumpuk } from '../components/Charts.jsx'
import { HEX, PESAN, proyeksi, statusOf, useSim } from '../store/sim.js'
import { HARIAN } from '../data/tps.js'
import { ALERT_STATUS, KATEGORI, hitungSiklusSirkular } from '../lib/iotAdapter.js'
import { jam, lalu, n0, n1, pct, tglPendek } from '../lib/fmt.js'
import { unduhCSV } from '../lib/csv.js'

function Neraca() {
  const kota = useSim((s) => s.kota)
  const now = useSim((s) => s.now)
  const sc = useSim((s) => s.sc)
  const p = proyeksi({ sc, kota, now })
  const awal = Math.floor(now / 1440) * 1440
  const j = kota.jejak
  const akhir = { t: now, timbulan: kota.timbulan, tpa: kota.tpa, mandiri: kota.mandiri }
  const data = [...j.filter((x) => x.t < now - 1), akhir]
  const kapasitas = p.kuota + p.mandiri
  const ymax = Math.max(1600, p.timbulan * 1.08)
  return (
    <section className="kartu neraca">
      <header>
        <div>
          <h2>{p.defisit > 0 ? 'Sampah tanpa tempat hari ini' : 'Kapasitas tersisa hari ini'}</h2>
          <p className="hero-angka"><Angka v={p.defisit > 0 ? p.defisit : p.sisa} f={n0} /> <small>ton</small></p>
          <p className="redup">Perkiraan sampai pukul 24.00: timbulan {n0(p.timbulan)} ton, {sc.kuota ? `kuota TPA ${n0(p.kuota)} ton` : `TPA tutup setelah ${n0(p.kuota)} ton masuk`}, olah mandiri {n0(p.mandiri)} ton.</p>
        </div>
        <Legenda items={[{ nama: 'Timbulan', warna: 'var(--s2)', garis: true }, { nama: 'Masuk TPA dan olah mandiri', warna: 'var(--s1)', garis: true }]} />
      </header>
      <Garis
        x0={awal} x1={awal + 1440} ymax={ymax} tinggi={290} unit=" ton" fx={(t, p2) => (p2 ? `Pukul ${jam(t)}` : t === awal + 1440 ? '24' : jam(t).slice(0, 2))}
        xticks={[0, 4, 8, 12, 16, 20].map((h) => awal + h * 60).concat(awal + 1440)}
        acuan={[{ nama: `${sc.kuota ? 'Kuota TPA' : 'Sudah masuk TPA'} + olah mandiri ${n0(kapasitas)} ton`, y: kapasitas }]}
        seri={[
          { nama: 'timbulan', warna: 'var(--s2)', data: data.map((d) => ({ x: d.t, y: d.timbulan })), proyeksi: { x: awal + 1440, y: p.timbulan } },
          { nama: 'tertangani', warna: 'var(--s1)', area: true, data: data.map((d) => ({ x: d.t, y: d.tpa + d.mandiri })), proyeksi: { x: awal + 1440, y: p.tertangani } },
        ]}
      />
      <BarBagi label="Pembagian timbulan harian" bagian={[
        { nama: 'Kuota TPA', v: Math.min(p.kuota, p.timbulan), warna: 'var(--s1)' },
        { nama: 'Olah mandiri', v: Math.min(p.mandiri, Math.max(0, p.timbulan - p.kuota)), warna: 'var(--s3)', teks: '#10201b' },
        { nama: 'Tanpa tempat', v: p.defisit, warna: 'var(--s2)', teks: '#10201b' },
      ]} />
      <Legenda items={[{ nama: 'Kuota TPA', warna: 'var(--s1)' }, { nama: 'Olah mandiri', warna: 'var(--s3)' }, { nama: 'Tanpa tempat', warna: 'var(--s2)' }]} />
    </section>
  )
}

function Skyline() {
  const tps = useSim((s) => s.tps)
  const ambang = useSim((s) => s.ambangPenuh)
  const nav = useNavigate()
  const [h, setH] = useState(null)
  const urut = [...tps].sort((a, b) => b.level - a.level)
  const aktif = h && tps.find((t) => t.id === h)
  return (
    <section className="kartu">
      <header className="baris-judul">
        <div>
          <h2>30 Fasilitas TPS, dari yang paling penuh</h2>
          <p className="redup">
            {aktif ? (
              <><b>{aktif.nama}</b> {pct(aktif.level)} ({n0(aktif.level * aktif.cap)}/{n0(aktif.cap)} ton) · Organik {pct(aktif.zona.organik.level)}, Anorganik {pct(aktif.zona.anorganik.level)}, Residu {pct(aktif.zona.residu.level)}</>
            ) : (
              'Garis menandai kapasitas 100%. Pilih kolom untuk membuka visualisasi bangunan TPS & sensor.'
            )}
          </p>
        </div>
        <Legenda items={[['longgar', 'Longgar <60%'], ['terisi', 'Terisi 60–79%'], ['hampir', `Hampir ≥${Math.round(ambang * 100)}%`], ['penuh', 'Penuh ≥100%']].map(([k, n]) => ({ nama: n, warna: HEX[k] }))} />
      </header>
      <div className="skyline" onPointerLeave={() => setH(null)}>
        <i className="batas" />
        {urut.map((t) => (
          <button key={t.id} onPointerEnter={() => setH(t.id)} onFocus={() => setH(t.id)} onClick={() => nav(`/dasbor/tps/${t.id}`)} aria-label={`${t.nama}, isi ${pct(t.level)}`} className={h === t.id ? 'aktif' : ''}>
            <span className="kolom"><i style={{ height: `${(Math.min(1.3, t.level) / 1.3) * 100}%`, background: HEX[statusOf(t.level, ambang)] }} /></span>
            <span className="nama">{t.kec}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

function Antrean() {
  const tps = useSim((s) => s.tps)
  const trucks = useSim((s) => s.trucks)
  const tugas = useSim((s) => s.tugas)
  const tugaskan = useSim((s) => s.tugaskan)
  const top = [...tps].sort((a, b) => b.level - a.level).slice(0, 6)
  return (
    <section className="kartu">
      <header className="baris-judul"><h2>Perlu diangkut</h2><Link className="tautan" to="/dasbor/rute">Susun rute <ArrowRight size={15} /></Link></header>
      <ul className="antre">
        {top.map((t) => {
          const k = trucks.find((x) => x.tpsId === t.id)
          const a = tugas.includes(t.id)
          return (
            <li key={t.id}>
              <Link to={`/dasbor/tps/${t.id}`}><b>{t.nama}</b><Status level={t.level} /></Link>
              <span className="persen">{pct(t.level)}</span>
              {k ? <span className="redup kecil"><Truck size={15} /> tiba {jam(k.t1)}</span> : <button className="btn btn-kecil btn-tipis" disabled={a} onClick={() => tugaskan(t.id)}>{a ? 'Menunggu truk' : 'Tugaskan truk'}</button>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Umpan() {
  const alerts = useSim((s) => s.alerts)
  const now = useSim((s) => Math.floor(s.now))
  const ambang = useSim((s) => s.ambangPenuh)
  const setAmbangPenuh = useSim((s) => s.setAmbangPenuh)
  const akuiAlert = useSim((s) => s.akuiAlert)
  const selesaikanAlert = useSim((s) => s.selesaikanAlert)
  const aktif = alerts.filter((a) => a.status === 'active').length
  return (
    <section className="kartu umpan">
      <header className="baris-judul">
        <div>
          <h2>Alert Sensor EM400-UDL</h2>
          <p className="redup">{aktif} Active · Ambang {Math.round(ambang * 100)}%</p>
        </div>
        <label className="ambang-ctrl" title="Ubah ambang batas alert otomatis">
          <SlidersHorizontal size={13} />
          <input
            type="range"
            min="60"
            max="95"
            step="5"
            value={Math.round(ambang * 100)}
            onChange={(e) => setAmbangPenuh(Number(e.target.value) / 100)}
            aria-label="Ambang batas kepenuhan sensor"
          />
          <span className="mono">{Math.round(ambang * 100)}%</span>
        </label>
      </header>
      <ul>
        {alerts.slice(0, 7).map((a) => {
          const [j, s, v] = PESAN[a.kind](a)
          const st = ALERT_STATUS[a.status] || ALERT_STATUS.resolved
          return (
            <li key={a.id} className="alert-item-aksi">
              <Ikon v={v} />
              <div>
                <b>{j}</b>
                <span>{s}</span>
                <div className="alert-meta-baris">
                  <span className={`badge-st ${a.status === 'active' ? 'b-crit' : a.status === 'acknowledged' ? 'b-warn' : 'b-ok'}`}>{st.label}</span>
                  <small>{lalu(now, a.t)}</small>
                  {a.status === 'active' && (
                    <button type="button" className="btn-link" onClick={() => akuiAlert(a.id, 'Operator DLH')}>Akui</button>
                  )}
                  {a.status !== 'resolved' && (
                    <button type="button" className="btn-link" onClick={() => selesaikanAlert(a.id, 'Operator DLH')}>Selesaikan</button>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default function Ringkasan() {
  const tps = useSim((s) => s.tps)
  const truk = useSim((s) => s.trucks.length)
  const kota = useSim((s) => s.kota)
  const sc = useSim((s) => s.sc)
  const ambang = useSim((s) => s.ambangPenuh)
  const lap = useSim((s) => s.laporan)
  const alerts = useSim((s) => s.alerts)
  const timbangan = useSim((s) => s.timbangan)
  const konfirmasiTimbangan = useSim((s) => s.konfirmasiTimbangan)
  const now = useSim((s) => s.now)
  const [filterTmb, setFilterTmb] = useState('semua')

  const penuh = tps.filter((t) => t.level >= ambang).length
  const isi = tps.reduce((a, t) => a + t.level * t.cap, 0)
  const cap = tps.reduce((a, t) => a + t.cap, 0)

  const totalSensor = tps.reduce((a, t) => a + t.sensors.length, 0)
  const sensorSehat = tps.reduce((a, t) => a + t.sensors.filter((sn) => sn.status !== 'gangguan').length, 0)
  const alertAktif = alerts.filter((a) => a.status === 'active').length

  const resmi = useMemo(() => timbangan.filter((r) => r.status === 'dikonfirmasi'), [timbangan])
  const menunggu = useMemo(() => timbangan.filter((r) => r.status === 'menunggu'), [timbangan])
  const siklus = useMemo(() => hitungSiklusSirkular(resmi), [resmi])

  const daftarTmb = useMemo(() => {
    if (filterTmb === 'menunggu') return menunggu
    if (filterTmb === 'dikonfirmasi') return resmi
    return timbangan
  }, [filterTmb, timbangan, menunggu, resmi])

  const ekspor = () =>
    unduhCSV(
      'pantautps-ringkasan.csv',
      ['kode_tps', 'nama', 'kecamatan', 'isi_persen', 'organik_pct', 'anorganik_pct', 'residu_pct', 'em400_a_pct', 'em400_b_pct', 'berat_resmi_kg', 'status'],
      tps.map((t) => [
        t.id,
        t.nama,
        t.kec,
        Math.round(t.level * 100),
        Math.round(t.zona.organik.level * 100),
        Math.round(t.zona.anorganik.level * 100),
        Math.round(t.zona.residu.level * 100),
        Math.round(t.sensors[0].level * 100),
        Math.round(t.sensors[1].level * 100),
        Math.round(t.zona.organik.beratKg + t.zona.anorganik.beratKg + t.zona.residu.beratKg),
        statusOf(t.level, ambang),
      ]),
    )

  return (
    <>
      <div className="judul-hal">
        <h1>Ringkasan DLH</h1>
        <div className="tak-cetak">
          <button className="btn btn-kecil btn-tipis" onClick={ekspor}><Download size={15} /> Unduh CSV</button>
          <button className="btn btn-kecil btn-tipis" onClick={() => window.print()}><Printer size={15} /> Cetak</button>
        </div>
      </div>

      {/* Baris KPI Operasional Kota & Sensor */}
      <div className="ubin">
        <div><span>TPS ≥ ambang ({Math.round(ambang * 100)}%)</span><b>{penuh}<small> dari 30</small></b><span className="redup kecil">{alertAktif} alert Active</span></div>
        <div><span>{sc.kuota ? 'Kuota TPA terpakai' : 'Masuk TPA sebelum tutup'}</span><b><Angka v={kota.tpa} f={n0} /><small> {sc.kuota ? `dari ${n0(sc.kuota)} ton` : 'ton'}</small></b><div className="meter"><i style={{ width: pct(sc.kuota ? Math.min(1, kota.tpa / sc.kuota) : 1) }} /></div></div>
        <div><span>Isi seluruh TPS</span><b>{pct(isi / cap)}<small> dari {n0(cap)} ton</small></b><div className="meter"><i style={{ width: pct(Math.min(1, isi / cap)) }} /></div></div>
        <div><span>Sensor EM400-UDL</span><b>{sensorSehat}<small> / {totalSensor}</small></b><span className="redup kecil">2 sensor dinding / TPS</span></div>
        <div><span>Truk &amp; Laporan</span><b>{truk}<small> truk · {lap.filter((l) => l.status !== 'selesai').length} lap</small></b></div>
      </div>

      {/* Ringkasan Penimbangan UC300 Terkonfirmasi & Ekonomi Sirkular */}
      <div className="dua-kolom">
        <section className="kartu">
          <header className="baris-judul">
            <div>
              <h2><Scale size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />Statistik Penimbangan Resmi (Timbangan + UC300)</h2>
              <p className="redup">Hanya menghitung data yang sudah dikonfirmasi petugas ({resmi.length} catatan resmi · {menunggu.length} menunggu konfirmasi).</p>
            </div>
            <Link to="/petugas" className="tautan">Verifikasi di Aplikasi Petugas <ArrowRight size={14} /></Link>
          </header>

          <div className="kat-stat-grid">
            <div className="kat-stat-box">
              <span>Total Berat Terkonfirmasi</span>
              <strong>{n1(siklus.totalKg)} <small>kg</small></strong>
              <small className="redup">{n1(siklus.totalKg / 1000)} ton</small>
            </div>
            <div className="kat-stat-box" style={{ borderLeftColor: KATEGORI.organik.warna }}>
              <span>Organik</span>
              <strong style={{ color: KATEGORI.organik.warna }}>{n1(siklus.organikKg)} <small>kg</small></strong>
              <small className="redup">Ke siklus maggot &amp; kompos</small>
            </div>
            <div className="kat-stat-box" style={{ borderLeftColor: KATEGORI.anorganik.warna }}>
              <span>Anorganik</span>
              <strong style={{ color: KATEGORI.anorganik.warna }}>{n1(siklus.anorganikKg)} <small>kg</small></strong>
              <small className="redup">Bank sampah / daur ulang</small>
            </div>
            <div className="kat-stat-box" style={{ borderLeftColor: KATEGORI.residu.warna }}>
              <span>Residu</span>
              <strong style={{ color: KATEGORI.residu.warna }}>{n1(siklus.residuKg)} <small>kg</small></strong>
              <small className="redup">TPA &amp; cocok WIS DLH</small>
            </div>
          </div>

          <BarBagi
            label="Distribusi berat sampah terkonfirmasi"
            bagian={[
              { nama: 'Organik', v: siklus.organikKg, warna: KATEGORI.organik.warna },
              { nama: 'Anorganik', v: siklus.anorganikKg, warna: KATEGORI.anorganik.warna },
              { nama: 'Residu', v: siklus.residuKg, warna: KATEGORI.residu.warna, teks: '#10201b' },
            ]}
          />
          <Legenda
            items={[
              { nama: `Organik (${siklus.totalKg ? Math.round((siklus.organikKg / siklus.totalKg) * 100) : 0}%)`, warna: KATEGORI.organik.warna },
              { nama: `Anorganik (${siklus.totalKg ? Math.round((siklus.anorganikKg / siklus.totalKg) * 100) : 0}%)`, warna: KATEGORI.anorganik.warna },
              { nama: `Residu (${siklus.totalKg ? Math.round((siklus.residuKg / siklus.totalKg) * 100) : 0}%)`, warna: KATEGORI.residu.warna },
            ]}
          />
        </section>

        <section className="kartu">
          <header className="baris-judul">
            <div>
              <h2><Recycle size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />Hasil Olah Ekonomi Sirkular</h2>
              <p className="redup">Estimasi simulasi dari {n1(siklus.organikKg)} kg organik terkonfirmasi.</p>
            </div>
            <Link to="/dasbor/sirkular" className="tautan">Diagram penuh <ArrowRight size={14} /></Link>
          </header>
          <dl className="kv" style={{ marginTop: 0 }}>
            <div><dt>Larva BSF (pakan ternak)</dt><dd>~{n1(siklus.larvaBsfKg)} kg</dd></div>
            <div><dt>Kasgot + Digestate + Daun → Kompos</dt><dd>~{n1(siklus.komposKg)} kg</dd></div>
            <div><dt>Biogas CH₄ → Listrik fasilitas</dt><dd>~{n1(siklus.listrikKwh)} kWh</dd></div>
            <div><dt>Residu cocok WIS DLH</dt><dd>{n1(siklus.residuCocokKg)} / {n1(siklus.residuKg)} kg</dd></div>
          </dl>
        </section>
      </div>

      <div className="dua-kolom"><Neraca /><Umpan /></div>
      <Skyline />

      {/* Riwayat Penimbangan UC300 & Antrean Konfirmasi */}
      <section className="kartu">
        <header className="baris-judul">
          <div>
            <h2>Riwayat Penimbangan Milesight UC300</h2>
            <p className="redup">Data sementara bertanda Menunggu belum masuk perhitungan resmi hingga dikonfirmasi.</p>
          </div>
          <div className="seg" role="group" aria-label="Filter status timbangan">
            <button aria-pressed={filterTmb === 'semua'} onClick={() => setFilterTmb('semua')}>Semua <small>{timbangan.length}</small></button>
            <button aria-pressed={filterTmb === 'menunggu'} onClick={() => setFilterTmb('menunggu')}>Menunggu <small>{menunggu.length}</small></button>
            <button aria-pressed={filterTmb === 'dikonfirmasi'} onClick={() => setFilterTmb('dikonfirmasi')}>Resmi <small>{resmi.length}</small></button>
          </div>
        </header>
        <div className="tabel-bungkus">
          <table className="tabel ramping">
            <thead>
              <tr><th>ID</th><th>TPS</th><th>Perangkat</th><th>Kategori</th><th>Berat</th><th>Petugas</th><th>Waktu</th><th>Status</th></tr>
            </thead>
            <tbody>
              {daftarTmb.slice(0, 8).map((r) => (
                <tr key={r.id}>
                  <td className="mono">{r.id}</td>
                  <td><Link to={`/dasbor/tps/${r.tpsId}`} style={{ textDecoration: 'underline' }}>{r.tpsNama}</Link></td>
                  <td className="mono">{r.deviceId}</td>
                  <td>
                    <span className="pill-kat" style={{ background: KATEGORI[r.kategori].bg, color: KATEGORI[r.kategori].warna }}>
                      {KATEGORI[r.kategori].label}
                    </span>
                  </td>
                  <td><b>{r.beratKg} kg</b></td>
                  <td>{r.petugas}</td>
                  <td>{jam(r.waktu)}</td>
                  <td>
                    {r.status === 'dikonfirmasi' ? (
                      <span className="st st-good"><CheckCircle2 size={14} /> Dikonfirmasi</span>
                    ) : (
                      <button type="button" className="btn btn-kecil btn-kuning" onClick={() => konfirmasiTimbangan(r.id)}>
                        <Check size={13} /> Konfirmasi
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="dua-kolom">
        <section className="kartu">
          <header className="baris-judul">
            <div><h2>30 hari terakhir</h2><p className="redup">Ton per hari menurut tujuan sampah.</p></div>
            <Legenda items={[{ nama: 'Masuk TPA', warna: 'var(--s1)' }, { nama: 'Olah mandiri', warna: 'var(--s3)' }, { nama: 'Tanpa tempat', warna: 'var(--s2)' }]} />
          </header>
          <Tumpuk
            data={HARIAN.map((d) => ({ ...d, sisa: Math.max(0, d.timbulan - d.tpa - d.mandiri) }))}
            acuan={{ y: 981, nama: 'Kuota TPA 981' }}
            kunci={[{ k: 'tpa', nama: 'masuk TPA', warna: 'var(--s1)' }, { k: 'mandiri', nama: 'olah mandiri', warna: 'var(--s3)' }, { k: 'sisa', nama: 'tanpa tempat', warna: 'var(--s2)' }]}
            fx={(d) => tglPendek(Math.floor(now / 1440) * 1440 + d.hari * 1440)}
          />
        </section>
        <Antrean />
      </div>
    </>
  )
}
