import { useState } from 'react'
import { useLebar } from './ui.jsx'
import { n0 } from '../lib/fmt.js'

const ticks = (max, n = 4) => {
  const raw = max / n
  const p = Math.pow(10, Math.floor(Math.log10(raw || 1)))
  const s = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= raw) || raw
  const out = []
  for (let v = 0; v <= max + 1e-9; v += s) out.push(v)
  return out
}

export function Tip({ x, w, children, top = 8 }) {
  const kanan = x > w / 2
  return (
    <div className="tip" style={{ top, ...(kanan ? { right: w - x + 14 } : { left: x + 14 }) }}>
      {children}
    </div>
  )
}

export function Legenda({ items }) {
  return (
    <ul className="legenda">
      {items.map((i) => (
        <li key={i.nama}>
          <i className={i.garis ? 'lg-garis' : 'lg-kotak'} style={{ background: i.warna }} /> {i.nama}
        </li>
      ))}
    </ul>
  )
}

/* Garis/area dengan sumbu tunggal. seri: [{nama, warna, data:[{x,y}], area, proyeksi}] */
export function Garis({ seri, x0, x1, ymax, fx, fy = n0, tinggi = 260, xticks, acuan = [], unit = '' }) {
  const [ref, w] = useLebar()
  const [h, setH] = useState(null)
  const L = 44, R = 16, T = 14, B = 28
  const X = (v) => L + ((v - x0) / (x1 - x0)) * (w - L - R)
  const Y = (v) => T + (1 - v / ymax) * (tinggi - T - B)
  const semua = seri[0].data
  const gerak = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const xv = x0 + ((e.clientX - r.left - L) / (w - L - R)) * (x1 - x0)
    let b = 0
    semua.forEach((p, i) => Math.abs(p.x - xv) < Math.abs(semua[b].x - xv) && (b = i))
    setH(b)
  }
  const p = h != null ? semua[Math.min(h, semua.length - 1)] : null
  return (
    <div className="grafik" ref={ref}>
      <svg
        width={w} height={tinggi} role="img" tabIndex={0}
        aria-label={`Grafik ${seri.map((s) => s.nama).join(', ')}`}
        onPointerMove={gerak} onPointerLeave={() => setH(null)} onBlur={() => setH(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') setH((i) => Math.min(semua.length - 1, (i ?? -1) + 1))
          if (e.key === 'ArrowLeft') setH((i) => Math.max(0, (i ?? semua.length) - 1))
        }}
      >
        {ticks(ymax).map((t) => (
          <g key={t}>
            <line x1={L} x2={w - R} y1={Y(t)} y2={Y(t)} className="g-grid" />
            <text x={L - 8} y={Y(t) + 4} textAnchor="end" className="g-teks">{fy(t)}</text>
          </g>
        ))}
        {xticks.map((t) => (
          <text key={t} x={X(t)} y={tinggi - 8} textAnchor="middle" className="g-teks">{fx(t)}</text>
        ))}
        {acuan.map((a) => (
          <g key={a.nama}>
            <line x1={L} x2={w - R} y1={Y(a.y)} y2={Y(a.y)} className="g-acuan" />
            <text x={a.kanan ? w - R : L + 6} textAnchor={a.kanan ? 'end' : 'start'} y={Y(a.y) - 6} className="g-label">{a.nama}</text>
          </g>
        ))}
        {seri.map((s) => {
          const d = s.data.map((q, i) => `${i ? 'L' : 'M'}${X(q.x).toFixed(1)} ${Y(Math.min(ymax, q.y)).toFixed(1)}`).join('')
          const akhir = s.data.at(-1)
          return (
            <g key={s.nama}>
              {s.area && <path d={`${d}L${X(akhir.x)} ${Y(0)}L${X(s.data[0].x)} ${Y(0)}Z`} fill={s.warna} opacity="0.1" />}
              <path d={d} fill="none" stroke={s.warna} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              {s.proyeksi && (
                <path d={`M${X(akhir.x)} ${Y(akhir.y)}L${X(s.proyeksi.x)} ${Y(Math.min(ymax, s.proyeksi.y))}`} stroke={s.warna} strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round" fill="none" />
              )}
              <circle cx={X(akhir.x)} cy={Y(Math.min(ymax, akhir.y))} r="4.500" fill={s.warna} stroke="var(--surface)" strokeWidth="2" />
            </g>
          )
        })}
        {p && (
          <g>
            <line x1={X(p.x)} x2={X(p.x)} y1={T} y2={tinggi - B} className="g-silang" />
            {seri.map((s) => {
              const q = s.data[Math.min(h, s.data.length - 1)]
              return <circle key={s.nama} cx={X(q.x)} cy={Y(Math.min(ymax, q.y))} r="4.500" fill={s.warna} stroke="var(--surface)" strokeWidth="2" />
            })}
          </g>
        )}
      </svg>
      {p && (
        <Tip x={X(p.x)} w={w}>
          <small>{fx(p.x, true)}</small>
          {seri.map((s) => (
            <div key={s.nama}>
              <i style={{ background: s.warna }} /> <b>{fy(s.data[Math.min(h, s.data.length - 1)].y)}{unit}</b> {s.nama}
            </div>
          ))}
        </Tip>
      )}
    </div>
  )
}

