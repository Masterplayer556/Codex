// Alle Verfahren, die in der Werkbank als Schritt verwendet werden können.
// Einstellungen sind Strings (passen in URL, Verlauf und Rezepte).
import { caesarDecrypt, caesarEncrypt } from '../ciphers/caesar'
import type { UmlautMode } from '../ciphers/alphabet'
import { pigpenDecode, pigpenEncode, tokensFromString, tokensToString, type PigpenVariant } from '../ciphers/pigpen'
import { vigenereDecrypt, vigenereEncrypt, type VigenereVariant } from '../ciphers/vigenere'
import { atbash } from '../ciphers/atbash'
import { railFenceDecrypt, railFenceEncrypt } from '../ciphers/railfence'
import { playfairDecrypt, playfairEncrypt, type PlayfairMerge } from '../ciphers/playfair'
import { affineDecrypt, affineEncrypt } from '../ciphers/affine'
import { baconDecode, baconEncode, type BaconVariant } from '../ciphers/bacon'
import { columnarDecrypt, columnarEncrypt } from '../ciphers/columnar'
import { enigma, ROTOR_NAMES, type RotorName } from '../ciphers/enigma'
import { polybiusDecode, polybiusEncode, type PolybiusVariant } from '../ciphers/polybius'
import { base32Decode, base32Encode } from '../converters/base32'
import { brailleToText, textToBraille } from '../converters/braille'
import { HASHES, type HashAlgo } from '../converters/hash'
import { spell, unspell, type SpellingVariant } from '../converters/nato'
import { base64Decode, base64Encode, type Base64Variant } from '../converters/base64'
import { codesToText, textToCodes, type CodeFormat, type CodeUnit } from '../converters/charcodes'
import { morseToText, textToMorse } from '../converters/morse'
import { formatInBase, parseInBase, type Base } from '../converters/numbers'
import { fromRoman, toRoman } from '../converters/roman'
import { CATEGORIES, UNITS, convertUnit } from '../converters/units'
import { urlDecode, urlEncode, type UrlVariant } from '../converters/url'
import { a1z26Decode, a1z26Encode, digitalRoot, digitSum, wordValues, type A1Z26Variant } from '../ciphers/a1z26'
import type { MessageKey } from '../i18n/de'
import { rot, type RotVariant } from '../ciphers/rot47'
import { substitutionDecrypt, substitutionEncrypt } from '../ciphers/substitution'
import { convertCoords, COORD_FORMATS, type CoordFormat } from '../converters/coords'
import { bifidDecrypt, bifidEncrypt } from '../ciphers/bifid'
import { trifidDecrypt, trifidEncrypt } from '../ciphers/trifid'
import { adfgvxDecrypt, adfgvxEncrypt, type AdfgvxVariant } from '../ciphers/adfgvx'
import { foursquareDecrypt, foursquareEncrypt } from '../ciphers/foursquare'
import { nihilistDecrypt, nihilistEncrypt } from '../ciphers/nihilist'
import { digitsToWords, wordsToDigits, type NumLang } from '../converters/numberwords'
import { convertColors, type ColorFormat } from '../converters/colors'
import { multitapDecode, multitapEncode, t9Encode } from '../converters/t9'
import { textStats } from '../converters/textstats'
import { DEFAULT_SYMBOLS, fromSymbols, withSymbols, type MorseSymbols } from '../converters/morse'

export type Params = Record<string, string>

export type FieldDef =
  | { key: string; type: 'select'; label: MessageKey; options: { value: string; label: MessageKey | string }[] }
  | { key: string; type: 'number'; label: MessageKey; min: number; max: number }
  | { key: string; type: 'text'; label: MessageKey; placeholder?: string; example?: string }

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
  { key: 'offset', type: 'number', label: 'opt.offset', min: 0, max: 21 },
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
const rf = (p: Params) => {
  const rails = Math.min(12, Math.max(2, Number(p.rails) || 3))
  return { rails, removeSpaces: p.spaces === 'remove', offset: Math.min(2 * (rails - 1) - 1, Math.max(0, Number(p.offset) || 0)) }
}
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

