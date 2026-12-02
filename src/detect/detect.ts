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
import { rot } from '../ciphers/rot47'
import { caesarDecrypt } from '../ciphers/caesar'
import { railFenceDecrypt } from '../ciphers/railfence'
import { affineDecrypt, validA } from '../ciphers/affine'
import { baconDecode } from '../ciphers/bacon'
import { polybiusDecode } from '../ciphers/polybius'
import { base32Decode } from '../converters/base32'
import { brailleToText, isBraille } from '../converters/braille'
import { unspell } from '../converters/nato'
import { calibrationWeight } from './calibration'
import { urlDecode } from '../converters/url'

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

export type Method =
  | 'plain'
  | 'caesar'
  | 'vigenere'
  | 'base64'
  | 'hex'
  | 'binary'
  | 'decimal'
  | 'a1z26'
  | 'morse'
  | 'number'
  | 'atbash'
  | 'railfence'
  | 'bacon'
  | 'braille'
  | 'nato'
  | 'base32'
  | 'polybius'
  | 'affine'
  | 'rot47'
  | 'reverse'
  | 'url'
  | 'chain'

/** Ausgangschancen je Verfahren (Summe 1) */
export const PRIORS: Record<Method, number> = {
  plain: 0.11,
  caesar: 0.12,
  vigenere: 0.09,
  base64: 0.09,
  hex: 0.07,
  binary: 0.07,
  decimal: 0.05,
  a1z26: 0.05,
  morse: 0.09,
  number: 0.05,
  atbash: 0.02,
  railfence: 0.02,
  bacon: 0.02,
  braille: 0.02,
  nato: 0.02,
  base32: 0.02,
  polybius: 0.02,
  affine: 0.02,
  rot47: 0.01,
  reverse: 0.015,
  url: 0.01,
  chain: 0.015,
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
  /** Vom Mini-LLM neu bewertet */
  llm?: boolean
  /** Bei method 'chain': die Schichten in Entschlüsselungs-Reihenfolge */
  layers?: Layer[]
}

/** Eine Schicht einer Kette, z. B. { method: 'caesar', params: { shift: 3 } } */
export interface Layer {
  method: Method
  params: Record<string, string | number>
}

export interface DetectResult {
  input: string
  candidates: Candidate[]
  /** Namen der Stufen, die gelaufen sind (z. B. statistics, mini-llm) */
  stages?: string[]
}

/** Weitere Bewertungsstufe (z. B. Mini-LLM). Darf logP anpassen; Prozent werden danach neu berechnet. */
export interface DetectStage {
  name: string
  run: (input: string, candidates: Candidate[]) => Candidate[] | Promise<Candidate[]>
}

type Draft = Omit<Candidate, 'probability'>

/** Zeichen fremder Schriften (z. B. chinesisch aus «zufällig gültigem» Base64): Deutsch/Englisch erwartet sie praktisch nie */
const EXOTIC_PENALTY = 15
const exoticCount = (s: string) => [...s].filter((c) => /[^\p{Script=Latin}\p{N}\p{P}\p{S}\s]/u.test(c)).length

