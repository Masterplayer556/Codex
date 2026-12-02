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

// Zeile und Spalte je Feld, Nachbarfeld links bzw. oben (Entschlüsseln schiebt nach links/oben)
const ROW = Int8Array.from({ length: 25 }, (_, i) => (i / 5) | 0)
const COL = Int8Array.from({ length: 25 }, (_, i) => i % 5)
const LEFT = Int8Array.from({ length: 25 }, (_, i) => ROW[i] * 5 + ((COL[i] + 4) % 5))
const UP = Int8Array.from({ length: 25 }, (_, i) => ((ROW[i] + 4) % 5) * 5 + COL[i])

function decrypt(pairs: Int8Array, sq: Int8Array, pos: Int8Array, out: Uint8Array, letterOf: Int8Array) {
  for (let i = 0; i < pairs.length; i += 2) {
    const a = pos[pairs[i]]
    const b = pos[pairs[i + 1]]
    let x: number
    let y: number
    if (ROW[a] === ROW[b]) {
      x = LEFT[a]
      y = LEFT[b]
    } else if (COL[a] === COL[b]) {
      x = UP[a]
      y = UP[b]
    } else {
      x = ROW[a] * 5 + COL[b]
      y = ROW[b] * 5 + COL[a]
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
  /** Schritte je Lauf; ohne Verbesserung so lange beginnt ein neuer Lauf */
  stall?: number
  seed?: number
  /** Feste Temperatur je Buchstabe (Simulated Annealing nach Cowan) */
  temp?: number
  /** Startquadrat (nur für Tests) */
  start?: string
  /** Zeitbudget in ms */
  budgetMs?: number
  /** Ab dieser Bewertung je Buchstabe gilt der Text als gelöst (sofort aufhören) */
  goodPerLetter?: number
  /** Höchstzahl Schritte insgesamt (für Tests) */
  maxSteps?: number
  /** Statt fester Temperatur: in so vielen Schritten linear von temp auf 0 abkühlen, dann neuer Lauf */
  anneal?: number
}

export function playfairCrack(text: string, o: PlayfairCrackOptions = {}): PlayfairCandidate[] | null {
  const { merge = 'ij', score: fitness = trigramScore, stall = 1_500_000, seed = 12345, temp = 0.08, start, budgetMs = 15000, goodPerLetter, maxSteps = Infinity, anneal } = o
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
  const T0 = temp * pairs.length
  const sq = new Int8Array(25)
  const pos = new Int8Array(25)
  const cand = new Int8Array(25)
  const cpos = new Int8Array(25)
  const sync = () => sq.forEach((v, i) => (pos[v] = i))
  let steps = 0
  let solved = false

  // Läufe mit fester Temperatur; bleibt ein Lauf lange ohne neuen Bestwert, beginnt ein neuer mit Zufallsquadrat
  while (!solved && steps < maxSteps) {
    for (let i = 0; i < 25; i++) sq[i] = i
    if (start && !found.length) sq.set(Array.from(start, (c) => idx.get(c)!))
    else
      for (let i = 24; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1))
        ;[sq[i], sq[j]] = [sq[j], sq[i]]
      }
    sync()
    decrypt(pairs, sq, pos, out, letterOf)
    let score = fitness(out)
    let best = { sq: sq.slice(), score }
    let lastBest = 0
    // Ist der Text lesbar, noch eine Weile weitersuchen: oft fehlen dann nur noch einzelne Buchstaben
    let polishUntil = Infinity
    for (let it = 0; (anneal ? it < anneal : it - lastBest < stall) && steps < maxSteps && it < polishUntil; it++, steps++) {
      const T = anneal ? T0 * (1 - it / anneal) + 1e-6 : T0
      cand.set(sq)
      // Züge wie bei Cowan: meist zwei Buchstaben tauschen, selten Zeilen/Spalten tauschen oder spiegeln
      const m = rand()
      if (m < 0.9) {
        const a = Math.floor(rand() * 25)
        const b = Math.floor(rand() * 25)
        cand[a] = sq[b]
        cand[b] = sq[a]
      } else if (m < 0.92) {
        const a = Math.floor(rand() * 5)
        const b = Math.floor(rand() * 5)
        for (let k = 0; k < 5; k++) {
          cand[a * 5 + k] = sq[b * 5 + k]
          cand[b * 5 + k] = sq[a * 5 + k]
        }
      } else if (m < 0.94) {
        const a = Math.floor(rand() * 5)
        const b = Math.floor(rand() * 5)
        for (let k = 0; k < 5; k++) {
          cand[k * 5 + a] = sq[k * 5 + b]
          cand[k * 5 + b] = sq[k * 5 + a]
        }
      } else if (m < 0.96) {
        for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) cand[r * 5 + k] = sq[(4 - r) * 5 + k]
      } else if (m < 0.98) {
        for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) cand[r * 5 + k] = sq[r * 5 + 4 - k]
      } else {
        for (let i = 0; i < 25; i++) cand[i] = sq[24 - i]
      }
      for (let i = 0; i < 25; i++) cpos[cand[i]] = i
      decrypt(pairs, cand, cpos, out, letterOf)
      const s = fitness(out)
      if (s >= score || rand() < Math.exp((s - score) / T)) {
        sq.set(cand)
        pos.set(cpos)
        score = s
        if (s > best.score) {
          best = { sq: sq.slice(), score: s }
          lastBest = it
          if (goodPerLetter !== undefined && s / pairs.length > goodPerLetter && !solved) {
            solved = true
            polishUntil = it + 400_000
          }
        }
      }
      // Zeit nur gelegentlich prüfen
      if ((it & 0x3fff) === 0 && performance.now() - t0 > budgetMs) break
    }
    found.push({ square: Array.from(best.sq, (v) => alphabet[v]).join(''), score: best.score })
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
