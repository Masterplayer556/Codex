// Farben umrechnen: HEX, RGB, HSL, HSV, CMYK und CSS-Farbnamen.
export interface Rgba {
  r: number
  g: number
  b: number
  /** 0–1 */
  a: number
}

export type ColorFormat = 'hex' | 'rgb' | 'hsl' | 'hsv' | 'cmyk' | 'name'

// CSS-Farbnamen (Auswahl der 140 Standardnamen)
export const NAMED: Record<string, string> = {
  black: '000000', white: 'ffffff', red: 'ff0000', lime: '00ff00', blue: '0000ff', yellow: 'ffff00', cyan: '00ffff', magenta: 'ff00ff',
  silver: 'c0c0c0', gray: '808080', maroon: '800000', olive: '808000', green: '008000', purple: '800080', teal: '008080', navy: '000080',
  orange: 'ffa500', pink: 'ffc0cb', brown: 'a52a2a', gold: 'ffd700', violet: 'ee82ee', indigo: '4b0082', turquoise: '40e0d0', coral: 'ff7f50',
  salmon: 'fa8072', khaki: 'f0e68c', crimson: 'dc143c', chocolate: 'd2691e', tomato: 'ff6347', orchid: 'da70d6', plum: 'dda0dd', beige: 'f5f5dc',
  ivory: 'fffff0', lavender: 'e6e6fa', tan: 'd2b48c', skyblue: '87ceeb', steelblue: '4682b4', royalblue: '4169e1', darkblue: '00008b',
  lightblue: 'add8e6', darkgreen: '006400', lightgreen: '90ee90', forestgreen: '228b22', seagreen: '2e8b57', olivedrab: '6b8e23',
  darkred: '8b0000', firebrick: 'b22222', hotpink: 'ff69b4', deeppink: 'ff1493', darkorange: 'ff8c00', goldenrod: 'daa520',
  slategray: '708090', darkgray: 'a9a9a9', lightgray: 'd3d3d3', dimgray: '696969', midnightblue: '191970', aquamarine: '7fffd4',
  chartreuse: '7fff00', mintcream: 'f5fffa', sienna: 'a0522d', peru: 'cd853f', wheat: 'f5deb3', snow: 'fffafa', rebeccapurple: '663399',
  // deutsche Grundfarben
  schwarz: '000000', weiss: 'ffffff', rot: 'ff0000', grün: '008000', blau: '0000ff', gelb: 'ffff00', grau: '808080', braun: 'a52a2a',
  lila: '800080', rosa: 'ffc0cb', türkis: '40e0d0',
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const hex2 = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0')
const r1 = (n: number) => Math.round(n * 10) / 10

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  s /= 100
  l /= 100
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return [f(0) * 255, f(8) * 255, f(4) * 255]
}

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  s /= 100
  v /= 100
  const f = (n: number) => {
    const k = (n + h / 60) % 6
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1))
  }
  return [f(5) * 255, f(3) * 255, f(1) * 255]
}

function num(s: string, max: number): number | null {
  const m = s.trim().match(/^(-?\d*\.?\d+)(%?)$/)
  if (!m) return null
  const v = Number(m[1])
  return m[2] ? (v / 100) * max : v
}

/** Liest HEX (#rgb, #rrggbb, #rrggbbaa), rgb()/rgba(), hsl()/hsla(), hsv(), cmyk(), «r, g, b» oder einen Farbnamen. */
export function parseColor(input: string): Rgba | null {
  const s = input.trim().toLowerCase()
  if (!s) return null
  const named = NAMED[s.replace(/\s+/g, '').replace(/ß/g, 'ss')]
  if (named) return parseColor('#' + named)
  const hx = s.match(/^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/)
  if (hx) {
    let h = hx[1]
    if (h.length <= 4) h = [...h].map((c) => c + c).join('')
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: h.length === 8 ? r1((parseInt(h.slice(6, 8), 16) / 255) * 100) / 100 : 1,
    }
  }
  const fn = s.match(/^([a-z]*)\s*\(?\s*([^)]*?)\s*\)?$/)
  if (!fn) return null
  const name = fn[1] || 'rgb'
  const parts = fn[2].split(/[\s,/]+/).filter(Boolean)
  const alpha = (i: number) => (parts[i] !== undefined ? num(parts[i], 1) : 1)
  if ((name === 'rgb' || name === 'rgba') && parts.length >= 3) {
    const [r, g, b] = parts.slice(0, 3).map((p) => num(p, 255))
    const a = alpha(3)
    if (r === null || g === null || b === null || a === null) return null
    if ([r, g, b].some((v) => v < 0 || v > 255)) return null
    return { r: Math.round(r), g: Math.round(g), b: Math.round(b), a: clamp(a, 0, 1) }
  }
  if ((name === 'hsl' || name === 'hsla' || name === 'hsv' || name === 'hsb') && parts.length >= 3) {
    const h = num(parts[0].replace(/deg$/, ''), 360)
    const s2 = num(parts[1].replace(/%$/, ''), 100)
    const l = num(parts[2].replace(/%$/, ''), 100)
    const a = alpha(3)
    if (h === null || s2 === null || l === null || a === null || s2 < 0 || l < 0 || s2 > 100 || l > 100) return null
    const [r, g, b] = name.startsWith('hs') && name !== 'hsv' && name !== 'hsb' ? hslToRgb(((h % 360) + 360) % 360, s2, l) : hsvToRgb(((h % 360) + 360) % 360, s2, l)
    return { r: Math.round(r), g: Math.round(g), b: Math.round(b), a: clamp(a, 0, 1) }
  }
  if (name === 'cmyk' && parts.length === 4) {
    const v = parts.map((p) => num(p.replace(/%$/, ''), 100))
    if (v.some((x) => x === null || x < 0 || x > 100)) return null
    const [c, m, y, k] = (v as number[]).map((x) => x / 100)
    return { r: Math.round(255 * (1 - c) * (1 - k)), g: Math.round(255 * (1 - m) * (1 - k)), b: Math.round(255 * (1 - y) * (1 - k)), a: 1 }
  }
  return null
}

