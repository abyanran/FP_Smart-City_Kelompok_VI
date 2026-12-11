import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BatteryMedium,
  Check,
  CheckCircle2,
  Clock,
  Radio,
  Ruler,
  Scale,
  SlidersHorizontal,
  Truck,
  Waves,
} from 'lucide-react'
import BangunanTPS from '../components/BangunanTPS.jsx'
import PetaKota from '../components/PetaKota.jsx'
import { Angka, Ikon, Status } from '../components/ui.jsx'
import { Garis } from '../components/Charts.jsx'
import { PESAN, diurnal, useSim } from '../store/sim.js'
import { KOTA } from '../data/tps.js'
import { ALERT_STATUS, DAFTAR_KATEGORI, KATEGORI } from '../lib/iotAdapter.js'
import { jam, lalu, n0, n1, pct, tglPendek } from '../lib/fmt.js'

const kapanPenuh = (t, sc, now) => {
  let lv = t.level
  let m = now
  const bersih = 1 - Math.min(1, sc.mandiri / (KOTA.timbulan * sc.timbulan))
  while (lv < 1 && m < now + 2880) {
    lv += ((t.rate * sc.timbulan * diurnal(m) * 10) / 1440 / t.cap) * bersih
    m += 10
  }
  return lv >= 1 ? m : null
}