const nonNull = (v: string | null, err: string) => {
  if (v === null) throw new Error(err)
  return v
}
/** «I II III» → Walzen; «AAA» → Zahlen 0–25 */
const rotorsOf = (s: string | undefined): [RotorName, RotorName, RotorName] => {
  const r = (s ?? 'I II III').toUpperCase().split(/[\s,-]+/).filter((x): x is RotorName => (ROTOR_NAMES as string[]).includes(x))
  return r.length === 3 ? (r as [RotorName, RotorName, RotorName]) : ['I', 'II', 'III']
}
const lettersOf = (s: string | undefined): [number, number, number] => {
  const l = [...(s ?? 'AAA').toUpperCase().replace(/[^A-Z]/g, '')].map((c) => c.charCodeAt(0) - 65)
  return l.length === 3 ? (l as [number, number, number]) : [0, 0, 0]
}
const affineFields: FieldDef[] = [
  {
    key: 'a',
    type: 'select',
    label: 'opt.a',
    options: [1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25].map((a) => ({ value: String(a), label: String(a) })),
  },
  { key: 'b', type: 'number', label: 'opt.b', min: 0, max: 25 },
  umlautField,
]
const baconField: FieldDef = { key: 'variant', type: 'select', label: 'opt.variant', options: [{ value: '26', label: 'bacon.26' }, { value: '24', label: 'bacon.24' }] }
const polyFields: FieldDef[] = [
  { key: 'variant', type: 'select', label: 'opt.variant', options: [{ value: 'numbers', label: 'poly.numbers' }, { value: 'tap', label: 'poly.tap' }] },
  { key: 'key', type: 'text', label: 'opt.square' },
]
const natoField: FieldDef = { key: 'variant', type: 'select', label: 'opt.variant', options: [{ value: 'nato', label: 'nato.nato' }, { value: 'din', label: 'nato.din' }] }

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