export function toHsl({ r, g, b }: Rgba): [number, number, number] {
  const R = r / 255
  const G = g / 255
  const B = b / 255
  const max = Math.max(R, G, B)
  const min = Math.min(R, G, B)
  const l = (max + min) / 2
  const d = max - min
  let h = 0
  if (d) {
    if (max === R) h = ((G - B) / d) % 6
    else if (max === G) h = (B - R) / d + 2
    else h = (R - G) / d + 4
    h = (h * 60 + 360) % 360
  }
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)]
}

export function toHsv({ r, g, b }: Rgba): [number, number, number] {
  const max = Math.max(r, g, b) / 255
  const min = Math.min(r, g, b) / 255
  const [h] = toHsl({ r, g, b, a: 1 })
  return [h, Math.round(max ? ((max - min) / max) * 100 : 0), Math.round(max * 100)]
}

export function toCmyk({ r, g, b }: Rgba): [number, number, number, number] {
  const k = 1 - Math.max(r, g, b) / 255
  if (k >= 1) return [0, 0, 0, 100]
  const c = (1 - r / 255 - k) / (1 - k)
  const m = (1 - g / 255 - k) / (1 - k)
  const y = (1 - b / 255 - k) / (1 - k)
  return [c, m, y, k].map((x) => Math.round(x * 100)) as [number, number, number, number]
}

/** Nächster CSS-Farbname (Abstand im RGB-Raum, gewichtet nach Helligkeitsempfinden) */
export function nearestName(c: Rgba): { name: string; exact: boolean } {
  let best = { name: 'black', d: Infinity }
  for (const [name, hex] of Object.entries(NAMED)) {
    if (/[^a-z]/.test(name)) continue
    const n = parseInt(hex, 16)
    const dr = c.r - (n >> 16)
    const dg = c.g - ((n >> 8) & 255)
    const db = c.b - (n & 255)
    const d = 2 * dr * dr + 4 * dg * dg + 3 * db * db
    if (d < best.d) best = { name, d }
  }
  return { name: best.name, exact: best.d === 0 }
}

export function formatColor(c: Rgba, f: ColorFormat): string {
  const a = c.a < 1 ? c.a : null
  switch (f) {
    case 'hex':
      return `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}${a !== null ? hex2(a * 255) : ''}`.toUpperCase()
    case 'rgb':
      return a !== null ? `rgba(${c.r}, ${c.g}, ${c.b}, ${a})` : `rgb(${c.r}, ${c.g}, ${c.b})`
    case 'hsl': {
      const [h, s, l] = toHsl(c)
      return a !== null ? `hsla(${h}, ${s}%, ${l}%, ${a})` : `hsl(${h}, ${s}%, ${l}%)`
    }
    case 'hsv': {
      const [h, s, v] = toHsv(c)
      return `hsv(${h}, ${s}%, ${v}%)`
    }
    case 'cmyk':
      return `cmyk(${toCmyk(c)
        .map((x) => `${x}%`)
        .join(', ')})`
    case 'name': {
      const n = nearestName(c)
      return n.exact ? n.name : `≈ ${n.name}`
    }
  }
}

/** Relative Leuchtdichte (WCAG) und Kontrast zu Weiss und Schwarz */
export function contrast(c: Rgba): { white: number; black: number } {
  const lin = (v: number) => {
    const x = v / 255
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  }
  const L = 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b)
  return { white: Math.round((1.05 / (L + 0.05)) * 100) / 100, black: Math.round(((L + 0.05) / 0.05) * 100) / 100 }
}

/** Jede Zeile umrechnen (für die Werkbank); ungültige Zeilen bleiben mit «?» stehen */
export function convertColors(text: string, f: ColorFormat): string {
  return text
    .split('\n')
    .map((line) => {
      if (!line.trim()) return line
      const c = parseColor(line)
      return c ? formatColor(c, f) : `? ${line}`
    })
    .join('\n')
}
