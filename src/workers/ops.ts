// Rechenintensive Aufgaben, die im Web Worker laufen (Fallback: direkt im Hauptthread).
// Grosse Bibliotheken (math.js, nerdamer) werden erst bei Bedarf geladen, damit der Worker
// für Erkennung und Knacken klein bleibt.
import type { AngleUnit, CalcError } from '../calc/engine'
import type { AdvRequest, AdvResult } from '../calc/advancedOps'
import type { ExactOptions, ExactResult } from '../calc/exact'
import { caesarCrack } from '../ciphers/caesar'
import { AUTOKEY_MIN, autokeyCrack } from '../ciphers/crack/autokey'
import { beaufortCrack } from '../ciphers/crack/beaufort'
import { ENIGMA_IOC_MIN, enigmaCribSearch, enigmaIocSearch, type EnigmaCrackResult } from '../ciphers/crack/enigma'
import { PLAYFAIR_MIN, playfairCrack, type PlayfairCandidate } from '../ciphers/crack/playfair'
import type { ReflectorName, RotorName } from '../ciphers/enigma'
import { cleanLetters, type PlayfairMerge } from '../ciphers/playfair'
import { vigenereCrack } from '../ciphers/vigenere'
import { detect, statisticalStage, type DetectResult } from '../detect/detect'
import { llmStage } from '../detect/llmStage'
import { parseModel, type MiniGpt } from '../lang/miniGpt'
import modelUrl from '../lang/minigpt.bin?url'
import { parseQuadgrams, quadgramScorer, type LetterScore, type QuadLang } from '../lang/quadgrams'
import quadDeUrl from '../lang/quadgrams-de.bin?url'
import quadEnUrl from '../lang/quadgrams-en.bin?url'
import { SUBST_MIN, substitutionCrack as substCrack, type SubstCandidate } from '../ciphers/substitution'
import { toLetters, trigramScore } from '../lang/trigrams'
import type { Band, Spectrogram, Tempo } from '../converters/spectrogram'

// Mini-LLM erst bei der ersten Erkennung laden (~0.5 MB, offline im Cache); ohne Modell bleibt es bei der Statistik
let modelPromise: Promise<MiniGpt | null> | null = null
function loadModel(): Promise<MiniGpt | null> {
  if (import.meta.env.MODE === 'test') return Promise.resolve(null)
  modelPromise ??= fetch(modelUrl)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then(parseModel)
    .catch(() => null)
  return modelPromise
}

// Quadgramme je Sprache (~230 KB) erst beim ersten Knacken laden; im Test aus der Datei
const quadPromise: Partial<Record<QuadLang, Promise<LetterScore | null>>> = {}
function loadQuadgrams(lang: QuadLang): Promise<LetterScore | null> {
  if (import.meta.env.MODE === 'test') return Promise.resolve(null)
  quadPromise[lang] ??= fetch(lang === 'de' ? quadDeUrl : quadEnUrl)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((b) => quadgramScorer(parseQuadgrams(b, lang)))
    .catch(() => null)
  return quadPromise[lang]!
}

async function loadScorers(lang: 'auto' | QuadLang): Promise<Partial<Record<QuadLang, LetterScore>>> {
  const langs: QuadLang[] = lang === 'auto' ? ['de', 'en'] : [lang]
  const out: Partial<Record<QuadLang, LetterScore>> = {}
  for (const l of langs) {
    const s = await loadQuadgrams(l)
    if (s) out[l] = s
  }
  return out
}

export type PlayfairCrackSummary =
  | { status: 'tooShort'; letters: number; minLetters: number }
  | { status: 'odd'; letters: number }
  | { status: 'ok'; candidates: (PlayfairCandidate & { lang?: QuadLang })[]; solved: boolean }

/** Lesbarer Text liegt bei etwa −9.6 … −10.8 je Buchstabe, hängen gebliebene Läufe bei −12 … −13.5 */
const PLAYFAIR_SOLVED = -11.2

