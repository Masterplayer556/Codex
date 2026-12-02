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
import { parseQuadgrams, quadgramScorer, type LetterScore } from '../lang/quadgrams'
import quadUrl from '../lang/quadgrams.bin?url'
import { toLetters } from '../lang/trigrams'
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

// Quadgramme (~230 KB) erst beim ersten Playfair-Knacken laden; ohne Datei bleibt es bei den Trigrammen
let quadPromise: Promise<LetterScore | null> | null = null
function loadQuadgrams(): Promise<LetterScore | null> {
  if (import.meta.env.MODE === 'test') return Promise.resolve(null)
  quadPromise ??= fetch(quadUrl)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((b) => quadgramScorer(parseQuadgrams(b)))
    .catch(() => null)
  return quadPromise
}

export type PlayfairCrackSummary = { status: 'tooShort'; letters: number; minLetters: number } | { status: 'ok'; candidates: PlayfairCandidate[]; solved: boolean }

async function playfairCrackOp(text: string, merge: PlayfairMerge, seed = 12345): Promise<PlayfairCrackSummary> {
  const letters = cleanLetters(text, merge).length
  if (letters < PLAYFAIR_MIN) return { status: 'tooShort', letters, minLetters: PLAYFAIR_MIN }
  const score = await loadQuadgrams()
  const r = playfairCrack(text, score ? { merge, seed, score, goodPerLetter: -11.0, budgetMs: 20000 } : { merge, seed, budgetMs: 20000 })
  if (!r) return { status: 'tooShort', letters, minLetters: PLAYFAIR_MIN }
  // Quadgramme: lesbarer Text liegt bei etwa −10.7 je Buchstabe, hängen gebliebene Läufe bei −12.5
  const solved = score ? r[0].score / letters > -11.0 : r[0].probability > 0.6
  return { status: 'ok', candidates: r.slice(0, 5), solved }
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
}
export type Ops = typeof ops
export type OpName = keyof Ops
