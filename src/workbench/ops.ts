// Alle Verfahren, die in der Werkbank als Schritt verwendet werden können.
// Einstellungen sind Strings (passen in URL, Verlauf und Rezepte).
import { caesarDecrypt, caesarEncrypt } from '../ciphers/caesar'
import type { UmlautMode } from '../ciphers/alphabet'
import { pigpenDecode, pigpenEncode, tokensFromString, tokensToString, type PigpenVariant } from '../ciphers/pigpen'
import { vigenereDecrypt, vigenereEncrypt, type VigenereVariant } from '../ciphers/vigenere'
import { atbash } from '../ciphers/atbash'
import { railFenceDecrypt, railFenceEncrypt } from '../ciphers/railfence'
import { playfairDecrypt, playfairEncrypt, type PlayfairMerge } from '../ciphers/playfair'
import { base64Decode, base64Encode, type Base64Variant } from '../converters/base64'
import { codesToText, textToCodes, type CodeFormat, type CodeUnit } from '../converters/charcodes'
import { morseToText, textToMorse } from '../converters/morse'
import { formatInBase, parseInBase, type Base } from '../converters/numbers'
import { fromRoman, toRoman } from '../converters/roman'
import { CATEGORIES, UNITS, convertUnit } from '../converters/units'
import { urlDecode, urlEncode, type UrlVariant } from '../converters/url'
import { formatNumber } from '../calc/format'
import { a1z26Decode, a1z26Encode, type A1Z26Variant } from '../ciphers/a1z26'
import type { MessageKey } from '../i18n/de'

export type Params = Record<string, string>

export type FieldDef =
  | { key: string; type: 'select'; label: MessageKey; options: { value: string; label: MessageKey | string }[] }
  | { key: string; type: 'number'; label: MessageKey; min: number; max: number }
  | { key: string; type: 'text'; label: MessageKey; placeholder?: string }

export type OpGroup = 'decoder' | 'convert' | 'calc' | 'text'

export interface OpDef {
  id: string
  name: MessageKey
  group: OpGroup
  fields: FieldDef[]
  defaults: Params
  run: (input: string, p: Params) => string
}

const umlautField: FieldDef = {
  key: 'umlaut',
  type: 'select',
  label: 'opt.umlaut',
  options: [
    { value: 'without', label: 'opt.umlaut.without' },
    { value: 'with', label: 'opt.umlaut.with' },
  ],
}
const um = (p: Params) => (p.umlaut === 'with' ? 'with' : 'without') as UmlautMode

const vigVariantField: FieldDef = {
  key: 'variant',
  type: 'select',
  label: 'opt.variant',
  options: [
    { value: 'classic', label: 'vig.classic' },
    { value: 'autokey', label: 'vig.autokey' },
    { value: 'beaufort', label: 'vig.beaufort' },
  ],
}
const vv = (p: Params) => (p.variant === 'autokey' || p.variant === 'beaufort' ? p.variant : 'classic') as VigenereVariant
const railFields: FieldDef[] = [
  { key: 'rails', type: 'number', label: 'opt.rails', min: 2, max: 12 },
  {
    key: 'spaces',
    type: 'select',
    label: 'opt.spaces',
    options: [
      { value: 'keep', label: 'opt.spaces.keep' },
      { value: 'remove', label: 'opt.spaces.remove' },
    ],
  },
]
const rf = (p: Params) => ({ rails: Math.min(12, Math.max(2, Number(p.rails) || 3)), removeSpaces: p.spaces === 'remove' })
const pfMergeField: FieldDef = {
  key: 'merge',
  type: 'select',
  label: 'pf.merge',
  options: [
    { value: 'ij', label: 'pf.ij' },
    { value: 'q', label: 'pf.q' },
  ],
}
const pm = (p: Params) => (p.merge === 'q' ? 'q' : 'ij') as PlayfairMerge

const baseOptions = [
  { value: '10', label: 'numbers.dec' as MessageKey },
  { value: '16', label: 'numbers.hex' as MessageKey },
  { value: '2', label: 'numbers.bin' as MessageKey },
  { value: '8', label: 'numbers.oct' as MessageKey },
]
const unitOptions = CATEGORIES.flatMap((c) => UNITS[c].map((u) => ({ value: u.id, label: u.id })))

// math.js ist gross: erst laden, wenn ein Rechnen-Schritt gebraucht wird
let calcEngine: typeof import('../calc/engine') | null = null
let calcLoading: Promise<void> | null = null
export const CALC_LOADING = 'loading'
export function ensureCalc(): Promise<void> {
  calcLoading ??= import('../calc/engine').then((m) => {
    calcEngine = m
  })
  return calcLoading
}
export const needsCalc = (steps: { op: string }[]) => steps.some((s) => s.op === 'calc-eval')

