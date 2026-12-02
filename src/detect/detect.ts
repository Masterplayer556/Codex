// Automatische Erkennung (Stufe 1: Statistik, ohne LLM).
//
// Jede Deutung h der Eingabe x bekommt  log P(x | h) + log P(h):
//   - P(h): feste Ausgangschance je Verfahren (PRIORS), bei Schlüsseln geteilt durch die Zahl möglicher Schlüssel
//   - P(x | h): Wahrscheinlichkeit des entschlüsselten Textes unter dem Sprachmodell DE/EN (jedes Zeichen zählt).
//     Weil alle Decoder eindeutig umkehrbar sind, ist das die Wahrscheinlichkeit genau dieser Eingabe.
// Die Prozentwerte sind die normierten Werte (Softmax) über alle Deutungen.
//
// Erweiterbar: weitere Stufen (z. B. ein Mini-LLM) können die Kandidaten über DetectStage neu bewerten.
import { LATIN } from '../ciphers/alphabet'
import { atbash } from '../ciphers/atbash'
import { caesarDecrypt } from '../ciphers/caesar'
import { railFenceDecrypt } from '../ciphers/railfence'
import { calibrationWeight } from './calibration'

export { CALIBRATION_CHARS, calibrationWeight } from './calibration'
import { vigenereCrack } from '../ciphers/vigenere'
import { scoreLanguages, softmax, type LangId } from '../lang/model'
import {
  decodeA1Z26,
  decodeBase64,
  decodeBinary,
  decodeDecimalCodes,
  decodeHex,
  decodeMorse,
  parseNumberLiteral,
} from './decoders'

export type Method = 'plain' | 'caesar' | 'vigenere' | 'base64' | 'hex' | 'binary' | 'decimal' | 'a1z26' | 'morse' | 'number' | 'atbash' | 'railfence'

/** Ausgangschancen je Verfahren (Summe 1) */
export const PRIORS: Record<Method, number> = {
  plain: 0.18,
  caesar: 0.14,
  vigenere: 0.1,
  base64: 0.1,
  hex: 0.08,
  binary: 0.08,
  decimal: 0.06,
  a1z26: 0.06,
  morse: 0.1,
  number: 0.06,
  atbash: 0.02,
  railfence: 0.02,
}

const MAX_VIGENERE_KEY = 20
const MAX_RAILS = 8

export interface Target {
  /** Pfad des Tools, z. B. /decoder/caesar */
  path: string
  params: Record<string, string>
}

export interface Candidate {
  id: string
  method: Method
  /** Parameter für die Anzeige, z. B. { shift: 3 } */
  params: Record<string, string | number>
  output: string
  lang?: LangId
  /** log P(Eingabe | Deutung) + log P(Deutung) */
  logP: number
  probability: number
  target?: Target
}

export interface DetectResult {
  input: string
  candidates: Candidate[]
}

/** Weitere Bewertungsstufe (z. B. Mini-LLM). Darf logP anpassen; Prozent werden danach neu berechnet. */
export interface DetectStage {
  name: string
  run: (input: string, candidates: Candidate[]) => Candidate[] | Promise<Candidate[]>
}

type Draft = Omit<Candidate, 'probability'>

function textCandidate(method: Method, output: string | null, target?: Target): Draft | null {
  if (output === null || !output.trim()) return null
  const s = scoreLanguages(output)
  return { id: method, method, params: {}, output, lang: s.lang, logP: s.logP + Math.log(PRIORS[method]), target }
}

