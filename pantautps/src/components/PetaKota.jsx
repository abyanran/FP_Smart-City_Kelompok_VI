import { useEffect, useRef, useState } from 'react'
import { Map as GLMap, Marker, NavigationControl, setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { HEX, statusOf, useSim, useTema } from '../store/sim.js'
import { PUL } from '../data/tps.js'
import PetaSkema from './PetaSkema.jsx'

setWorkerUrl(workerUrl)

const PAL = {
  dark: { bg: '#0f1c18', air: '#16303a', hijau: '#14291f', gedung: '#18302a', jalan: '#29423a', jalanB: '#3d5a50', teks: '#a9bcb3', halo: '#0f1c18' },
  light: { bg: '#eceee5', air: '#bcd5dc', hijau: '#d5e2cc', gedung: '#dfe2d8', jalan: '#ffffff', jalanB: '#ffffff', teks: '#45544d', halo: '#f3f4ee' },
}
const cache = {}
async function gaya(tema) {
  if (!cache[tema]) {
    const j = await (await fetch(`https://tiles.openfreemap.org/styles/${tema === 'dark' ? 'dark' : 'positron'}`)).json()
    const p = PAL[tema]
    j.layers = j.layers.filter((l) => !/oneway|name_other|rail|aeroway-area|boundary_(state|country)/.test(l.id))
    for (const l of j.layers) {
      l.paint = { ...(l.paint || {}) }
      if (l.type === 'background') l.paint['background-color'] = p.bg
      else if (l.type === 'fill') {
        delete l.paint['fill-pattern']
        l.paint['fill-color'] = /water/.test(l.id) ? p.air : /wood|park/.test(l.id) ? p.hijau : /building/.test(l.id) ? p.gedung : p.bg
        if (/building/.test(l.id)) l.paint['fill-outline-color'] = p.gedung
      } else if (l.type === 'line') l.paint['line-color'] = /water/.test(l.id) ? p.air : /major|motorway/.test(l.id) ? p.jalanB : p.jalan
      else if (l.type === 'symbol') {
        l.paint['text-color'] = p.teks
        l.paint['text-halo-color'] = p.halo
      }
    }
    cache[tema] = j
  }
  return structuredClone(cache[tema])
}

// Tapak persegi panjang bangunan fasilitas TPS 3R (bukan kolom heksagonal bak kecil)
const bangunanTapak = (lat, lng, rx = 250, ry = 165) => {
  const dx = rx / 111320 / Math.cos((lat * Math.PI) / 180)
  const dy = ry / 110540
  return [[[lng - dx, lat - dy], [lng + dx, lat - dy], [lng + dx, lat + dy], [lng - dx, lat + dy], [lng - dx, lat - dy]]]
}
const fc = (features) => ({ type: 'FeatureCollection', features })
const kolom = (tps, pilih) =>
  fc(tps.map((t) => ({
    type: 'Feature', properties: { id: t.id, h: Math.max(70, t.level * 1450), c: t.id === pilih ? '#5cc8ff' : HEX[statusOf(t.level)] },
    geometry: { type: 'Polygon', coordinates: bangunanTapak(t.lat, t.lng) },
  })))
const tapak = (tps) => fc(tps.filter((t) => t.level < 0.98).map((t) => ({ type: 'Feature', properties: { b: t.level * 1450, h: 1450 }, geometry: { type: 'Polygon', coordinates: bangunanTapak(t.lat, t.lng) } })))
const titik = (tps) => fc(tps.map((t) => ({ type: 'Feature', properties: { id: t.id, c: HEX[statusOf(t.level)], n: t.kec, p: Math.round(t.level * 100) + '%' }, geometry: { type: 'Point', coordinates: [t.lng, t.lat] } })))

const lengkung = (a, b, n = 24) => {
  const mx = (a.lng + b.lng) / 2 - (b.lat - a.lat) * 0.12, my = (a.lat + b.lat) / 2 + (b.lng - a.lng) * 0.12
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    return [(1 - t) ** 2 * a.lng + 2 * t * (1 - t) * mx + t * t * b.lng, (1 - t) ** 2 * a.lat + 2 * t * (1 - t) * my + t * t * b.lat]
  })
}

