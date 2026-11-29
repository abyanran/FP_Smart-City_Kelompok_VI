const nf = new Intl.NumberFormat('id-ID')
const nf1 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
export const n0 = (v) => nf.format(Math.round(v))
export const n1 = (v) => nf1.format(v)
export const pct = (v) => `${v < 1 && v >= 0.995 ? 99 : Math.round(v * 100)}%`
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const EPOCH = Date.UTC(2026, 10, 30) // Senin, 30 November 2026 = menit simulasi ke-0
const d = (min) => new Date(EPOCH + min * 60000)
const p2 = (x) => String(x).padStart(2, '0')
export const jam = (min) => `${p2(d(min).getUTCHours())}.${p2(d(min).getUTCMinutes())}`
export const tanggal = (min) => `${HARI[d(min).getUTCDay()]}, ${d(min).getUTCDate()} ${BLN[d(min).getUTCMonth()]} ${d(min).getUTCFullYear()}`
export const tglPendek = (min) => `${d(min).getUTCDate()} ${BLN[d(min).getUTCMonth()]}`
export const iso = (min) => d(min).toISOString().slice(0, 19) + '+07:00'
export const lalu = (now, t) => {
  const m = Math.max(0, Math.round(now - t))
  if (m < 1) return 'baru saja'
  if (m < 60) return `${m} menit lalu`
  if (m < 1440) return `${Math.floor(m / 60)} jam lalu`
  return `${Math.floor(m / 1440)} hari lalu`
}
export const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