const morseSymbolFields: FieldDef[] = [
  { key: 'dot', type: 'text', label: 'morse.sym.dot', placeholder: '.' },
  { key: 'dash', type: 'text', label: 'morse.sym.dash', placeholder: '-' },
  { key: 'letter', type: 'text', label: 'morse.sym.letter', placeholder: '␣' },
  { key: 'word', type: 'text', label: 'morse.sym.word', placeholder: ' / ' },
]
const morseSymbolDefaults: Params = { dot: '.', dash: '-', letter: ' ', word: ' / ' }
const sym = (p: Params): MorseSymbols => ({
  dot: p.dot || DEFAULT_SYMBOLS.dot,
  dash: p.dash || DEFAULT_SYMBOLS.dash,
  letter: p.letter || DEFAULT_SYMBOLS.letter,
  word: p.word || DEFAULT_SYMBOLS.word,
})
const periodField: FieldDef = { key: 'period', type: 'number', label: 'opt.period', min: 0, max: 30 }
const keyField: FieldDef = { key: 'key', type: 'text', label: 'opt.key' }
const squareKeyField: FieldDef = { key: 'squareKey', type: 'text', label: 'opt.squareKey' }
const adfgvxField: FieldDef = { key: 'variant', type: 'select', label: 'opt.variant', options: [{ value: 'adfgvx', label: 'ADFGVX' }, { value: 'adfgx', label: 'ADFGX' }] }
const fsFields: FieldDef[] = [
  { key: 'key1', type: 'text', label: 'opt.key1' },
  { key: 'key2', type: 'text', label: 'opt.key2' },
  { key: 'merge', type: 'select', label: 'pf.merge', options: [{ value: 'ij', label: 'pf.ij' }, { value: 'q', label: 'pf.q' }] },
]
const langField: FieldDef = { key: 'lang', type: 'select', label: 'opt.language', options: [{ value: 'de', label: 'crack.lang.de' }, { value: 'en', label: 'crack.lang.en' }] }
const colorField: FieldDef = {
  key: 'format',
  type: 'select',
  label: 'color.format',
  options: (['hex', 'rgb', 'hsl', 'hsv', 'cmyk', 'name'] as const).map((f) => ({ value: f, label: f === 'name' ? 'color.name' : f.toUpperCase() })),
}
const adf = (p: Params) => ({ variant: (p.variant === 'adfgx' ? 'adfgx' : 'adfgvx') as AdfgvxVariant, squareKey: p.squareKey ?? '', key: p.key ?? '' })
const period = (p: Params, d: number) => Math.max(0, Math.min(30, p.period === undefined || p.period === '' ? d : Number(p.period) || 0))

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
    fields: [{ key: 'key', type: 'text', label: 'opt.key', example: 'GEHEIM' }, vigVariantField, umlautField],
    defaults: { key: '', variant: 'classic', umlaut: 'without' },
    run: (s, p) => vigenereEncrypt(s, { key: p.key ?? '', umlaut: um(p), alphabet: p.alphabet, variant: vv(p) }),
  },
  {
    id: 'vigenere-decrypt',
    name: 'op.vigenere-decrypt',
    group: 'decoder',
    fields: [{ key: 'key', type: 'text', label: 'opt.key', example: 'GEHEIM' }, vigVariantField, umlautField],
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
    defaults: { rails: '3', offset: '0', spaces: 'keep' },
    run: (s, p) => railFenceEncrypt(s, rf(p)),
  },
  {
    id: 'railfence-decrypt',
    name: 'op.railfence-decrypt',
    group: 'decoder',
    fields: railFields,
    defaults: { rails: '3', offset: '0', spaces: 'keep' },
    run: (s, p) => railFenceDecrypt(s, rf(p)),
  },
  {
    id: 'playfair-encrypt',
    name: 'op.playfair-encrypt',
    group: 'decoder',
    fields: [{ key: 'key', type: 'text', label: 'opt.key', example: 'GEHEIM' }, pfMergeField],
    defaults: { key: '', merge: 'ij' },
    run: (s, p) => playfairEncrypt(s, { key: p.key ?? '', merge: pm(p) }),
  },
  {
    id: 'playfair-decrypt',
    name: 'op.playfair-decrypt',
    group: 'decoder',
    fields: [
      { key: 'key', type: 'text', label: 'opt.key', example: 'GEHEIM' },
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
    id: 'enigma',
    name: 'op.enigma',
    group: 'decoder',
    fields: [
      { key: 'rotors', type: 'text', label: 'opt.rotors', example: 'I II III' },
      { key: 'reflector', type: 'select', label: 'opt.reflector', options: [{ value: 'B', label: 'B' }, { value: 'C', label: 'C' }] },
      { key: 'rings', type: 'text', label: 'opt.rings', example: 'AAA' },
      { key: 'positions', type: 'text', label: 'opt.positions', example: 'AAA' },
      { key: 'plugboard', type: 'text', label: 'opt.plugboard', example: 'AB CD' },
    ],
    defaults: { rotors: 'I II III', reflector: 'B', rings: 'AAA', positions: 'AAA', plugboard: '' },
    run: (s, p) =>
      enigma(s, {
        rotors: rotorsOf(p.rotors),
        reflector: p.reflector === 'C' ? 'C' : 'B',
        rings: lettersOf(p.rings),
        positions: lettersOf(p.positions),
        plugboard: p.plugboard ?? '',
      }).output,
  },
  {
    id: 'affine-encrypt',
    name: 'op.affine-encrypt',
    group: 'decoder',
    fields: affineFields,
    defaults: { a: '5', b: '8', umlaut: 'without' },
    run: (s, p) => affineEncrypt(s, { a: Number(p.a) || 1, b: Number(p.b) || 0, umlaut: um(p), alphabet: p.alphabet }),
  },
  {
    id: 'affine-decrypt',
    name: 'op.affine-decrypt',
    group: 'decoder',
    fields: affineFields,
    defaults: { a: '5', b: '8', umlaut: 'without' },
    run: (s, p) => affineDecrypt(s, { a: Number(p.a) || 1, b: Number(p.b) || 0, umlaut: um(p), alphabet: p.alphabet }),
  },
  { id: 'bacon-encode', name: 'op.bacon-encode', group: 'decoder', fields: [baconField], defaults: { variant: '26' }, run: (s, p) => baconEncode(s, p.variant as BaconVariant) },
  {
    id: 'bacon-decode',
    name: 'op.bacon-decode',
    group: 'decoder',
    fields: [baconField],
    defaults: { variant: '26' },
    run: (s, p) => nonNull(baconDecode(s, p.variant as BaconVariant), 'bacon'),
  },
  {
    id: 'polybius-encode',
    name: 'op.polybius-encode',
    group: 'decoder',
    fields: polyFields,
    defaults: { variant: 'numbers', key: '' },
    run: (s, p) => polybiusEncode(s, p.variant as PolybiusVariant, p.key ?? ''),
  },
  {
    id: 'polybius-decode',
    name: 'op.polybius-decode',
    group: 'decoder',
    fields: polyFields,
    defaults: { variant: 'numbers', key: '' },
    run: (s, p) => nonNull(polybiusDecode(s, p.variant as PolybiusVariant, p.key ?? ''), 'polybius'),
  },
  {
    id: 'columnar-encrypt',
    name: 'op.columnar-encrypt',
    group: 'decoder',
    fields: [{ key: 'key', type: 'text', label: 'opt.key', example: 'GEHEIM' }, railFields[2]],
    defaults: { key: '', spaces: 'keep' },
    run: (s, p) => columnarEncrypt(s, p.key ?? '', p.spaces === 'remove'),
  },
  {
    id: 'columnar-decrypt',
    name: 'op.columnar-decrypt',
    group: 'decoder',
    fields: [{ key: 'key', type: 'text', label: 'opt.key', example: 'GEHEIM' }, railFields[2]],
    defaults: { key: '', spaces: 'keep' },
    run: (s, p) => columnarDecrypt(s, p.key ?? '', p.spaces === 'remove'),
  },
  { id: 'braille-encode', name: 'op.braille-encode', group: 'convert', fields: [], defaults: {}, run: (s) => textToBraille(s) },
  { id: 'braille-decode', name: 'op.braille-decode', group: 'convert', fields: [], defaults: {}, run: (s) => brailleToText(s) },
  { id: 'nato-encode', name: 'op.nato-encode', group: 'convert', fields: [natoField], defaults: { variant: 'nato' }, run: (s, p) => spell(s, p.variant as SpellingVariant) },
  { id: 'nato-decode', name: 'op.nato-decode', group: 'convert', fields: [], defaults: {}, run: (s) => nonNull(unspell(s), 'nato') },
  {
    id: 'hash',
    name: 'op.hash',
    group: 'convert',
    fields: [
      {
        key: 'algo',
        type: 'select',
        label: 'opt.algo',
        options: [
          { value: 'sha256', label: 'SHA-256' },
          { value: 'sha1', label: 'SHA-1' },
          { value: 'md5', label: 'MD5' },
          { value: 'crc32', label: 'CRC32' },
        ],
      },
    ],
    defaults: { algo: 'sha256' },
    run: (s, p) => (HASHES[p.algo as HashAlgo] ?? HASHES.sha256)(s),
  },
  { id: 'base32-encode', name: 'op.base32-encode', group: 'convert', fields: [], defaults: {}, run: (s) => base32Encode(s) },
  { id: 'base32-decode', name: 'op.base32-decode', group: 'convert', fields: [], defaults: {}, run: (s) => base32Decode(s) },
  {
    id: 'morse-encode',
    name: 'op.morse-encode',
    group: 'convert',
    fields: [umlautField, ...morseSymbolFields],
    defaults: { umlaut: 'with', ...morseSymbolDefaults },
    run: (s, p) => withSymbols(textToMorse(s, um(p)).code, sym(p)),
  },
  {
    id: 'morse-decode',
    name: 'op.morse-decode',
    group: 'convert',
    fields: morseSymbolFields,
    defaults: morseSymbolDefaults,
    run: (s, p) => morseToText(fromSymbols(s, sym(p))),
  },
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
    // maschinenlesbar (kein «× 10¹⁵», 12 Stellen), damit der nächste Schritt weiterrechnen kann
    run: (s, p) => String(Number(convertUnit(parseDecimal(s), p.from, p.to).toPrecision(12))),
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
    id: 'a1z26-sum',
    name: 'op.a1z26-sum',
    group: 'decoder',
    fields: [
      {
        key: 'what',
        type: 'select',
        label: 'opt.result',
        options: [
          { value: 'sum', label: 'a1z26.sum' },
          { value: 'words', label: 'a1z26.perWord' },
          { value: 'digitsum', label: 'a1z26.digitSum' },
          { value: 'root', label: 'a1z26.digitalRoot' },
        ],
      },
      { key: 'variant', type: 'select', label: 'opt.variant', options: [{ value: 'a1', label: 'a1z26.a1' }, { value: 'a0', label: 'a1z26.a0' }, { value: 'reverse', label: 'a1z26.reverse' }] },
    ],
    defaults: { what: 'sum', variant: 'a1' },
    run: (s, p) => {
      const r = wordValues(s, p.variant as A1Z26Variant)
      if (p.what === 'words') return r.words.map((w) => w.value).join(' ')
      if (p.what === 'digitsum') return String(digitSum(r.total))
      if (p.what === 'root') return String(digitalRoot(r.total))
      return String(r.total)
    },
  },
  {
    id: 'calc-eval',
    name: 'op.calc-eval',
    group: 'calc',
    fields: [
      { key: 'expr', type: 'text', label: 'op.expr', example: 'x*2' },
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
  {
    id: 'rot47',
    name: 'op.rot47',
    group: 'decoder',
    fields: [{ key: 'variant', type: 'select', label: 'opt.variant', options: [{ value: 'rot47', label: 'ROT47' }, { value: 'rot18', label: 'ROT18' }, { value: 'rot5', label: 'ROT5' }] }],
    defaults: { variant: 'rot47' },
    run: (s, p) => rot(s, p.variant as RotVariant),
  },
  { id: 'substitution-encrypt', name: 'op.substitution-encrypt', group: 'decoder', fields: [keyField], defaults: { key: '' }, run: (s, p) => substitutionEncrypt(s, p.key ?? '') },
  { id: 'substitution-decrypt', name: 'op.substitution-decrypt', group: 'decoder', fields: [keyField], defaults: { key: '' }, run: (s, p) => substitutionDecrypt(s, p.key ?? '') },
  {
    id: 'coords-convert',
    name: 'op.coords-convert',
    group: 'convert',
    fields: [{ key: 'format', type: 'select', label: 'coord.format', options: COORD_FORMATS.map((f) => ({ value: f, label: `coord.${f}.short` as MessageKey })) }],
    defaults: { format: 'dmm' },
    run: (s, p) => convertCoords(s, (COORD_FORMATS as string[]).includes(p.format) ? (p.format as CoordFormat) : 'dmm'),
  },
  { id: 'bifid-encrypt', name: 'op.bifid-encrypt', group: 'decoder', fields: [keyField, periodField], defaults: { key: '', period: '0' }, run: (s, p) => bifidEncrypt(s, { key: p.key ?? '', period: period(p, 0) }) },
  { id: 'bifid-decrypt', name: 'op.bifid-decrypt', group: 'decoder', fields: [keyField, periodField], defaults: { key: '', period: '0' }, run: (s, p) => bifidDecrypt(s, { key: p.key ?? '', period: period(p, 0) }) },
  { id: 'trifid-encrypt', name: 'op.trifid-encrypt', group: 'decoder', fields: [keyField, periodField], defaults: { key: '', period: '5' }, run: (s, p) => trifidEncrypt(s, { key: p.key ?? '', period: period(p, 5) }) },
  { id: 'trifid-decrypt', name: 'op.trifid-decrypt', group: 'decoder', fields: [keyField, periodField], defaults: { key: '', period: '5' }, run: (s, p) => trifidDecrypt(s, { key: p.key ?? '', period: period(p, 5) }) },
  { id: 'adfgvx-encrypt', name: 'op.adfgvx-encrypt', group: 'decoder', fields: [adfgvxField, squareKeyField, keyField], defaults: { variant: 'adfgvx', squareKey: '', key: '' }, run: (s, p) => adfgvxEncrypt(s, adf(p)) },
  { id: 'adfgvx-decrypt', name: 'op.adfgvx-decrypt', group: 'decoder', fields: [adfgvxField, squareKeyField, keyField], defaults: { variant: 'adfgvx', squareKey: '', key: '' }, run: (s, p) => nonNull(adfgvxDecrypt(s, adf(p)), 'adfgvx') },
  { id: 'foursquare-encrypt', name: 'op.foursquare-encrypt', group: 'decoder', fields: fsFields, defaults: { key1: '', key2: '', merge: 'ij' }, run: (s, p) => foursquareEncrypt(s, { key1: p.key1 ?? '', key2: p.key2 ?? '', merge: p.merge === 'q' ? 'q' : 'ij' }) },
  { id: 'foursquare-decrypt', name: 'op.foursquare-decrypt', group: 'decoder', fields: fsFields, defaults: { key1: '', key2: '', merge: 'ij' }, run: (s, p) => foursquareDecrypt(s, { key1: p.key1 ?? '', key2: p.key2 ?? '', merge: p.merge === 'q' ? 'q' : 'ij' }) },
  { id: 'nihilist-encrypt', name: 'op.nihilist-encrypt', group: 'decoder', fields: [squareKeyField, keyField], defaults: { squareKey: '', key: '' }, run: (s, p) => nihilistEncrypt(s, { squareKey: p.squareKey ?? '', key: p.key ?? '' }) },
  { id: 'nihilist-decrypt', name: 'op.nihilist-decrypt', group: 'decoder', fields: [squareKeyField, keyField], defaults: { squareKey: '', key: '' }, run: (s, p) => nonNull(nihilistDecrypt(s, { squareKey: p.squareKey ?? '', key: p.key ?? '' }), 'nihilist') },
  { id: 'numberwords-encode', name: 'op.numberwords-encode', group: 'convert', fields: [langField], defaults: { lang: 'de' }, run: (s, p) => digitsToWords(s, p.lang as NumLang) },
  { id: 'numberwords-decode', name: 'op.numberwords-decode', group: 'convert', fields: [langField], defaults: { lang: 'de' }, run: (s, p) => wordsToDigits(s, p.lang as NumLang) },
  { id: 'color-convert', name: 'op.color-convert', group: 'convert', fields: [colorField], defaults: { format: 'hex' }, run: (s, p) => convertColors(s, p.format as ColorFormat) },
  { id: 't9-encode', name: 'op.t9-encode', group: 'convert', fields: [], defaults: {}, run: (s) => t9Encode(s) },
  { id: 'multitap-encode', name: 'op.multitap-encode', group: 'convert', fields: [], defaults: {}, run: (s) => multitapEncode(s) },
  { id: 'multitap-decode', name: 'op.multitap-decode', group: 'convert', fields: [], defaults: {}, run: (s) => nonNull(multitapDecode(s), 't9') },
  {
    id: 'text-stats',
    name: 'op.text-stats',
    group: 'text',
    fields: [],
    defaults: {},
    run: (s) => {
      const st = textStats(s)
      return [
        `chars ${st.chars}`,
        `letters ${st.letters}`,
        `words ${st.words}`,
        `sentences ${st.sentences}`,
        `ioc ${st.ioc}`,
        `entropy ${st.entropy}`,
        `top ${st.topChars.map((c) => `${c.char}:${c.count}`).join(' ')}`,
      ].join('\n')
    },
  },
  {
    id: 'text-reverse',
    name: 'op.text-reverse',
    group: 'text',
    fields: [],
    defaults: {},
    // nach Graphemen umdrehen: Flaggen 🇨🇭 und Emoji mit Hautfarbe bleiben ganz
    run: (s) => [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map((x) => x.segment).reverse().join(''),
  },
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
