// Statistisches Sprachmodell (Buchstaben + Buchstabenpaare) für Deutsch und Englisch.
// Ein Text bekommt eine Log-Wahrscheinlichkeit: Σ log P(erster Buchstabe) + Σ log P(Buchstabe | Vorgänger),
// jeweils innerhalb eines Wortes. Daraus werden über Softmax nachvollziehbare Prozentwerte.
import stats from './stats.json'

export type LangId = 'de' | 'en'
export const LETTERS = stats.letters
const N = LETTERS.length

/** Strafe für Buchstaben/Ziffern, die das Modell nicht kennt (≈ log 0.0005). */
export const UNKNOWN = -7.6
/** Markierungen in Index-Folgen */
export const BOUNDARY = -1
export const PENALTY = -2

export interface LangModel {
  id: LangId
  uni: Float64Array
  bi: Float64Array
  ioc: number
}

function build(id: LangId, s: { uni: number[]; bi: number[]; ioc: number }): LangModel {
  return { id, uni: Float64Array.from(s.uni), bi: Float64Array.from(s.bi), ioc: s.ioc }
}

const MODELS = {
  de: build('de', stats.de),
  'de-ascii': build('de', stats['de-ascii']),
  en: build('en', stats.en),
}

/** Modelle passend zum Umlautmodus («ohne» → deutsches Modell mit ae/oe/ue/ss). */
export function modelsFor(umlaut: 'with' | 'without'): LangModel[] {
  return [umlaut === 'with' ? MODELS.de : MODELS['de-ascii'], MODELS.en]
}

const LETTER_INDEX = new Map([...LETTERS].map((c, i) => [c, i]))

/** Modell-Index eines Zeichens: 0..29, BOUNDARY (Leerzeichen, Satzzeichen) oder PENALTY (unbekannter Buchstabe/Ziffer). */
export function modelIndex(ch: string): number {
  const l = ch === 'ẞ' ? 'ß' : ch.toLowerCase()
  const i = LETTER_INDEX.get(l)
  if (i !== undefined) return i
  return /[\p{L}\p{N}]/u.test(ch) ? PENALTY : BOUNDARY
}

export function toIndices(text: string): Int16Array {
  const chars = [...text]
  const out = new Int16Array(chars.length)
  chars.forEach((c, k) => (out[k] = modelIndex(c)))
  return out
}

/** Log-Wahrscheinlichkeit einer Index-Folge. */
export function scoreIndices(seq: ArrayLike<number>, m: LangModel): number {
  let s = 0
  let prev = -1
  for (let k = 0; k < seq.length; k++) {
    const i = seq[k]
    if (i >= 0) {
      s += prev >= 0 ? m.bi[prev * N + i] : m.uni[i]
      prev = i
    } else {
      if (i === PENALTY) s += UNKNOWN
      prev = -1
    }
  }
  return s
}

export function scoreText(text: string, m: LangModel): number {
  return scoreIndices(toIndices(text), m)
}

/** Softmax über Log-Werte → Wahrscheinlichkeiten (Summe 1). */
export function softmax(logs: number[]): number[] {
  if (logs.length === 0) return []
  const max = Math.max(...logs)
  const e = logs.map((l) => Math.exp(l - max))
  const sum = e.reduce((a, b) => a + b, 0)
  return e.map((x) => x / sum)
}

/** Beitrag einer einzelnen Stelle k zur Log-Wahrscheinlichkeit (für schnelle Teil-Neuberechnung). */
export function termAt(seq: ArrayLike<number>, k: number, m: LangModel): number {
  const i = seq[k]
  if (i >= 0) {
    const prev = k > 0 ? seq[k - 1] : -1
    return prev >= 0 ? m.bi[prev * N + i] : m.uni[i]
  }
  return i === PENALTY ? UNKNOWN : 0
}
