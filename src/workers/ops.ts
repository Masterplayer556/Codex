// Rechenintensive Aufgaben, die im Web Worker laufen (Fallback: direkt im Hauptthread).
// Grosse Bibliotheken (math.js, nerdamer) werden erst bei Bedarf geladen, damit der Worker
// für Erkennung und Knacken klein bleibt.
import type { AngleUnit, CalcError } from '../calc/engine'
import type { AdvRequest, AdvResult } from '../calc/advancedOps'
import type { ExactOptions, ExactResult } from '../calc/exact'
import { caesarCrack } from '../ciphers/caesar'
import { vigenereCrack } from '../ciphers/vigenere'
import { detectSync } from '../detect/detect'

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

export const ops = { caesarCrack, vigenereCrack, detect: detectSync, calc, exact, advanced }
export type Ops = typeof ops
export type OpName = keyof Ops
