import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useSim, useUI } from './store/sim.js'
import Landing from './pages/Landing.jsx'
import Palet from './components/Palet.jsx'
import Toasts from './components/Toasts.jsx'
import Tur from './components/Tur.jsx'
import PanelDemo from './components/PanelDemo.jsx'

const Dasbor = lazy(() => import('./pages/Dasbor.jsx'))
const Ringkasan = lazy(() => import('./pages/Ringkasan.jsx'))
const Peta = lazy(() => import('./pages/Peta.jsx'))
const TpsList = lazy(() => import('./pages/TpsList.jsx'))
const TpsDetail = lazy(() => import('./pages/TpsDetail.jsx'))
const Rute = lazy(() => import('./pages/Rute.jsx'))
const Andai = lazy(() => import('./pages/Andai.jsx'))
const Laporan = lazy(() => import('./pages/Laporan.jsx'))
const Integrasi = lazy(() => import('./pages/Integrasi.jsx'))
const Sirkular = lazy(() => import('./pages/Sirkular.jsx'))
const Rawat = lazy(() => import('./pages/Rawat.jsx'))
const Uji = lazy(() => import('./pages/Uji.jsx'))
const Lapor = lazy(() => import('./pages/Lapor.jsx'))
const Petugas = lazy(() => import('./pages/Petugas.jsx'))

const JUDUL = {
  '/': 'PantauTPS', '/dasbor': 'Ringkasan', '/dasbor/peta': 'Peta 3D', '/dasbor/tps': 'Daftar TPS', '/dasbor/rute': 'Rute angkut',
  '/dasbor/sirkular': 'Ekonomi sirkular', '/dasbor/andai': 'Uji skenario', '/dasbor/laporan': 'Laporan warga', '/dasbor/data': 'Arsitektur & Satu data', '/dasbor/uji': 'Uji kinerja', '/dasbor/rawat': 'Perawatan',
  '/lapor': 'Lapor TPS', '/petugas': 'Aplikasi petugas',
}

export default function App() {
  const loc = useLocation()
  const tick = useSim((s) => s.tick)
  useEffect(() => {
    let t = performance.now()
    const id = setInterval(() => {
      const n = performance.now()
      if (!document.hidden) tick(Math.min(1, (n - t) / 1000))
      t = n
    }, 400)
    return () => clearInterval(id)
  }, [tick])
  useEffect(() => {
    window.scrollTo(0, 0)
    const j = JUDUL[loc.pathname] || 'Detail TPS'
    document.title = j === 'PantauTPS' ? j : `${j} · PantauTPS`
  }, [loc.pathname])
  useEffect(() => {
    const f = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        useUI.getState().set((s) => ({ palet: !s.palet }))
      }
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [])
  return (
    <>
      <Suspense fallback={<div className="muat" role="status">Memuat…</div>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/dasbor" element={<Dasbor />}>
            <Route index element={<Ringkasan />} />
            <Route path="peta" element={<Peta />} />
            <Route path="tps" element={<TpsList />} />
            <Route path="tps/:id" element={<TpsDetail />} />
            <Route path="rute" element={<Rute />} />
            <Route path="sirkular" element={<Sirkular />} />
            <Route path="andai" element={<Andai />} />
            <Route path="laporan" element={<Laporan />} />
            <Route path="data" element={<Integrasi />} />
            <Route path="rawat" element={<Rawat />} />
            <Route path="uji" element={<Uji />} />
          </Route>
          <Route path="/lapor" element={<Lapor />} />
          <Route path="/petugas" element={<Petugas />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <Palet />
      <Toasts />
      <Tur />
      <PanelDemo />
    </>
  )
}
