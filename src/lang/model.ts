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

// ---------------------------------------------------------------- Ganzer Text

/**
 * Anteile der Zeichenarten in normalem Text (grobe Schätzung DE/EN).
 * Damit bekommt jedes Zeichen einen Preis, auch Leerzeichen, Satzzeichen und Ziffern.
 * So lassen sich Deutungen mit unterschiedlich langen Ergebnissen fair vergleichen.
 */
const CHAR_CLASS = {
  letter: Math.log(0.8),
  space: Math.log(0.15),
  punct: Math.log(0.035),
  digit: Math.log(0.01),
  other: Math.log(0.002),
}
const PUNCT = new Set([...'.,;:!?\'"-()«»„“”‘’…/'])

/** Log-Wahrscheinlichkeit des ganzen Textes unter einem Sprachmodell (alle Zeichen zählen). */
export function scoreFull(text: string, m: LangModel): number {
  let s = 0
  let prev = -1
  for (const ch of text) {
    const i = modelIndex(ch)
    if (i >= 0) {
      s += CHAR_CLASS.letter + (prev >= 0 ? m.bi[prev * N + i] : m.uni[i])
      prev = i
      continue
    }
    prev = -1
    if (/\s/.test(ch)) s += CHAR_CLASS.space
    else if (PUNCT.has(ch)) s += CHAR_CLASS.punct
    else if (/\p{N}/u.test(ch)) s += CHAR_CLASS.digit
    else s += CHAR_CLASS.other
  }
  return s
}

export function logSumExp(xs: number[]): number {
  const max = Math.max(...xs)
  if (!Number.isFinite(max)) return max
  return max + Math.log(xs.reduce((a, x) => a + Math.exp(x - max), 0))
}

/** Text unter «Deutsch oder Englisch» (je 50 %); liefert auch die wahrscheinlichere Sprache. */
export function scoreLanguages(text: string, umlaut: 'with' | 'without' = 'with'): { logP: number; lang: LangId } {
  const scores = modelsFor(umlaut).map((m) => ({ lang: m.id, s: scoreFull(text, m) }))
  const best = scores.reduce((a, b) => (b.s > a.s ? b : a))
  return { logP: logSumExp(scores.map((x) => x.s + Math.log(0.5))), lang: best.lang }
}
