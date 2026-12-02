// Geometrie der Pigpen-Symbole (24er-Raster): gemeinsam für SVG-Anzeige, Bild-Export und Foto-Erkennung.
import { parseCode } from './pigpen'

export interface GlyphGeometry {
  /** Linienzüge als Punktfolgen */
  lines: [number, number][][]
  /** Punkt (falls vorhanden) */
  dot: [number, number] | null
}

const X_SHAPES = {
  n: { line: [[4, 5], [12, 19], [20, 5]], dot: [12, 10] },
  s: { line: [[4, 19], [12, 5], [20, 19]], dot: [12, 14] },
  w: { line: [[5, 4], [19, 12], [5, 20]], dot: [10, 12] },
  e: { line: [[19, 4], [5, 12], [19, 20]], dot: [14, 12] },
} as const

export function glyphGeometry(code: string): GlyphGeometry | null {
  const s = parseCode(code)
  if (!s) return null
  if (s.shape === 'grid') {
    const lines: [number, number][][] = []
    if (s.c > 0) lines.push([[4, 4], [4, 20]])
    if (s.c < 2) lines.push([[20, 4], [20, 20]])
    if (s.r > 0) lines.push([[4, 4], [20, 4]])
    if (s.r < 2) lines.push([[4, 20], [20, 20]])
    return { lines, dot: s.dot ? [12, 12] : null }
  }
  const x = X_SHAPES[s.dir]
  return { lines: [x.line.map((p) => [p[0], p[1]] as [number, number])], dot: s.dot ? [x.dot[0], x.dot[1]] : null }
}

/** SVG-Pfad (d-Attribut) */
export const glyphPath = (g: GlyphGeometry) => g.lines.map((l) => l.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join('')).join('')
