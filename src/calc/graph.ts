// Graph: Funktionen kompilieren, abtasten, Achsen einteilen. Rein rechnerisch, ohne Zeichnen.
import type { MathNode } from 'mathjs'
import { liteTransform, mathLite } from './mathLite'
import { preprocess } from './preprocess'

export interface View {
  /** Mittelpunkt in Weltkoordinaten */
  cx: number
  cy: number
  /** Pixel pro Einheit */
  scale: number
}

export type Fn = (x: number) => number

/** «y = …» oder «f(x) = …» erlauben; Funktion in x (Bogenmass). Liefert null bei Fehler. */
export function compileFunction(input: string): Fn | null {
  const src = input.trim().replace(/^(y|[a-z]\(x\))\s*=\s*/i, '')
  if (!src) return null
  try {
    const node = liteTransform(mathLite.parse(preprocess(src)) as MathNode)
    // Nur x als freie Variable erlauben (pi, e sind Konstanten)
    let ok = true
    node.traverse((n) => {
      if (n.type === 'SymbolNode') {
        const name = (n as unknown as { name: string }).name
        if (!['x', 'pi', 'e', 'i', 'E', 'PI', 'Infinity'].includes(name) && !isFunctionName(node, name)) ok = false
      }
    })
    if (!ok) return null
    const code = node.compile()
    const f: Fn = (x) => {
      try {
        const v = code.evaluate({ x }) as unknown
        return typeof v === 'number' ? v : NaN
      } catch {
        return NaN
      }
    }
    f(1) // Probelauf
    return f
  } catch {
    return null
  }
}

function isFunctionName(root: MathNode, name: string): boolean {
  let found = false
  root.traverse((n) => {
    if (n.type === 'FunctionNode' && (n as unknown as { fn: { name: string } }).fn.name === name) found = true
  })
  return found
}

/** «Schöne» Schrittweite (1, 2, 5 · 10^k) für etwa `target` Teilstriche */
export function niceStep(range: number, target = 8): number {
  const raw = range / target
  const p = 10 ** Math.floor(Math.log10(raw))
  const f = raw / p
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p
}

export function ticks(min: number, max: number, step: number): number[] {
  const out: number[] = []
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v)
  return out
}

/** Beschriftung: so viele Nachkommastellen, wie die Schrittweite braucht (sonst «999 | 999 | 1000») */
export function tickLabel(v: number, step?: number): string {
  if (v === 0) return '0'
  const a = Math.abs(v)
  if (step === undefined) {
    if (a >= 1e5 || a < 1e-3) return v.toExponential(1).replace('e+', 'e')
    return String(Number(v.toPrecision(4))).replace('-', '−')
  }
  const dec = Math.max(0, -Math.floor(Math.log10(step) + 1e-9))
  if (a >= 1e6 || (a < 1e-3 && dec > 6)) {
    // Exponent mit genug Stellen, dass benachbarte Striche verschieden bleiben
    const sig = Math.max(2, Math.min(12, Math.floor(Math.log10(a)) - Math.floor(Math.log10(step)) + 1))
    return v.toExponential(sig - 1).replace('e+', 'e').replace('-', '−')
  }
  return v.toFixed(dec).replace('-', '−')
}

/**
 * Tastet f über die Bildbreite ab und liefert Linienzüge in Pixeln.
 * Unterbricht bei ungültigen Werten und Polstellen (riesiger Sprung mit Vorzeichenwechsel).
 */
export function samplePaths(f: Fn, v: View, width: number, height: number, stepPx = 1): [number, number][][] {
  const paths: [number, number][][] = []
  let cur: [number, number][] = []
  let prev: { py: number; y: number } | null = null
  for (let px = 0; px <= width; px += stepPx) {
    const x = v.cx + (px - width / 2) / v.scale
    const y = f(x)
    if (!Number.isFinite(y)) {
      if (cur.length > 1) paths.push(cur)
      cur = []
      prev = null
      continue
    }
    const py = height / 2 - (y - v.cy) * v.scale
    // Polstelle: Vorzeichenwechsel mit grossem Sprung, mindestens ein Punkt ausserhalb des Bildes
    const off = (v: number) => v < 0 || v > height
    if (prev && Math.sign(y) !== Math.sign(prev.y) && Math.abs(py - prev.py) > height * 0.5 && (off(py) || off(prev.py))) {
      if (cur.length > 1) paths.push(cur)
      cur = []
    }
    // Werte weit ausserhalb begrenzen (Canvas mag keine riesigen Koordinaten)
    cur.push([px, Math.max(-height * 4, Math.min(height * 5, py))])
    prev = { py, y }
  }
  if (cur.length > 1) paths.push(cur)
  return paths
}

/** Zoomen um einen Bildpunkt (dieser Weltpunkt bleibt an Ort und Stelle) */
export function zoomAt(v: View, factor: number, px: number, py: number, width: number, height: number): View {
  const wx = v.cx + (px - width / 2) / v.scale
  const wy = v.cy - (py - height / 2) / v.scale
  const scale = Math.min(1e7, Math.max(1e-4, v.scale * factor))
  return { scale, cx: wx - (px - width / 2) / scale, cy: wy + (py - height / 2) / scale }
}

// ---------------------------------------------------------------- Besondere Punkte