async function playfairCrackOp(text: string, merge: PlayfairMerge, seed = 12345, lang: 'auto' | QuadLang = 'auto', budgetMs = 20000): Promise<PlayfairCrackSummary> {
  const letters = cleanLetters(text, merge).length
  if (letters < PLAYFAIR_MIN) return { status: 'tooShort', letters, minLetters: PLAYFAIR_MIN }
  // Playfair-Geheimtext besteht immer aus Paaren
  if (letters % 2) return { status: 'odd', letters }
  const scorers = await loadScorers(lang)
  const langs = Object.keys(scorers) as QuadLang[]
  if (!langs.length) {
    // ohne Statistik-Dateien (Test, offline ohne Cache): Trigramme
    const r = playfairCrack(text, { merge, seed, budgetMs })
    return r ? { status: 'ok', candidates: r.slice(0, 5), solved: r[0].probability > 0.6 } : { status: 'tooShort', letters, minLetters: PLAYFAIR_MIN }
  }
  // Sprachen abwechselnd, je ein Zeitabschnitt, bis ein Lauf lesbar ist
  const all: (PlayfairCandidate & { lang: QuadLang })[] = []
  const t0 = performance.now()
  const slice = Math.min(budgetMs, 10000)
  for (let k = 0; performance.now() - t0 < budgetMs; k++) {
    const l = langs[k % langs.length]
    const r = playfairCrack(text, { merge, seed: seed + k, score: scorers[l], goodPerLetter: PLAYFAIR_SOLVED, budgetMs: Math.min(slice, budgetMs - (performance.now() - t0)) })
    if (!r) break
    all.push(...r.map((c) => ({ ...c, lang: l })))
    if (r[0].score / letters > PLAYFAIR_SOLVED) break
  }
  all.sort((a, b) => b.score - a.score)
  const solved = all.length > 0 && all[0].score / letters > PLAYFAIR_SOLVED
  return { status: 'ok', candidates: all.slice(0, 5), solved }
}

export type SubstCrackSummary = { status: 'tooShort'; letters: number; minLetters: number } | { status: 'ok'; candidates: SubstCandidate[] }

async function substitutionCrackOp(text: string): Promise<SubstCrackSummary> {
  const letters = toLetters(text).length
  if (letters < SUBST_MIN) return { status: 'tooShort', letters, minLetters: SUBST_MIN }
  let scorers: Record<string, LetterScore> = await loadScorers('auto')
  // ohne Dateien: Trigramme für beide
  if (!Object.keys(scorers).length) scorers = { de: trigramScore, en: trigramScore }
  const r = substCrack(text, scorers, { budgetMs: 4000 })
  return r ? { status: 'ok', candidates: r } : { status: 'tooShort', letters, minLetters: SUBST_MIN }
}

export type AutokeyCrackSummary =
  | { status: 'tooShort'; letters: number; minLetters: number }
  | { status: 'ok'; candidates: NonNullable<ReturnType<typeof autokeyCrack>> }

function autokeyCrackOp(text: string): AutokeyCrackSummary {
  const r = autokeyCrack(text)
  return r ? { status: 'ok', candidates: r } : { status: 'tooShort', letters: toLetters(text).length, minLetters: AUTOKEY_MIN }
}

export interface EnigmaCrackRequest {
  crib: string
  /** Stelle des Cribs (Buchstaben ab 0) oder null = alle Stellen probieren */
  offset: number | null
  rotors: RotorName[]
  reflectors: ReflectorName[]
}
export type EnigmaCrackSummary =
  | { status: 'tooShort'; letters: number; minLetters: number }
  | { status: 'ok'; method: 'crib' | 'ioc'; results: EnigmaCrackResult[] }

