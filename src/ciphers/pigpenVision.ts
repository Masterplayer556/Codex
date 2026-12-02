// Pigpen-Symbole auf einem Foto erkennen – ohne Server, ohne KI-Modell:
// 1. Graustufen → Schwellwert (Otsu) → Tinte/Papier
// 2. Zusammenhängende Flächen finden (leicht verdickt, damit unterbrochene Striche zusammenhalten)
// 3. Grosse Flächen = Symbole, kleine runde = Punkte (gehören zum Symbol, in dessen Rahmen sie liegen)
// 4. Jede Symbolform mit den 13 Vorlagen vergleichen (Chamfer-Abstand auf einem 24×24-Raster)
// 5. Zeilen und Wortabstände aus den Positionen ableiten
import { ALL_SYMBOLS, type PigpenToken } from './pigpen'
import { glyphGeometry } from './pigpenGeometry'

export interface GrayImage {
  width: number
  height: number
  /** Helligkeit 0 (schwarz) … 255 (weiss), Zeile für Zeile */
  data: Uint8Array | Uint8ClampedArray
}

export interface RecognizedGlyph {
  code: string
  /** Rahmen in Bildpixeln */
  x: number
  y: number
  w: number
  h: number
  /** 0 … 1, wie gut die Form passt */
  confidence: number
}

export interface RecognitionResult {
  tokens: PigpenToken[]
  glyphs: RecognizedGlyph[]
}

const N = 24

/** Schwellwert nach Otsu */
export function otsu(img: GrayImage): number {
  const hist = new Array<number>(256).fill(0)
  for (const v of img.data) hist[v]++
  const total = img.data.length
  let sum = 0
  for (let i = 0; i < 256; i++) sum += i * hist[i]
  let sumB = 0
  let wB = 0
  let best = 0
  let thr = 127
  for (let t = 0; t < 256; t++) {
    wB += hist[t]
    if (!wB) continue
    const wF = total - wB
    if (!wF) break
    sumB += t * hist[t]
    const mB = sumB / wB
    const mF = (sum - sumB) / wF
    const between = wB * wF * (mB - mF) ** 2
    if (between > best) {
      best = between
      thr = t
    }
  }
  return thr
}

export function binarize(img: GrayImage): Uint8Array {
  const thr = otsu(img)
  const ink = new Uint8Array(img.width * img.height)
  let count = 0
  for (let i = 0; i < ink.length; i++) {
    ink[i] = img.data[i] <= thr ? 1 : 0
    count += ink[i]
  }
  // Mehr «Tinte» als Papier: helle Schrift auf dunklem Grund → umdrehen
  if (count > ink.length / 2) for (let i = 0; i < ink.length; i++) ink[i] ^= 1
  return ink
}

function dilate(src: Uint8Array, w: number, h: number, r: number): Uint8Array {
  if (r <= 0) return src
  const tmp = new Uint8Array(src.length)
  const out = new Uint8Array(src.length)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let v = 0
      for (let d = -r; d <= r && !v; d++) {
        const xx = x + d
        if (xx >= 0 && xx < w) v = src[y * w + xx]
      }
      tmp[y * w + x] = v
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let v = 0
      for (let d = -r; d <= r && !v; d++) {
        const yy = y + d
        if (yy >= 0 && yy < h) v = tmp[yy * w + x]
      }
      out[y * w + x] = v
    }
  return out
}

interface Comp {
  id: number
  x0: number
  y0: number
  x1: number
  y1: number
  area: number
}

function components(mask: Uint8Array, w: number, h: number): { labels: Int32Array; comps: Comp[] } {
  const labels = new Int32Array(w * h)
  const comps: Comp[] = []
  const stack: number[] = []
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || labels[start]) continue
    const id = comps.length + 1
    const c: Comp = { id, x0: w, y0: h, x1: -1, y1: -1, area: 0 }
    labels[start] = id
    stack.push(start)
    while (stack.length) {
      const p = stack.pop()!
      const x = p % w
      const y = (p - x) / w
      c.area++
      if (x < c.x0) c.x0 = x
      if (x > c.x1) c.x1 = x
      if (y < c.y0) c.y0 = y
      if (y > c.y1) c.y1 = y
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx
          const yy = y + dy
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue
          const q = yy * w + xx
          if (mask[q] && !labels[q]) {
            labels[q] = id
            stack.push(q)
          }
        }
    }
    comps.push(c)
  }
  return { labels, comps }
}

