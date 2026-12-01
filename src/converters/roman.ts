// Römische Zahlen (1–3999, Standardschreibweise).
const TABLE: [number, string][] = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
  [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
]

export const ROMAN_MAX = 3999

export function toRoman(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > ROMAN_MAX) throw new Error('range')
  let out = ''
  for (const [v, s] of TABLE) {
    while (n >= v) {
      out += s
      n -= v
    }
  }
  return out
}

const STRICT = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/

/** Liest römische Zahlen in Standardschreibweise (gross/klein egal). Wirft bei ungültiger Schreibweise. */
export function fromRoman(input: string): number {
  const s = input.trim().toUpperCase()
  if (!s || !STRICT.test(s)) throw new Error('invalid')
  const val: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }
  let total = 0
  for (let i = 0; i < s.length; i++) {
    const v = val[s[i]]
    const next = val[s[i + 1]] ?? 0
    total += v < next ? -v : v
  }
  return total
}
