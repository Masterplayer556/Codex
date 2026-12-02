// Playfair knacken: Simulated Annealing über das 5×5-Schlüsselquadrat, bewertet mit Trigrammen.
// Braucht genug Text (ab etwa 80–100 Buchstaben zuverlässig).
import { softmax } from '../../lang/model'
import type { LetterScore } from '../../lang/quadgrams'
import { trigramScore } from '../../lang/trigrams'
import { cleanLetters, playfairDecrypt, type PlayfairMerge } from '../playfair'

export interface PlayfairCandidate {
  square: string
  text: string
  probability: number
  score: number
}

export const PLAYFAIR_MIN = 60

function decrypt(pairs: Int8Array, sq: Int8Array, pos: Int8Array, out: Uint8Array, letterOf: Int8Array) {
  for (let i = 0; i < pairs.length; i += 2) {
    const a = pos[pairs[i]]
    const b = pos[pairs[i + 1]]
    const r1 = (a / 5) | 0
    const c1 = a % 5
    const r2 = (b / 5) | 0
    const c2 = b % 5
    let x: number
    let y: number
    if (r1 === r2) {
      x = r1 * 5 + ((c1 + 4) % 5)
      y = r2 * 5 + ((c2 + 4) % 5)
    } else if (c1 === c2) {
      x = ((r1 + 4) % 5) * 5 + c1
      y = ((r2 + 4) % 5) * 5 + c2
    } else {
      x = r1 * 5 + c2
      y = r2 * 5 + c1
    }
    out[i] = letterOf[sq[x]]
    out[i + 1] = letterOf[sq[y]]
  }
}

/** Kleiner Zufallsgenerator mit Startwert (gleiche Ergebnisse bei jedem Lauf) */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

export interface PlayfairCrackOptions {
  merge?: PlayfairMerge
  /** Bewertung der Buchstaben (Standard: Trigramme; besser: Quadgramme) */
  score?: LetterScore
  iterations?: number
  restarts?: number
  seed?: number
  /** Temperatur je Buchstabe (fest, wie bei Cowans Playfair-Angriff) */
  temp?: number
  /** Temperatur langsam senken statt fest halten */
  cooling?: boolean
  /** Startquadrat (nur für Tests) */
  start?: string
  /** Zeitbudget in ms: neue Läufe, bis ein lesbarer Text gefunden ist oder die Zeit um ist */
  budgetMs?: number
  /** Ab dieser Bewertung je Buchstabe gilt ein Lauf als gelöst (Quadgramme: lesbar ≈ −10.7, hängen geblieben ≈ −12.5) */
  goodPerLetter?: number
}

export function playfairCrack(text: string, o: PlayfairCrackOptions = {}): PlayfairCandidate[] | null {
  const { merge = 'ij', score: fitness = trigramScore, iterations = 250000, restarts = 40, seed = 12345, temp = 0.1, cooling = true, start, budgetMs = 15000, goodPerLetter } = o
  const t0 = performance.now()
  const letters = cleanLetters(text, merge)
  if (letters.length < PLAYFAIR_MIN || letters.length % 2) return null
  const alphabet = merge === 'ij' ? 'ABCDEFGHIKLMNOPQRSTUVWXYZ' : 'ABCDEFGHIJKLMNOPRSTUVWXYZ'
  const idx = new Map([...alphabet].map((c, i) => [c, i]))
  const pairs = Int8Array.from(letters, (c) => idx.get(c)!)
  const letterOf = Int8Array.from(alphabet, (c) => c.charCodeAt(0) - 65)
  const out = new Uint8Array(pairs.length)
  const rand = rng(seed)
  const found: { square: string; score: number }[] = []

  for (let r = 0; r < restarts; r++) {
    const sq = Int8Array.from({ length: 25 }, (_, i) => i)
    if (start) sq.set(Array.from(start, (c) => idx.get(c)!))
    else for (let i = 24; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[sq[i], sq[j]] = [sq[j], sq[i]]
    }
    const pos = new Int8Array(25)
    const sync = () => sq.forEach((v, i) => (pos[v] = i))
    sync()
    decrypt(pairs, sq, pos, out, letterOf)
    let score = fitness(out)
    let best = { sq: sq.slice(), score }
    const T0 = temp * pairs.length
    const cand = sq.slice()
    const cpos = new Int8Array(25)
    for (let it = 0; it < iterations; it++) {
      const T = cooling ? T0 * (1 - it / iterations) + 0.05 : T0
      cand.set(sq)
      // Züge wie bei Cowan: meist zwei Buchstaben tauschen, selten Zeilen/Spalten tauschen oder das Quadrat spiegeln
      const m = rand()
      if (m < 0.9) {
        const a = Math.floor(rand() * 25)
        const b = Math.floor(rand() * 25)
        ;[cand[a], cand[b]] = [cand[b], cand[a]]
      } else if (m < 0.92) {
        const a = Math.floor(rand() * 5)
        const b = Math.floor(rand() * 5)
        for (let k = 0; k < 5; k++) [cand[a * 5 + k], cand[b * 5 + k]] = [cand[b * 5 + k], cand[a * 5 + k]]
      } else if (m < 0.94) {
        const a = Math.floor(rand() * 5)
        const b = Math.floor(rand() * 5)
        for (let k = 0; k < 5; k++) [cand[k * 5 + a], cand[k * 5 + b]] = [cand[k * 5 + b], cand[k * 5 + a]]
      } else if (m < 0.96) {
        // Zeilen in umgekehrter Reihenfolge
        for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) cand[r * 5 + k] = sq[(4 - r) * 5 + k]
      } else if (m < 0.98) {
        // Spalten in umgekehrter Reihenfolge
        for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) cand[r * 5 + k] = sq[r * 5 + 4 - k]
      } else {
        // ganzes Quadrat rückwärts
        for (let i = 0; i < 25; i++) cand[i] = sq[24 - i]
      }
      for (let i = 0; i < 25; i++) cpos[cand[i]] = i
      decrypt(pairs, cand, cpos, out, letterOf)
      const s = fitness(out)
      if (s >= score || rand() < Math.exp((s - score) / T)) {
        sq.set(cand)
        sync()
        score = s
        if (s > best.score) best = { sq: sq.slice(), score: s }
      }
    }
    found.push({ square: Array.from(best.sq, (v) => alphabet[v]).join(''), score: best.score })
    // Jeder Lauf findet die Lösung mit ~30–50 %: weitere Läufe, bis sie lesbar ist oder die Zeit abläuft
    if (goodPerLetter !== undefined && best.score / pairs.length > goodPerLetter) break
    if (performance.now() - t0 > budgetMs) break
  }
  const unique = [...new Map(found.sort((a, b) => b.score - a.score).map((f) => [f.square, f])).values()]
  const probs = softmax(unique.map((u) => u.score))
  return unique.map((u, i) => ({
    square: u.square,
    text: playfairDecrypt(text, { key: u.square, merge }),
    probability: probs[i],
    score: u.score,
  }))
}
