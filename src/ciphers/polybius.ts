// Polybios-Quadrat: Buchstabe → Zeile und Spalte in einem 5×5-Quadrat (I = J). Optional mit Schlüsselwort.
// Klopfcode (Tap Code): gleiches Prinzip mit eigenem Quadrat (K = C), Zeile und Spalte als Klopfzeichen «·».
import { transliterate } from './alphabet'

export type PolybiusVariant = 'numbers' | 'tap'

const POLY = 'ABCDEFGHIKLMNOPQRSTUVWXYZ'
const TAP = 'ABCDEFGHIJLMNOPQRSTUVWXYZ' // ohne K

export function polybiusSquare(key = '', v: PolybiusVariant = 'numbers'): string[] {
  const base = v === 'tap' ? TAP : POLY
  const norm = (c: string) => (v === 'tap' ? (c === 'K' ? 'C' : c) : c === 'J' ? 'I' : c)
  const k = [...transliterate(key).toUpperCase()].filter((c) => /[A-Z]/.test(c)).map(norm)
  return [...new Set([...k, ...base])]
}

const dots = (n: number) => '·'.repeat(n)

export function polybiusEncode(text: string, v: PolybiusVariant = 'numbers', key = ''): string {
  const sq = polybiusSquare(key, v)
  const norm = (c: string) => (v === 'tap' ? (c === 'K' ? 'C' : c) : c === 'J' ? 'I' : c)
  const words = transliterate(text.normalize('NFC')).toUpperCase().split(/\s+/).filter(Boolean)
  return words
    .map((w) =>
      [...w]
        .filter((c) => /[A-Z]/.test(c))
        .map((c) => {
          const i = sq.indexOf(norm(c))
          const r = Math.floor(i / 5) + 1
          const col = (i % 5) + 1
          return v === 'tap' ? `${dots(r)} ${dots(col)}` : `${r}${col}`
        })
        .join(v === 'tap' ? ' / ' : ' '),
    )
    .filter(Boolean)
    .join(v === 'tap' ? ' // ' : ' / ')
}

/** Zahlenpaare 11–55 (Wörter mit «/») bzw. Klopfzeichen «·· ···» (Buchstaben mit «/», Wörter mit «//»). Ungültig → null */
export function polybiusDecode(input: string, v: PolybiusVariant = 'numbers', key = ''): string | null {
  const sq = polybiusSquare(key, v)
  const s = input.trim()
  if (!s) return ''
  if (v === 'tap') {
    if (/[^.·•*\s/]/.test(s)) return null
    return s
      .split(/\s*\/\/\s*/)
      .map((w) =>
        w
          .split(/\s*\/\s*/)
          .filter(Boolean)
          .map((l) => {
            const parts = l.trim().split(/\s+/)
            if (parts.length !== 2) return '?'
            const r = parts[0].length
            const c = parts[1].length
            return r >= 1 && r <= 5 && c >= 1 && c <= 5 ? sq[(r - 1) * 5 + c - 1] : '?'
          })
          .join(''),
      )
      .join(' ')
  }
  if (/[^1-5\s/,]/.test(s)) return null
  const words = s.split(/\s*\/\s*/)
  const out: string[] = []
  for (const w of words) {
    const digits = w.replace(/[\s,]/g, '')
    if (digits.length % 2) return null
    let word = ''
    for (let i = 0; i < digits.length; i += 2) word += sq[(Number(digits[i]) - 1) * 5 + Number(digits[i + 1]) - 1]
    out.push(word)
  }
  return out.join(' ')
}
