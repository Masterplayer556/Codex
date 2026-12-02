// Trifid (Delastelle): 27 Zeichen (A–Z und +) in einem Würfel 3×3×3; Schicht-, Zeilen- und Spaltenziffern
// blockweise trennen und in Dreiergruppen neu lesen.
import { ABC27, keepLayout, keySquare } from './squares'

export interface TrifidOptions {
  key: string
  /** Blocklänge (klassisch 5); 0 = ganzer Text */
  period: number
}

const coords = (i: number) => [Math.floor(i / 9), Math.floor(i / 3) % 3, i % 3]

function blocks(n: number, period: number): [number, number][] {
  const p = period > 0 ? period : n
  const out: [number, number][] = []
  for (let i = 0; i < n; i += p) out.push([i, Math.min(n, i + p)])
  return out
}

export function trifidEncrypt(text: string, o: TrifidOptions): string {
  const cube = keySquare(o.key, ABC27)
  return keepLayout(text, ABC27, (s) => {
    let out = ''
    for (const [a, b] of blocks(s.length, o.period)) {
      const c = [...s.slice(a, b)].map((ch) => coords(cube.indexOf(ch)))
      const seq = [...c.map((x) => x[0]), ...c.map((x) => x[1]), ...c.map((x) => x[2])]
      for (let k = 0; k < c.length; k++) out += cube[seq[3 * k] * 9 + seq[3 * k + 1] * 3 + seq[3 * k + 2]]
    }
    return out
  })
}

export function trifidDecrypt(text: string, o: TrifidOptions): string {
  const cube = keySquare(o.key, ABC27)
  return keepLayout(text, ABC27, (s) => {
    let out = ''
    for (const [a, b] of blocks(s.length, o.period)) {
      const seq = [...s.slice(a, b)].flatMap((ch) => coords(cube.indexOf(ch)))
      const n = b - a
      for (let k = 0; k < n; k++) out += cube[seq[k] * 9 + seq[n + k] * 3 + seq[2 * n + k]]
    }
    return out
  })
}