export default function PetaKota({ mode = '3d', pilih, onPilih, rute, truk = true, laporan, fokus, interaktif = true, geser = 0, className = '' }) {
  const el = useRef(null)
  const map = useRef(null)
  const siap = useRef(false)
  const cb = useRef(onPilih)
  cb.current = onPilih
  const pil = useRef(pilih)
  pil.current = pilih
  const tema = useTema((s) => s.tema)
  const [gagal, setGagal] = useState(false)
  const [muat, setMuat] = useState(true)

  useEffect(() => {
    let mati = false, unsub, penanda = []
    setGagal(false)
    setMuat(true)
    siap.current = false
    gaya(tema)
      .then((style) => {
        if (mati) return
        const m = new GLMap({
          container: el.current, style, center: fokus ? [fokus.lng, fokus.lat] : [107.638, -6.914],
          zoom: fokus ? 13.4 : mode === '3d' ? 12.1 : 11.4, pitch: mode === '3d' ? 56 : 0, bearing: mode === '3d' ? -18 : 0,
          interactive: interaktif, attributionControl: { compact: true }, maxBounds: [[107.3, -7.15], [108, -6.65]], cooperativeGestures: false,
        })
        map.current = m
        if (geser && window.innerWidth > 900) m.setPadding({ left: geser, top: 60, right: 0, bottom: 0 })
        if (interaktif) m.addControl(new NavigationControl({ visualizePitch: true }), 'top-right')
        m.on('load', () => {
          if (mati) return
          const s = useSim.getState()
          m.addSource('rute', { type: 'geojson', data: fc([]) })
          m.addLayer({ id: 'rute', type: 'line', source: 'rute', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': 3, 'line-opacity': 0.9 } })
          m.addSource('jalur', { type: 'geojson', data: fc([]) })
          m.addLayer({ id: 'jalur', type: 'line', source: 'jalur', paint: { 'line-color': '#ffc629', 'line-width': 2, 'line-opacity': 0.7, 'line-dasharray': [1, 2] } })
          if (mode === '3d') {
            m.setLight({ anchor: 'viewport', color: '#ffffff', intensity: 0.22 })
            m.addSource('tapak', { type: 'geojson', data: tapak(s.tps) })
            m.addLayer({ id: 'tapak', type: 'fill-extrusion', source: 'tapak', paint: { 'fill-extrusion-color': tema === 'dark' ? '#8fb3a5' : '#51605a', 'fill-extrusion-base': ['get', 'b'], 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-opacity': 0.16 } })
            m.addSource('tps', { type: 'geojson', data: kolom(s.tps, pil.current) })
            m.addLayer({ id: 'tps', type: 'fill-extrusion', source: 'tps', paint: { 'fill-extrusion-color': ['get', 'c'], 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-opacity': 0.95 } })
          }
          m.addSource('titik', { type: 'geojson', data: titik(s.tps) })
          if (mode !== '3d') m.addLayer({ id: 'tps', type: 'circle', source: 'titik', paint: { 'circle-color': ['get', 'c'], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 5, 13, 11], 'circle-stroke-width': 2, 'circle-stroke-color': PAL[tema].bg } })
          m.addSource('truk', { type: 'geojson', data: fc([]) })
          m.addLayer({ id: 'truk', type: 'circle', source: 'truk', paint: { 'circle-color': '#ffc629', 'circle-radius': 6, 'circle-stroke-color': '#10201b', 'circle-stroke-width': 2.5 } })
          m.on('click', 'tps', (e) => cb.current?.(e.features[0].properties.id))
          m.on('mouseenter', 'tps', () => (m.getCanvas().style.cursor = 'pointer'))
          m.on('mouseleave', 'tps', () => (m.getCanvas().style.cursor = ''))
          siap.current = true
          setMuat(false)
          let t = 0
          const segar = (st) => {
            if (!siap.current) return
            const n = performance.now()
            if (n - t > 700) {
              t = n
              if (mode === '3d') {
                m.getSource('tps')?.setData(kolom(st.tps, pil.current))
                m.getSource('tapak')?.setData(tapak(st.tps))
              }
              m.getSource('titik')?.setData(titik(st.tps))
            }
            if (truk) {
              const g = [], jl = []
              for (const k of st.trucks) {
                const b = st.tps.find((x) => x.id === k.tpsId)
                const c = lengkung(PUL, b)
                const p = Math.min(1, (st.now - k.t0) / (k.t1 - k.t0))
                const i = Math.min(c.length - 2, Math.floor(p * (c.length - 1))), f = p * (c.length - 1) - i
                g.push({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [c[i][0] + (c[i + 1][0] - c[i][0]) * f, c[i][1] + (c[i + 1][1] - c[i][1]) * f] } })
                jl.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: c.slice(i) } })
              }
              m.getSource('truk')?.setData(fc(g))
              m.getSource('jalur')?.setData(fc(jl))
            }
          }
          segar(s)
          unsub = useSim.subscribe(segar)
          gambarRute()
          if (laporan) {
            penanda = laporan.map((l) => {
              const d = document.createElement('div')
              d.className = 'pin-lapor'
              d.title = `${l.id} ${l.jenis}`
              return new Marker({ element: d }).setLngLat([l.lng, l.lat]).addTo(m)
            })
          }
        })
      })
      .catch(() => !mati && setGagal(true))
    return () => {
      mati = true
      siap.current = false
      unsub?.()
      penanda.forEach((p) => p.remove())
      map.current?.remove()
      map.current = null
    }
  }, [tema, mode, fokus?.lat])

  const gambarRute = () => {
    const m = map.current
    if (!m || !m.getSource('rute')) return
    m.getSource('rute').setData(fc((rute || []).map((r) => ({
      type: 'Feature', properties: { c: r.warna },
      geometry: { type: 'LineString', coordinates: [PUL, ...r.titik, PUL].flatMap((p, i, a) => (i ? lengkung(a[i - 1], p, 14) : [])) },
    }))))
  }
  useEffect(gambarRute, [rute])
  useEffect(() => {
    const m = map.current
    if (!m || !siap.current || !pilih) return
    const t = useSim.getState().tps.find((x) => x.id === pilih)
    if (t) m.easeTo({ center: [t.lng, t.lat], zoom: Math.max(m.getZoom(), 12.6), duration: 900 })
  }, [pilih])

  return (
    <div className={`peta ${className}`}>
      <div ref={el} className="peta-gl" />
      {muat && !gagal && <p className="peta-info">Memuat peta Bandung…</p>}
      {gagal && <PetaSkema pilih={pilih} onPilih={onPilih} rute={rute} laporan={laporan} truk={truk} />}
    </div>
  )
}
