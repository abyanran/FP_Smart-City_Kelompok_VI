import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Info, Recycle, Zap } from 'lucide-react'
import { useSim } from '../store/sim.js'
import { KATEGORI, hitungSiklusSirkular } from '../lib/iotAdapter.js'
import { n0, n1 } from '../lib/fmt.js'

export default function Sirkular() {
  const timbangan = useSim((s) => s.timbangan)
  const cocokkanWIS = useSim((s) => s.cocokkanWIS)
  const [pilihNode, setPilihNode] = useState('organik')

  const resmi = useMemo(() => timbangan.filter((r) => r.status === 'dikonfirmasi'), [timbangan])
  const siklus = useMemo(() => hitungSiklusSirkular(resmi), [resmi])
  const residuList = useMemo(() => resmi.filter((r) => r.kategori === 'residu'), [resmi])

  const NODES = {
    organik: {
      judul: 'Sampah organik terpilah di TPS 3R / TPST',
      angka: `${n1(siklus.organikKg)} kg terkonfirmasi`,
      ket: 'Masuk dari penimbangan resmi Timbangan + UC300 di zona Organik. Dipilah menjadi sisa makanan (~65%) untuk maggot BSF dan daun/sampah kebun (~35%) untuk kompos.',
    },
    maggot: {
      judul: 'Sisa makanan → dimakan maggot BSF',
      angka: `${n1(siklus.sisaMakananKg)} kg sisa makanan → ${n1(siklus.kasgotKg)} kg kasgot`,
      ket: 'Sisa makanan rumah tangga dan pasar diolah oleh larva Black Soldier Fly (BSF) secara cepat dan minim bau. Sisa olahan (kasgot) dialirkan ke unit kompos.',
    },
    larva: {
      judul: 'Larva BSF → pakan ayam & ikan',
      angka: `${n1(siklus.larvaBsfKg)} kg larva BSF (estimasi)`,
      ket: 'Larva BSF kaya protein dimanfaatkan sebagai pakan alternatif berkualitas tinggi bagi peternakan ayam dan budidaya ikan mitra.',
    },
    ternak: {
      judul: 'Peternakan mitra',
      angka: `${n1(siklus.kotoranTernakKg)} kg kotoran ternak (estimasi)`,
      ket: 'Peternakan ayam dan ikan mitra menerima larva BSF dan menyalurkan kotoran ternak kembali ke unit biodigester TPS/TPST.',
    },
    daun: {
      judul: 'Daun & sampah kebun',
      angka: `${n1(siklus.daunKebunKg)} kg daun & kebun`,
      ket: 'Material kaya karbon dari penyapuan taman, halaman, dan sisa kebun yang dipilah lagi dari rumah tangga sebagai bahan penyeimbang C/N kompos.',
    },
    kompos: {
      judul: 'Dijadikan kompos (daun + kasgot + ampas biogas)',
      angka: `${n1(siklus.komposKg)} kg kompos & pupuk (estimasi)`,
      ket: `Menggabungkan ${n1(siklus.daunKebunKg)} kg daun/kebun + ${n1(siklus.kasgotKg)} kg kasgot + ${n1(siklus.digestateKg)} kg digestate biogas menjadi kompos matang.`,
    },
    digestate: {
      judul: 'Ampas biogas (digestate)',
      angka: `${n1(siklus.digestateKg)} kg digestate (estimasi)`,
      ket: 'Hasil samping padat-cair dari biodigester yang kaya unsur hara, dialirkan langsung sebagai bahan campuran pengomposan.',
    },
    biogas: {
      judul: 'Kotoran ternak → digester biogas',
      angka: `${n1(siklus.biogasM3)} m³ biogas CH₄ (estimasi)`,
      ket: 'Fermentasi anaerobik kotoran ternak menghasilkan gas metana (CH₄) untuk bahan bakar genset dan menyisakan digestate untuk kompos.',
    },
    rumah: {
      judul: 'Pangan & sisa panen kembali ke rumah tangga',
      angka: `${n1(siklus.panganKembaliKg)} kg potensi pangan (estimasi)`,
      ket: 'Hasil panen dari pertanian perkotaan kembali dikonsumsi rumah tangga. Sisa makanan & daun dipilah lagi sehingga siklus organik tertutup (closed-loop).',
    },
    rth: {
      judul: 'Kompos & pupuk → pertanian kota / RTH',
      angka: `Mendukung ~${n0(siklus.luasRthM2)} m² RTH / kebun kota`,
      ket: 'Kompos hasil TPS 3R dimanfaatkan untuk Ruang Terbuka Hijau (RTH), taman kota, dan pertanian perkotaan masyarakat.',
    },
    residu: {
      judul: 'Residu non-organik → TPA (ditimbang, dicocokkan WIS)',
      angka: `${n1(siklus.residuKg)} kg residu (${n1(siklus.residuCocokKg)} kg cocok WIS)`,
      ket: 'Hanya residu non-organik yang dikirim ke TPA. Beratnya dicatat lewat Timbangan + UC300 lalu dicocokkan dengan jembatan timbang WIS DLH.',
    },
    listrik: {
      judul: 'Listrik untuk fasilitas (pompa, lampu, gateway)',
      angka: `${n1(siklus.listrikKwh)} kWh listrik lokal (estimasi)`,
      ket: 'Gas CH₄ dari biodigester menggerakkan genset kecil untuk menyuplai pompa air, penerangan TPS 3R, serta daya operasional gateway LoRaWAN UG65.',
    },
  }

  const info = NODES[pilihNode] || NODES.organik

  return (
    <>
      <div className="judul-hal">
        <div>
          <h1>Siklus Ekonomi Sirkular Sampah Organik</h1>
          <p className="redup">Arus organik dari TPS 3R tidak berhenti di kompos: maggot, ternak, dan biogas menutup lingkaran · SDG 12.3 · 12.5 · 7.2 · 11.6</p>
        </div>
        <span className="pill-simulasi">Estimasi Simulasi dari Data UC300 Terkonfirmasi</span>
      </div>

      {/* Ringkasan Angka Sirkular dari Data Penimbangan Resmi */}
      <div className="ubin">
        <div>
          <span>Organik terkonfirmasi</span>
          <b style={{ color: KATEGORI.organik.warna }}>{n1(siklus.organikKg)} <small>kg</small></b>
          <span className="redup kecil">Masuk siklus maggot &amp; kompos</span>
        </div>
        <div>
          <span>Estimasi larva BSF</span>
          <b>{n1(siklus.larvaBsfKg)} <small>kg</small></b>
          <span className="redup kecil">Pakan ayam &amp; ikan mitra</span>
        </div>
        <div>
          <span>Estimasi kompos matang</span>
          <b>{n1(siklus.komposKg)} <small>kg</small></b>
          <span className="redup kecil">Daun + kasgot + digestate</span>
        </div>
        <div>
          <span>Estimasi listrik biogas</span>
          <b><Zap size={16} style={{ verticalAlign: 'middle' }} /> {n1(siklus.listrikKwh)} <small>kWh</small></b>
          <span className="redup kecil">Pompa, lampu, gateway TPS</span>
        </div>
        <div>
          <span>Residu menuju TPA</span>
          <b style={{ color: KATEGORI.residu.warna }}>{n1(siklus.residuKg)} <small>kg</small></b>
          <span className="redup kecil">{n1(siklus.residuCocokKg)} kg cocok WIS DLH</span>
        </div>
      </div>

      {/* Diagram Alur Interaktif Ekonomi Sirkular (Mengacu Gambar Referensi Kedua) */}
      <section className="kartu sirkular-kanvas">
        <header className="baris-judul">
          <div>
            <h2>Diagram Alur Pengolahan Sampah Organik &amp; Jalur Residu</h2>
            <p className="redup">Klik setiap kotak proses untuk melihat rincian konversi material berdasarkan data timbangan resmi yang sudah dikonfirmasi petugas.</p>
          </div>
          <Link to="/petugas" className="btn btn-kecil btn-kuning">Tambah Timbangan UC300 <ArrowRight size={14} /></Link>
        </header>

        <div className="sirkular-svg-wrap">
          <svg viewBox="0 0 1060 510" className="sirkular-svg" role="img" aria-label="Diagram Siklus Ekonomi Sirkular Sampah Organik">
            <defs>
              <marker id="arr-g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#3b5e36" />
              </marker>
            </defs>

            {/* ===== PANAH KONEKSI ANTARPROSES ===== */}
            {/* Baris 1: Organik -> Maggot -> Larva -> Peternakan */}
            <line x1="234" y1="74" x2="274" y2="74" stroke="#3b5e36" strokeWidth="3" markerEnd="url(#arr-g)" />
            <line x1="504" y1="74" x2="544" y2="74" stroke="#3b5e36" strokeWidth="3" markerEnd="url(#arr-g)" />
            <line x1="774" y1="74" x2="814" y2="74" stroke="#3b5e36" strokeWidth="3" markerEnd="url(#arr-g)" />

            {/* Vertikal Baris 1 -> Baris 2 */}
            {/* Organik -> Daun & sampah kebun */}
            <line x1="122" y1="122" x2="122" y2="188" stroke="#3b5e36" strokeWidth="3" markerEnd="url(#arr-g)" />
            <text x="132" y="160" fill="var(--text-2)" fontSize="12" fontWeight="600">daun / kebun</text>

            {/* Maggot -> Kompos (kasgot) */}
            <line x1="392" y1="122" x2="392" y2="188" stroke="#3b5e36" strokeWidth="3" markerEnd="url(#arr-g)" />
            <text x="402" y="152" fill="var(--text-2)" fontSize="12" fontWeight="600">kasgot (bekas</text>
            <text x="402" y="167" fill="var(--text-2)" fontSize="12" fontWeight="600">maggot)</text>

            {/* Peternakan mitra -> Digester biogas (kotoran) */}
            <line x1="932" y1="122" x2="932" y2="188" stroke="#3b5e36" strokeWidth="3" markerEnd="url(#arr-g)" />
            <text x="942" y="160" fill="var(--text-2)" fontSize="12" fontWeight="600">kotoran</text>

            {/* Baris 2 Horizontal: Daun -> Kompos <- Ampas biogas <- Digester biogas */}
            <line x1="234" y1="242" x2="274" y2="242" stroke="#3b5e36" strokeWidth="3" markerEnd="url(#arr-g)" />
            <line x1="548" y1="242" x2="508" y2="242" stroke="#3b5e36" strokeWidth="3" markerEnd="url(#arr-g)" />
            <line x1="818" y1="242" x2="778" y2="242" stroke="#3b5e36" strokeWidth="3" markerEnd="url(#arr-g)" />

            {/* Vertikal Baris 2 -> Baris 3 */}
            {/* Kompos -> Pertanian kota / RTH */}
            <line x1="392" y1="292" x2="392" y2="362" stroke="#3b5e36" strokeWidth="3" markerEnd="url(#arr-g)" />
            <text x="402" y="332" fill="var(--text-2)" fontSize="12" fontWeight="600">kompos &amp; pupuk</text>

            {/* Digester biogas -> Listrik fasilitas (CH4 -> genset) */}
            <line x1="932" y1="292" x2="932" y2="362" stroke="#3b5e36" strokeWidth="3" markerEnd="url(#arr-g)" />
            <text x="942" y="332" fill="var(--text-2)" fontSize="12" fontWeight="600">CH₄ → genset</text>

            {/* Baris 3: Pertanian kota / RTH -> Rumah tangga */}
            <line x1="278" y1="416" x2="238" y2="416" stroke="#3b5e36" strokeWidth="3" markerEnd="url(#arr-g)" />

            {/* Menutup Lingkaran: Rumah tangga -> Daun & sampah kebun (dipilah lagi) */}
            <line x1="122" y1="366" x2="122" y2="296" stroke="#3b5e36" strokeWidth="3" markerEnd="url(#arr-g)" />
            <text x="132" y="336" fill="var(--text-2)" fontSize="12" fontWeight="600">dipilah lagi</text>

            {/* ===== BARIS 1 NODES ===== */}
            {/* Node 1: Sampah organik terpilah (pil hijau zaitun) */}
            <g className={`sk-node ${pilihNode === 'organik' ? 'aktif' : ''}`} onClick={() => setPilihNode('organik')}>
              <rect x="14" y="26" width="218" height="96" rx="46" fill="#4b6b2d" stroke={pilihNode === 'organik' ? '#ffc629' : '#3a5522'} strokeWidth={pilihNode === 'organik' ? 3 : 1.5} />
              <text x="123" y="61" textAnchor="middle" fill="#ffffff" fontSize="13.5" fontWeight="700">Sampah organik terpilah</text>
              <text x="123" y="79" textAnchor="middle" fill="#e2f0d9" fontSize="13" fontWeight="600">di TPS 3R / TPST</text>
              <text x="123" y="102" textAnchor="middle" fill="#ffc629" fontSize="11.5" fontWeight="700" fontFamily="var(--mono)">{n1(siklus.organikKg)} kg</text>
            </g>

            {/* Node 2: Sisa makanan -> dimakan maggot BSF */}
            <g className={`sk-node ${pilihNode === 'maggot' ? 'aktif' : ''}`} onClick={() => setPilihNode('maggot')}>
              <rect x="280" y="26" width="222" height="96" rx="10" fill="#186a3b" stroke={pilihNode === 'maggot' ? '#ffc629' : '#12522d'} strokeWidth={pilihNode === 'maggot' ? 3 : 1.5} />
              <text x="391" y="61" textAnchor="middle" fill="#ffffff" fontSize="13.5" fontWeight="700">Sisa makanan →</text>
              <text x="391" y="79" textAnchor="middle" fill="#e2f0d9" fontSize="13">dimakan maggot BSF</text>
              <text x="391" y="102" textAnchor="middle" fill="#ffc629" fontSize="11.5" fontWeight="700" fontFamily="var(--mono)">{n1(siklus.sisaMakananKg)} kg</text>
            </g>

            {/* Node 3: Larva BSF -> pakan ayam & ikan */}
            <g className={`sk-node ${pilihNode === 'larva' ? 'aktif' : ''}`} onClick={() => setPilihNode('larva')}>
              <rect x="550" y="26" width="222" height="96" rx="10" fill="#186a3b" stroke={pilihNode === 'larva' ? '#ffc629' : '#12522d'} strokeWidth={pilihNode === 'larva' ? 3 : 1.5} />
              <text x="661" y="61" textAnchor="middle" fill="#ffffff" fontSize="13.5" fontWeight="700">Larva BSF →</text>
              <text x="661" y="79" textAnchor="middle" fill="#e2f0d9" fontSize="13">pakan ayam &amp; ikan</text>
              <text x="661" y="102" textAnchor="middle" fill="#ffc629" fontSize="11.5" fontWeight="700" fontFamily="var(--mono)">~{n1(siklus.larvaBsfKg)} kg</text>
            </g>

            {/* Node 4: Peternakan mitra */}
            <g className={`sk-node ${pilihNode === 'ternak' ? 'aktif' : ''}`} onClick={() => setPilihNode('ternak')}>
              <rect x="820" y="26" width="222" height="96" rx="10" fill="#186a3b" stroke={pilihNode === 'ternak' ? '#ffc629' : '#12522d'} strokeWidth={pilihNode === 'ternak' ? 3 : 1.5} />
              <text x="931" y="69" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="700">Peternakan mitra</text>
              <text x="931" y="94" textAnchor="middle" fill="#ffc629" fontSize="11.5" fontWeight="700" fontFamily="var(--mono)">~{n1(siklus.kotoranTernakKg)} kg kotoran</text>
            </g>

            {/* ===== BARIS 2 NODES ===== */}
            {/* Node 5: Daun & sampah kebun */}
            <g className={`sk-node ${pilihNode === 'daun' ? 'aktif' : ''}`} onClick={() => setPilihNode('daun')}>
              <rect x="14" y="194" width="218" height="96" rx="10" fill="var(--surface)" stroke={pilihNode === 'daun' ? '#ffc629' : '#186a3b'} strokeWidth={pilihNode === 'daun' ? 3 : 2} />
              <text x="123" y="232" textAnchor="middle" fill="var(--text)" fontSize="13.5" fontWeight="700">Daun &amp;</text>
              <text x="123" y="250" textAnchor="middle" fill="var(--text)" fontSize="13.5" fontWeight="600">sampah kebun</text>
              <text x="123" y="272" textAnchor="middle" fill="#16a34a" fontSize="11.5" fontWeight="700" fontFamily="var(--mono)">{n1(siklus.daunKebunKg)} kg</text>
            </g>

            {/* Node 6: Dijadikan kompos */}
            <g className={`sk-node ${pilihNode === 'kompos' ? 'aktif' : ''}`} onClick={() => setPilihNode('kompos')}>
              <rect x="280" y="194" width="222" height="96" rx="10" fill="#186a3b" stroke={pilihNode === 'kompos' ? '#ffc629' : '#12522d'} strokeWidth={pilihNode === 'kompos' ? 3 : 1.5} />
              <text x="391" y="227" textAnchor="middle" fill="#ffffff" fontSize="13.5" fontWeight="700">Dijadikan kompos</text>
              <text x="391" y="245" textAnchor="middle" fill="#e2f0d9" fontSize="12">(daun + kasgot + ampas biogas)</text>
              <text x="391" y="271" textAnchor="middle" fill="#ffc629" fontSize="11.5" fontWeight="700" fontFamily="var(--mono)">~{n1(siklus.komposKg)} kg kompos</text>
            </g>

            {/* Node 7: Ampas biogas (digestate) */}
            <g className={`sk-node ${pilihNode === 'digestate' ? 'aktif' : ''}`} onClick={() => setPilihNode('digestate')}>
              <rect x="550" y="194" width="222" height="96" rx="10" fill="var(--surface)" stroke={pilihNode === 'digestate' ? '#ffc629' : '#186a3b'} strokeWidth={pilihNode === 'digestate' ? 3 : 2} />
              <text x="661" y="232" textAnchor="middle" fill="var(--text)" fontSize="13.5" fontWeight="700">Ampas biogas</text>
              <text x="661" y="250" textAnchor="middle" fill="var(--text-2)" fontSize="13">(digestate)</text>
              <text x="661" y="272" textAnchor="middle" fill="#16a34a" fontSize="11.5" fontWeight="700" fontFamily="var(--mono)">~{n1(siklus.digestateKg)} kg</text>
            </g>

            {/* Node 8: Kotoran ternak -> digester biogas */}
            <g className={`sk-node ${pilihNode === 'biogas' ? 'aktif' : ''}`} onClick={() => setPilihNode('biogas')}>
              <rect x="820" y="194" width="222" height="96" rx="10" fill="#186a3b" stroke={pilihNode === 'biogas' ? '#ffc629' : '#12522d'} strokeWidth={pilihNode === 'biogas' ? 3 : 1.5} />
              <text x="931" y="230" textAnchor="middle" fill="#ffffff" fontSize="13.5" fontWeight="700">Kotoran ternak →</text>
              <text x="931" y="248" textAnchor="middle" fill="#e2f0d9" fontSize="13">digester biogas</text>
              <text x="931" y="272" textAnchor="middle" fill="#ffc629" fontSize="11.5" fontWeight="700" fontFamily="var(--mono)">~{n1(siklus.biogasM3)} m³ CH₄</text>
            </g>

            {/* ===== BARIS 3 NODES ===== */}
            {/* Node 9: Pangan & sisa panen kembali ke rumah tangga */}
            <g className={`sk-node ${pilihNode === 'rumah' ? 'aktif' : ''}`} onClick={() => setPilihNode('rumah')}>
              <rect x="14" y="368" width="218" height="96" rx="10" fill="var(--surface)" stroke={pilihNode === 'rumah' ? '#ffc629' : '#186a3b'} strokeWidth={pilihNode === 'rumah' ? 3 : 2} />
              <text x="123" y="405" textAnchor="middle" fill="var(--text)" fontSize="13" fontWeight="700">Pangan &amp; sisa panen</text>
              <text x="123" y="423" textAnchor="middle" fill="var(--text)" fontSize="13">kembali ke rumah tangga</text>
              <text x="123" y="446" textAnchor="middle" fill="#16a34a" fontSize="11.5" fontWeight="700" fontFamily="var(--mono)">~{n1(siklus.panganKembaliKg)} kg</text>
            </g>

            {/* Node 10: Kompos & pupuk -> pertanian kota / RTH */}
            <g className={`sk-node ${pilihNode === 'rth' ? 'aktif' : ''}`} onClick={() => setPilihNode('rth')}>
              <rect x="280" y="368" width="222" height="96" rx="10" fill="#186a3b" stroke={pilihNode === 'rth' ? '#ffc629' : '#12522d'} strokeWidth={pilihNode === 'rth' ? 3 : 1.5} />
              <text x="391" y="405" textAnchor="middle" fill="#ffffff" fontSize="13.5" fontWeight="700">Kompos &amp; pupuk →</text>
              <text x="391" y="423" textAnchor="middle" fill="#e2f0d9" fontSize="13">pertanian kota / RTH</text>
              <text x="391" y="446" textAnchor="middle" fill="#ffc629" fontSize="11.5" fontWeight="700" fontFamily="var(--mono)">~{n0(siklus.luasRthM2)} m² RTH</text>
            </g>

            {/* Node 11: Residu non-organik -> TPA (ditimbang, dicocokkan WIS) */}
            <g className={`sk-node ${pilihNode === 'residu' ? 'aktif' : ''}`} onClick={() => setPilihNode('residu')}>
              <rect x="550" y="368" width="222" height="96" rx="10" fill="rgba(224, 109, 59, 0.14)" stroke={pilihNode === 'residu' ? '#ffc629' : '#c05621'} strokeWidth={pilihNode === 'residu' ? 3 : 2} />
              <text x="661" y="405" textAnchor="middle" fill="var(--text)" fontSize="13" fontWeight="700">Residu non-organik → TPA</text>
              <text x="661" y="423" textAnchor="middle" fill="var(--text-2)" fontSize="12">(ditimbang, dicocokkan WIS)</text>
              <text x="661" y="446" textAnchor="middle" fill="#e06d3b" fontSize="11.5" fontWeight="700" fontFamily="var(--mono)">{n1(siklus.residuKg)} kg</text>
            </g>

            {/* Node 12: Listrik untuk fasilitas */}
            <g className={`sk-node ${pilihNode === 'listrik' ? 'aktif' : ''}`} onClick={() => setPilihNode('listrik')}>
              <rect x="820" y="368" width="222" height="96" rx="10" fill="#f5c249" stroke={pilihNode === 'listrik' ? '#10201b' : '#d49d1a'} strokeWidth={pilihNode === 'listrik' ? 3 : 1.5} />
              <text x="931" y="405" textAnchor="middle" fill="#10201b" fontSize="13.5" fontWeight="800">Listrik untuk fasilitas</text>
              <text x="931" y="423" textAnchor="middle" fill="#2d3b1e" fontSize="12.5" fontWeight="600">(pompa, lampu, gateway)</text>
              <text x="931" y="446" textAnchor="middle" fill="#10201b" fontSize="11.5" fontWeight="800" fontFamily="var(--mono)">~{n1(siklus.listrikKwh)} kWh</text>
            </g>
          </svg>
        </div>

        <div className="sirkular-detail-box">
          <Info size={18} />
          <div>
            <h3>{info.judul} · <span className="mono">{info.angka}</span></h3>
            <p className="redup">{info.ket}</p>
          </div>
        </div>
      </section>

      {/* Jalur Terpisah: Anorganik (Tidak Tercampur ke Organik) & Residu + Pencocokan WIS DLH */}
      <div className="dua-sama">
        <section className="kartu">
          <header className="baris-judul">
            <div>
              <h2>Jalur Sampah Anorganik (Terpisah dari Siklus Organik)</h2>
              <p className="redup">Sampah anorganik tidak dimasukkan ke kompos atau biodigester; disalurkan melalui Bank Sampah dan mitra daur ulang eksisting.</p>
            </div>
            <span className="pill-kat" style={{ background: KATEGORI.anorganik.bg, color: KATEGORI.anorganik.warna }}>
              <Recycle size={14} /> {n1(siklus.anorganikKg)} kg
            </span>
          </header>
          <p className="redup" style={{ marginBottom: 12 }}>
            Total berat terpilah yang tercatat di Zona Anorganik dari penimbangan resmi UC300: <b>{n1(siklus.anorganikKg)} kg</b> ({siklus.totalKg > 0 ? Math.round((siklus.anorganikKg / siklus.totalKg) * 100) : 0}% dari total timbangan terkonfirmasi).
          </p>
          <div className="meter" style={{ height: 10 }}>
            <i style={{ width: `${siklus.totalKg > 0 ? Math.min(100, (siklus.anorganikKg / siklus.totalKg) * 100) : 0}%`, background: KATEGORI.anorganik.warna }} />
          </div>
          <p className="redup kecil" style={{ marginTop: 10 }}>
            Pencatatan bank sampah diselaraskan pada halaman <Link to="/dasbor/data" style={{ textDecoration: 'underline' }}>Arsitektur &amp; Satu Data</Link>.
          </p>
        </section>

        <section className="kartu">
          <header className="baris-judul">
            <div>
              <h2>Pencocokan Residu dengan WIS DLH</h2>
              <p className="redup">Berat residu non-organik dari UC300 dicocokkan dengan jembatan timbang TPA (simulasi).</p>
            </div>
            <span className="pill-kat" style={{ background: KATEGORI.residu.bg, color: KATEGORI.residu.warna }}>
              {n1(siklus.residuKg)} kg residu
            </span>
          </header>
          <div className="tabel-bungkus">
            <table className="tabel ramping">
              <thead><tr><th>ID</th><th>TPS</th><th>Berat</th><th>Status WIS</th></tr></thead>
              <tbody>
                {residuList.slice(0, 6).map((r) => (
                  <tr key={r.id}>
                    <td className="mono">{r.id}</td>
                    <td>{r.tpsNama}</td>
                    <td><b>{r.beratKg} kg</b></td>
                    <td>
                      {r.wisCocok === 'tercocokkan' ? (
                        <span className="st st-good"><CheckCircle2 size={14} /> Cocok WIS</span>
                      ) : (
                        <button type="button" className="btn btn-kecil btn-tipis" onClick={() => cocokkanWIS(r.id)}>Cocokkan WIS</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!residuList.length && <p className="kosong">Belum ada catatan residu terkonfirmasi.</p>}
          </div>
        </section>
      </div>
    </>
  )
}