/**
 * Teile zusammenführen, deren Rahmen sich überlappen: Bei Handschrift treffen sich Ecken oft nicht,
 * ein Symbol zerfällt sonst in mehrere Striche. Ein Punkt im Rahmen wird mitgenommen (siehe classifyShape).
 */
function mergeOverlapping(labels: Int32Array, comps: Comp[]): { labels: Int32Array; comps: Comp[] } {
  const parent = comps.map((_, i) => i)
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])))
  const tol = 2
  const box = comps.map((c) => ({ ...c }))
  let changed = true
  while (changed) {
    changed = false
    for (let i = 0; i < comps.length; i++)
      for (let j = i + 1; j < comps.length; j++) {
        const a = find(i)
        const b = find(j)
        if (a === b) continue
        const A = box[a]
        const B = box[b]
        if (A.x0 - tol <= B.x1 && B.x0 - tol <= A.x1 && A.y0 - tol <= B.y1 && B.y0 - tol <= A.y1) {
          parent[b] = a
          A.x0 = Math.min(A.x0, B.x0)
          A.y0 = Math.min(A.y0, B.y0)
          A.x1 = Math.max(A.x1, B.x1)
          A.y1 = Math.max(A.y1, B.y1)
          A.area += B.area
          changed = true
        }
      }
  }
  const roots = [...new Set(comps.map((_, i) => find(i)))]
  const idOf = new Map(roots.map((r, k) => [r, k + 1]))
  const maxId = comps.reduce((m, c) => Math.max(m, c.id), 0)
  const map = new Int32Array(Math.max(maxId, labels.reduce((m, v) => (v > m ? v : m), 0)) + 1)
  comps.forEach((c, i) => (map[c.id] = idOf.get(find(i))!))
  const out = new Int32Array(labels.length)
  for (let i = 0; i < labels.length; i++) out[i] = labels[i] ? map[labels[i]] : 0
  return { labels: out, comps: roots.map((r) => ({ ...box[r], id: idOf.get(r)! })) }
}

/** Abstandstransformation (Chamfer 3-4) auf einem N×N-Raster */
function distance(mask: Uint8Array): Float32Array {
  const INF = 1e6
  const d = new Float32Array(N * N)
  for (let i = 0; i < d.length; i++) d[i] = mask[i] ? 0 : INF
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= N || y >= N ? INF : d[y * N + x])
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x
      d[i] = Math.min(d[i], at(x - 1, y) + 3, at(x, y - 1) + 3, at(x - 1, y - 1) + 4, at(x + 1, y - 1) + 4)
    }
  for (let y = N - 1; y >= 0; y--)
    for (let x = N - 1; x >= 0; x--) {
      const i = y * N + x
      d[i] = Math.min(d[i], at(x + 1, y) + 3, at(x, y + 1) + 3, at(x + 1, y + 1) + 4, at(x - 1, y + 1) + 4)
    }
  for (let i = 0; i < d.length; i++) d[i] /= 3
  return d
}

/** Linie auf das N×N-Raster zeichnen (Koordinaten 0 … 1) */
function drawLine(m: Uint8Array, a: [number, number], b: [number, number]) {
  const steps = N * 2
  for (let s = 0; s <= steps; s++) {
    const x = Math.round((a[0] + ((b[0] - a[0]) * s) / steps) * (N - 1))
    const y = Math.round((a[1] + ((b[1] - a[1]) * s) / steps) * (N - 1))
    m[y * N + x] = 1
  }
}

interface Template {
  code: string
  mask: Uint8Array
  dist: Float32Array
  /** Position des Punktes (0 … 1 im Rahmen der Linien) */
  dot: [number, number]
}

