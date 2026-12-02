// Rechenintensive Aufgaben, die im Web Worker laufen (Fallback: direkt im Hauptthread).
// Grosse Bibliotheken (math.js, nerdamer) werden erst bei Bedarf geladen, damit der Worker
// für Erkennung und Knacken klein bleibt.
import type { AngleUnit, CalcError } from '../calc/engine'
import type { AdvRequest, AdvResult } from '../calc/advancedOps'
import type { ExactOptions, ExactResult } from '../calc/exact'
import { caesarCrack } from '../ciphers/caesar'
import { vigenereCrack } from '../ciphers/vigenere'
import { detect, statisticalStage, type DetectResult } from '../detect/detect'
import { llmStage } from '../detect/llmStage'
import { parseModel, type MiniGpt } from '../lang/miniGpt'
import modelUrl from '../lang/minigpt.bin?url'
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

export const ops = { caesarCrack, vigenereCrack, detect: detectFull, calc, exact, advanced, spectroHide }
export type Ops = typeof ops
export type OpName = keyof Ops
