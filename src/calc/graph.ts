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

/** Beschriftung kompakt: max. 4 signifikante Stellen */
export function tickLabel(v: number): string {
  if (v === 0) return '0'
  const a = Math.abs(v)
  if (a >= 1e5 || a < 1e-3) return v.toExponential(1).replace('e+', 'e')
  return String(Number(v.toPrecision(4))).replace('-', '−')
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
