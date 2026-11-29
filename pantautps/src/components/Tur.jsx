import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useSim, useUI } from '../store/sim.js'

const LANGKAH = [
  ['/dasbor', 'Selisih kota dalam satu layar', 'Timbulan 1.496 ton dibandingkan dengan kuota TPA 981 ton dan pengolahan mandiri 300 ton. Tiap kolom adalah satu TPS.'],
  ['/dasbor/peta', 'Kota dalam tiga dimensi', 'Tinggi kolom menunjukkan isi TPS. Truk bergerak mengikuti penugasan. Putar peta dengan klik kanan.'],
  ['/dasbor/tps/TPS-07', 'Satu TPS, sampai ke sensornya', 'Jarak ultrasonik diubah menjadi persen isi, lalu muncul perkiraan kapan bak penuh.'],
  ['/dasbor/rute', 'Truk berangkat karena perlu', 'Geser ambang isi untuk membandingkan jadwal tetap dengan rute berbasis data.'],
  ['/lapor', 'Warga ikut mengawasi', 'Isi formulir ini, lalu laporannya langsung masuk ke antrean DLH.'],
  ['/dasbor/laporan', 'Laporan masuk ke antrean yang sama', 'Petugas memindahkan laporan sampai selesai, dan warga dapat melacaknya.'],
  ['/petugas', 'Yang dilihat petugas', 'Daftar tugas terurut dari TPS terpenuh. Konfirmasi angkut langsung mengubah dasbor.'],
  ['/dasbor/andai', 'Bagaimana jika TPA tutup?', 'Pilih skenario untuk melihat berapa ton yang tidak punya tempat buang.', () => useSim.getState().setSkenario('tutup')],
  ['/dasbor/uji', 'Tiga target pengujian', 'Selisih maksimal 10%, notifikasi maksimal 15 menit, uptime minimal 99%.', () => useSim.getState().setSkenario('normal')],
]

export default function Tur() {
  const i = useUI((s) => s.tur)
  const set = useUI((s) => s.set)
  const nav = useNavigate()
  useEffect(() => {
    if (i < 0) return
    nav(LANGKAH[i][0])
    LANGKAH[i][3]?.()
  }, [i])
  useEffect(() => {
    if (i < 0) return
    const f = (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return
      if (e.key === 'PageDown') set({ tur: Math.min(LANGKAH.length - 1, i + 1) })
      if (e.key === 'PageUp') set({ tur: Math.max(0, i - 1) })
      if (e.key === 'Escape') set({ tur: -1 })
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [i])
  if (i < 0) return null
  const [, judul, teks] = LANGKAH[i]
  return (
    <aside className="tur" aria-label="Mode presentasi">
      <div>
        <h3>{judul}</h3>
        <p>{teks}</p>
      </div>
      <div className="aksi">
        <span className="langkah">{i + 1}/{LANGKAH.length}</span>
        <button disabled={i === 0} onClick={() => set({ tur: i - 1 })} aria-label="Sebelumnya"><ChevronLeft size={18} /></button>
        <button disabled={i === LANGKAH.length - 1} onClick={() => set({ tur: i + 1 })} aria-label="Berikutnya"><ChevronRight size={18} /></button>
        <button onClick={() => set({ tur: -1 })} aria-label="Akhiri presentasi"><X size={18} /></button>
      </div>
    </aside>
  )
}
