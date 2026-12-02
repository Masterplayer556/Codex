import { charAt, mod, prepareText, resolveAlphabet, type Alphabet, type LetterOptions } from './alphabet'
import { modelIndex, modelsFor, scoreIndices, softmax, termAt, type LangId, type LangModel } from '../lang/model'

/** classic: C = P + K · autokey: Schlüssel geht im Klartext weiter · beaufort: C = K − P (Ver- = Entschlüsseln) */
export type VigenereVariant = 'classic' | 'autokey' | 'beaufort'

export interface VigenereOptions extends LetterOptions {
  key: string
  variant?: VigenereVariant
}

/** Schlüssel → Verschiebungen (Zeichen ausserhalb des Alphabets werden ignoriert). */
export function keyShifts(key: string, a: Alphabet): number[] {
  const out: number[] = []
  for (const ch of key.normalize('NFC')) {
    const e = a.lookup.get(ch)
    if (e) out.push(e.i)
  }
  return out
}

function apply(text: string, a: Alphabet, shifts: number[], dir: 1 | -1, variant: VigenereVariant = 'classic'): string {
  if (shifts.length === 0) return text
  if (variant !== 'classic') return applyVariant(text, a, shifts, dir, variant)
  let out = ''
  let k = 0
  for (const ch of text) {
    const e = a.lookup.get(ch)
    if (!e) {
      out += ch
      continue
    }
    out += charAt(a, mod(e.i + dir * shifts[k % shifts.length], a.size), e.swapped)
    k++
  }
  return out
}

function applyVariant(text: string, a: Alphabet, shifts: number[], dir: 1 | -1, variant: 'autokey' | 'beaufort'): string {
  // Autokey: nach dem Schlüsselwort geht der Schlüsselstrom mit dem Klartext weiter
  const stream = [...shifts]
  let out = ''
  let k = 0
  for (const ch of text) {
    const e = a.lookup.get(ch)
    if (!e) {
      out += ch
      continue
    }
    let i: number
    if (variant === 'beaufort') i = mod(shifts[k % shifts.length] - e.i, a.size)
    else {
      i = mod(e.i + dir * stream[k], a.size)
      stream.push(dir === 1 ? e.i : i)
    }
    out += charAt(a, i, e.swapped)
    k++
  }
  return out
}

export function vigenereEncrypt(text: string, o: VigenereOptions): string {
  const a = resolveAlphabet(o)
  return apply(prepareText(text, o), a, keyShifts(prepareText(o.key, o), a), 1, o.variant)
}

export function vigenereDecrypt(text: string, o: VigenereOptions): string {
  const a = resolveAlphabet(o)
  return apply(prepareText(text, o), a, keyShifts(prepareText(o.key, o), a), -1, o.variant)
}

// ---------------------------------------------------------------- Knacken

/** Mindestanzahl Buchstaben, ab der ein Knackversuch sinnvoll ist. */
export const MIN_LETTERS = 30
/** Mindestens so viele Buchstaben pro Schlüsselspalte. */
const MIN_PER_COLUMN = 5
const MAX_KEY_LENGTH = 20

export interface KeyLengthInfo {
  length: number
  /** Durchschnittlicher Koinzidenzindex der Spalten (Friedman) */
  ioc: number
  /** Anteil der Kasiski-Abstände, die durch diese Länge teilbar sind */
  kasiski: number
}

export interface VigenereCandidate {
  key: string
  text: string
  lang: LangId
  probability: number
  score: number
}

export type VigenereCrackResult =
  | { status: 'tooShort'; letters: number; minLetters: number }
  | { status: 'ok'; letters: number; keyLengths: KeyLengthInfo[]; candidates: VigenereCandidate[] }

/** Kasiski-Test: Abstände zwischen wiederholten Dreiergruppen. */
export function kasiskiDistances(letters: number[]): number[] {
  const seen = new Map<number, number[]>()
  const dist: number[] = []
  for (let i = 0; i + 2 < letters.length; i++) {
    const key = (letters[i] * 64 + letters[i + 1]) * 64 + letters[i + 2]
    const prev = seen.get(key)
    if (prev) for (const p of prev) dist.push(i - p)
    if (prev) prev.push(i)
    else seen.set(key, [i])
  }
  return dist
}

