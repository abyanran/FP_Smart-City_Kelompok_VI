import BangunanTPS from './BangunanTPS.jsx'

// Wrapper kompatibilitas: menggantikan visual bak sampah kecil dengan bangunan fasilitas TPS 3R.
export default function Bak({ tps, level = 0.65, ambang = 0.8, tinggi = 360, compact = false, zonaAktif, onPilihZona }) {
  return (
    <BangunanTPS
      tps={tps}
      level={level}
      ambang={ambang}
      tinggi={tinggi}
      compact={compact}
      zonaAktif={zonaAktif}
      onPilihZona={onPilihZona}
    />
  )
}
