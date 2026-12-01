// Zahlensysteme mit BigInt (beliebig grosse ganze Zahlen).

export type Base = 2 | 8 | 10 | 16

const DIGITS: Record<Base, RegExp> = { 2: /^[01]+$/, 8: /^[0-7]+$/, 10: /^[0-9]+$/, 16: /^[0-9a-f]+$/ }
const PREFIX: Record<Base, string> = { 2: '0b', 8: '0o', 10: '', 16: '0x' }

/** Liest eine Zahl; erlaubt Vorzeichen, Präfixe (0x, 0b, 0o) und Trennzeichen (Leerzeichen, _, '). */
export function parseInBase(input: string, base: Base): bigint | null {
  let s = input.trim().toLowerCase().replace(/[\s_'’]/g, '')
  if (!s) return null
  let neg = false
  if (s.startsWith('-')) {
    neg = true
    s = s.slice(1)
  }
  const p = PREFIX[base]
  if (p && s.startsWith(p)) s = s.slice(2)
  if (base === 16 && s.startsWith('#')) s = s.slice(1)
  if (!s || !DIGITS[base].test(s)) return null
  const v = BigInt((p || '') + s || '0')
  return neg ? -v : v
}

function group(s: string, size: number, sep: string): string {
  const out: string[] = []
  for (let i = s.length; i > 0; i -= size) out.unshift(s.slice(Math.max(0, i - size), i))
  return out.join(sep)
}

/** Formatiert eine Zahl: Binär in 4er-Gruppen (auf volle Gruppen aufgefüllt), Dezimal mit ', Hex in Grossbuchstaben. */
export function formatInBase(v: bigint, base: Base): string {
  const neg = v < 0n
  const abs = neg ? -v : v
  let s = abs.toString(base)
  if (base === 2) s = group(s.padStart(Math.ceil(s.length / 4) * 4, '0'), 4, ' ')
  else if (base === 10) s = group(s, 3, "'")
  else if (base === 16) s = s.toUpperCase()
  return (neg ? '-' : '') + s
}

/** Mit Präfix zum Kopieren: 0xFF, 0b1111 1111, 0o377, 255 */
export function withPrefix(v: bigint, base: Base): string {
  const f = formatInBase(v, base)
  return f.startsWith('-') ? '-' + PREFIX[base] + f.slice(1) : PREFIX[base] + f
}

/** Anzahl benötigter Bits (ohne Vorzeichen) */
export const bitLength = (v: bigint) => (v < 0n ? -v : v).toString(2).length