/** Durchschnittlicher Koinzidenzindex der Spalten bei Schlüssellänge L. */
export function columnIoc(letters: number[], L: number, size: number): number {
  let sum = 0
  let cols = 0
  for (let c = 0; c < L; c++) {
    const counts = new Array<number>(size).fill(0)
    let n = 0
    for (let i = c; i < letters.length; i += L) {
      counts[letters[i]]++
      n++
    }
    if (n < 2) continue
    sum += counts.reduce((s, f) => s + f * (f - 1), 0) / (n * (n - 1))
    cols++
  }
  return cols ? sum / cols : 0
}

/** Kürzt einen Schlüssel, der aus Wiederholungen besteht (KEYKEY → KEY). */
export function reduceKey(shifts: number[]): number[] {
  for (let p = 1; p < shifts.length; p++) {
    if (shifts.length % p) continue
    if (shifts.every((s, i) => s === shifts[i % p])) return shifts.slice(0, p)
  }
  return shifts
}

interface Prepared {
  a: Alphabet
  /** Alphabet-Position je Zeichen (−1 = nicht im Alphabet) */
  pos: Int16Array
  /** Modell-Index für Zeichen ausserhalb des Alphabets */
  fixed: Int16Array
  /** Modell-Index je Alphabet-Position */
  alphaModel: number[]
  /** Laufende Buchstaben-Nummer je Zeichen (für die Schlüsselspalte) */
  letterNo: Int32Array
  letters: number[]
}

function prepare(text: string, a: Alphabet): Prepared {
  const chars = [...text]
  const pos = new Int16Array(chars.length)
  const fixed = new Int16Array(chars.length)
  const letterNo = new Int32Array(chars.length)
  const letters: number[] = []
  chars.forEach((c, k) => {
    const e = a.lookup.get(c)
    pos[k] = e ? e.i : -1
    fixed[k] = modelIndex(c)
    letterNo[k] = letters.length
    if (e) letters.push(e.i)
  })
  return { a, pos, fixed, alphaModel: a.chars.map(modelIndex), letterNo, letters }
}

function decodeSeq(p: Prepared, shifts: number[], out: Int16Array): Int16Array {
  const L = shifts.length
  for (let k = 0; k < p.pos.length; k++) {
    out[k] = p.pos[k] >= 0 ? p.alphaModel[mod(p.pos[k] - shifts[p.letterNo[k] % L], p.a.size)] : p.fixed[k]
  }
  return out
}

/** Beste Verschiebung je Spalte nach Buchstabenhäufigkeit (Log-Likelihood der Einzelbuchstaben). */
function bestColumnShifts(p: Prepared, L: number, m: LangModel): number[] {
  const { a, letters, alphaModel } = p
  const shifts: number[] = []
  for (let c = 0; c < L; c++) {
    const counts = new Array<number>(a.size).fill(0)
    for (let i = c; i < letters.length; i += L) counts[letters[i]]++
    let best = 0
    let bestScore = -Infinity
    for (let s = 0; s < a.size; s++) {
      let score = 0
      for (let x = 0; x < a.size; x++) {
        if (!counts[x]) continue
        const mi = alphaModel[mod(x - s, a.size)]
        score += counts[x] * (mi >= 0 ? m.uni[mi] : -7.6)
      }
      if (score > bestScore) {
        bestScore = score
        best = s
      }
    }
    shifts.push(best)
  }
  return shifts
}

