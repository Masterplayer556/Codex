// Gartenzaun (Rail Fence): Text im Zickzack auf mehrere Zeilen («Schienen») schreiben, dann Zeile für Zeile lesen.
import { scoreLanguages, softmax, type LangId } from '../lang/model'

export interface RailFenceOptions {
  rails: number
  /** Leerzeichen vor dem Verschlüsseln entfernen */
  removeSpaces?: boolean
  /** Versatz: der Zickzack beginnt so, als stünden schon so viele Zeichen davor (0 … 2·(rails−1)−1) */
  offset?: number
}

/** Schiene (0 … rails−1) für Position i */
export function railOf(i: number, rails: number): number {
  if (rails < 2) return 0
  const cycle = 2 * (rails - 1)
  const p = i % cycle
  return p < rails ? p : cycle - p
}

const prep = (text: string, o: RailFenceOptions) => {
  const t = [...text.normalize('NFC')]
  return o.removeSpaces ? t.filter((c) => !/\s/.test(c)) : t
}

export function railFenceEncrypt(text: string, o: RailFenceOptions): string {
  const chars = prep(text, o)
  const rows: string[][] = Array.from({ length: Math.max(1, o.rails) }, () => [])
  const off = o.offset ?? 0
  chars.forEach((c, i) => rows[railOf(i + off, o.rails)].push(c))
  return rows.map((r) => r.join('')).join('')
}

export function railFenceDecrypt(text: string, o: RailFenceOptions): string {
  const chars = prep(text, o)
  const n = chars.length
  const rails = Math.max(1, o.rails)
  const off = o.offset ?? 0
  const pattern = Array.from({ length: n }, (_, i) => railOf(i + off, rails))
  const counts = new Array<number>(rails).fill(0)
  for (const r of pattern) counts[r]++
  const rows: string[][] = []
  let k = 0
  for (let r = 0; r < rails; r++) {
    rows.push(chars.slice(k, k + counts[r]))
    k += counts[r]
  }
  const idx = new Array<number>(rails).fill(0)
  return pattern.map((r) => rows[r][idx[r]++]).join('')
}

/** Zickzack-Raster für die Anzeige: rails Zeilen, je Spalte ein Zeichen (sonst leer). */
export function railGrid(text: string, o: RailFenceOptions, max = 60): string[][] {
  const chars = prep(text, o).slice(0, max)
  const grid = Array.from({ length: Math.max(1, o.rails) }, () => chars.map(() => ''))
  chars.forEach((c, i) => {
    grid[railOf(i + (o.offset ?? 0), o.rails)][i] = c
  })
  return grid
}

export interface RailFenceCandidate {
  rails: number
  offset: number
  text: string
  lang: LangId
  probability: number
}

/**
 * Knacken: alle Schienenzahlen 2 … 12 (höchstens Textlänge − 1) nach Sprachmodell bewerten.
 * Mit withOffsets auch jeden Versatz; ein Versatz ≠ 0 kostet ln(Zykluslänge), damit er nicht ohne Grund gewinnt.
 */
export function railFenceCrack(text: string, removeSpaces = false, withOffsets = false): RailFenceCandidate[] {
  const n = prep(text, { rails: 2, removeSpaces }).length
  const list: { rails: number; offset: number; text: string; lang: LangId; logP: number }[] = []
  for (let rails = 2; rails <= Math.min(12, n - 1); rails++) {
    const cycle = 2 * (rails - 1)
    for (let offset = 0; offset < (withOffsets ? cycle : 1); offset++) {
      const plain = railFenceDecrypt(text, { rails, removeSpaces, offset })
      const s = scoreLanguages(plain)
      list.push({ rails, offset, text: plain, lang: s.lang, logP: s.logP - (offset ? Math.log(cycle) : 0) })
    }
  }
  const probs = softmax(list.map((c) => c.logP))
  return list
    .map((c, i) => ({ rails: c.rails, offset: c.offset, text: c.text, lang: c.lang, probability: probs[i] }))
    .sort((a, b) => b.probability - a.probability)
}
