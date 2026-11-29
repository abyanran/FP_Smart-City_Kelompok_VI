import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { PESAN, useSim, useUI } from '../store/sim.js'
import { Ikon } from './ui.jsx'

function Toast({ t }) {
  const buang = useSim((s) => s.buangToast)
  useEffect(() => {
    const id = setTimeout(() => buang(t.key), 5500)
    return () => clearTimeout(id)
  }, [t.key])
  const [judul, sub, v] = t.alert ? PESAN[t.alert.kind](t.alert) : [t.teks, t.sub, 'good']
  return (
    <motion.div className="toast" layout initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.25 }}>
      <Ikon v={v} size={18} />
      <div><b>{judul}</b><small>{sub}</small></div>
      <button onClick={() => buang(t.key)} aria-label="Tutup notifikasi"><X size={16} /></button>
    </motion.div>
  )
}

export default function Toasts() {
  const list = useSim((s) => s.toasts)
  const tur = useUI((s) => s.tur)
  const { pathname } = useLocation()
  if (pathname === '/') return null
  return (
    <div className="toasts" aria-live="polite" style={tur >= 0 ? { bottom: 130 } : undefined}>
      <AnimatePresence>{list.filter((t) => pathname !== '/lapor' || !t.alert).map((t) => <Toast key={t.key} t={t} />)}</AnimatePresence>
    </div>
  )
}