let templates: Template[] | null = null
function getTemplates(): Template[] {
  if (templates) return templates
  templates = ALL_SYMBOLS.filter((c) => !c.endsWith('.')).map((code) => {
    const g = glyphGeometry(code)!
    const pts = g.lines.flat()
    const xs = pts.map((p) => p[0])
    const ys = pts.map((p) => p[1])
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const norm = (p: [number, number]): [number, number] => [(p[0] - x0) / (x1 - x0), (p[1] - y0) / (y1 - y0)]
    const mask = new Uint8Array(N * N)
    for (const line of g.lines) for (let i = 1; i < line.length; i++) drawLine(mask, norm(line[i - 1]), norm(line[i]))
    return { code, mask, dist: distance(mask), dot: norm(glyphGeometry(code + '.')!.dot!) }
  })
  return templates
}

function chamfer(a: Uint8Array, distB: Float32Array): number {
  let s = 0
  let n = 0
  for (let i = 0; i < a.length; i++)
    if (a[i]) {
      s += distB[i]
      n++
    }
  return n ? s / n : 99
}

/**
 * Form auf N×N verkleinern. Der Rahmen wird aus den 4 %-Quantilen der Tinte bestimmt,
 * damit überstehende Strich-Enden (Handschrift) die Form nicht stauchen.
 */
function sample(ink: Uint8Array, labels: Int32Array, w: number, c: Comp): Uint8Array {
  const xs: number[] = []
  const ys: number[] = []
  for (let y = c.y0; y <= c.y1; y++)
    for (let x = c.x0; x <= c.x1; x++) {
      const i = y * w + x
      if (ink[i] && labels[i] === c.id) {
        xs.push(x)
        ys.push(y)
      }
    }
  const q = (a: number[], p: number) => {
    const s = [...a].sort((u, v) => u - v)
    return s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))]
  }
  const x0 = q(xs, 0.04)
  const x1 = q(xs, 0.96)
  const y0 = q(ys, 0.04)
  const y1 = q(ys, 0.96)
  const m = new Uint8Array(N * N)
  const bw = Math.max(1, x1 - x0 + 1)
  const bh = Math.max(1, y1 - y0 + 1)
  for (let k = 0; k < xs.length; k++) {
    const gx = Math.min(N - 1, Math.max(0, Math.floor(((xs[k] - x0) / bw) * N)))
    const gy = Math.min(N - 1, Math.max(0, Math.floor(((ys[k] - y0) / bh) * N)))
    m[gy * N + gx] = 1
  }
  return m
}

const DOT_R = 0.2

/** Zellen im Umkreis der Punkt-Position */
function dotCells(dot: [number, number]): number[] {
  const out: number[] = []
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) if (Math.hypot((x + 0.5) / N - dot[0], (y + 0.5) / N - dot[1]) <= DOT_R) out.push(y * N + x)
  return out
}

/**
 * Bestes Muster für eine Form. Ein Punkt, der beim Zeichnen die Linien berührt, steckt in derselben Fläche.
 * Darum wird jedes Muster zweimal verglichen: so wie es ist, und mit leerer Punkt-Position
 * (nur wenn dort tatsächlich Tinte liegt). Die bessere Deutung gewinnt.
 */
export function classifyShape(mask: Uint8Array): { code: string; confidence: number; mergedDot: boolean } {
  const distM = distance(mask)
  let best = { t: getTemplates()[0], score: Infinity, inked: false }
  for (const t of getTemplates()) {
    // Umkreis der Punkt-Position, ohne die Nähe der Linien (dicke Striche)
    const cells = dotCells(t.dot).filter((i) => t.dist[i] > 2.5)
    // Ohne Punkt sind diese Zellen leer: genug Tinte dort heisst «Punkt»
    const inked = cells.filter((i) => mask[i]).length >= 5
    let score = chamfer(mask, t.dist) + chamfer(t.mask, distM)
    if (inked) {
      // Den ganzen Punkt entfernen: von der Punkt-Position aus alle verbundenen Tinte-Zellen abseits der Linien
      const cleaned = mask.slice()
      const stack = cells.filter((i) => mask[i])
      while (stack.length) {
        const i = stack.pop()!
        if (!cleaned[i]) continue
        cleaned[i] = 0
        const x = i % N
        const y = (i - x) / N
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const xx = x + dx
          const yy = y + dy
          const j = yy * N + xx
          if (xx >= 0 && yy >= 0 && xx < N && yy < N && cleaned[j] && t.dist[j] > 1.5) stack.push(j)
        }
      }
      score = Math.min(score, chamfer(cleaned, t.dist) + chamfer(t.mask, distance(cleaned)))
    }
    if (score < best.score) best = { t, score, inked }
  }
  return { code: best.t.code, confidence: Math.max(0, Math.min(1, 1 - best.score / 6)), mergedDot: best.inked }
}