/** Zahl lesen: Dezimalpunkt oder -komma, Tausendertrennung mit ' erlaubt */
export function parseDecimal(s: string): number {
  const t = s.trim().replace(/['’\s]/g, '').replace(',', '.')
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) throw new Error('number')
  return Number(t)
}

export const OPS: OpDef[] = [
  {
    id: 'caesar-encrypt',
    name: 'op.caesar-encrypt',
    group: 'decoder',
    fields: [{ key: 'shift', type: 'number', label: 'opt.shift', min: 1, max: 29 }, umlautField],
    defaults: { shift: '3', umlaut: 'without' },
    run: (s, p) => caesarEncrypt(s, { shift: Number(p.shift) || 0, umlaut: um(p), alphabet: p.alphabet }),
  },
  {
    id: 'caesar-decrypt',
    name: 'op.caesar-decrypt',
    group: 'decoder',
    fields: [{ key: 'shift', type: 'number', label: 'opt.shift', min: 1, max: 29 }, umlautField],
    defaults: { shift: '3', umlaut: 'without' },
    run: (s, p) => caesarDecrypt(s, { shift: Number(p.shift) || 0, umlaut: um(p), alphabet: p.alphabet }),
  },
  {
    id: 'vigenere-encrypt',
    name: 'op.vigenere-encrypt',
    group: 'decoder',
    fields: [{ key: 'key', type: 'text', label: 'opt.key', placeholder: 'GEHEIM' }, vigVariantField, umlautField],
    defaults: { key: '', variant: 'classic', umlaut: 'without' },
    run: (s, p) => vigenereEncrypt(s, { key: p.key ?? '', umlaut: um(p), alphabet: p.alphabet, variant: vv(p) }),
  },
  {
    id: 'vigenere-decrypt',
    name: 'op.vigenere-decrypt',
    group: 'decoder',
    fields: [{ key: 'key', type: 'text', label: 'opt.key', placeholder: 'GEHEIM' }, vigVariantField, umlautField],
    defaults: { key: '', variant: 'classic', umlaut: 'without' },
    run: (s, p) => vigenereDecrypt(s, { key: p.key ?? '', umlaut: um(p), alphabet: p.alphabet, variant: vv(p) }),
  },
  {
    id: 'pigpen-encode',
    name: 'op.pigpen-encode',
    group: 'decoder',
    fields: [
      { key: 'variant', type: 'select', label: 'opt.variant', options: [{ value: 'classic', label: 'pigpen.classic' }, { value: 'alternate', label: 'pigpen.alternate' }] },
      umlautField,
    ],
    defaults: { variant: 'classic', umlaut: 'without' },
    run: (s, p) => tokensToString(pigpenEncode(s, p.variant as PigpenVariant, um(p))),
  },
  {
    id: 'pigpen-decode',
    name: 'op.pigpen-decode',
    group: 'decoder',
    fields: [
      { key: 'variant', type: 'select', label: 'opt.variant', options: [{ value: 'classic', label: 'pigpen.classic' }, { value: 'alternate', label: 'pigpen.alternate' }] },
    ],
    defaults: { variant: 'classic' },
    run: (s, p) => pigpenDecode(tokensFromString(s), p.variant as PigpenVariant),
  },
  { id: 'atbash', name: 'op.atbash', group: 'decoder', fields: [umlautField], defaults: { umlaut: 'without' }, run: (s, p) => atbash(s, { umlaut: um(p), alphabet: p.alphabet }) },
  {
    id: 'railfence-encrypt',
    name: 'op.railfence-encrypt',
    group: 'decoder',
    fields: railFields,
    defaults: { rails: '3', spaces: 'keep' },
    run: (s, p) => railFenceEncrypt(s, rf(p)),
  },
  {
    id: 'railfence-decrypt',
    name: 'op.railfence-decrypt',
    group: 'decoder',
    fields: railFields,
    defaults: { rails: '3', spaces: 'keep' },
    run: (s, p) => railFenceDecrypt(s, rf(p)),
  },
  {
    id: 'playfair-encrypt',
    name: 'op.playfair-encrypt',
    group: 'decoder',
    fields: [{ key: 'key', type: 'text', label: 'opt.key', placeholder: 'GEHEIM' }, pfMergeField],
    defaults: { key: '', merge: 'ij' },
    run: (s, p) => playfairEncrypt(s, { key: p.key ?? '', merge: pm(p) }),
  },
  {
    id: 'playfair-decrypt',
    name: 'op.playfair-decrypt',
    group: 'decoder',
    fields: [
      { key: 'key', type: 'text', label: 'opt.key', placeholder: 'GEHEIM' },
      pfMergeField,
      {
        key: 'fillers',
        type: 'select',
        label: 'pf.fillers',
        options: [
          { value: 'remove', label: 'pf.fillers.remove' },
          { value: 'keep', label: 'pf.fillers.keep' },
        ],
      },
    ],
    defaults: { key: '', merge: 'ij', fillers: 'remove' },
    run: (s, p) => playfairDecrypt(s, { key: p.key ?? '', merge: pm(p), removeFillers: p.fillers !== 'keep' }),
  },
  {
    id: 'morse-encode',
    name: 'op.morse-encode',
    group: 'convert',
    fields: [umlautField],
    defaults: { umlaut: 'with' },
    run: (s, p) => textToMorse(s, um(p)).code,
  },
  { id: 'morse-decode', name: 'op.morse-decode', group: 'convert', fields: [], defaults: {}, run: (s) => morseToText(s) },
  {
    id: 'base64-encode',
    name: 'op.base64-encode',
    group: 'convert',
    fields: [{ key: 'variant', type: 'select', label: 'opt.variant', options: [{ value: 'standard', label: 'base64.standard' }, { value: 'url', label: 'base64.url' }] }],
    defaults: { variant: 'standard' },
    run: (s, p) => base64Encode(s, p.variant as Base64Variant),
  },
  { id: 'base64-decode', name: 'op.base64-decode', group: 'convert', fields: [], defaults: {}, run: (s) => base64Decode(s) },
  {
    id: 'url-encode',
    name: 'op.url-encode',
    group: 'convert',
    fields: [{ key: 'variant', type: 'select', label: 'opt.variant', options: [{ value: 'component', label: 'url.component' }, { value: 'full', label: 'url.full' }] }],
    defaults: { variant: 'component' },
    run: (s, p) => urlEncode(s, p.variant as UrlVariant),
  },
  { id: 'url-decode', name: 'op.url-decode', group: 'convert', fields: [], defaults: {}, run: (s) => urlDecode(s) },
  {
    id: 'codes-encode',
    name: 'op.codes-encode',
    group: 'convert',
    fields: [
      { key: 'format', type: 'select', label: 'codes.format', options: [{ value: 'dec', label: 'codes.dec' }, { value: 'hex', label: 'codes.hex' }, { value: 'bin', label: 'codes.bin' }] },
      { key: 'unit', type: 'select', label: 'codes.unit', options: [{ value: 'codepoint', label: 'codes.codepoint' }, { value: 'utf8', label: 'codes.utf8' }] },
    ],
    defaults: { format: 'dec', unit: 'codepoint' },
    run: (s, p) => textToCodes(s, p.format as CodeFormat, p.unit as CodeUnit),
  },
  {
    id: 'codes-decode',
    name: 'op.codes-decode',
    group: 'convert',
    fields: [
      { key: 'format', type: 'select', label: 'codes.format', options: [{ value: 'dec', label: 'codes.dec' }, { value: 'hex', label: 'codes.hex' }, { value: 'bin', label: 'codes.bin' }] },
      { key: 'unit', type: 'select', label: 'codes.unit', options: [{ value: 'codepoint', label: 'codes.codepoint' }, { value: 'utf8', label: 'codes.utf8' }] },
    ],
    defaults: { format: 'dec', unit: 'codepoint' },
    run: (s, p) => codesToText(s, p.format as CodeFormat, p.unit as CodeUnit),
  },
  {
    id: 'roman-encode',
    name: 'op.roman-encode',
    group: 'convert',
    fields: [],
    defaults: {},
    run: (s) => {
      const n = parseDecimal(s)
      return toRoman(n)
    },
  },
  { id: 'roman-decode', name: 'op.roman-decode', group: 'convert', fields: [], defaults: {}, run: (s) => String(fromRoman(s)) },
  {
    id: 'numbers-convert',
    name: 'op.numbers-convert',
    group: 'convert',
    fields: [
      { key: 'from', type: 'select', label: 'op.from', options: baseOptions },
      { key: 'to', type: 'select', label: 'op.to', options: baseOptions },
    ],
    defaults: { from: '10', to: '16' },
    run: (s, p) => {
      const v = parseInBase(s, Number(p.from) as Base)
      if (v === null) throw new Error('number')
      return formatInBase(v, Number(p.to) as Base)
    },
  },
  {
    id: 'units-convert',
    name: 'op.units-convert',
    group: 'convert',
    fields: [
      { key: 'from', type: 'select', label: 'op.from', options: unitOptions },
      { key: 'to', type: 'select', label: 'op.to', options: unitOptions },
    ],
    defaults: { from: 'km', to: 'mi' },
    run: (s, p) => formatNumber(convertUnit(parseDecimal(s), p.from, p.to)).replace(/'/g, '').replace('−', '-'),
  },
  {
    id: 'a1z26-encode',
    name: 'op.a1z26-encode',
    group: 'decoder',
    fields: [
      { key: 'variant', type: 'select', label: 'opt.variant', options: [{ value: 'a1', label: 'a1z26.a1' }, { value: 'a0', label: 'a1z26.a0' }, { value: 'reverse', label: 'a1z26.reverse' }] },
      umlautField,
    ],
    defaults: { variant: 'a1', umlaut: 'without' },
    run: (s, p) => a1z26Encode(s, p.variant as A1Z26Variant, um(p)),
  },
  {
    id: 'a1z26-decode',
    name: 'op.a1z26-decode',
    group: 'decoder',
    fields: [{ key: 'variant', type: 'select', label: 'opt.variant', options: [{ value: 'a1', label: 'a1z26.a1' }, { value: 'a0', label: 'a1z26.a0' }, { value: 'reverse', label: 'a1z26.reverse' }] }],
    defaults: { variant: 'a1' },
    run: (s, p) => a1z26Decode(s, p.variant as A1Z26Variant),
  },
  {
    id: 'calc-eval',
    name: 'op.calc-eval',
    group: 'calc',
    fields: [
      { key: 'expr', type: 'text', label: 'op.expr', placeholder: 'x*2' },
      { key: 'angle', type: 'select', label: 'op.angle', options: [{ value: 'deg', label: 'calc.deg' }, { value: 'rad', label: 'calc.rad' }] },
    ],
    defaults: { expr: '', angle: 'deg' },
    run: (s, p) => {
      // Ohne Ausdruck wird die Eingabe selbst berechnet, sonst der Ausdruck mit x = Eingabe
      if (!calcEngine) {
        void ensureCalc()
        throw new Error(CALC_LOADING)
      }
      const { calculate } = calcEngine
      const expr = p.expr?.trim()
      const r = expr
        ? calculate(expr, { angle: p.angle === 'rad' ? 'rad' : 'deg', scope: { x: parseDecimal(s) } })
        : calculate(s, { angle: p.angle === 'rad' ? 'rad' : 'deg' })
      if (!r.ok) throw new Error(r.error)
      return r.numeric !== null ? String(Number(r.numeric.toPrecision(12))) : r.display
    },
  },
  { id: 'text-reverse', name: 'op.text-reverse', group: 'text', fields: [], defaults: {}, run: (s) => [...s].reverse().join('') },
  { id: 'text-upper', name: 'op.text-upper', group: 'text', fields: [], defaults: {}, run: (s) => s.toUpperCase() },
  { id: 'text-lower', name: 'op.text-lower', group: 'text', fields: [], defaults: {}, run: (s) => s.toLowerCase() },
]

export const findOp = (id: string) => OPS.find((o) => o.id === id)

export interface Step {
  op: string
  p: Params
}

export interface StepResult {
  output?: string
  error?: string
}

/** Führt die Kette aus. Nach einem Fehler laufen die folgenden Schritte nicht mehr. */
export function runChain(input: string, steps: Step[]): StepResult[] {
  const out: StepResult[] = []
  let cur = input
  let failed = false
  for (const s of steps) {
    if (failed) {
      out.push({})
      continue
    }
    const op = findOp(s.op)
    if (!op) {
      out.push({ error: 'unknown' })
      failed = true
      continue
    }
    try {
      cur = op.run(cur, { ...op.defaults, ...s.p })
      out.push({ output: cur })
    } catch (e) {
      out.push({ error: (e as Error).message || 'error' })
      failed = true
    }
  }
  return out
}

export function newStep(opId: string): Step {
  const op = findOp(opId)
  return { op: opId, p: { ...(op?.defaults ?? {}) } }
}

/** Steps aus URL/Verlauf lesen (robust gegen kaputte Daten) */
export function parseSteps(json: string | null): Step[] {
  if (!json) return []
  try {
    const raw = JSON.parse(json) as unknown
    if (!Array.isArray(raw)) return []
    return raw
      .filter((x): x is Step => !!x && typeof x === 'object' && typeof (x as Step).op === 'string' && !!findOp((x as Step).op))
      .map((x) => ({ op: x.op, p: Object.fromEntries(Object.entries(x.p ?? {}).map(([k, v]) => [k, String(v)])) }))
  } catch {
    return []
  }
}
