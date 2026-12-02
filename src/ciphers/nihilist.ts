// Nihilisten-Chiffre: Polybios-Quadrat mit Schlüsselwort, dazu ein zweites Schlüsselwort, dessen Zahlen
// zyklisch addiert werden (ohne Übertrag: 35 + 22 = 57, 55 + 55 = 110).
import { ABC25, keySquare, onlyAlphabet } from './squares'

export interface NihilistOptions {
  /** Schlüsselwort für das Quadrat */
  squareKey: string
  /** Additionsschlüssel */
  key: string
}

const num = (sq: string, c: string) => {
  const i = sq.indexOf(c)
  return (Math.floor(i / 5) + 1) * 10 + (i % 5) + 1
}

export function nihilistEncrypt(text: string, o: NihilistOptions): string {
  const sq = keySquare(o.squareKey, ABC25)
  const k = [...onlyAlphabet(o.key, ABC25)].map((c) => num(sq, c))
  if (!k.length) return ''
  return [...onlyAlphabet(text, ABC25)].map((c, i) => num(sq, c) + k[i % k.length]).join(' ')
}

/** Zahlen getrennt durch Leerzeichen oder Kommas. Ungültig → null */
export function nihilistDecrypt(text: string, o: NihilistOptions): string | null {
  const sq = keySquare(o.squareKey, ABC25)
  const k = [...onlyAlphabet(o.key, ABC25)].map((c) => num(sq, c))
  if (!k.length) return ''
  const s = text.trim()
  if (!s) return ''
  if (/[^\d\s,;/]/.test(s)) return null
  const nums = s.split(/[\s,;/]+/).filter(Boolean).map(Number)
  let out = ''
  for (let i = 0; i < nums.length; i++) {
    const p = nums[i] - k[i % k.length]
    const r = Math.floor(p / 10)
    const c = p % 10
    if (r < 1 || r > 5 || c < 1 || c > 5) return null
    out += sq[(r - 1) * 5 + c - 1]
  }
  return out
}
