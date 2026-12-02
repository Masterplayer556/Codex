// Bifid und Vierquadrat knacken: Simulated Annealing über 5×5-Schlüsselquadrate (wie Playfair).
// Bewertung mit Quadgrammen (im Worker) oder Trigrammen. Braucht deutlich mehr Text als Playfair.
import { softmax } from '../../lang/model'
import type { LetterScore } from '../../lang/quadgrams'
import { trigramScore } from '../../lang/trigrams'
import { ABC25, onlyAlphabet } from '../squares'

export interface SquareCandidate {
  /** Bifid: ein Quadrat; Vierquadrat: «oben rechts|unten links» */
  key: string
  text: string
  score: number
  probability: number
}

export const BIFID_MIN = 120
export const FOURSQUARE_MIN = 120

const LETTER_OF = Int8Array.from(ABC25, (c) => c.charCodeAt(0) - 65)

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

interface AnnealOptions {
  squares: number
  length: number
  /** Klartext (A–Z-Codes) aus Quadraten (Feld → Buchstabe im ABC25) und Positionen (Buchstabe → Feld) */
  decrypt: (sq: Int8Array[], pos: Int8Array[], out: Uint8Array) => void
  score?: LetterScore
  seed?: number
  temp?: number
  budgetMs?: number
  goodPerLetter?: number
  maxSteps?: number
  stall?: number
  onBest?: (text: string) => void
}

function anneal(o: AnnealOptions): { squares: Int8Array[]; score: number }[] {
  const { squares: n, length, decrypt, score: fitness = trigramScore, seed = 4711, temp = 0.06, budgetMs = 15000, goodPerLetter, maxSteps = Infinity, stall = 400_000 } = o
  const t0 = performance.now()
  const rand = rng(seed)
  const out = new Uint8Array(length)
  const found: { squares: Int8Array[]; score: number }[] = []
  const T0 = temp * length
  let steps = 0
  let solved = false
  while (!solved && steps < maxSteps && performance.now() - t0 < budgetMs) {
    const sq = Array.from({ length: n }, () => {
      const s = Int8Array.from({ length: 25 }, (_, i) => i)
      for (let i = 24; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1))
        ;[s[i], s[j]] = [s[j], s[i]]
      }
      return s
    })
    const pos = sq.map((s) => {
      const p = new Int8Array(25)
      s.forEach((v, i) => (p[v] = i))
      return p
    })
    decrypt(sq, pos, out)
    let cur = fitness(out)
    let best = { squares: sq.map((s) => s.slice()), score: cur }
    let lastBest = 0
    // Lesbar? Dann noch kurz weitersuchen: oft fehlen nur noch einzelne Buchstaben
    let polishUntil = Infinity
    for (let it = 0; it - lastBest < stall && steps < maxSteps && it < polishUntil; it++, steps++) {
      if ((it & 1023) === 0 && performance.now() - t0 > budgetMs) break
      const k = n === 1 ? 0 : Math.floor(rand() * n)
      const s = sq[k]
      const p = pos[k]
      const a = Math.floor(rand() * 25)
      let b = Math.floor(rand() * 25)
      if (b === a) b = (b + 1) % 25
      // Tauschen und bei Ablehnung zurücktauschen (schneller als Kopieren)
      const va = s[a]
      const vb = s[b]
      s[a] = vb
      s[b] = va
      p[vb] = a
      p[va] = b
      decrypt(sq, pos, out)
      const sc = fitness(out)
      if (sc >= cur || rand() < Math.exp((sc - cur) / T0)) {
        cur = sc
        if (sc > best.score) {
          best = { squares: sq.map((x) => x.slice()), score: sc }
          lastBest = it
          if (goodPerLetter !== undefined && sc / length > goodPerLetter && !solved) {
            solved = true
            polishUntil = it + 60_000
          }
        }
      } else {
        s[a] = va
        s[b] = vb
        p[va] = a
        p[vb] = b
      }
    }
    found.push(best)
    if (o.onBest) {
      const top = found.reduce((x, y) => (y.score > x.score ? y : x))
      const bp = top.squares.map((s) => {
        const pp = new Int8Array(25)
        s.forEach((v, i) => (pp[v] = i))
        return pp
      })
      decrypt(top.squares, bp, out)
      o.onBest(String.fromCharCode(...Array.from(out.slice(0, 48), (c) => c + 65)))
    }
  }
  return found.sort((x, y) => y.score - x.score)
}