function textCandidate(method: Method, output: string | null, target?: Target): Draft | null {
  if (output === null || !output.trim()) return null
  const s = scoreLanguages(output)
  const logP = s.logP + Math.log(PRIORS[method]) - EXOTIC_PENALTY * exoticCount(output)
  return { id: method, method, params: {}, output, lang: s.lang, logP, target }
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

  // Weitere Kodierungen
  if (/^[ABab\s/|]+$/.test(input) && input.replace(/[^ABab]/g, '').length >= 5) {
    push(textCandidate('bacon', baconDecode(input, '26'), { path: '/decoder/bacon', params: { input, mode: 'decode', variant: '26' } }))
  }
  if (isBraille(input)) push(textCandidate('braille', brailleToText(input), { path: '/convert/braille', params: { input, mode: 'decode' } }))
  if (/^[\p{L}\s/,-]+$/u.test(input) && input.trim().split(/[\s/,]+/).length >= 2) {
    push(textCandidate('nato', unspell(input), { path: '/convert/nato', params: { input, mode: 'decode' } }))
  }
  const b32 = input.replace(/\s/g, '')
  if (/^[A-Z2-7]+=*$/.test(b32) && b32.length >= 8 && b32.length % 8 === 0) {
    let decoded: string | null = null
    try {
      decoded = base32Decode(b32)
    } catch {
      decoded = null
    }
    push(textCandidate('base32', decoded, { path: '/convert/base32', params: { input, mode: 'decode' } }))
  }
  if (/^[1-5\s/]+$/.test(input) && input.replace(/\D/g, '').length >= 4) {
    push(textCandidate('polybius', polybiusDecode(input, 'numbers'), { path: '/decoder/polybius', params: { input, mode: 'decode', variant: 'numbers' } }))
  }

  // Affin: alle Schlüssel ausser a = 1 (das ist Caesar)
  if (/[a-z]/i.test(input)) {
    const as = validA(26).filter((a) => a !== 1)
    for (const a of as)
      for (let b = 0; b < 26; b++) {
        const text = affineDecrypt(input, { a, b, umlaut: 'with', alphabet: LATIN })
        const s = scoreLanguages(text)
        out.push({
          id: `affine-${a}-${b}`,
          method: 'affine',
          params: { a, b },
          output: text,
          lang: s.lang,
          logP: s.logP + Math.log(PRIORS.affine / (as.length * 26)),
          target: { path: '/decoder/affine', params: { input, mode: 'decrypt', a: String(a), b: String(b) } },
        })
      }
  }

  // Atbash: gespiegeltes Alphabet
  if (/[a-z]/i.test(input)) {
    push(textCandidate('atbash', atbash(input, { umlaut: 'with', alphabet: LATIN }), { path: '/decoder/atbash', params: { input } }))
  }

  // ROT47: alle sichtbaren ASCII-Zeichen gedreht (typisch: viele Satzzeichen und Ziffern mitten im Wort)
  if (/[!-~]/.test(input) && /[!-/:-@[-`{-~]/.test(input)) {
    push(textCandidate('rot47', rot(input, 'rot47'), { path: '/decoder/rot47', params: { input } }))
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

  // Rückwärts geschrieben
  if (chars >= 4 && /\p{L}/u.test(input)) {
    const rev = reverseText(input)
    if (rev !== input) push(textCandidate('reverse', rev))
  }

  // URL-Kodierung (Prozent-Folgen)
  const url = decodeUrl(input)
  if (url !== null) push(textCandidate('url', url, { path: '/convert/url', params: { input, mode: 'decode' } }))

  // Ketten aus zwei Schichten (z. B. Base64 → Caesar)
  out.push(...chainCandidates(input))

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

const reverseText = (s: string) => [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map((x) => x.segment).reverse().join('')

function decodeUrl(input: string): string | null {
  if (!/%[0-9a-f]{2}/i.test(input)) return null
  try {
    const out = urlDecode(input)
    return out === input ? null : out
  } catch {
    return null
  }
}

function decodeBase32(input: string): string | null {
  const b32 = input.replace(/\s/g, '')
  if (!/^[A-Z2-7]+=*$/.test(b32) || b32.length < 8 || b32.length % 8 !== 0) return null
  try {
    return base32Decode(b32)
  } catch {
    return null
  }
}

/** Äussere Schicht: Kodierungen, die eindeutig zurückführen */
const OUTER: [Method, (s: string) => string | null][] = [
  ['base64', decodeBase64],
  ['hex', decodeHex],
  ['binary', decodeBinary],
  ['decimal', decodeDecimalCodes],
  ['base32', decodeBase32],
  ['url', decodeUrl],
  ['morse', decodeMorse],
  ['a1z26', decodeA1Z26],
  ['reverse', (s) => (/\p{L}/u.test(s) ? reverseText(s) : null)],
]

/** Innere Schicht: einfache Chiffren und Kodierungen; Varianten mit Schlüssel */
const INNER: [Method, (s: string) => { params: Record<string, string | number>; text: string | null }[]][] = [
  ['caesar', (s) => (/[a-z]/i.test(s) ? Array.from({ length: 25 }, (_, i) => ({ params: { shift: i + 1 }, text: caesarDecrypt(s, { shift: i + 1, umlaut: 'with', alphabet: LATIN }) })) : [])],
  ['atbash', (s) => (/[a-z]/i.test(s) ? [{ params: {}, text: atbash(s, { umlaut: 'with', alphabet: LATIN }) }] : [])],
  ['reverse', (s) => (/\p{L}/u.test(s) ? [{ params: {}, text: reverseText(s) }] : [])],
  ['base64', (s) => [{ params: {}, text: decodeBase64(s) }]],
  ['hex', (s) => [{ params: {}, text: decodeHex(s) }]],
]

/** Ketten erst ab dieser Länge der Zwischenstufe: bei kurzen Texten passt fast jede Kombination irgendwie */
const CHAIN_MIN_CHARS = 16

/** P(Kette) = PRIORS.chain · 1/äussere · 1/innere · 1/Schlüssel */
function chainCandidates(input: string): Draft[] {
  const out: Draft[] = []
  if ([...input].length < CHAIN_MIN_CHARS) return out
  for (const [m1, dec1] of OUTER) {
    const mid = dec1(input)
    if (mid === null || [...mid.trim()].length < CHAIN_MIN_CHARS || mid === input || exoticCount(mid) > 0) continue
    for (const [m2, dec2] of INNER) {
      if (m1 === m2) continue
      const variants = dec2(mid)
      for (const v of variants) {
        if (v.text === null || !v.text.trim() || v.text === mid) continue
        const s = scoreLanguages(v.text)
        const prior = PRIORS.chain / OUTER.length / INNER.length / variants.length
        const tail = Object.values(v.params).join('-')
        out.push({
          id: `chain-${m1}-${m2}${tail ? `-${tail}` : ''}`,
          method: 'chain',
          params: {},
          layers: [
            { method: m1, params: {} },
            { method: m2, params: v.params },
          ],
          output: v.text,
          lang: s.lang,
          logP: s.logP + Math.log(prior) - EXOTIC_PENALTY * exoticCount(v.text),
        })
      }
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
  // Die Kalibrierung gilt für die Statistik; spätere Stufen liefern bereits Wahrscheinlichkeiten (als Log)
  const w = calibrationWeight(input.trim())
  for (const [i, stage] of stages.entries()) candidates = normalize(await stage.run(input, candidates), i === 0 ? w : 1)
  return { input, candidates: candidates.slice(0, limit), stages: stages.map((s) => s.name) }
}

/** Synchrone Variante nur mit Statistik (für den Worker und Tests) */
export function detectSync(input: string, limit = 8): DetectResult {
  return { input, candidates: statistical(input).slice(0, limit), stages: ['statistics'] }
}