export function recognizePigpen(img: GrayImage): RecognitionResult {
  const { width: w, height: h } = img
  const ink = binarize(img)
  // 1 px verdicken schliesst kleine Lücken in Strichen, ohne Punkte mit Linien zu verschmelzen
  const cc = components(dilate(ink, w, h, 1), w, h)
  // Staub (wenige Pixel) gar nicht erst betrachten
  const minArea = Math.max(6, (w * h) / 200000)
  const kept = cc.comps.filter((c) => c.area >= minArea)
  if (!kept.length) return { tokens: [], glyphs: [] }
  const { labels, comps } = mergeOverlapping(cc.labels, kept)

  const size = (c: Comp) => Math.max(c.x1 - c.x0 + 1, c.y1 - c.y0 + 1)
  const largest = Math.max(...comps.map(size))
  const big = comps.filter((c) => size(c) >= 0.4 * largest).map(size).sort((a, b) => a - b)
  const S = big[Math.floor(big.length / 2)]
  const shapes = comps.filter((c) => size(c) >= 0.45 * S)
  const dots = comps.filter((c) => {
    const s = size(c)
    const fill = c.area / ((c.x1 - c.x0 + 1) * (c.y1 - c.y0 + 1))
    return s >= 0.05 * S && s <= 0.38 * S && fill > 0.45
  })

  const glyphs: (RecognizedGlyph & { cx: number; cy: number })[] = shapes.map((c) => {
    const { code, confidence, mergedDot } = classifyShape(sample(ink, labels, w, c))
    const pad = 0.12 * size(c)
    const hasDot = mergedDot || dots.some((d) => {
      const dx = (d.x0 + d.x1) / 2
      const dy = (d.y0 + d.y1) / 2
      return dx > c.x0 - pad && dx < c.x1 + pad && dy > c.y0 - pad && dy < c.y1 + pad
    })
    return {
      code: hasDot ? code + '.' : code,
      x: c.x0,
      y: c.y0,
      w: c.x1 - c.x0 + 1,
      h: c.y1 - c.y0 + 1,
      confidence,
      cx: (c.x0 + c.x1) / 2,
      cy: (c.y0 + c.y1) / 2,
    }
  })

  // Zeilen: nach Höhe gruppieren, dann von links nach rechts
  glyphs.sort((a, b) => a.cy - b.cy)
  const lines: (typeof glyphs)[] = []
  for (const g of glyphs) {
    const line = lines[lines.length - 1]
    const mean = line ? line.reduce((s, x) => s + x.cy, 0) / line.length : 0
    if (line && Math.abs(g.cy - mean) < 0.6 * S) line.push(g)
    else lines.push([g])
  }
  const tokens: PigpenToken[] = []
  const ordered: RecognizedGlyph[] = []
  lines.forEach((line, li) => {
    line.sort((a, b) => a.cx - b.cx)
    if (li > 0) tokens.push({ kind: 'char', ch: ' ' })
    // Alle Symbole sind in ihrer Zelle zentriert: Der Abstand der Mitten ist der Zeichenabstand,
    // ein Wortabstand ist deutlich grösser als der übliche (Median) Abstand.
    const steps = line.slice(1).map((g, i) => g.cx - line[i].cx)
    const pitch = steps.length ? [...steps].sort((a, b) => a - b)[Math.floor((steps.length - 1) / 2)] : S
    line.forEach((g, i) => {
      if (i > 0 && steps[i - 1] > Math.max(1.3 * pitch, 1.15 * S)) tokens.push({ kind: 'char', ch: ' ' })
      tokens.push({ kind: 'symbol', code: g.code })
      ordered.push({ code: g.code, x: g.x, y: g.y, w: g.w, h: g.h, confidence: g.confidence })
    })
  })
  return { tokens, glyphs: ordered }
}
