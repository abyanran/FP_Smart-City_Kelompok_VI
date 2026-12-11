import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform, AnimatePresence } from 'motion/react'
import { ArrowRight, Menu, X } from 'lucide-react'
import { Angka, Kuas, Logo, Status, useTampak } from '../components/ui.jsx'
import Bak from '../components/Bak.jsx'
import { HEX, jarakCm, statusOf, useSim } from '../store/sim.js'
import { KOTA, PUL } from '../data/tps.js'
import { dinamis, statis } from '../lib/route.js'
import { iso, jam, n0 } from '../lib/fmt.js'

const foto = (n) => `./foto/${n}.jpg`

function Nav() {
  const [buka, setBuka] = useState(false)
  const tautan = [['#masalah', 'Masalah'], ['#cara', 'Cara kerja'], ['#rute', 'Rute'], ['#peran', 'Untuk siapa']]
  const ke = (e, id) => {
    e.preventDefault()
    setBuka(false)
    document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' })
  }
  return (
    <header className="ld-nav">
      <Link to="/" aria-label="PantauTPS, halaman depan"><Logo /></Link>
      <nav className={buka ? 'buka' : ''}>
        {tautan.map(([h, t]) => <a key={h} href={h} onClick={(e) => ke(e, h)}>{t}</a>)}
        <Link to="/petugas">Petugas</Link>
        <Link to="/lapor" className="hanya-kecil">Lapor TPS</Link>
      </nav>
      <div className="ld-nav-aksi">
        <Link to="/lapor" className="btn btn-kecil btn-garis hanya-besar">Lapor TPS</Link>
        <Link to="/dasbor" className="btn btn-kecil btn-kuning">Buka dasbor</Link>
        <button className="hanya-kecil ikon" onClick={() => setBuka(!buka)} aria-expanded={buka} aria-label="Menu">{buka ? <X /> : <Menu />}</button>
      </div>
    </header>
  )
}

function Hero() {
  const { scrollY } = useScroll()
  const y = useTransform(scrollY, [0, 900], [0, 160])
  return (
    <section className="ld-hero">
      <motion.img style={{ y }} src={foto('hero')} alt="Foto udara truk pengangkut berjajar di tepi hamparan sampah tempat pembuangan akhir" fetchPriority="high" />
      <div className="ld-hero-isi">
        <motion.h1 initial="a" animate="b" transition={{ staggerChildren: 0.12 }}>
          {['Tahu penuh', 'sebelum meluber.'].map((t) => (
            <span className="potong" key={t}>
              <motion.span variants={{ a: { y: '105%' }, b: { y: 0 } }} transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}>{t}</motion.span>
            </span>
          ))}
        </motion.h1>
        <p>PantauTPS membaca isi TPS di Kota Bandung, membandingkannya dengan kuota TPA Sarimukti, dan memberi tahu petugas sebelum sampah menumpuk.</p>
        <div className="baris">
          <Link to="/dasbor" className="btn btn-kuning">Buka dasbor <ArrowRight className="maju" size={18} /></Link>
        </div>
      </div>
      <Langsung />
    </section>
  )
}

function Langsung() {
  const now = useSim((s) => s.now)
  const kota = useSim((s) => s.kota)
  const sc = useSim((s) => s.sc)
  const tps = useSim((s) => s.tps)
  const truk = useSim((s) => s.trucks.length)
  const penuh = tps.filter((t) => t.level >= 0.8).length
  const p = sc.kuota ? Math.min(1, kota.tpa / sc.kuota) : 1
  return (
    <div className="ld-langsung">
      <div className="dalam">
        <div className="ld-skyline" aria-hidden="true">
          {tps.map((t) => <i key={t.id} style={{ height: `${Math.min(1.1, t.level) * 88}%`, background: HEX[statusOf(t.level)] }} />)}
        </div>
        <p><b>{penuh} dari 30 TPS</b> hampir penuh atau penuh pukul {jam(now)}. {truk} truk sedang jalan.</p>
        <div className="ld-kuota">
          <span><b><Angka v={kota.tpa} f={n0} /></b> {sc.kuota ? `dari ${n0(sc.kuota)} ton kuota TPA terpakai` : 'ton masuk sebelum TPA tutup (simulasi)'}</span>
          <div><i style={{ width: `${p * 100}%` }} /></div>
        </div>
      </div>
    </div>
  )
}

