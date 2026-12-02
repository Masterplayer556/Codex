// Pigpen (Freimaurer-Chiffre). Symbole werden als Codes gespeichert:
//   Raster: g<zeile><spalte>[.]  z. B. g00 = oben links, g11. = Mitte mit Punkt
//   X:      x<richtung>[.]      n = oben, w = links, e = rechts, s = unten
import { transliterate, type UmlautMode } from './alphabet'

export type PigpenVariant = 'classic' | 'alternate'
export const PIGPEN_VARIANTS: PigpenVariant[] = ['classic', 'alternate']

export type PigpenSymbol =
  | { shape: 'grid'; r: number; c: number; dot: boolean }
  | { shape: 'x'; dir: 'n' | 'w' | 'e' | 's'; dot: boolean }

const GRID = ['g00', 'g01', 'g02', 'g10', 'g11', 'g12', 'g20', 'g21', 'g22']
const X = ['xn', 'xw', 'xe', 'xs']
const dot = (codes: string[]) => codes.map((c) => c + '.')

/** Alle 26 Symbole in Tastatur-Reihenfolge */
export const ALL_SYMBOLS = [...GRID, ...dot(GRID), ...X, ...dot(X)]

/** Buchstabe A–Z → Symbol-Code je Variante */
const LAYOUTS: Record<PigpenVariant, string[]> = {
  // Klassisch: A–I Raster, J–R Raster mit Punkt, S–V X, W–Z X mit Punkt
  classic: [...GRID, ...dot(GRID), ...X, ...dot(X)],
  // Alternativ: A–I Raster, J–M X, N–V Raster mit Punkt, W–Z X mit Punkt
  alternate: [...GRID, ...X, ...dot(GRID), ...dot(X)],
}

const A = 'A'.charCodeAt(0)

export function letterToCode(letter: string, v: PigpenVariant): string | null {
  // nur echte A–Z prüfen: «ß».toUpperCase() wäre «SS» und würde zu S
  if (!/^[A-Za-z]$/.test(letter)) return null
  return LAYOUTS[v][letter.toUpperCase().charCodeAt(0) - A]
}

export function codeToLetter(code: string, v: PigpenVariant): string | null {
  const i = LAYOUTS[v].indexOf(code)
  return i >= 0 ? String.fromCharCode(A + i) : null
}

export function parseCode(code: string): PigpenSymbol | null {
  const m = /^(g([0-2])([0-2])|x([nwes]))(\.)?$/.exec(code)
  if (!m) return null
  const hasDot = m[5] === '.'
  return m[2] !== undefined
    ? { shape: 'grid', r: Number(m[2]), c: Number(m[3]), dot: hasDot }
    : { shape: 'x', dir: m[4] as 'n' | 'w' | 'e' | 's', dot: hasDot }
}

export type PigpenToken = { kind: 'symbol'; code: string } | { kind: 'char'; ch: string }

/**
 * Text → Pigpen-Token. Buchstaben A–Z werden Symbole, alles andere bleibt als Zeichen erhalten.
 * «ohne»: Ä → AE usw.; «mit»: Umlaute bleiben als Zeichen stehen (Pigpen hat keine Umlaut-Symbole).
 */
export function pigpenEncode(text: string, v: PigpenVariant, umlaut: UmlautMode): PigpenToken[] {
  const t = umlaut === 'without' ? transliterate(text.normalize('NFC')) : text.normalize('NFC')
  return [...t].map((ch) => {
    const code = letterToCode(ch, v)
    return code ? { kind: 'symbol', code } : { kind: 'char', ch }
  })
}

/** Pigpen-Token → Text (Grossbuchstaben). */
export function pigpenDecode(tokens: PigpenToken[], v: PigpenVariant): string {
  return tokens.map((t) => (t.kind === 'symbol' ? (codeToLetter(t.code, v) ?? '?') : t.ch)).join('')
}

/** Kompakte Textform für Speichern und Teilen: Codes mit Leerzeichen, Wortabstand «/». */
export function tokensToString(tokens: PigpenToken[]): string {
  return tokens
    .map((t) => (t.kind === 'symbol' ? t.code : t.ch === ' ' ? '/' : `"${t.ch}"`))
    .join(' ')
}

export function tokensFromString(s: string): PigpenToken[] {
  const out: PigpenToken[] = []
  for (const part of s.trim().split(/\s+/)) {
    if (!part) continue
    if (part === '/') out.push({ kind: 'char', ch: ' ' })
    else if (/^".+"$/u.test(part)) out.push({ kind: 'char', ch: part.slice(1, -1) })
    else if (parseCode(part)) out.push({ kind: 'symbol', code: part })
  }
  return out
}
