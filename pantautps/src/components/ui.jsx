import { useEffect, useRef, useState } from 'react'
import { CircleAlert, CircleCheck, OctagonAlert, TriangleAlert } from 'lucide-react'
import { STATUS, statusOf } from '../data/tps.js'

export function Logo({ size = 30 }) {
  return (
    <span className="logo">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <path d="M5 8h22l-2.600 18H7.600z" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinejoin="round" />
        <path d="M6.600 16h18.800l-1.300 9H7.900z" fill="#ffc629" stroke="none" />
        <path d="M11 4.500a7 7 0 0 1 10 0" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" />
      </svg>
      <b>PantauTPS</b>
    </span>
  )
}

export function useTampak(opsi = { threshold: 0.35 }) {
  const ref = useRef(null)
  const [v, setV] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setV(true), io.disconnect()), opsi)
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  return [ref, v]
}

export function Kuas({ children }) {
  const [ref, v] = useTampak({ threshold: 0.6 })
  return (
    <span ref={ref} className={`kuas ${v ? 'tampak' : ''}`}>
      <svg viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true">
        <path pathLength="1" d="M2 8 C60 3 130 9 190 5 S280 4 298 7" strokeWidth="5" />
        <path pathLength="1" d="M10 11 C90 8 170 12 285 9" strokeWidth="2.500" />
      </svg>
      <span>{children}</span>
    </span>
  )
}

const IKON = { good: CircleCheck, warning: CircleAlert, serious: TriangleAlert, critical: OctagonAlert }
export function Ikon({ v, size = 16 }) {
  const I = IKON[v] || CircleAlert
  return <span className={`st st-${v}`}><I size={size} aria-hidden="true" /></span>
}
export function Status({ level }) {
  const s = STATUS[statusOf(level)]
  const I = IKON[s.v]
  return (
    <span className={`st st-${s.v}`}>
      <I size={15} aria-hidden="true" /> {s.label}
    </span>
  )
}

// Angka yang bergerak halus ke nilai barunya
export function Angka({ v, f = (x) => Math.round(x) }) {
  const [x, setX] = useState(v)
  const cur = useRef(v)
  useEffect(() => {
    const a = cur.current
    if (Math.abs(a - v) < 0.01 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cur.current = v
      setX(v)
      return
    }
    const t0 = performance.now()
    let id
    const go = (t) => {
      const p = Math.min(1, (t - t0) / 500)
      cur.current = a + (v - a) * (1 - Math.pow(1 - p, 3))
      setX(cur.current)
      if (p < 1) id = requestAnimationFrame(go)
    }
    id = requestAnimationFrame(go)
    return () => cancelAnimationFrame(id)
  }, [v])
  return <>{f(x)}</>
}

export function useLebar(awal = 600) {
  const ref = useRef(null)
  const [w, setW] = useState(awal)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(120, e.contentRect.width)))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}