export default function TpsDetail() {
  const { id } = useParams()
  const t = useSim((s) => s.tps.find((x) => x.id === id))
  const sc = useSim((s) => s.sc)
  const now = useSim((s) => s.now)
  const ambang = useSim((s) => s.ambangPenuh)
  const truk = useSim((s) => s.trucks.find((x) => x.tpsId === id))
  const tugas = useSim((s) => s.tugas.includes(id))
  const tugaskan = useSim((s) => s.tugaskan)
  const semuaAlerts = useSim((s) => s.alerts)
  const timbangan = useSim((s) => s.timbangan)
  const konfigurasiSensor = useSim((s) => s.konfigurasiSensor)
  const simulasiBacaanSensor = useSim((s) => s.simulasiBacaanSensor)
  const terimaTimbanganUC300 = useSim((s) => s.terimaTimbanganUC300)
  const konfirmasiTimbangan = useSim((s) => s.konfirmasiTimbangan)
  const cocokkanWIS = useSim((s) => s.cocokkanWIS)
  const akuiAlert = useSim((s) => s.akuiAlert)
  const selesaikanAlert = useSim((s) => s.selesaikanAlert)

  const [zonaAktif, setZonaAktif] = useState(null)
  const [beratUji, setBeratUji] = useState('')
  const [katUji, setKatUji] = useState('organik')
  const [koreksiMap, setKoreksiMap] = useState({})

  if (!t) return <Navigate to="/dasbor/tps" replace />

  const alerts = semuaAlerts.filter((a) => a.tpsId === id).slice(0, 8)
  const recTps = timbangan.filter((r) => r.tpsId === id)
  const menunggu = recTps.filter((r) => r.status === 'menunggu')
  const resmi = recTps.filter((r) => r.status === 'dikonfirmasi')
  const hist = [...t.hist.filter((h) => h.t > now - 2160 && h.t < now - 1), { t: now, level: t.level }]
  const penuh = kapanPenuh(t, sc, now)
  const x0 = hist[0].t
  const langkah = 360
  const xt = []
  for (let x = Math.ceil(x0 / langkah) * langkah; x <= now; x += langkah) xt.push(x)

  const toggleAreaSensor = (sensor, kat) => {
    const ada = sensor.areaPantau.includes(kat)
    const next = ada ? sensor.areaPantau.filter((k) => k !== kat) : [...sensor.areaPantau, kat]
    if (!next.length) return
    konfigurasiSensor(t.id, sensor.id, next)
  }

  return (
    <>
      <Link to="/dasbor/tps" className="tautan"><ArrowLeft size={15} /> Daftar TPS</Link>
      <div className="judul-hal">
        <div>
          <h1>{t.nama}</h1>
          <p className="redup">{t.id} · Gateway {t.gatewayId} · Mode Simulasi Perangkat IoT</p>
        </div>
        {truk ? (
          <span className="redup kecil"><Truck size={16} /> {truk.id} tiba pukul {jam(truk.t1)}</span>
        ) : (
          <button className="btn btn-kuning" disabled={tugas} onClick={() => tugaskan(id)}>
            <Truck size={17} /> {tugas ? 'Menunggu truk' : 'Tugaskan truk'}
          </button>
        )}
      </div>

      {/* Visualisasi Utama Bangunan Fasilitas TPS 3R */}
      <section className="detail-bangunan-hero">
        <div className="detail-bangunan-svg">
          <BangunanTPS tps={t} ambang={ambang} zonaAktif={zonaAktif} onPilihZona={setZonaAktif} />
        </div>
        <div className="detail-bangunan-ringkas">
          <div className="detail-angka-utama">
            <p className="hero-angka"><Angka v={t.level * 100} f={(x) => Math.round(x)} /><small>%</small></p>
            <div>
              <Status level={t.level} />
              <p className="redup">{n1(t.level * t.cap)} dari {n1(t.cap)} ton kapasitas total</p>
            </div>
          </div>
          <div className="zona-kartu-list">
            {DAFTAR_KATEGORI.map((k) => {
              const z = t.zona[k]
              const meta = KATEGORI[k]
              return (
                <button
                  key={k}
                  type="button"
                  className={`zona-kartu ${zonaAktif === k ? 'aktif' : ''}`}
                  onClick={() => setZonaAktif(zonaAktif === k ? null : k)}
                >
                  <header>
                    <span><i style={{ background: meta.warna }} />{meta.label}</span>
                    <b>{pct(z.level)}</b>
                  </header>
                  <div className="meter"><i style={{ width: pct(Math.min(1, z.level)), background: meta.warna }} /></div>
                  <small>{n1(z.level * z.cap)} / {n1(z.cap)} ton · Timbangan resmi {n0(z.beratKg)} kg</small>
                </button>
              )
            })}
          </div>
          <div className="detail-catatan-sirkular">
            <Link to="/dasbor/sirkular" className="tautan">Lihat alur pengolahan organik &amp; residu →</Link>
          </div>
        </div>
      </section>

      {now - t.terakhir > 60 && (
        <p className="data-lama-info">
          Perangkat tidak mengirim data sejak {lalu(now, t.terakhir)}. Isi yang tampil adalah bacaan terakhir, bukan kondisi bangunan sekarang. Lihat <Link to="/dasbor/rawat">Perawatan</Link>.
        </p>
      )}

      {/* 2 Sensor Ultrasonik Milesight EM400-UDL + Konfigurasi Area Pantau Fleksibel */}
      <section className="kartu">
        <header className="baris-judul">
          <div>
            <h2>Sensor Ultrasonik Dinding · 2× Milesight EM400-UDL</h2>
            <p className="redup">Setiap TPS dilengkapi dua sensor EM400-UDL terpasang di dinding. Relasi sensor terhadap area pemilahan dapat dikonfigurasi secara fleksibel. Ambang alert aktif: <b>{Math.round(ambang * 100)}%</b>.</p>
          </div>
          <span className="pill-simulasi">Simulasi LoRaWAN AS923-2</span>
        </header>
        <div className="dua-sama">
          {t.sensors.map((sn) => {
            const lewat = sn.level >= ambang
            return (
              <article key={sn.id} className={`sensor-card ${lewat ? 'sensor-card-alert' : ''}`}>
                <header>
                  <div>
                    <b className="mono">{sn.id}</b>
                    <span className="redup"> · {sn.model}</span>
                  </div>
                  <span className={`badge-st ${sn.status === 'gangguan' ? 'b-crit' : lewat ? 'b-warn' : 'b-ok'}`}>
                    {sn.status === 'gangguan' ? 'Gangguan (Simulasi)' : lewat ? `Lewat ambang ${Math.round(ambang * 100)}%` : 'Simulasi aktif'}
                  </span>
                </header>
                <p className="redup kecil"><Waves size={14} /> {sn.lokasi}</p>
                <div className="sensor-metrik">
                  <div><small>Kepenuhan</small><strong>{pct(sn.level)}</strong></div>
                  <div><small>Jarak</small><strong>{sn.jarakCm} cm</strong></div>
                  <div><small>Baterai</small><strong>{Math.round(sn.baterai)}%</strong></div>
                  <div><small>Sinyal</small><strong>{Math.round(sn.rssi)} dBm</strong></div>
                </div>
                <div className="sensor-area-cfg">
                  <span className="redup kecil"><SlidersHorizontal size={13} /> Area pantau sensor (klik untuk ubah):</span>
                  <div className="chip-baris">
                    {DAFTAR_KATEGORI.map((k) => {
                      const on = sn.areaPantau.includes(k)
                      return (
                        <button
                          key={k}
                          type="button"
                          className={`chip-kat ${on ? 'on' : ''}`}
                          style={on ? { borderColor: KATEGORI[k].warna, background: KATEGORI[k].bg } : undefined}
                          onClick={() => toggleAreaSensor(sn, k)}
                        >
                          <i style={{ background: KATEGORI[k].warna }} /> {KATEGORI[k].label}
                        </button>
                      )
                    })}
                  </div>
                </div>
                <div className="sensor-aksi">
                  <button type="button" className="btn btn-kecil btn-tipis" onClick={() => simulasiBacaanSensor(t.id, sn.id, Math.max(ambang + 0.06, 0.88))}>
                    Uji Uplink ≥{Math.round(ambang * 100)}% (Picu Alert)
                  </button>
                  <button type="button" className="btn btn-kecil btn-tipis" onClick={() => simulasiBacaanSensor(t.id, sn.id, 0.42)}>
                    Reset ke 42%
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* Sistem Penimbangan Semi-Manual: Timbangan Digital + Milesight UC300 */}
      <section className="kartu">
        <header className="baris-judul">
          <div>
            <h2>Timbangan Digital + Milesight UC300 ({t.uc300.id})</h2>
            <p className="redup">Data berat masuk dari perangkat timbangan melalui adapter UC300 berstatus sementara sampai kategori diverifikasi dan dikonfirmasi petugas.</p>
          </div>
          <span className="pill-simulasi">{t.uc300.protokol}</span>
        </header>

        <div className="uc300-sim-bar">
          <label>
            <span>Berat uji (kg, opsional)</span>
            <input
              className="isian"
              type="number"
              min="1"
              max="2000"
              step="0.5"
              placeholder="Otomatis acak"
              value={beratUji}
              onChange={(e) => setBeratUji(e.target.value)}
            />
          </label>
          <label>
            <span>Dugaan kategori awal</span>
            <select className="isian" value={katUji} onChange={(e) => setKatUji(e.target.value)}>
              {DAFTAR_KATEGORI.map((k) => <option key={k} value={k}>{KATEGORI[k].label}</option>)}
            </select>
          </label>
          <button
            type="button"
            className="btn btn-kecil btn-kuning"
            onClick={() => {
              terimaTimbanganUC300(t.id, {
                beratKg: beratUji ? Number(beratUji) : undefined,
                kategoriAwal: katUji,
              })
              setBeratUji('')
            }}
          >
            <Scale size={15} /> Simulasikan Bacaan UC300
          </button>
        </div>

        {menunggu.length > 0 && (
          <div className="uc300-antre">
            <h3>Menunggu Konfirmasi Petugas ({menunggu.length}) · Belum dihitung ke statistik resmi</h3>
            <ul>
              {menunggu.map((r) => {
                const katPilih = koreksiMap[r.id] || r.kategori
                return (
                  <li key={r.id}>
                    <div>
                      <b className="mono">{r.id}</b> · <strong>{r.beratKg} kg</strong>
                      <small className="redup"> · {r.deviceId} · {lalu(now, r.waktu)}</small>
                    </div>
                    <div className="uc300-antre-aksi">
                      <select
                        className="isian"
                        aria-label={`Kategori untuk ${r.id}`}
                        value={katPilih}
                        onChange={(e) => setKoreksiMap((m) => ({ ...m, [r.id]: e.target.value }))}
                      >
                        {DAFTAR_KATEGORI.map((k) => <option key={k} value={k}>{KATEGORI[k].label}</option>)}
                      </select>
                      <button
                        type="button"
                        className="btn btn-kecil btn-kuning"
                        onClick={() => konfirmasiTimbangan(r.id, { kategori: katPilih })}
                      >
                        <Check size={14} /> Konfirmasi Resmi
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        <div className="tabel-bungkus" style={{ marginTop: 14 }}>
          <table className="tabel ramping">
            <thead>
              <tr>
                <th>ID</th>
                <th>Waktu</th>
                <th>Kategori</th>
                <th>Berat</th>
                <th>Petugas</th>
                <th>Status</th>
                <th>WIS DLH</th>
              </tr>
            </thead>
            <tbody>
              {resmi.slice(0, 8).map((r) => (
                <tr key={r.id}>
                  <td className="mono">{r.id}</td>
                  <td>{jam(r.waktu)}</td>
                  <td>
                    <span className="pill-kat" style={{ background: KATEGORI[r.kategori].bg, color: KATEGORI[r.kategori].warna }}>
                      {KATEGORI[r.kategori].label}
                    </span>
                    {r.kategoriAwal !== r.kategori && <small className="redup"> (dikoreksi)</small>}
                  </td>
                  <td><b>{r.beratKg} kg</b></td>
                  <td>{r.petugas}</td>
                  <td><span className="st st-good"><CheckCircle2 size={14} /> Dikonfirmasi</span></td>
                  <td>
                    {r.kategori === 'residu' ? (
                      r.wisCocok === 'tercocokkan' ? (
                        <span className="redup kecil">Cocok WIS</span>
                      ) : (
                        <button type="button" className="btn btn-kecil btn-tipis" onClick={() => cocokkanWIS(r.id)}>Cocokkan WIS</button>
                      )
                    ) : (
                      <span className="redup">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!resmi.length && <p className="kosong">Belum ada catatan penimbangan resmi untuk TPS ini. Gunakan tombol simulasi UC300 di atas untuk menguji.</p>}
        </div>
      </section>

      {/* Grafik Riwayat & Ringkasan Telemetri */}
      <div className="dua-kolom">
        <section className="kartu">
          <header className="baris-judul">
            <div>
              <h2>{t.level >= 1 ? 'TPS sudah penuh' : penuh ? `Penuh sekitar pukul ${jam(penuh)}${Math.floor(penuh / 1440) > Math.floor(now / 1440) ? `, ${tglPendek(penuh)}` : ''}` : 'Belum akan penuh dalam dua hari'}</h2>
              <p className="redup">Perkiraan bila tidak ada pengangkutan. Grafik: tingkat kepenuhan 36 jam terakhir.</p>
            </div>
          </header>
          <Garis
            x0={x0}
            x1={now + 1}
            ymax={130}
            tinggi={230}
            unit="%"
            fy={(v) => n0(v)}
            fx={(x, p) => (p ? `${tglPendek(x)}, ${jam(x)}` : jam(x))}
            xticks={xt}
            acuan={[
              { nama: `Ambang alert ${Math.round(ambang * 100)}%`, y: Math.round(ambang * 100) },
              { nama: 'Kapasitas penuh 100%', y: 100 },
            ]}
            seri={[{ nama: 'kepenuhan', warna: 'var(--s1)', area: true, data: hist.map((h) => ({ x: h.t, y: h.level * 100 })) }]}
          />
          <dl className="sensor" style={{ marginTop: 16 }}>
            <div><Ruler size={17} /><dt>Rata-rata jarak EM400</dt><dd>{Math.round((t.sensors[0].jarakCm + t.sensors[1].jarakCm) / 2)} cm</dd></div>
            <div><Radio size={17} /><dt>Sinyal LoRaWAN</dt><dd>{n0(t.rssi)} dBm</dd></div>
            <div><BatteryMedium size={17} /><dt>Baterai rata-rata</dt><dd>{Math.round(t.baterai)}%</dd></div>
            <div><Clock size={17} /><dt>Uplink terakhir</dt><dd>{lalu(now, t.terakhir)}</dd></div>
          </dl>
        </section>

        <section className="kartu umpan">
          <header className="baris-judul"><h2>Peringatan &amp; Status Penanganan</h2></header>
          {alerts.length ? (
            <ul>
              {alerts.map((a) => {
                const [j, s, v] = PESAN[a.kind](a)
                const stMeta = ALERT_STATUS[a.status] || ALERT_STATUS.resolved
                return (
                  <li key={a.id} className="alert-item-aksi">
                    <Ikon v={v} />
                    <div>
                      <b>{j}</b>
                      <span>{s}</span>
                      <div className="alert-meta-baris">
                        <span className={`badge-st ${a.status === 'active' ? 'b-crit' : a.status === 'acknowledged' ? 'b-warn' : 'b-ok'}`}>{stMeta.label}</span>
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
          ) : (
            <p className="kosong">Belum ada peringatan untuk TPS ini.</p>
          )}
        </section>
      </div>

      <section className="kartu tanpa-isi" style={{ height: 320 }}>
        <PetaKota mode="2d" fokus={t} pilih={id} truk />
      </section>
    </>
  )
}