function enigmaCrack(text: string, o: EnigmaCrackRequest): EnigmaCrackSummary {
  const letters = toLetters(text).length
  if (toLetters(o.crib).length >= 4) {
    const results = enigmaCribSearch(text, o.crib, { rotors: o.rotors, reflectors: o.reflectors, offset: o.offset ?? undefined, max: 6 })
    return { status: 'ok', method: 'crib', results }
  }
  if (letters < ENIGMA_IOC_MIN) return { status: 'tooShort', letters, minLetters: ENIGMA_IOC_MIN }
  return { status: 'ok', method: 'ioc', results: enigmaIocSearch(text, { rotors: o.rotors, reflectors: o.reflectors }) }
}

/**
 * T9: Unter Wörtern mit denselben Tasten das wählen, das im Satz am besten passt. Das Mini-LLM bewertet je Wort
 * die Vorschläge mit den zwei Wörtern davor und dem wahrscheinlichsten danach; häufigere Wörter haben einen kleinen
 * Vorsprung. Zwei Durchgänge, damit auch spätere Entscheidungen zurückwirken. Ohne Modell → null.
 */
async function t9Context(options: string[][]): Promise<number[] | null> {
  const model = await loadModel()
  if (!model) return null
  const chosen = options.map(() => 0)
  const word = (i: number) => options[i]?.[chosen[i]] ?? ''
  for (let pass = 0; pass < 2; pass++)
    for (let i = 0; i < options.length; i++) {
      if (options[i].length < 2) continue
      let best = -Infinity
      let bi = 0
      options[i].slice(0, 6).forEach((w, k) => {
        const text = [word(i - 2), word(i - 1), w, word(i + 1)].filter(Boolean).join(' ')
        const s = model.score(text).logP - 0.7 * Math.log(k + 1)
        if (s > best) {
          best = s
          bi = k
        }
      })
      chosen[i] = bi
    }
  return chosen
}

/** Morse in einer Audiodatei suchen (auch unter Musik) */
async function morseFile(samples: Float32Array, sampleRate: number) {
  const { findMorseInAudio } = await import('../converters/morseFile')
  return findMorseInAudio(samples, sampleRate)
}

/** Spektrogramm: Ton erzeugen und Vorschau berechnen (schwer, darum im Worker) */
async function spectroHide(text: string, tempo: Tempo, band: Band): Promise<{ samples: Float32Array; spec: Spectrogram }> {
  const { synthesize, spectrogram } = await import('../converters/spectrogram')
  const samples = synthesize(text, { tempo, band })
  return { samples, spec: spectrogram(samples, 44100, 1024, 900) }
}

async function detectFull(input: string, limit = 8): Promise<DetectResult> {
  const model = await loadModel()
  return detect(input, model ? [statisticalStage, llmStage(model)] : [statisticalStage], limit)
}

/** Übertragbares Rechenergebnis (ohne Syntaxbaum) */
export type CalcSummary =
  | { ok: true; display: string; numeric: number | null }
  | { ok: false; error: CalcError; detail?: string }

async function calc(input: string, o: { angle: AngleUnit; ans?: number | null }): Promise<CalcSummary> {
  const { calculate } = await import('../calc/engine')
  const r = calculate(input, o)
  return r.ok ? { ok: true, display: r.display, numeric: r.numeric } : { ok: false, error: r.error, detail: r.detail }
}

async function exact(input: string, o: ExactOptions): Promise<ExactResult | null> {
  const { exactForm } = await import('../calc/exact')
  return exactForm(input, o)
}

async function advanced(r: AdvRequest): Promise<AdvResult> {
  const { runAdvanced } = await import('../calc/advancedOps')
  return runAdvanced(r)
}

export const ops = {
  caesarCrack,
  vigenereCrack,
  beaufortCrack,
  autokeyCrack: autokeyCrackOp,
  playfairCrack: playfairCrackOp,
  enigmaCrack,
  detect: detectFull,
  calc,
  exact,
  advanced,
  spectroHide,
  morseFile,
  t9Context,
  substitutionCrack: substitutionCrackOp,
}
export type Ops = typeof ops
export type OpName = keyof Ops