export type FeatureKind = 'root' | 'max' | 'min' | 'cross'

export interface Feature {
  kind: FeatureKind
  x: number
  y: number
  /** Index der Funktion (bei Schnittpunkten die erste) */
  fn: number
  /** Zweite Funktion beim Schnittpunkt */
  other?: number
}

const clean = (v: number, span: number) => (Math.abs(v) < span * 1e-9 ? 0 : v)

/** Nullstellen von g in [x0, x1]: Vorzeichenwechsel suchen, dann halbieren. Polstellen (|g| wächst) fallen weg. */
export function roots(g: Fn, x0: number, x1: number, samples = 600): number[] {
  const out: number[] = []
  const dx = (x1 - x0) / samples
  let xa = x0
  let ya = g(xa)
  for (let i = 1; i <= samples; i++) {
    const xb = x0 + i * dx
    const yb = g(xb)
    if (Number.isFinite(ya) && Number.isFinite(yb)) {
      if (ya === 0) out.push(xa)
      else if (Math.sign(ya) !== Math.sign(yb) && yb !== 0) {
        let lo = xa
        let hi = xb
        let flo = ya
        for (let k = 0; k < 60; k++) {
          const mid = (lo + hi) / 2
          const fm = g(mid)
          if (!Number.isFinite(fm)) break
          if (Math.sign(fm) === Math.sign(flo)) {
            lo = mid
            flo = fm
          } else hi = mid
        }
        const x = (lo + hi) / 2
        const v = g(x)
        // Echte Nullstelle: Wert winzig im Vergleich zu den Nachbarn (bei Polstellen riesig)
        if (Number.isFinite(v) && Math.abs(v) <= 1e-6 * (1 + Math.min(Math.abs(ya), Math.abs(yb)))) out.push(x)
      }
    }
    xa = xb
    ya = yb
  }
  if (Number.isFinite(ya) && ya === 0) out.push(xa)
  // Doppelte (an Stützstellen) zusammenfassen
  return out.filter((x, i) => i === 0 || Math.abs(x - out[i - 1]) > dx * 0.5)
}

/** Hoch- und Tiefpunkte: Steigungswechsel suchen, dann mit dem goldenen Schnitt verfeinern. */
export function extrema(f: Fn, x0: number, x1: number, samples = 600): { kind: 'max' | 'min'; x: number; y: number }[] {
  const out: { kind: 'max' | 'min'; x: number; y: number }[] = []
  const dx = (x1 - x0) / samples
  const ys = Array.from({ length: samples + 1 }, (_, i) => f(x0 + i * dx))
  const eps = 1e-12 * (1 + Math.max(...ys.filter(Number.isFinite).map(Math.abs), 0))
  for (let i = 1; i < samples; i++) {
    const [a, b, c] = [ys[i - 1], ys[i], ys[i + 1]]
    if (![a, b, c].every(Number.isFinite)) continue
    const isMax = b - a > eps && b - c >= eps
    const isMin = a - b > eps && c - b >= eps
    if (!isMax && !isMin) continue
    const sign = isMax ? -1 : 1
    let lo = x0 + (i - 1) * dx
    let hi = x0 + (i + 1) * dx
    const r = (Math.sqrt(5) - 1) / 2
    for (let k = 0; k < 60; k++) {
      const m1 = hi - r * (hi - lo)
      const m2 = lo + r * (hi - lo)
      if (sign * f(m1) < sign * f(m2)) hi = m2
      else lo = m1
    }
    const x = (lo + hi) / 2
    const y = f(x)
    if (Number.isFinite(y)) out.push({ kind: isMax ? 'max' : 'min', x, y })
  }
  return out
}

/** Alle besonderen Punkte im Bereich, sortiert nach x. maxPerKind begrenzt bei wilden Funktionen. */
export function findFeatures(fns: (Fn | null)[], x0: number, x1: number, maxPerKind = 40): Feature[] {
  const span = x1 - x0
  const out: Feature[] = []
  fns.forEach((f, i) => {
    if (!f) return
    for (const x of roots(f, x0, x1).slice(0, maxPerKind)) out.push({ kind: 'root', x: clean(x, span), y: 0, fn: i })
    for (const e of extrema(f, x0, x1).slice(0, maxPerKind)) out.push({ kind: e.kind, x: clean(e.x, span), y: clean(e.y, span), fn: i })
  })
  for (let i = 0; i < fns.length; i++)
    for (let j = i + 1; j < fns.length; j++) {
      const f = fns[i]
      const g = fns[j]
      if (!f || !g) continue
      for (const x of roots((x) => f(x) - g(x), x0, x1).slice(0, maxPerKind)) out.push({ kind: 'cross', x: clean(x, span), y: clean(f(x), span), fn: i, other: j })
    }
  return out.sort((a, b) => a.x - b.x)
}

/** Wertetabelle: rows Zeilen ab start mit Schrittweite step */
export function valueTable(fns: (Fn | null)[], start: number, step: number, rows = 11): { x: number; ys: (number | null)[] }[] {
  return Array.from({ length: rows }, (_, k) => {
    const x = Number((start + k * step).toPrecision(12))
    return { x, ys: fns.map((f) => (f ? f(x) : null)) }
  })
}
