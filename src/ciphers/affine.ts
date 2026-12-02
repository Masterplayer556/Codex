// Affine Chiffre: Geheim = a · Klar + b (mod Alphabetgrösse). a muss teilerfremd zur Alphabetgrösse sein.
import { charAt, mod, prepareText, resolveAlphabet, type LetterOptions } from './alphabet'
import { scoreLanguages, softmax, type LangId } from '../lang/model'

export interface AffineOptions extends LetterOptions {
  a: number
  b: number
}

const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : Math.abs(x))

/** Gültige Werte für a (teilerfremd zu n) */
export function validA(n: number): number[] {
  return Array.from({ length: n - 1 }, (_, i) => i + 1).filter((a) => gcd(a, n) === 1)
}

export function modInverse(a: number, n: number): number | null {
  for (let x = 1; x < n; x++) if ((a * x) % n === 1) return x
  return null
}

function apply(text: string, o: LetterOptions, f: (i: number, n: number) => number): string {
  const al = resolveAlphabet(o)
  let out = ''
  for (const ch of prepareText(text, o)) {
    const e = al.lookup.get(ch)
    out += e ? charAt(al, mod(f(e.i, al.size), al.size), e.swapped) : ch
  }
  return out
}

/** Wirft, wenn a nicht teilerfremd zur Alphabetgrösse ist */
export function affineEncrypt(text: string, o: AffineOptions): string {
  const n = resolveAlphabet(o).size
  if (modInverse(mod(o.a, n), n) === null) throw new Error('a')
  return apply(text, o, (i) => o.a * i + o.b)
}

export function affineDecrypt(text: string, o: AffineOptions): string {
  const n = resolveAlphabet(o).size
  const inv = modInverse(mod(o.a, n), n)
  if (inv === null) throw new Error('a')
  return apply(text, o, (i) => inv * (i - o.b))
}

export interface AffineCandidate {
  a: number
  b: number
  text: string
  lang: LangId
  probability: number
}

/** Alle gültigen Schlüssel ausprobieren (bei 26 Buchstaben 12 · 26 = 312) und nach Sprachmodell bewerten */
export function affineCrack(text: string, o: LetterOptions): AffineCandidate[] {
  const n = resolveAlphabet(o).size
  const list: { a: number; b: number; text: string; lang: LangId; logP: number }[] = []
  for (const a of validA(n))
    for (let b = 0; b < n; b++) {
      if (a === 1 && b === 0) continue
      const t = affineDecrypt(text, { ...o, a, b })
      const s = scoreLanguages(t)
      list.push({ a, b, text: t, lang: s.lang, logP: s.logP })
    }
  const p = softmax(list.map((c) => c.logP))
  return list.map((c, i) => ({ a: c.a, b: c.b, text: c.text, lang: c.lang, probability: p[i] })).sort((x, y) => y.probability - x.probability)
}