const sqString = (s: Int8Array) => Array.from(s, (v) => ABC25[v]).join('')

function finish(found: { squares: Int8Array[]; score: number }[], toText: (key: string) => string, sep = '|'): SquareCandidate[] {
  const seen = new Set<string>()
  const uniq = found.filter((f) => {
    const k = f.squares.map(sqString).join(sep)
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
  const probs = softmax(uniq.map((f) => f.score / 4))
  return uniq.slice(0, 5).map((f, i) => {
    const key = f.squares.map(sqString).join(sep)
    return { key, text: toText(key), score: f.score, probability: probs[i] }
  })
}

export interface SquareCrackOptions {
  score?: LetterScore
  seed?: number
  budgetMs?: number
  goodPerLetter?: number
  maxSteps?: number
  onBest?: (text: string) => void
}

/** Bifid mit bekannter Blocklänge (0 = ganzer Text) knacken */
export function bifidCrack(text: string, period: number, o: SquareCrackOptions = {}): SquareCandidate[] | null {
  const letters = onlyAlphabet(text, ABC25)
  if (letters.length < BIFID_MIN) return null
  const c = Int8Array.from(letters, (ch) => ABC25.indexOf(ch))
  const n = c.length
  const p = period > 0 ? period : n
  const seq = new Int8Array(2 * p)
  const decrypt = (sq: Int8Array[], pos: Int8Array[], out: Uint8Array) => {
    const s = sq[0]
    const ps = pos[0]
    for (let a = 0; a < n; a += p) {
      const b = Math.min(n, a + p)
      const m = b - a
      for (let k = 0; k < m; k++) {
        const cell = ps[c[a + k]]
        seq[2 * k] = (cell / 5) | 0
        seq[2 * k + 1] = cell % 5
      }
      for (let k = 0; k < m; k++) out[a + k] = LETTER_OF[s[seq[k] * 5 + seq[m + k]]]
    }
  }
  const found = anneal({ squares: 1, length: n, decrypt, ...o })
  return finish(found, (key) => {
    const s = Int8Array.from(key, (ch) => ABC25.indexOf(ch))
    const ps = new Int8Array(25)
    s.forEach((v, i) => (ps[v] = i))
    const out = new Uint8Array(n)
    decrypt([s], [ps], out)
    return String.fromCharCode(...Array.from(out, (x) => x + 65))
  })
}

/** Vierquadrat knacken: beide Schlüsselquadrate gleichzeitig */
export function foursquareCrack(text: string, o: SquareCrackOptions = {}): SquareCandidate[] | null {
  let letters = onlyAlphabet(text, ABC25)
  if (letters.length < FOURSQUARE_MIN) return null
  if (letters.length % 2) letters = letters.slice(0, -1)
  const c = Int8Array.from(letters, (ch) => ABC25.indexOf(ch))
  const n = c.length
  // sq[0] = oben rechts, sq[1] = unten links (Feld → Buchstabe)
  const decrypt = (_sq: Int8Array[], pos: Int8Array[], out: Uint8Array) => {
    const ur = pos[0]
    const ll = pos[1]
    for (let k = 0; k < n; k += 2) {
      const i = ur[c[k]]
      const j = ll[c[k + 1]]
      const r1 = (i / 5) | 0
      const c2 = i % 5
      const r2 = (j / 5) | 0
      const c1 = j % 5
      out[k] = LETTER_OF[r1 * 5 + c1]
      out[k + 1] = LETTER_OF[r2 * 5 + c2]
    }
  }
  const found = anneal({ squares: 2, length: n, decrypt, ...o })
  return finish(found, (key) => {
    const [a, b] = key.split('|').map((k) => Int8Array.from(k, (ch) => ABC25.indexOf(ch)))
    const pa = new Int8Array(25)
    const pb = new Int8Array(25)
    a.forEach((v, i) => (pa[v] = i))
    b.forEach((v, i) => (pb[v] = i))
    const out = new Uint8Array(n)
    decrypt([a, b], [pa, pb], out)
    return String.fromCharCode(...Array.from(out, (x) => x + 65))
  })
}
