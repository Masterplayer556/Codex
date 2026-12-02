// ADFGX (1918) und ADFGVX: Polybios-Quadrat mit den Buchstaben A D F G (V) X als Koordinaten,
// danach Spaltentransposition mit einem zweiten Schlüsselwort.
import { ABC25, ABC36, groups, keySquare, onlyAlphabet, upper } from './squares'

export type AdfgvxVariant = 'adfgx' | 'adfgvx'

export interface AdfgvxOptions {
  variant: AdfgvxVariant
  /** Schlüsselwort oder ganzes Quadrat (25 bzw. 36 Zeichen) */
  squareKey: string
  /** Transpositionsschlüssel */
  key: string
}

const LABELS = { adfgx: 'ADFGX', adfgvx: 'ADFGVX' }

/** Reihenfolge der Spalten: alphabetisch nach Schlüsselbuchstaben, bei Gleichstand von links nach rechts */
export function columnOrder(key: string): number[] {
  const k = [...upper(key)].filter((c) => /[A-Z0-9]/.test(c))
  return k.map((c, i) => ({ c, i })).sort((a, b) => (a.c === b.c ? a.i - b.i : a.c < b.c ? -1 : 1)).map((x) => x.i)
}

export function adfgvxSquare(o: AdfgvxOptions): string {
  return keySquare(o.squareKey, o.variant === 'adfgx' ? ABC25 : ABC36)
}

export function adfgvxEncrypt(text: string, o: AdfgvxOptions): string {
  const abc = o.variant === 'adfgx' ? ABC25 : ABC36
  const lab = LABELS[o.variant]
  const n = lab.length
  const sq = adfgvxSquare(o)
  const order = columnOrder(o.key)
  const inter = [...onlyAlphabet(text, abc)]
    .map((c) => {
      const i = sq.indexOf(c)
      return lab[Math.floor(i / n)] + lab[i % n]
    })
    .join('')
  if (!order.length) return groups(inter)
  const cols = order.length
  let out = ''
  for (const c of order) for (let i = c; i < inter.length; i += cols) out += inter[i]
  return groups(out)
}

/** Ungültige Zeichen → null */
export function adfgvxDecrypt(text: string, o: AdfgvxOptions): string | null {
  const lab = LABELS[o.variant]
  const n = lab.length
  const sq = adfgvxSquare(o)
  const s = upper(text).replace(/[\s,;/-]/g, '')
  if (!s) return ''
  if ([...s].some((c) => !lab.includes(c))) return null
  const order = columnOrder(o.key)
  let inter = s
  if (order.length) {
    const cols = order.length
    const len = s.length
    const colLen = (c: number) => Math.floor(len / cols) + (c < len % cols ? 1 : 0)
    const grid: string[] = new Array(len)
    let k = 0
    for (const c of order) {
      const L = colLen(c)
      for (let r = 0; r < L; r++) grid[r * cols + c] = s[k++]
    }
    inter = grid.join('')
  }
  if (inter.length % 2) return null
  let out = ''
  for (let i = 0; i < inter.length; i += 2) out += sq[lab.indexOf(inter[i]) * n + lab.indexOf(inter[i + 1])]
  return out
}
