// Schräge Fotos geradeziehen: Drehwinkel schätzen (Projektionsprofile) und Perspektive über vier Ecken entzerren.
import { binarize, type GrayImage } from './pigpenVision'

export type Pt = [number, number]

/** Papierfarbe: häufigster Grauwert (Hintergrund), damit neue Ränder nicht als Tinte gelten */
function background(img: GrayImage): number {
  const hist = new Uint32Array(256)
  for (const v of img.data) hist[v]++
  let best = 0
  for (let i = 1; i < 256; i++) if (hist[i] > hist[best]) best = i
  return best
}

/**
 * Drehwinkel in Grad (−maxDeg … +maxDeg): Bei richtigem Winkel stehen Zeilen und Spalten der Symbole sauber
 * übereinander, die Projektionen auf beide Achsen werden «spitz» (Summe der Quadrate maximal).
 */
export function estimateSkew(img: GrayImage, maxDeg = 30): number {
  const ink = binarize(img)
  const pts: number[] = []
  const step = Math.max(1, Math.round(Math.sqrt((img.width * img.height) / 60000)))
  for (let y = 0; y < img.height; y += step) for (let x = 0; x < img.width; x += step) if (ink[y * img.width + x]) pts.push(x, y)
  if (pts.length < 40) return 0
  const size = Math.ceil(Math.hypot(img.width, img.height) / step) + 4
  const rows = new Float64Array(size * 2)
  const cols = new Float64Array(size * 2)
  const score = (deg: number) => {
    const a = (deg * Math.PI) / 180
    const c = Math.cos(a)
    const s = Math.sin(a)
    rows.fill(0)
    cols.fill(0)
    for (let i = 0; i < pts.length; i += 2) {
      const x = pts[i] / step
      const y = pts[i + 1] / step
      rows[Math.round(y * c - x * s) + size]++
      cols[Math.round(x * c + y * s) + size]++
    }
    let sum = 0
    for (let i = 0; i < rows.length; i++) sum += rows[i] * rows[i] + cols[i] * cols[i]
    return sum
  }
  let best = 0
  let bestS = -1
  for (let d = -maxDeg; d <= maxDeg; d += 1) {
    const s = score(d)
    if (s > bestS) {
      bestS = s
      best = d
    }
  }
  for (let d = best - 1; d <= best + 1; d += 0.2) {
    const s = score(d)
    if (s > bestS) {
      bestS = s
      best = d
    }
  }
  // Bester Winkel dreht das Bild gerade; das Bild selbst ist also um −best gedreht
  return -Math.round(best * 10) / 10
}

function sampler(img: GrayImage, fill: number) {
  const { width: w, height: h, data } = img
  return (x: number, y: number) => {
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    if (x0 < 0 || y0 < 0 || x0 >= w - 1 || y0 >= h - 1) return fill
    const fx = x - x0
    const fy = y - y0
    const i = y0 * w + x0
    return (data[i] * (1 - fx) + data[i + 1] * fx) * (1 - fy) + (data[i + w] * (1 - fx) + data[i + w + 1] * fx) * fy
  }
}

/** Bild um deg Grad drehen (positiv = gegen den Uhrzeigersinn), Ränder in Papierfarbe */
export function rotateGray(img: GrayImage, deg: number): GrayImage {
  const a = (deg * Math.PI) / 180
  const c = Math.cos(a)
  const s = Math.sin(a)
  const W = Math.ceil(Math.abs(img.width * c) + Math.abs(img.height * s))
  const H = Math.ceil(Math.abs(img.width * s) + Math.abs(img.height * c))
  const at = sampler(img, background(img))
  const data = new Uint8Array(W * H)
  const cx = img.width / 2
  const cy = img.height / 2
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dx = x - W / 2
      const dy = y - H / 2
      // rückwärts: Zielpixel → Quelle
      data[y * W + x] = at(cx + dx * c - dy * s, cy + dx * s + dy * c)
    }
  return { width: W, height: H, data }
}

/** 3×3-Homographie, die die Punkte from[i] auf to[i] abbildet (vier Punktpaare) */
export function homography(from: Pt[], to: Pt[]): number[] {
  const A: number[][] = []
  for (let i = 0; i < 4; i++) {
    const [x, y] = from[i]
    const [u, v] = to[i]
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u])
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y, v])
  }
  // Gauss mit Pivotsuche
  for (let c = 0; c < 8; c++) {
    let p = c
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r
    ;[A[c], A[p]] = [A[p], A[c]]
    for (let r = 0; r < 8; r++) {
      if (r === c) continue
      const f = A[r][c] / A[c][c]
      for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k]
    }
  }
  return [...A.map((row, i) => row[8] / row[i]), 1]
}

export const applyH = (h: number[], [x, y]: Pt): Pt => {
  const d = h[6] * x + h[7] * y + h[8]
  return [(h[0] * x + h[1] * y + h[2]) / d, (h[3] * x + h[4] * y + h[5]) / d]
}

/**
 * Viereck (Ecken oben links, oben rechts, unten rechts, unten links) zu einem Rechteck entzerren.
 * Grösse aus den Kantenlängen, höchstens maxDim.
 */
export function warpQuad(img: GrayImage, quad: Pt[], maxDim = 1200): GrayImage {
  const d = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])
  let W = Math.max(d(quad[0], quad[1]), d(quad[3], quad[2]))
  let H = Math.max(d(quad[0], quad[3]), d(quad[1], quad[2]))
  const s = Math.min(1, maxDim / Math.max(W, H))
  W = Math.max(8, Math.round(W * s))
  H = Math.max(8, Math.round(H * s))
  const h = homography(
    [
      [0, 0],
      [W - 1, 0],
      [W - 1, H - 1],
      [0, H - 1],
    ],
    quad,
  )
  const at = sampler(img, background(img))
  const data = new Uint8Array(W * H)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const [u, v] = applyH(h, [x, y])
      data[y * W + x] = at(u, v)
    }
  return { width: W, height: H, data }
}

/** Schräg fotografiert? Drehwinkel schätzen und geradeziehen (unter 1° bleibt das Bild, wie es ist) */
export function autoStraighten(img: GrayImage): { img: GrayImage; angle: number } {
  const angle = estimateSkew(img)
  return Math.abs(angle) < 1 ? { img, angle: 0 } : { img: rotateGray(img, -angle), angle }
}
