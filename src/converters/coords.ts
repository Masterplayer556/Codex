// Koordinaten umrechnen: Dezimalgrad, Grad + Dezimalminuten (Geocaching), Grad/Minuten/Sekunden,
// Schweizer Landeskoordinaten LV95 und LV03 (Näherungsformeln von swisstopo, ~1 m) und UTM (WGS84).
export interface LatLon {
  lat: number
  lon: number
}

export type CoordFormat = 'dd' | 'dmm' | 'dms' | 'lv95' | 'lv03' | 'utm'
export const COORD_FORMATS: CoordFormat[] = ['dd', 'dmm', 'dms', 'lv95', 'lv03', 'utm']

const pad = (n: number, w: number) => String(n).padStart(w, '0')

// ---------------------------------------------------------------- Schweiz (swisstopo)

export function toLv95({ lat, lon }: LatLon): { e: number; n: number } {
  const p = (lat * 3600 - 169028.66) / 10000
  const l = (lon * 3600 - 26782.5) / 10000
  const e = 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l ** 3
  const n = 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p ** 3
  return { e, n }
}

export function fromLv95(e: number, n: number): LatLon {
  const y = (e - 2600000) / 1e6
  const x = (n - 1200000) / 1e6
  const l = 2.6779094 + 4.728982 * y + 0.791484 * y * x + 0.1306 * y * x * x - 0.0436 * y ** 3
  const p = 16.9023892 + 3.238272 * x - 0.270978 * y * y - 0.002528 * x * x - 0.0447 * y * y * x - 0.014 * x ** 3
  return { lat: (p * 100) / 36, lon: (l * 100) / 36 }
}

// ---------------------------------------------------------------- UTM (WGS84, Krüger-Reihe bis 3. Ordnung)

const A = 6378137
const F = 1 / 298.257223563
const K0 = 0.9996
const N_ = F / (2 - F)
const AA = (A / (1 + N_)) * (1 + N_ ** 2 / 4 + N_ ** 4 / 64)
const ALPHA = [N_ / 2 - (2 / 3) * N_ ** 2 + (5 / 16) * N_ ** 3, (13 / 48) * N_ ** 2 - (3 / 5) * N_ ** 3, (61 / 240) * N_ ** 3]
const BETA = [N_ / 2 - (2 / 3) * N_ ** 2 + (37 / 96) * N_ ** 3, (1 / 48) * N_ ** 2 + (1 / 15) * N_ ** 3, (17 / 480) * N_ ** 3]
const DELTA = [2 * N_ - (2 / 3) * N_ ** 2 - 2 * N_ ** 3, (7 / 3) * N_ ** 2 - (8 / 5) * N_ ** 3, (56 / 15) * N_ ** 3]
const BANDS = 'CDEFGHJKLMNPQRSTUVWX'
const rad = (d: number) => (d * Math.PI) / 180
const deg = (r: number) => (r * 180) / Math.PI

export interface Utm {
  zone: number
  band: string
  e: number
  n: number
}

export function toUtm({ lat, lon }: LatLon): Utm {
  // lon = 180 gehört noch zu Zone 60
  let zone = Math.min(60, Math.floor((lon + 180) / 6) + 1)
  // Norwegen und Spitzbergen
  if (lat >= 56 && lat < 64 && lon >= 3 && lon < 12) zone = 32
  if (lat >= 72 && lat < 84 && lon >= 0 && lon < 42) zone = lon < 9 ? 31 : lon < 21 ? 33 : lon < 33 ? 35 : 37
  const lon0 = rad((zone - 1) * 6 - 180 + 3)
  const phi = rad(lat)
  const lam = rad(lon) - lon0
  const t = Math.sinh(Math.atanh(Math.sin(phi)) - ((2 * Math.sqrt(N_)) / (1 + N_)) * Math.atanh(((2 * Math.sqrt(N_)) / (1 + N_)) * Math.sin(phi)))
  const xi = Math.atan(t / Math.cos(lam))
  const eta = Math.atanh(Math.sin(lam) / Math.sqrt(1 + t * t))
  let e = eta
  let n = xi
  for (let j = 1; j <= 3; j++) {
    e += ALPHA[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta)
    n += ALPHA[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta)
  }
  const E = 500000 + K0 * AA * e
  const N = K0 * AA * n + (lat < 0 ? 10000000 : 0)
  return { zone, band: BANDS[Math.min(19, Math.max(0, Math.floor((lat + 80) / 8)))], e: E, n: N }
}

