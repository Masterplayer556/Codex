// Allgemeine (monoalphabetische) Substitution: jeder Buchstabe wird durch einen festen anderen ersetzt.
// Schlüssel: 26 Buchstaben (Geheimalphabet) oder ein Schlüsselwort (davor, Rest des Alphabets dahinter).
import { transliterate } from './alphabet'

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/** Geheimalphabet aus Schlüssel: 26 verschiedene Buchstaben gelten direkt, sonst Schlüsselwort + Rest */
export function substitutionAlphabet(key: string): string {
  const k = [...transliterate(key.normalize('NFC')).toUpperCase()].filter((c) => c >= 'A' && c <= 'Z')
  return [...new Set([...k, ...ABC])].join('')
}

function map(text: string, from: string, to: string): string {
  let out = ''
  for (const ch of transliterate(text.normalize('NFC'))) {
    const up = ch.toUpperCase()
    const i = from.indexOf(up)
    out += i < 0 || up < 'A' || up > 'Z' ? ch : ch === up ? to[i] : to[i].toLowerCase()
  }
  return out
}

export const substitutionEncrypt = (text: string, key: string) => map(text, ABC, substitutionAlphabet(key))
export const substitutionDecrypt = (text: string, key: string) => map(text, substitutionAlphabet(key), ABC)

export type LetterScore = (letters: ArrayLike<number>) => number

export interface SubstCandidate {
  /** Geheimalphabet (Klar A–Z → Geheim) */
  key: string
  text: string
  score: number
  lang: string
}

export const SUBST_MIN = 50

/** Häufigkeitsreihenfolge als Startschlüssel */
const FREQ: Record<string, string> = { de: 'ENISRATDHULCGMOBWFKZPVJYXQ', en: 'ETAOINSHRDLCUMWFGYPBVKJXQZ' }

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

/**
 * Knacken mit «Schrotflinten-Hill-Climbing»: Start nach Buchstabenhäufigkeit, dann jeden Tausch zweier Zuordnungen
 * probieren und Verbesserungen behalten; danach mehrfach neu starten mit leicht gestörtem Bestwert.
 * Bewertung mit Buchstaben-Vierergruppen der jeweiligen Sprache.
 */
export function substitutionCrack(text: string, scorers: Record<string, LetterScore>, o: { budgetMs?: number; seed?: number } = {}): SubstCandidate[] | null {
  const cipher: number[] = []
  for (const ch of transliterate(text.normalize('NFC')).toUpperCase()) if (ch >= 'A' && ch <= 'Z') cipher.push(ch.charCodeAt(0) - 65)
  if (cipher.length < SUBST_MIN) return null
  const c = Int8Array.from(cipher)
  const out = new Uint8Array(c.length)
  const rand = rng(o.seed ?? 4242)
  const t0 = performance.now()
  const budget = o.budgetMs ?? 4000
  const counts = new Array<number>(26).fill(0)
  for (const x of cipher) counts[x]++
  const byFreq = [...Array(26).keys()].sort((a, b) => counts[b] - counts[a])
  const results: SubstCandidate[] = []
  const langs = Object.keys(scorers)

  for (const lang of langs) {
    const fitness = scorers[lang]
    // dec[geheim] = klar
    const dec = new Int8Array(26)
    const order = FREQ[lang] ?? FREQ.en
    byFreq.forEach((cl, i) => (dec[cl] = order.charCodeAt(i) - 65))
    const evalKey = (k: Int8Array) => {
      for (let i = 0; i < c.length; i++) out[i] = k[c[i]]
      return fitness(out)
    }
    let best = { key: dec.slice(), score: evalKey(dec) }
    let cur = dec.slice()
    let stale = 0
    // jede Sprache bekommt die Hälfte der Zeit
    const until = t0 + (budget * (langs.indexOf(lang) + 1)) / langs.length
    while (performance.now() < until && stale < 30) {
      let score = evalKey(cur)
      let improved = true
      while (improved) {
        improved = false
        for (let a = 0; a < 26; a++)
          for (let b = a + 1; b < 26; b++) {
            ;[cur[a], cur[b]] = [cur[b], cur[a]]
            const s = evalKey(cur)
            if (s > score + 1e-9) {
              score = s
              improved = true
            } else [cur[a], cur[b]] = [cur[b], cur[a]]
          }
      }
      if (score > best.score + 1e-9) {
        best = { key: cur.slice(), score }
        stale = 0
      } else stale++
      // Neustart: Bestwert mit einigen zufälligen Tauschs stören
      cur = best.key.slice()
      const n = 2 + Math.floor(rand() * 6)
      for (let k = 0; k < n; k++) {
        const a = Math.floor(rand() * 26)
        const b = Math.floor(rand() * 26)
        ;[cur[a], cur[b]] = [cur[b], cur[a]]
      }
    }
    // Geheimalphabet: Klarbuchstabe p wird zu dem Geheimbuchstaben g mit dec[g] = p
    const enc = new Array<string>(26)
    best.key.forEach((p, g) => (enc[p] = String.fromCharCode(65 + g)))
    const key = enc.join('')
    results.push({ key, text: substitutionDecrypt(text, key), score: best.score / c.length, lang })
  }
  return results.sort((a, b) => b.score - a.score)
}