/* Batang bertumpuk vertikal */
export function Tumpuk({ data, kunci, fx, tinggi = 260, acuan, unit = ' ton' }) {
  const [ref, w] = useLebar()
  const [h, setH] = useState(null)
  const L = 44, R = 8, T = 14, B = 28
  const max = Math.max(...data.map((d) => kunci.reduce((s, k) => s + d[k.k], 0)), acuan?.y || 0) * 1.06
  const Y = (v) => T + (1 - v / max) * (tinggi - T - B)
  const band = (w - L - R) / data.length
  const bw = Math.min(24, band * 0.66)
  return (
    <div className="grafik" ref={ref}>
      <svg width={w} height={tinggi} role="img" aria-label={`Grafik batang ${kunci.map((k) => k.nama).join(', ')}`} onPointerLeave={() => setH(null)}>
        {ticks(max).map((t) => (
          <g key={t}>
            <line x1={L} x2={w - R} y1={Y(t)} y2={Y(t)} className="g-grid" />
            <text x={L - 8} y={Y(t) + 4} textAnchor="end" className="g-teks">{n0(t)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          let y = 0
          const cx = L + band * i + band / 2
          return (
            <g key={i} onPointerEnter={() => setH(i)} opacity={h == null || h === i ? 1 : 0.55}>
              <rect x={cx - band / 2} y={T} width={band} height={tinggi - T - B} fill="transparent" />
              {kunci.map((k, j) => {
                const a = Y(y), b = Y(y + d[k.k])
                y += d[k.k]
                const gap = j < kunci.length - 1 ? 2 : 0
                const hh = Math.max(0, a - b - gap)
                const rr = j === kunci.length - 1 ? Math.min(4, bw / 2, hh) : 0
                return hh > 0 && (
                  <path key={k.k} fill={k.warna}
                    d={`M${cx - bw / 2} ${a}V${b + gap + rr}q0 ${-rr} ${rr} ${-rr}H${cx + bw / 2 - rr}q${rr} 0 ${rr} ${rr}V${a}Z`} />
                )
              })}
              {(i % Math.ceil(44 / band) === 0) && <text x={cx} y={tinggi - 8} textAnchor="middle" className="g-teks">{fx(d)}</text>}
            </g>
          )
        })}
        {acuan && (
          <g pointerEvents="none">
            <line x1={L} x2={w - R} y1={Y(acuan.y)} y2={Y(acuan.y)} className="g-acuan" />
            <text x={w - R} y={Y(acuan.y) - 6} textAnchor="end" className="g-label g-halo">{acuan.nama}</text>
          </g>
        )}
      </svg>
      {h != null && (
        <Tip x={L + band * h + band / 2} w={w}>
          <small>{fx(data[h], true)}</small>
          {[...kunci].reverse().map((k) => (
            <div key={k.k}><i style={{ background: k.warna }} /> <b>{n0(data[h][k.k])}{unit}</b> {k.nama}</div>
          ))}
        </Tip>
      )}
    </div>
  )
}

export function Histogram({ data, langkah, max, batas, unit, tinggi = 240 }) {
  const [ref, w] = useLebar()
  const [h, setH] = useState(null)
  const n = Math.ceil(max / langkah)
  const bin = Array.from({ length: n }, (_, i) => data.filter((v) => v >= i * langkah && v < (i + 1) * langkah).length)
  const L = 36, R = 12, T = 22, B = 30
  const top = Math.max(...bin) * 1.1
  const band = (w - L - R) / n
  const bw = Math.min(24, band - 3)
  const Y = (v) => T + (1 - v / top) * (tinggi - T - B)
  const X = (v) => L + (v / max) * (w - L - R)
  return (
    <div className="grafik" ref={ref}>
      <svg width={w} height={tinggi} role="img" aria-label="Sebaran waktu notifikasi" onPointerLeave={() => setH(null)}>
        {ticks(top, 3).map((t) => (
          <g key={t}>
            <line x1={L} x2={w - R} y1={Y(t)} y2={Y(t)} className="g-grid" />
            <text x={L - 8} y={Y(t) + 4} textAnchor="end" className="g-teks">{n0(t)}</text>
          </g>
        ))}
        {bin.map((b, i) => {
          const cx = L + band * (i + 0.5), y = Y(b), r = Math.min(4, Y(0) - y)
          return (
            <g key={i} onPointerEnter={() => setH(i)} opacity={h == null || h === i ? 1 : 0.6}>
              <rect x={cx - band / 2} y={T} width={band} height={tinggi - T - B} fill="transparent" />
              {b > 0 && <path fill="var(--s1)" d={`M${cx - bw / 2} ${Y(0)}V${y + r}q0 ${-r} ${r} ${-r}H${cx + bw / 2 - r}q${r} 0 ${r} ${r}V${Y(0)}Z`} />}
            </g>
          )
        })}
        {[0, 5, 10, 15].filter((t) => t <= max).map((t) => <text key={t} x={X(t)} y={tinggi - 8} textAnchor="middle" className="g-teks">{t}</text>)}
        <line x1={X(batas)} x2={X(batas)} y1={T - 8} y2={tinggi - B} className="g-acuan" />
        <text x={X(batas) - 6} y={T} textAnchor="end" className="g-label">Batas {batas} {unit}</text>
      </svg>
      {h != null && (
        <Tip x={L + band * (h + 0.5)} w={w} top={30}>
          <small>{h * langkah} sampai {(h + 1) * langkah} {unit}</small>
          <div><i style={{ background: 'var(--s1)' }} /> <b>{bin[h]}</b> notifikasi</div>
        </Tip>
      )}
    </div>
  )
}

export function Sebar({ data, tinggi = 300 }) {
  const [ref, w] = useLebar()
  const [h, setH] = useState(null)
  const L = 44, R = 14, T = 14, B = 42
  const X = (v) => L + (v / 110) * (w - L - R)
  const Y = (v) => T + (1 - v / 110) * (tinggi - T - B)
  const dekat = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const mx = e.clientX - r.left, my = e.clientY - r.top
    let b = null, bd = 900
    data.forEach((p, i) => {
      const d = (X(p.manual) - mx) ** 2 + (Y(p.sensor) - my) ** 2
      if (d < bd) { bd = d; b = i }
    })
    setH(b)
  }
  return (
    <div className="grafik" ref={ref}>
      <svg width={w} height={tinggi} role="img" aria-label="Sensor dibanding sampling manual" onPointerMove={dekat} onPointerLeave={() => setH(null)}>
        <path d={`M${X(0)} ${Y(10)}L${X(100)} ${Y(110)}L${X(110)} ${Y(110)}L${X(110)} ${Y(100)}L${X(10)} ${Y(0)}L${X(0)} ${Y(0)}Z`} fill="var(--s1)" opacity="0.1" />
        {[0, 25, 50, 75, 100].map((t) => (
          <g key={t}>
            <line x1={L} x2={w - R} y1={Y(t)} y2={Y(t)} className="g-grid" />
            <text x={L - 8} y={Y(t) + 4} textAnchor="end" className="g-teks">{t}%</text>
            <text x={X(t)} y={tinggi - 22} textAnchor="middle" className="g-teks">{t}%</text>
          </g>
        ))}
        <line x1={X(0)} y1={Y(0)} x2={X(110)} y2={Y(110)} className="g-acuan" />
        {data.map((p, i) => {
          const luar = Math.abs(p.sensor - p.manual) > 10
          return luar ? (
            <path key={i} d={`M${X(p.manual)} ${Y(p.sensor) - 6}l6 11h-12z`} fill="var(--critical)" stroke="var(--surface)" strokeWidth="1.500" />
          ) : (
            <circle key={i} cx={X(p.manual)} cy={Y(p.sensor)} r={h === i ? 6 : 4.5} fill="var(--s1)" stroke="var(--surface)" strokeWidth="1.500" />
          )
        })}
        <text x={(w + L) / 2} y={tinggi - 4} textAnchor="middle" className="g-teks">Sampling manual</text>
      </svg>
      {h != null && (
        <Tip x={X(data[h].manual)} w={w} top={Math.max(4, Y(data[h].sensor) - 70)}>
          <div><b>{Math.round(data[h].sensor)}%</b> sensor</div>
          <div><b>{Math.round(data[h].manual)}%</b> manual</div>
          <small>Selisih {Math.abs(data[h].sensor - data[h].manual).toFixed(1).replace('.', ',')} poin</small>
        </Tip>
      )}
    </div>
  )
}

/* Satu keseluruhan dibagi beberapa bagian */
export function BarBagi({ bagian, label }) {
  const total = bagian.reduce((s, b) => s + b.v, 0) || 1
  return (
    <div className="barbagi" role="img" aria-label={`${label}: ${bagian.map((b) => `${b.nama} ${n0(b.v)} ton`).join(', ')}`}>
      {bagian.filter((b) => b.v > 0.5).map((b) => (
        <span key={b.nama} style={{ flexGrow: b.v / total, background: b.warna, color: b.teks || '#fff' }} title={`${b.nama}: ${n0(b.v)} ton (${Math.round((b.v / total) * 100)}%)`}>
          {b.v / total > 0.1 ? n0(b.v) : ''}
        </span>
      ))}
    </div>
  )
}
