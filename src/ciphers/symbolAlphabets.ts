// Weitere Symbol-Alphabete: Rosenkreuzer-Chiffre und Maya-Zahlen. Geometrie im 24er-Raster (wie Pigpen).
import { transliterate } from './alphabet'

export interface SymbolGeometry {
  lines: [number, number][][]
  dots: [number, number][]
  /** Geschlossene Pfade (z. B. Muschel der Maya-Null), als SVG-d */
  paths?: string[]
}

// ---------- Rosenkreuzer ----------
// Raster wie bei Pigpen, aber drei Buchstaben je Feld: Punkt links, Mitte oder rechts (ABC | DEF | … | YZ).

export function rosicrucianOf(letter: string): { cell: number; pos: number } | null {
  if (!/^[A-Za-z]$/.test(letter)) return null
  const i = letter.toUpperCase().charCodeAt(0) - 65
  return { cell: Math.floor(i / 3), pos: i % 3 }
}

export function rosicrucianLetter(cell: number, pos: number): string | null {
  const i = cell * 3 + pos
  return cell >= 0 && cell < 9 && pos >= 0 && pos < 3 && i < 26 ? String.fromCharCode(65 + i) : null
}

export function rosicrucianGeometry(cell: number, pos: number): SymbolGeometry {
  const r = Math.floor(cell / 3)
  const c = cell % 3
  const lines: [number, number][][] = []
  if (c > 0) lines.push([[4, 4], [4, 20]])
  if (c < 2) lines.push([[20, 4], [20, 20]])
  if (r > 0) lines.push([[4, 4], [20, 4]])
  if (r < 2) lines.push([[4, 20], [20, 20]])
  return { lines, dots: [[[8, 12], [12, 12], [16, 12]][pos] as [number, number]] }
}

export type RosiToken = { kind: 'symbol'; cell: number; pos: number } | { kind: 'char'; ch: string }

export function rosicrucianEncode(text: string): RosiToken[] {
  return [...transliterate(text.normalize('NFC'))].map((ch) => {
    const s = rosicrucianOf(ch)
    return s ? { kind: 'symbol', ...s } : { kind: 'char', ch }
  })
}

// ---------- Maya-Zahlen ----------
// Stellenwert zur Basis 20, höchste Stelle oben. Ziffer: Punkte = 1, Striche = 5, Muschel = 0.

export function toMayaDigits(n: number): number[] {
  if (!Number.isInteger(n) || n < 0) throw new Error('range')
  const out: number[] = []
  let x = n
  do {
    out.unshift(x % 20)
    x = Math.floor(x / 20)
  } while (x > 0)
  return out
}

export function fromMayaDigits(digits: number[]): number {
  if (!digits.length || digits.some((d) => !Number.isInteger(d) || d < 0 || d > 19)) throw new Error('digit')
  return digits.reduce((a, d) => a * 20 + d, 0)
}

export function mayaGeometry(d: number): SymbolGeometry {
  if (d === 0) return { lines: [], dots: [], paths: ['M4 13 Q12 4 20 13 Q12 20 4 13 Z', 'M8 12.5 Q12 10 16 12.5', 'M9 15 Q12 13 15 15'] }
  const bars = Math.floor(d / 5)
  const dots = d % 5
  const lines: [number, number][][] = []
  for (let b = 0; b < bars; b++) {
    const y = 20 - b * 4.5
    lines.push([[4, y], [20, y]])
  }
  // Punkte über den Strichen (ohne Striche: mittig)
  const y = bars ? 20 - bars * 4.5 - 0.5 : 12
  const pts: [number, number][] = []
  const gap = 4.5
  const x0 = 12 - ((dots - 1) * gap) / 2
  for (let i = 0; i < dots; i++) pts.push([x0 + i * gap, y])
  return { lines, dots: pts }
}

/** Dezimalzahlen im Text → Maya-Ziffern je Zahl (höchste Stelle zuerst) */
export function mayaEncode(text: string): (number[] | string)[] {
  const out: (number[] | string)[] = []
  for (const m of text.matchAll(/\d+|\S+/g)) {
    out.push(/^\d+$/.test(m[0]) && m[0].length <= 15 ? toMayaDigits(Number(m[0])) : m[0])
  }
  return out
}
