// Bifid (Delastelle): Polybios-Quadrat, Zeilen- und Spaltenziffern blockweise trennen und neu paaren.
import { ABC25, keepLayout, keySquare } from './squares'

export interface BifidOptions {
  key: string
  /** Blocklänge; 0 = ganzer Text als ein Block */
  period: number
}

function blocks(n: number, period: number): [number, number][] {
  const p = period > 0 ? period : n
  const out: [number, number][] = []
  for (let i = 0; i < n; i += p) out.push([i, Math.min(n, i + p)])
  return out
}

export function bifidEncrypt(text: string, o: BifidOptions): string {
  const sq = keySquare(o.key, ABC25)
  return keepLayout(text, ABC25, (s) => {
    let out = ''
    for (const [a, b] of blocks(s.length, o.period)) {
      const idx = [...s.slice(a, b)].map((c) => sq.indexOf(c))
      const seq = [...idx.map((i) => Math.floor(i / 5)), ...idx.map((i) => i % 5)]
      for (let k = 0; k < idx.length; k++) out += sq[seq[2 * k] * 5 + seq[2 * k + 1]]
    }
    return out
  })
}

export function bifidDecrypt(text: string, o: BifidOptions): string {
  const sq = keySquare(o.key, ABC25)
  return keepLayout(text, ABC25, (s) => {
    let out = ''
    for (const [a, b] of blocks(s.length, o.period)) {
      const seq = [...s.slice(a, b)].flatMap((c) => {
        const i = sq.indexOf(c)
        return [Math.floor(i / 5), i % 5]
      })
      const n = b - a
      for (let k = 0; k < n; k++) out += sq[seq[k] * 5 + seq[n + k]]
    }
    return out
  })
}