function Masalah() {
  const [ref, v] = useTampak({ threshold: 0.4 })
  const bagian = [
    ['Masuk kuota TPA Sarimukti', KOTA.kuota, 'a'], ['Diolah mandiri di kota', KOTA.mandiri, 'b'], ['Belum punya tempat', KOTA.timbulan - KOTA.kuota - KOTA.mandiri, 'c'],
  ]
  return (
    <section className="ld-sek" id="masalah">
      <div className="dalam">
        <h2>Selisihnya nyata.<br />Datanya <Kuas>belum ada.</Kuas></h2>
        <p className="lead">Setiap hari Bandung menghasilkan lebih banyak sampah daripada yang boleh dibuang. Tanpa data per TPS, kota baru tahu setelah baknya meluber.</p>
        <div className="ld-angka">
          <div><h3>Timbulan</h3><strong>1.496</strong><p>ton sampah dihasilkan tiap hari</p></div>
          <div><h3>Kuota TPA</h3><strong>981</strong><p>ton per hari boleh masuk Sarimukti</p></div>
          <div><h3>Defisit bersih</h3><strong>±200</strong><p>ton per hari tanpa tempat buang</p></div>
        </div>
        <div ref={ref}><div className={`ld-neraca ${v ? 'tampak' : ''}`}>
          {bagian.map(([n, x, k]) => (
            <div key={k} className={k} style={{ flexGrow: x }}><b>{k === 'c' ? '±' : ''}{n0(x)}</b><span>{n}</span></div>
          ))}
        </div></div>
        <p className="sumber">Sumber: Tawakal (2025), Bagaskara (2026), Kompas TV (2026). Hitungan 1.496 − 981 − 300 = 215 ton.</p>
      </div>
    </section>
  )
}

const LAPIS = [
  ['Perangkat', 'Dua sensor ultrasonik Milesight EM400-UDL di dinding bangunan TPS memantau kepenuhan 3 zona (Organik, Anorganik, Residu), dilengkapi Timbangan Digital + Milesight UC300 untuk pencatatan berat.'],
  ['Jaringan', 'Data dikirim lewat Private LoRaWAN (Gateway UG65 AS923-2) dengan backhaul Ethernet/4G ke platform secara berkala dan hemat baterai.'],
  ['Platform', 'ChirpStack v4 dan ThingsBoard CE menyatukan telemetri sensor, penimbangan UC300, aturan alarm ≥80%, serta pencocokan residu WIS DLH.'],
  ['Aplikasi', 'Dasbor DLH, antarmuka petugas TPS 3R, siklus ekonomi sirkular organik, dan laporan warga memakai sumber data yang sama.'],
]

