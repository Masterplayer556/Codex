// Erkennungs-Benchmark (take-my-usage I17): feste Klartexte × Verfahren, deterministisch erzeugt.
// Läuft in den Tests (und damit in der CI); die Trefferquote darf nicht unter die Schwelle fallen.
import { a1z26Encode } from '../ciphers/a1z26'
import { affineEncrypt } from '../ciphers/affine'
import { LATIN } from '../ciphers/alphabet'
import { atbash } from '../ciphers/atbash'
import { baconEncode } from '../ciphers/bacon'
import { caesarEncrypt } from '../ciphers/caesar'
import { polybiusEncode } from '../ciphers/polybius'
import { railFenceEncrypt } from '../ciphers/railfence'
import { rot } from '../ciphers/rot47'
import { vigenereEncrypt } from '../ciphers/vigenere'
import { base32Encode } from '../converters/base32'
import { base64Encode } from '../converters/base64'
import { textToCodes } from '../converters/charcodes'
import { textToMorse } from '../converters/morse'
import { spell } from '../converters/nato'
import { urlEncode } from '../converters/url'
import type { Candidate } from './detect'

export interface BenchCase {
  id: string
  input: string
  plain: string
  /** Erwartetes Verfahren; bei Ketten z. B. 'chain:base64>caesar' */
  expect: string
}

/** Klartexte (nicht aus den Trainings- oder Testdaten), kurz bis lang, Deutsch und Englisch */
export const BENCH_TEXTS: string[] = [
  'Der Schatz liegt unter der alten Eiche am Waldrand',
  'Bitte ruf mich morgen nach der Arbeit an',
  'Die Koordinaten stehen auf der Rueckseite der Karte',
  'Wir sehen uns am Samstag beim Konzert in der Stadt',
  'Das Passwort fuer den Tresor ist die Hausnummer meiner Grossmutter',
  'Meet me at the north gate after sunset',
  'The final stage is hidden behind the waterfall',
  'Remember to bring a flashlight and some spare batteries',
  'Our train leaves at seven so please do not be late',
  'The answer to the riddle is written on the bridge',
]

const L = { umlaut: 'with' as const, alphabet: LATIN }
const rev = (s: string) => [...s].reverse().join('')

const ENCODERS: { expect: string; enc: (p: string, i: number) => string; minLen?: number }[] = [
  { expect: 'plain', enc: (p) => p },
  { expect: 'caesar', enc: (p, i) => caesarEncrypt(p, { ...L, shift: [3, 7, 13, 19, 23][i % 5] }) },
  { expect: 'vigenere', enc: (p, i) => vigenereEncrypt(p, { ...L, umlaut: 'without', key: ['WALD', 'NORD', 'KARTE', 'SONNE', 'BRUECKE'][i % 5] }), minLen: 45 },
  { expect: 'base64', enc: (p) => base64Encode(p) },
  { expect: 'base32', enc: (p) => base32Encode(p) },
  { expect: 'hex', enc: (p) => textToCodes(p, 'hex', 'utf8') },
  { expect: 'binary', enc: (p) => textToCodes(p, 'bin', 'utf8') },
  { expect: 'decimal', enc: (p) => textToCodes(p, 'dec') },
  { expect: 'a1z26', enc: (p) => a1z26Encode(p) },
  { expect: 'morse', enc: (p) => textToMorse(p).code },
  { expect: 'atbash', enc: (p) => atbash(p, L) },
  { expect: 'railfence', enc: (p, i) => railFenceEncrypt(p, { rails: 2 + (i % 3) }) },
  { expect: 'affine', enc: (p, i) => affineEncrypt(p, { ...L, a: [5, 7, 11][i % 3], b: [8, 3, 17][i % 3] }) },
  { expect: 'rot47', enc: (p) => rot(p, 'rot47') },
  { expect: 'bacon', enc: (p) => baconEncode(p) },
  { expect: 'polybius', enc: (p) => polybiusEncode(p) },
  { expect: 'nato', enc: (p) => spell(p) },
  { expect: 'url', enc: (p) => urlEncode(p) },
  { expect: 'reverse', enc: (p) => rev(p) },
  { expect: 'chain:base64>caesar', enc: (p, i) => base64Encode(caesarEncrypt(p, { ...L, shift: [5, 11, 13][i % 3] })) },
  { expect: 'chain:reverse>caesar', enc: (p) => rev(caesarEncrypt(p, { ...L, shift: 13 })) },
  { expect: 'chain:hex>atbash', enc: (p) => textToCodes(atbash(p, L), 'hex', 'utf8') },
]

export function benchCases(): BenchCase[] {
  const out: BenchCase[] = []
  for (const e of ENCODERS)
    BENCH_TEXTS.forEach((p, i) => {
      if (e.minLen && p.length < e.minLen) return
      out.push({ id: `${e.expect}#${i}`, input: e.enc(p, i), plain: p, expect: e.expect })
    })
  return out
}

const letters = (s: string) => s.toUpperCase().replace(/[^A-Z]/g, '')

export const methodOf = (c: Candidate): string => (c.layers ? `chain:${c.layers.map((l) => l.method).join('>')}` : c.method)

/** Richtig, wenn Verfahren und Klartext (nur Buchstaben) stimmen */
export function isHit(c: Candidate | undefined, bc: BenchCase): boolean {
  if (!c || methodOf(c) !== bc.expect) return false
  return letters(c.output) === letters(bc.plain)
}

export interface BenchReport {
  total: number
  hits: number
  byMethod: Record<string, { total: number; hits: number }>
  misses: { id: string; got: string }[]
}

export function report(results: { bc: BenchCase; top: Candidate | undefined }[]): BenchReport {
  const r: BenchReport = { total: 0, hits: 0, byMethod: {}, misses: [] }
  for (const { bc, top } of results) {
    const m = (r.byMethod[bc.expect] ??= { total: 0, hits: 0 })
    r.total++
    m.total++
    if (isHit(top, bc)) {
      r.hits++
      m.hits++
    } else r.misses.push({ id: bc.id, got: top ? methodOf(top) : '–' })
  }
  return r
}