/** Alle statistischen Deutungen sammeln (ohne Normierung). */
export function collectCandidates(raw: string): Draft[] {
  const input = raw.trim()
  if (!input) return []
  const out: Draft[] = []
  const push = (c: Draft | null) => c && out.push(c)

  // Klartext
  push(textCandidate('plain', input))

  // Kodierungen
  push(textCandidate('base64', decodeBase64(input), { path: '/convert/base64', params: { input, mode: 'decode' } }))
  push(textCandidate('hex', decodeHex(input), { path: '/convert/ascii', params: { input, mode: 'decode', format: 'hex', unit: 'utf8' } }))
  push(textCandidate('binary', decodeBinary(input), { path: '/convert/ascii', params: { input, mode: 'decode', format: 'bin', unit: 'utf8' } }))
  push(textCandidate('decimal', decodeDecimalCodes(input), { path: '/convert/ascii', params: { input, mode: 'decode', format: 'dec' } }))
  push(textCandidate('a1z26', decodeA1Z26(input), { path: '/decoder/a1z26', params: { input, mode: 'decode' } }))
  push(textCandidate('morse', decodeMorse(input), { path: '/convert/morse', params: { input, mode: 'toText' } }))

  // Einzelne Zahl: P(x | Zahl) = (1/Basis)^Ziffern
  const num = parseNumberLiteral(input)
  if (num) {
    out.push({
      id: 'number',
      method: 'number',
      params: { base: num.base, value: num.value.toString() },
      output: `${num.value.toString()} = 0x${num.value.toString(16).toUpperCase()} = 0b${num.value.toString(2)}`,
      logP: num.digits * Math.log(1 / num.base) + Math.log(PRIORS.number),
      target: { path: '/convert/numbers', params: { input, base: String(num.base) } },
    })
  }

  // Caesar: alle Verschiebungen (A–Z, Umlaute bleiben unverändert)
  if (/[a-z]/i.test(input)) {
    for (let shift = 1; shift < 26; shift++) {
      const text = caesarDecrypt(input, { shift, umlaut: 'with', alphabet: LATIN })
      const s = scoreLanguages(text)
      out.push({
        id: `caesar-${shift}`,
        method: 'caesar',
        params: { shift },
        output: text,
        lang: s.lang,
        logP: s.logP + Math.log(PRIORS.caesar / 25),
        target: { path: '/decoder/caesar', params: { input, mode: 'decrypt', shift: String(shift) } },
      })
    }
  }

  // Atbash: gespiegeltes Alphabet
  if (/[a-z]/i.test(input)) {
    push(textCandidate('atbash', atbash(input, { umlaut: 'with', alphabet: LATIN }), { path: '/decoder/atbash', params: { input } }))
  }

  // Gartenzaun: Umstellung auf 2 … 8 Schienen (Leerzeichen gehören zum Text)
  const chars = [...input].length
  if (chars >= 8 && /[a-z]/i.test(input)) {
    const options = Math.min(MAX_RAILS, chars - 1) - 1
    for (let rails = 2; rails <= Math.min(MAX_RAILS, chars - 1); rails++) {
      const text = railFenceDecrypt(input, { rails })
      if (text === input) continue
      const s = scoreLanguages(text)
      out.push({
        id: `railfence-${rails}`,
        method: 'railfence',
        params: { rails },
        output: text,
        lang: s.lang,
        logP: s.logP + Math.log(PRIORS.railfence / options),
        target: { path: '/decoder/railfence', params: { input, mode: 'decrypt', rails: String(rails) } },
      })
    }
  }

  // Vigenère: Knackversuch (ab 30 Buchstaben), Schlüssel kosten 26^−L
  const crack = vigenereCrack(input, { umlaut: 'without' }, 3)
  if (crack.status === 'ok') {
    for (const c of crack.candidates) {
      if (c.key.length < 2) continue
      const s = scoreLanguages(c.text)
      out.push({
        id: `vigenere-${c.key}`,
        method: 'vigenere',
        params: { key: c.key },
        output: c.text,
        lang: s.lang,
        logP: s.logP + Math.log(PRIORS.vigenere / MAX_VIGENERE_KEY) - c.key.length * Math.log(26),
        target: { path: '/decoder/vigenere', params: { input, mode: 'decrypt', key: c.key } },
      })
    }
  }
  return out
}

export function normalize(drafts: Draft[], weight = 1): Candidate[] {
  const probs = softmax(drafts.map((d) => d.logP * weight))
  return drafts.map((d, i) => ({ ...d, probability: probs[i] })).sort((a, b) => b.probability - a.probability)
}

const statistical = (input: string): Candidate[] => normalize(collectCandidates(input), calibrationWeight(input.trim()))

/** Stufe 1: Statistik */
export const statisticalStage: DetectStage = { name: 'statistics', run: statistical }

/** Erkennung mit allen Stufen; liefert die besten `limit` Kandidaten (Prozent bezogen auf alle). */
export async function detect(input: string, stages: DetectStage[] = [statisticalStage], limit = 8): Promise<DetectResult> {
  let candidates: Candidate[] = []
  const w = calibrationWeight(input.trim())
  for (const stage of stages) candidates = normalize(await stage.run(input, candidates), w)
  return { input, candidates: candidates.slice(0, limit) }
}

/** Synchrone Variante nur mit Statistik (für den Worker und Tests) */
export function detectSync(input: string, limit = 8): DetectResult {
  return { input, candidates: statistical(input).slice(0, limit) }
}