/** Verbessert den Schlüssel Spalte für Spalte mit dem Buchstabenpaar-Modell (Hill Climbing). */
function refine(p: Prepared, shifts: number[], m: LangModel, seq: Int16Array): { shifts: number[]; score: number } {
  const cur = shifts.slice()
  const L = cur.length
  const size = p.a.size
  decodeSeq(p, cur, seq)
  let score = scoreIndices(seq, m)

  if (L === 1) {
    // Einzelner Buchstabe = Caesar: alle Verschiebungen voll bewerten
    for (let s = 0; s < size; s++) {
      const sc = scoreIndices(decodeSeq(p, [s], seq), m)
      if (sc > score + 1e-9) {
        score = sc
        cur[0] = s
      }
    }
    return { shifts: cur, score }
  }

  // Positionen je Schlüsselspalte. Bei L ≥ 2 liegen zwei Stellen einer Spalte nie direkt nebeneinander,
  // darum ändert ein neuer Spaltenwert nur die Terme an k und k+1.
  const cols: number[][] = Array.from({ length: L }, () => [])
  for (let k = 0; k < p.pos.length; k++) if (p.pos[k] >= 0) cols[p.letterNo[k] % L].push(k)
  const len = seq.length
  const local = (P: number[]) => {
    let s = 0
    for (const k of P) {
      s += termAt(seq, k, m)
      if (k + 1 < len) s += termAt(seq, k + 1, m)
    }
    return s
  }
  const setColumn = (P: number[], shift: number) => {
    for (const k of P) seq[k] = p.alphaModel[mod(p.pos[k] - shift, size)]
  }

  for (let pass = 0; pass < 4; pass++) {
    let improved = false
    for (let c = 0; c < L; c++) {
      const P = cols[c]
      const base = local(P)
      let bestShift = cur[c]
      let bestDelta = 0
      for (let s = 0; s < size; s++) {
        if (s === cur[c]) continue
        setColumn(P, s)
        const delta = local(P) - base
        if (delta > bestDelta + 1e-9) {
          bestDelta = delta
          bestShift = s
        }
      }
      setColumn(P, bestShift)
      if (bestShift !== cur[c]) {
        cur[c] = bestShift
        score += bestDelta
        improved = true
      }
    }
    if (!improved) break
  }
  return { shifts: cur, score }
}

/**
 * Knackt Vigenère ohne Schlüssel.
 * 1. Schlüssellänge: Friedman (Koinzidenzindex je Spalte) und Kasiski (Abstände wiederholter Dreiergruppen).
 * 2. Je Länge und Sprache: Häufigkeitsanalyse pro Spalte, dann Feinschliff mit Buchstabenpaaren.
 * 3. Bewertung: Log-Likelihood des Klartexts minus Kosten des Schlüssels (L · ln Alphabetgrösse),
 *    damit längere Schlüssel nicht automatisch gewinnen. Prozent = Softmax über alle Kandidaten.
 */
export function vigenereCrack(text: string, o: LetterOptions, maxCandidates = 5): VigenereCrackResult {
  const prepared = prepareText(text, o)
  const a = resolveAlphabet(o)
  const p = prepare(prepared, a)
  const n = p.letters.length
  if (n < MIN_LETTERS) return { status: 'tooShort', letters: n, minLetters: MIN_LETTERS }

  const maxL = Math.max(1, Math.min(MAX_KEY_LENGTH, Math.floor(n / MIN_PER_COLUMN)))
  const dist = kasiskiDistances(p.letters)
  const keyLengths: KeyLengthInfo[] = []
  for (let L = 1; L <= maxL; L++) {
    keyLengths.push({
      length: L,
      ioc: columnIoc(p.letters, L, a.size),
      kasiski: dist.length ? dist.filter((d) => d % L === 0).length / dist.length : 0,
    })
  }

  // Kandidaten-Längen: die besten nach Koinzidenzindex, plus alle kurzen Längen
  const byIoc = [...keyLengths].sort((x, y) => y.ioc - x.ioc).slice(0, 6).map((k) => k.length)
  const lengths = [...new Set([...byIoc, 1, 2, 3, 4, 5, 6].filter((L) => L <= maxL))]

  const models = modelsFor(o.umlaut)
  const buf = new Int16Array(p.pos.length)
  const found = new Map<string, { shifts: number[]; lang: LangId; score: number }>()
  for (const L of lengths) {
    for (const m of models) {
      const r = refine(p, bestColumnShifts(p, L, m), m, buf)
      const shifts = reduceKey(r.shifts)
      const score = r.score - shifts.length * Math.log(a.size)
      const id = shifts.join(',')
      const prev = found.get(id)
      if (!prev || score > prev.score) found.set(id, { shifts, lang: m.id, score })
    }
  }

  const list = [...found.values()]
  const probs = softmax(list.map((c) => c.score))
  const candidates = list
    .map((c, i) => ({
      key: c.shifts.map((s) => a.chars[s]).join(''),
      text: apply(prepared, a, c.shifts, -1),
      lang: c.lang,
      probability: probs[i],
      score: c.score,
    }))
    .sort((x, y) => y.probability - x.probability)
    .slice(0, maxCandidates)

  return { status: 'ok', letters: n, keyLengths, candidates }
}