function CaraKerja() {
  const [i, setI] = useState(0)
  const [lv, setLv] = useState(0.62)
  return (
    <section className="ld-sek gelap" id="cara">
      <div className="dalam">
        <h2>Satu sensor. Empat lapis.<br /><Kuas>Satu keputusan.</Kuas></h2>
        <p className="lead">Geser isi bak, lalu ikuti datanya dari sensor sampai ke layar petugas.</p>
        <div className="ld-lapis">
          <div className="kiri">
            {LAPIS.map(([n, t], k) => (
              <div key={n} className={k === i ? 'aktif' : ''}>
                <button onClick={() => setI(k)} aria-expanded={k === i}>
                  <h3>{n}</h3><span aria-hidden="true">{k === i ? '[–]' : '[+]'}</span>
                </button>
                <AnimatePresence initial={false}>
                  {k === i && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }} style={{ overflow: 'hidden' }}>
                      <p>{t}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
            <label className="geser">
              <span>Isi bak <b>{Math.round(lv * 100)}%</b></span>
              <input type="range" min="0" max="1.15" step="0.01" value={lv} onChange={(e) => setLv(+e.target.value)} />
            </label>
          </div>
          <div className="kanan">
            <AnimatePresence mode="wait">
              <motion.div key={i} className="panggung" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                {i === 0 && <Bak level={lv} tinggi="100%" />}
                {i === 1 && <Jaringan lv={lv} />}
                {i === 2 && <Platform lv={lv} />}
                {i === 3 && <Aplikasi lv={lv} />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}

function Jaringan({ lv }) {
  const menara = [[330, 110], [120, 180], [430, 270]]
  const node = useMemo(() => Array.from({ length: 17 }, (_, i) => [70 + ((i * 97) % 440), 130 + ((i * 61) % 250)]), [])
  const dekat = (n) => menara.reduce((a, b) => ((b[0] - n[0]) ** 2 + (b[1] - n[1]) ** 2 < (a[0] - n[0]) ** 2 + (a[1] - n[1]) ** 2 ? b : a))
  return (
    <svg viewBox="0 0 560 440" className="penuh" role="img" aria-label="Sensor mengirim paket data ke menara NB-IoT">
      {menara.map(([x, y], i) => [60, 110, 160].map((r, j) => <circle key={i + '-' + j} cx={x} cy={y} r={r} fill="none" stroke="#ffc629" strokeOpacity={0.22 - j * 0.06} />))}
      {node.map((n, i) => {
        const m = dekat(n)
        return (
          <g key={i}>
            <line x1={n[0]} y1={n[1]} x2={m[0]} y2={m[1]} stroke="#e9efe9" strokeOpacity="0.14" />
            <circle r="3.500" fill="#ffc629"><animateMotion dur={`${1.6 + (i % 5) * 0.4}s`} begin={`-${(i % 7) * 0.35}s`} repeatCount="indefinite" path={`M${n[0]} ${n[1]}L${m[0]} ${m[1]}`} /></circle>
            <rect x={n[0] - 5} y={n[1] - 5} width="10" height="10" fill={i === 4 ? HEX[statusOf(lv)] : '#5d776b'} />
          </g>
        )
      })}
      {menara.map(([x, y], i) => <g key={i} stroke="#fff" strokeWidth="2.500" fill="none"><path d={`M${x - 12} ${y + 34}L${x} ${y - 8}L${x + 12} ${y + 34}M${x - 8} ${y + 20}H${x + 8}`} /><circle cx={x} cy={y - 10} r="4" fill="#ffc629" stroke="none" /></g>)}
    </svg>
  )
}

function Platform({ lv }) {
  const now = useSim((s) => Math.floor(s.now / 15) * 15)
  const baris = [
    ['kode_tps', '"3273-TPS-07"'], ['waktu_ukur', `"${iso(now)}"`], ['jarak_cm', jarakCm(lv)], ['isi_persen', Math.round(lv * 100)],
    ['status', `"${statusOf(lv)}"`], ['sumber', '"sensor"'], ['kuota_tpa_ton', 981],
  ]
  return (
    <div className="ld-json">
      <p>Satu format, mengacu pada prinsip Satu Data Indonesia</p>
      <pre>{'{'}{baris.map(([k, v]) => <span key={k}>{'  '}<i>"{k}"</i>: <b>{v}</b>,</span>)}{'}'}</pre>
      <ul>{['Sensor TPS', 'Ritase DLH', 'Rekap kecamatan', 'Setoran bank sampah'].map((x) => <li key={x}>{x}</li>)}</ul>
    </div>
  )
}

function Aplikasi({ lv }) {
  const st = statusOf(lv)
  const pesan = { longgar: 'Belum perlu diangkut.', terisi: 'Masuk daftar pantau.', hampir: 'Jadwalkan truk hari ini.', penuh: 'Angkut sekarang.' }[st]
  return (
    <div className="ld-app">
      <div className="ponsel">
        <small>Notifikasi petugas</small>
        <div className="kartu" style={{ '--c': HEX[st] }}>
          <b>TPS Bandung Kulon</b>
          <span><Status level={lv} /> {Math.round(lv * 100)}%</span>
          <p>{pesan}</p>
        </div>
        <div className="kartu redup"><b>TPS Kiaracondong</b><p>Selesai diangkut.</p></div>
        <div className="kartu redup"><b>Laporan warga</b><p>Tumpukan liar di Coblong.</p></div>
      </div>
      <p className="tangan">{st === 'penuh' || st === 'hampir' ? 'bunyi sebelum meluber' : 'geser sampai merah!'}</p>
    </div>
  )
}

const STRIP = [['petugas', 'Petugas bertopi menaikkan sampah ke truk'], ['gerobak', 'Petugas dan gerobak sampah'], ['lalin', 'Lalu lintas padat di Bandung'], ['dorong', 'Petugas mendorong gerobak'], ['permukiman', 'Permukiman padat'], ['truk', 'Petugas memuat truk'], ['pasupati', 'Jembatan Pasupati'], ['kru', 'Kru pengangkut di belakang truk']]
function Strip() {
  return (
    <section className="ld-strip">
      <div className="jalan">
        {[...STRIP, ...STRIP].map(([n, a], i) => <img key={i} src={foto(n)} alt={i < STRIP.length ? a : ''} loading="lazy" />)}
      </div>
      <div className="dalam"><p className="tangan"><svg width="54" height="44" viewBox="0 0 54 44" aria-hidden="true"><path d="M50 38C28 42 10 30 9 6M2 14L9 4l8 8" fill="none" stroke="#e0a800" strokeWidth="3" strokeLinecap="round" /></svg>mereka yang bekerja<br />sebelum kita bangun</p></div>
    </section>
  )
}

function Peta2({ hasil, warna, tps, judul, ket }) {
  const X = (g) => 20 + ((g - 107.555) / 0.18) * 480
  const Y = (l) => 20 + ((-6.855 - l) / 0.112) * 290
  const [ref, v] = useTampak({ threshold: 0.4 })
  return (
    <figure className="ld-rute" ref={ref}>
      <svg viewBox="0 0 520 330" role="img" aria-label={`${judul}: ${Math.round(hasil.jarak)} kilometer, ${hasil.kunj} kunjungan`}>
        {v && hasil.rutes.map((r, i) => (
          <motion.path key={i} d={[PUL, ...r, PUL].map((p, j) => `${j ? 'L' : 'M'}${X(p.lng)} ${Y(p.lat)}`).join('')} fill="none" stroke={warna} strokeWidth="2.500" strokeLinejoin="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.2, delay: i * 0.18, ease: 'easeInOut' }} />
        ))}
        {tps.map((t) => <circle key={t.id} cx={X(t.lng)} cy={Y(t.lat)} r={4 + t.level * 5} fill={HEX[statusOf(t.level)]} stroke="var(--white)" strokeWidth="2" />)}
        <rect x={X(PUL.lng) - 8} y={Y(PUL.lat) - 8} width="16" height="16" fill="#10201b" stroke="#fff" strokeWidth="2" />
      </svg>
      <figcaption>
        <h3>{judul}</h3><p>{ket}</p>
        <dl>
          <div><dt>Jarak</dt><dd>{n0(hasil.jarak)} km</dd></div>
          <div><dt>Kunjungan</dt><dd>{hasil.kunj} TPS</dd></div>
          <div><dt>Waktu truk</dt><dd>{n0(hasil.jam)} jam</dd></div>
        </dl>
      </figcaption>
    </figure>
  )
}

function Rute() {
  const tps = useMemo(() => useSim.getState().tps, [])
  const a = useMemo(() => statis(tps, 6), [tps])
  const b = useMemo(() => dinamis(tps, 6, 0.7), [tps])
  return (
    <section className="ld-sek" id="rute">
      <div className="dalam">
        <h2>Truk berangkat karena perlu.<br /><Kuas>Bukan karena jadwal.</Kuas></h2>
        <p className="lead">Simulasi pada kondisi TPS yang sama. Rute berbasis data hanya mendatangi TPS berisi 70% atau lebih.</p>
        <div className="ld-dua">
          <Peta2 hasil={a} warna="#8a968f" tps={tps} judul="Jadwal tetap" ket="Semua TPS didatangi, kosong atau penuh." />
          <Peta2 hasil={b} warna="#257de0" tps={tps} judul="Berbasis data" ket="Hanya yang perlu, dengan urutan terpendek." />
        </div>
        <div className="ld-hemat">
          <p><strong>{Math.round((1 - b.jarak / a.jarak) * 100)}%</strong> jarak lebih pendek dalam simulasi ini. Jarak dihitung dari garis lurus dikali 1,35, jadi masih perlu diuji di jalan sebenarnya.</p>
          <Link to="/dasbor/rute" className="btn btn-ink">Coba ubah ambangnya <ArrowRight className="maju" size={18} /></Link>
        </div>
      </div>
    </section>
  )
}

const JEJAK = [
  ['asap', 'Agustus 2023', 'TPA Sarimukti terbakar', 'Penutupan tujuh hari membuat sekitar 9.100 ton sampah menumpuk.', 'Metro TV News (2023)'],
  ['bongkar', 'November 2025', 'Kuota dipangkas', 'Jatah Kota Bandung diberitakan turun dari 1.200 menjadi sekitar 980 ton per hari.', 'Tawakal (2025)'],
  ['tpa', 'Oktober 2026', 'Zona 5 terisi 80%', 'Pengelola memperkirakan sisa kapasitas hanya sampai November 2026.', 'Suara.com (2026)'],
  ['bandung', 'November 2026', 'Menunggu kepastian', 'DPRD Jabar meminta pemprov mengumumkan kuota setelah 25 November.', 'Bagaskara (2026)'],
]
function Jejak() {
  const [a, setA] = useState(0)
  return (
    <section className="ld-sek gelap" id="jejak">
      <div className="dalam">
        <h2>Bandung sudah pernah kehabisan waktu.</h2>
        <p className="lead">Sistem ini tidak menambah kapasitas TPA. Sistem ini memberi waktu untuk bertindak.</p>
        <div className="ld-jejak">
          {JEJAK.map(([f, w, j, t, s], i) => (
            <button key={j} className={i === a ? 'aktif' : ''} onClick={() => setA(i)} onMouseEnter={() => setA(i)} onFocus={() => setA(i)} aria-expanded={i === a}>
              <img src={foto(f)} alt="" loading="lazy" />
              <span className="waktu">{w}</span>
              <span className="isi-jejak"><b>{j}</b><span>{t}</span><small>{s}</small></span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

const PERAN = [
  ['bandung', 'DLH Kota Bandung', 'Melihat selisih harian terhadap kuota dan menyusun jadwal dari data.', '/dasbor', 'Buka dasbor'],
  ['petugas', 'Petugas angkut', 'Menerima tugas terurut dari TPS paling penuh.', '/petugas', 'Buka aplikasi petugas'],
  ['permukiman', 'Warga', 'Melaporkan TPS penuh atau tumpukan liar dan melacak tindak lanjutnya.', '/lapor', 'Buat laporan'],
  ['dorong', 'Kecamatan dan bank sampah', 'Mengirim data sekali dalam format yang sama untuk semua.', '/dasbor/data', 'Lihat satu data'],
]
function Peran() {
  return (
    <section className="ld-sek" id="peran">
      <div className="dalam">
        <h2>Empat pihak, <Kuas>satu data.</Kuas></h2>
        <div className="ld-peran">
          {PERAN.map(([f, n, t, h, c]) => (
            <Link to={h} key={n}>
              <img src={foto(f)} alt="" loading="lazy" />
              <div><h3>{n}</h3><p>{t}</p><span>{c} <ArrowRight size={16} /></span></div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

function Target() {
  return (
    <section className="ld-sek ld-target">
      <div className="dalam">
        <div className="teks">
          <h2>Diukur sebelum dipercaya.</h2>
          <p className="lead">Prototipe dinilai dari tiga target. Angka di halaman uji masih data simulasi sampai pengujian lapangan selesai.</p>
          <Link to="/dasbor/uji" className="btn btn-ink">Lihat halaman uji <ArrowRight className="maju" size={18} /></Link>
        </div>
        <ul>
          <li><strong>≤ 10%</strong><div><h3>Selisih pengukuran</h3><p>Pembacaan sensor dibandingkan dengan sampling manual.</p></div></li>
          <li><strong>≤ 15 mnt</strong><div><h3>Waktu notifikasi</h3><p>Dihitung sejak data masuk ke platform.</p></div></li>
          <li><strong>≥ 99%</strong><div><h3>Uptime</h3><p>Persentase waktu perangkat dan platform aktif.</p></div></li>
        </ul>
      </div>
    </section>
  )
}

const KREDIT = [['danielmiksha', 'LtgZDnhAAvs'], ['danielmiksha', '4pcYm_S9OlQ'], ['katertottz', 'qsVWEGNnIrM'], ['abdulridwanrr', 'eTG3fSMkhgc'], ['travelforchangecollective', 'd2i85Gfvo8w'], ['abdulridwanrr', 'pwLxLw0UWSA'], ['hanifildfn', '30h0YG29W30'], ['nathan_cima', 'TQuq2OtLBNU'], ['carlbcampbell', '6K_oQcTCuNk'], ['zibik', 'iR4mClggzEU'], ['jontyson', 'RY1nY1yD-Ik'], ['hdbernd', 'F1g6carYk4I'], ['donguyenkhanhs', 'gSl5LPRovXc']]

export default function Landing() {
  return (
    <div className="ld">
      <p className="ld-atas">Demo konsep. Kondisi TPS, truk, dan laporan di situs ini adalah data simulasi.</p>
      <Nav />
      <main>
        <Hero />
        <Masalah />
        <CaraKerja />
        <Strip />
        <Rute />
        <Jejak />
        <Peran />
        <Target />
        <section className="ld-tutup">
          <div className="dalam">
            <h2>Lihat kota dari isi TPS-nya.</h2>
            <div className="baris">
              <Link to="/dasbor/peta" className="btn btn-ink">Buka peta 3D <ArrowRight className="maju" size={18} /></Link>
              <Link to="/lapor" className="btn btn-garis">Lapor TPS penuh</Link>
            </div>
          </div>
        </section>
      </main>
      <footer className="ld-kaki">
        <div className="dalam">
          <div><Logo size={36} /><p>Sistem pemantauan volume sampah berbasis IoT untuk pengelolaan persampahan Kota Bandung. Proyek akhir Smart City, Kelompok 17.</p></div>
          <div><h3>Halaman</h3><Link to="/dasbor">Dasbor DLH</Link><Link to="/dasbor/peta">Peta 3D</Link><Link to="/dasbor/andai">Uji skenario</Link><Link to="/lapor">Lapor TPS</Link><Link to="/petugas">Aplikasi petugas</Link></div>
          <div><h3>Tim</h3><span>Muhammad Farrel Rafli Al Fasya</span><span>Tasya Aulia Darmawan</span><span>Zein Muhammad Hasan</span></div>
          <div><h3>Sumber angka</h3><a href="https://www.ayobandung.id/beranda/01167199/08112025/muhammad-farhan-kota-bandung-darurat-sampah" target="_blank" rel="noreferrer">Tawakal (2025)</a><a href="https://www.detik.com/jabar/berita/d-8741148/tpa-sarimukti-kritis-dprd-jabar-desak-kepastian-kuota-sampah-bandung-raya" target="_blank" rel="noreferrer">Bagaskara (2026)</a><a href="https://jabar.suara.com/read/2026/10/06/193839/tpa-sarimukti-terancam-penuh-november-2026-lebih-cepat-dari-perkiraan" target="_blank" rel="noreferrer">Suara.com (2026)</a><a href="https://www.metrotvnews.com/read/NP6CZ4VY-kota-bandung-kewalahan-tangani-sampah" target="_blank" rel="noreferrer">Metro TV News (2023)</a></div>
        </div>
        <details className="dalam"><summary>Kredit foto (Unsplash)</summary><p>{KREDIT.map(([u, id]) => <a key={id} href={`https://unsplash.com/photos/${id}`} target="_blank" rel="noreferrer">@{u}</a>)}</p><p>Foto hanya ilustrasi. Sebagian tidak diambil di Bandung atau Sarimukti.</p></details>
      </footer>
    </div>
  )
}