export function fromUtm(zone: number, south: boolean, E: number, N: number): LatLon {
  const xi = (N - (south ? 10000000 : 0)) / (K0 * AA)
  const eta = (E - 500000) / (K0 * AA)
  let xi2 = xi
  let eta2 = eta
  for (let j = 1; j <= 3; j++) {
    xi2 -= BETA[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta)
    eta2 -= BETA[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta)
  }
  const chi = Math.asin(Math.sin(xi2) / Math.cosh(eta2))
  let phi = chi
  for (let j = 1; j <= 3; j++) phi += DELTA[j - 1] * Math.sin(2 * j * chi)
  const lon0 = (zone - 1) * 6 - 180 + 3
  return { lat: deg(phi), lon: lon0 + deg(Math.atan(Math.sinh(eta2) / Math.cos(xi2))) }
}

// ---------------------------------------------------------------- Lesen

const num = (s: string) => Number(s.replace(',', '.'))

/** Eine Achse in Grad aus «47.5», «47° 22.614», «47°22'36.8"» (mit N/S/E/O/W davor oder dahinter) */
function axis(s: string): { v: number; hemi: string | null } | null {
  const t = s.trim().toUpperCase()
  const hemi = (t.match(/^[NSEOW]|[NSEOW]$/) ?? [null])[0]
  const body = t.replace(/^[NSEOW]\s*|\s*[NSEOW]$/g, '').trim()
  const m = body.match(/^(-?\d+(?:[.,]\d+)?)(?:\s*[°º:\s]\s*(\d+(?:[.,]\d+)?))?(?:\s*['′:\s]\s*(\d+(?:[.,]\d+)?))?\s*(?:["″]|'')?\s*$/)
  if (!m) return null
  const d = num(m[1])
  const min = m[2] ? num(m[2]) : 0
  const sec = m[3] ? num(m[3]) : 0
  if (min >= 60 || sec >= 60) return null
  // Vorzeichen aus dem Text: «-0 30» ist −0.5 (Math.sign(-0) wäre nicht negativ)
  const v = (m[1].startsWith('-') ? -1 : 1) * (Math.abs(d) + min / 60 + sec / 3600)
  return { v: hemi === 'S' || hemi === 'W' ? -Math.abs(v) : v, hemi }
}

export interface ParsedCoord {
  pos: LatLon
  /** erkanntes Eingabeformat */
  from: CoordFormat
}

/** Liest alle unterstützten Formate. Ungültig → null */
export function parseCoord(input: string): ParsedCoord | null {
  const s = input.trim().replace(/\s+/g, ' ')
  if (!s) return null
  // UTM: «32T 465000 5246000»
  const u = s.match(/^(\d{1,2})\s*([C-HJ-NP-X])\s+(\d{5,7}(?:[.,]\d+)?)\s*[,;\s]\s*(\d{6,8}(?:[.,]\d+)?)$/i)
  if (u) {
    const zone = Number(u[1])
    if (zone < 1 || zone > 60) return null
    return { pos: fromUtm(zone, u[2].toUpperCase() < 'N', num(u[3]), num(u[4])), from: 'utm' }
  }
  // Schweiz: zwei grosse Zahlen (LV95 2'xxx'xxx / 1'xxx'xxx, LV03 6 Stellen)
  const ch = s.replace(/['’]/g, '').match(/^(\d{6,7}(?:[.,]\d+)?)\s*[,;/\s]\s*(\d{6,7}(?:[.,]\d+)?)$/)
  if (ch) {
    let e = num(ch[1])
    let n = num(ch[2])
    if (n > e) [e, n] = [n, e]
    const lv95 = e >= 2_000_000
    if (!lv95) {
      e += 2_000_000
      n += 1_000_000
    }
    if (e < 2_400_000 || e > 2_900_000 || n < 1_000_000 || n > 1_350_000) return null
    return { pos: fromLv95(e, n), from: lv95 ? 'lv95' : 'lv03' }
  }
  // Breite und Länge: an N/S und E/O/W trennen, sonst an Komma oder in der Mitte
  let parts: string[] | null = null
  const hm = s.toUpperCase().match(/^([NS].*?)\s*[,;]?\s*([EOW].*)$/) ?? s.toUpperCase().match(/^(.*?[NS])\s*[,;]?\s*(.*?[EOW])$/)
  if (hm) parts = [hm[1], hm[2]]
  else if (/[;]/.test(s)) parts = s.split(';')
  else if ((s.match(/,/g) ?? []).length === 1) parts = s.split(',')
  else {
    const sp = s.split(' ')
    if (sp.length % 2 === 0) parts = [sp.slice(0, sp.length / 2).join(' '), sp.slice(sp.length / 2).join(' ')]
  }
  if (!parts || parts.length !== 2) return null
  const a = axis(parts[0])
  const b = axis(parts[1])
  if (!a || !b) return null
  let lat = a.v
  let lon = b.v
  if ((a.hemi && /[EOW]/.test(a.hemi)) || (b.hemi && /[NS]/.test(b.hemi))) [lat, lon] = [lon, lat]
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null
  const from: CoordFormat = /'|′|"|″/.test(s) || /\d\s+\d+\s+\d/.test(s) ? 'dms' : /°|º|\d\s+\d/.test(s) ? 'dmm' : 'dd'
  return { pos: { lat, lon }, from }
}

// ---------------------------------------------------------------- Schreiben

function dmm(v: number, pos: string, neg: string, w: number) {
  const a = Math.abs(v)
  let d = Math.floor(a)
  let m = Math.round((a - d) * 60 * 1000) / 1000
  if (m >= 60) {
    d++
    m = 0
  }
  return `${v < 0 ? neg : pos} ${pad(d, w)}° ${m.toFixed(3).padStart(6, '0')}`
}

function dms(v: number, pos: string, neg: string) {
  const a = Math.abs(v)
  let d = Math.floor(a)
  let m = Math.floor((a - d) * 60)
  let s = Math.round(((a - d) * 60 - m) * 60 * 10) / 10
  if (s >= 60) {
    s = 0
    m++
  }
  if (m >= 60) {
    m = 0
    d++
  }
  return `${d}°${pad(m, 2)}'${s.toFixed(1).padStart(4, '0')}"${v < 0 ? neg : pos}`
}

const swiss = (n: number) => Math.round(n).toLocaleString('de-CH').replace(/[’’]/g, "'")

/** Koordinate in einem Format; null, wenn das Format dort nicht gilt (Schweizer Koordinaten ausserhalb der Schweiz) */
export function formatCoord(p: LatLon, f: CoordFormat, lang: 'de' | 'en' = 'de'): string | null {
  const east = lang === 'de' ? 'O' : 'E'
  switch (f) {
    case 'dd':
      return `${p.lat.toFixed(6)}, ${p.lon.toFixed(6)}`
    case 'dmm':
      return `${dmm(p.lat, 'N', 'S', 2)} ${dmm(p.lon, east, 'W', 3)}`
    case 'dms':
      return `${dms(p.lat, 'N', 'S')} ${dms(p.lon, east, 'W')}`
    case 'lv95':
    case 'lv03': {
      if (p.lat < 45.5 || p.lat > 48 || p.lon < 5.5 || p.lon > 11) return null
      const { e, n } = toLv95(p)
      return f === 'lv95' ? `${swiss(e)} / ${swiss(n)}` : `${swiss(e - 2_000_000)} / ${swiss(n - 1_000_000)}`
    }
    case 'utm': {
      if (p.lat < -80 || p.lat > 84) return null
      const u = toUtm(p)
      return `${u.zone}${u.band} ${Math.round(u.e)} ${Math.round(u.n)}`
    }
  }
}

/** Entfernung (km, Kugel) und Richtung (Grad, 0 = Nord) zwischen zwei Punkten */
export function distanceBearing(a: LatLon, b: LatLon): { km: number; bearing: number } {
  const R = 6371.0088
  const p1 = rad(a.lat)
  const p2 = rad(b.lat)
  const dl = rad(b.lon - a.lon)
  const h = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2
  const km = 2 * R * Math.asin(Math.sqrt(h))
  const y = Math.sin(dl) * Math.cos(p2)
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)
  return { km, bearing: (deg(Math.atan2(y, x)) + 360) % 360 }
}

/** Wegpunkt projizieren (Geocaching): von a aus Distanz (m) in Richtung (Grad) */
export function project(a: LatLon, meters: number, bearing: number): LatLon {
  const R = 6371008.8
  const d = meters / R
  const t = rad(bearing)
  const p1 = rad(a.lat)
  const l1 = rad(a.lon)
  const p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(t))
  const l2 = l1 + Math.atan2(Math.sin(t) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2))
  return { lat: deg(p2), lon: ((deg(l2) + 540) % 360) - 180 }
}

/**
 * Kreuzpeilung: Schnittpunkt zweier Peilungen auf der Kugel (Grosskreise).
 * null, wenn die Linien parallel laufen oder sich nur hinter den Punkten schneiden.
 */
export function intersection(a: LatLon, bearingA: number, b: LatLon, bearingB: number): LatLon | null {
  const p1 = rad(a.lat)
  const l1 = rad(a.lon)
  const p2 = rad(b.lat)
  const l2 = rad(b.lon)
  const t13 = rad(bearingA)
  const t23 = rad(bearingB)
  const dp = p2 - p1
  const dl = l2 - l1
  const d12 = 2 * Math.asin(Math.sqrt(Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2))
  if (Math.abs(d12) < 1e-12) return null
  const cosTa = (Math.sin(p2) - Math.sin(p1) * Math.cos(d12)) / (Math.sin(d12) * Math.cos(p1))
  const cosTb = (Math.sin(p1) - Math.sin(p2) * Math.cos(d12)) / (Math.sin(d12) * Math.cos(p2))
  const ta = Math.acos(Math.min(Math.max(cosTa, -1), 1))
  const tb = Math.acos(Math.min(Math.max(cosTb, -1), 1))
  const t12 = Math.sin(dl) > 0 ? ta : 2 * Math.PI - ta
  const t21 = Math.sin(dl) > 0 ? 2 * Math.PI - tb : tb
  const a1 = t13 - t12
  const a2 = t21 - t23
  if (Math.sin(a1) === 0 && Math.sin(a2) === 0) return null
  if (Math.sin(a1) * Math.sin(a2) < 0) return null
  const cosA3 = -Math.cos(a1) * Math.cos(a2) + Math.sin(a1) * Math.sin(a2) * Math.cos(d12)
  const d13 = Math.atan2(Math.sin(d12) * Math.sin(a1) * Math.sin(a2), Math.cos(a2) + Math.cos(a1) * cosA3)
  const p3 = Math.asin(Math.min(Math.max(Math.sin(p1) * Math.cos(d13) + Math.cos(p1) * Math.sin(d13) * Math.cos(t13), -1), 1))
  const dl13 = Math.atan2(Math.sin(t13) * Math.sin(d13) * Math.cos(p1), Math.cos(d13) - Math.sin(p1) * Math.sin(p3))
  const l3 = l1 + dl13
  if (!Number.isFinite(p3) || !Number.isFinite(l3)) return null
  const x = { lat: deg(p3), lon: ((deg(l3) + 540) % 360) - 180 }
  // Nur ein Schnittpunkt in Peilrichtung zählt (nicht der Gegenpunkt hinter beiden)
  const off = (from: LatLon, want: number) => {
    const d = distanceBearing(from, x)
    if (d.km > 10000) return 180
    return d.km < 0.001 ? 0 : Math.abs(((d.bearing - want + 540) % 360) - 180)
  }
  return off(a, bearingA) < 1 && off(b, bearingB) < 1 ? x : null
}

/** Jede Zeile umrechnen (Werkbank); ungültige Zeilen mit «?» */
export function convertCoords(text: string, f: CoordFormat): string {
  return text
    .split('\n')
    .map((line) => {
      if (!line.trim()) return line
      const p = parseCoord(line)
      return p ? (formatCoord(p.pos, f) ?? `? ${line}`) : `? ${line}`
    })
    .join('\n')
}
