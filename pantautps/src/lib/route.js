import { PUL } from '../data/tps.js'

const R = 6371
const rad = Math.PI / 180
export const FAKTOR = 1.35 // garis lurus menjadi perkiraan jarak jalan

export const km = (a, b) => {
  const x =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(x)) * FAKTOR
}

export const panjang = (seq) => {
  const p = [PUL, ...seq, PUL]
  let s = 0
  for (let i = 1; i < p.length; i++) s += km(p[i - 1], p[i])
  return s
}

const terdekat = (list) => {
  const sisa = [...list]
  const out = []
  let cur = PUL
  while (sisa.length) {
    let b = 0
    for (let i = 1; i < sisa.length; i++) if (km(cur, sisa[i]) < km(cur, sisa[b])) b = i
    cur = sisa.splice(b, 1)[0]
    out.push(cur)
  }
  return out
}

const duaOpt = (seq) => {
  let best = seq
  let bl = panjang(seq)
  let ubah = true
  while (ubah) {
    ubah = false
    for (let i = 0; i < best.length - 1; i++) {
      for (let j = i + 1; j < best.length; j++) {
        const c = [...best.slice(0, i), ...best.slice(i, j + 1).reverse(), ...best.slice(j + 1)]
        const l = panjang(c)
        if (l < bl - 1e-6) {
          best = c
          bl = l
          ubah = true
        }
      }
    }
  }
  return best
}

// Sapuan sudut dari pul: tiap truk melayani satu sektor kota.
const sektor = (list, k) => {
  const sudut = (p) => (Math.atan2(p.lat - PUL.lat, p.lng - PUL.lng) + Math.PI * 2.5) % (Math.PI * 2)
  const s = [...list].sort((a, b) => sudut(a) - sudut(b))
  const out = []
  const n = Math.ceil(s.length / k) || 1
  for (let i = 0; i < s.length; i += n) out.push(s.slice(i, i + n))
  return out
}

const ringkas = (rutes, all) => {
  const jarak = rutes.reduce((s, r) => s + panjang(r), 0)
  const kunj = rutes.reduce((s, r) => s + r.length, 0)
  return {
    rutes,
    jarak,
    kunj,
    sia: rutes.flat().filter((t) => t.level < 0.4).length,
    bbm: jarak / 2.8,
    jam: jarak / 22 + kunj * 0.35,
    terlewat: all.filter((t) => t.level >= 0.8 && !rutes.flat().some((x) => x.id === t.id)).length,
  }
}

// Statis: rute sektor yang sudah rapi, tetapi semua TPS dikunjungi apa pun isinya.
export const statis = (tps, k) => ringkas(sektor(tps, k).map((s) => duaOpt(terdekat(s))), tps)

// Berbasis data: hanya TPS di atas ambang, lalu urutannya diperbaiki dengan 2-opt.
export const dinamis = (tps, k, ambang) => {
  const pilih = tps.filter((t) => t.level >= ambang)
  const rutes = pilih.length ? sektor(pilih, Math.min(k, pilih.length)).map((s) => duaOpt(terdekat(s))) : []
  return ringkas(rutes, tps)
}
