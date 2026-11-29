import { useId, useMemo } from 'react'
import { HEX, jarakCm, statusOf } from '../store/sim.js'
import { rng } from '../lib/fmt.js'

// Penampang bak TPS: sensor di atas, gelombang ultrasonik turun ke permukaan sampah.
export default function Bak({ level, tinggi = 360, ukuran = true, gelap = true }) {
  const uid = useId().replace(/[^a-z0-9]/gi, '')
  const lv = Math.min(1.3, level)
  const dasar = 330, bibir = 130 // y
  const y = dasar - Math.min(1.16, lv) * (dasar - bibir)
  const st = statusOf(level)
  const garis = gelap ? '#e9efe9' : '#10201b'
  const redup = gelap ? '#8fa399' : '#51605a'
  const isi = useMemo(() => {
    const r = rng(12)
    const W = ['#3f5a4f', '#56705f', '#7a8a6a', '#a9a27c', '#6b5c4b', '#8f7c5f', '#c4b68d', '#4b6a78', '#b9613f']
    return Array.from({ length: 190 }, (_, i) => {
      const row = Math.floor(i / 12)
      return { x: 98 + (i % 12) * 19 + r() * 14, y: row * 15 + r() * 10, w: 13 + r() * 21, h: 9 + r() * 14, a: r() * 70 - 35, c: W[Math.floor(r() * W.length)], k: r() }
    })
  }, [])
  return (
    <svg className="bak" viewBox="0 0 420 360" style={{ height: tinggi }} role="img" aria-label={`Bak terisi ${Math.round(level * 100)} persen, jarak sensor ${jarakCm(level)} sentimeter`}>
      <defs>
        <clipPath id={`b${uid}`}><path d="M84 60 H336 L318 330 H102 Z" /></clipPath>
        <linearGradient id={`g${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={HEX[st]} stopOpacity="0.55" />
          <stop offset="1" stopColor={HEX[st]} stopOpacity="0" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#b${uid})`}>
        <g style={{ transform: `translateY(${y}px)`, transition: 'transform .5s cubic-bezier(.2,.7,.2,1)' }}>
          <rect x="70" y="3" width="280" height="340" fill="#33443c" />
          {isi.map((s, i) => (
            <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.k > 0.6 ? 6 : 1.5} fill={s.c} transform={`rotate(${s.a} ${s.x + s.w / 2} ${s.y + s.h / 2})`} />
          ))}
          <rect x="70" y="-2" width="280" height="70" fill={`url(#g${uid})`} />
          <rect x="70" y="-1" width="280" height="3" fill={HEX[st]} />
        </g>
      </g>
      {/* bak */}
      <path d={`M84 ${bibir} H76 V118 H344 V${bibir} H336 L318 330 H102 Z`} fill="none" stroke={garis} strokeWidth="3" strokeLinejoin="round" />
      {[150, 210, 270].map((x) => <line key={x} x1={x} x2={x + (210 - x) * -0.06} y1={bibir + 4} y2={328} stroke={garis} strokeOpacity="0.13" strokeWidth="2" />)}
      <circle cx="130" cy="343" r="11" fill="none" stroke={garis} strokeWidth="3" />
      <circle cx="290" cy="343" r="11" fill="none" stroke={garis} strokeWidth="3" />
      {/* tiang dan sensor */}
      <path d="M344 330 H372 V34 H222" fill="none" stroke={redup} strokeWidth="4" />
      <rect x="186" y="26" width="48" height="20" rx="2" fill="#ffc629" />
      <circle cx="199" cy="46" r="6" fill="#10201b" />
      <circle cx="221" cy="46" r="6" fill="#10201b" />
      <rect x="358" y="84" width="28" height="36" rx="2" fill="#ffc629" />
      <path d="M372 84 V64" stroke="#ffc629" strokeWidth="3" />
      {[0, 1].map((i) => <path key={i} className="pancar" style={{ animationDelay: `${i * 0.5}s` }} d={`M${364 - i * 6} ${60 - i * 6} a${11 + i * 8} ${11 + i * 8} 0 0 1 ${16 + i * 12} 0`} fill="none" stroke="#ffc629" strokeWidth="2.500" strokeLinecap="round" />)}
      {/* gelombang */}
      <g>
        {[0, 1, 2, 3].map((i) => (
          <path key={i} className="gelombang" style={{ '--jauh': `${Math.max(6, y - 58)}px`, animationDelay: `${i * 0.45}s` }} d="M194 54 Q210 62 226 54" fill="none" stroke="#ffc629" strokeWidth="2.500" strokeLinecap="round" />
        ))}
      </g>
      {ukuran && (
        <g fontFamily="var(--mono)" fontSize="12" fill={garis}>
          <line x1="40" x2="40" y1="46" y2={y} stroke={redup} strokeWidth="1.500" style={{ transition: 'all .5s' }} />
          <line x1="32" x2="48" y1="46" y2="46" stroke={redup} strokeWidth="1.500" />
          <line x1="32" x2="48" y1={y} y2={y} stroke={redup} strokeWidth="1.500" />
          <text x="40" y="30" textAnchor="middle" fontSize="14" fontWeight="600">{jarakCm(level)} cm</text>
        </g>
      )}
    </svg>
  )
}
