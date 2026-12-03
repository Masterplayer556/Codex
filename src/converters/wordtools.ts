// Wortmuster, Anagramme und Lücken-Suche über ein Wörterbuch (z. B. für Substitution und Rätsel).
import { transliterate } from '../ciphers/alphabet'

/** Grossbuchstaben A–Z, Umlaute ausgeschrieben */
export const norm = (w: string) => transliterate(w).toUpperCase().replace(/[^A-Z]/g, '')

/** «HALLO» → «ABCCD»: gleiche Buchstaben = gleicher Platzhalter */
export function letterPattern(word: string): string {
  const map = new Map<string, string>()
  let out = ''
  for (const ch of norm(word)) {
    if (!map.has(ch)) map.set(ch, String.fromCharCode(65 + map.size))
    out += map.get(ch)
  }
  return out
}

export interface WordIndex {
  words: string[]
  byPattern: Map<string, string[]>
  bySorted: Map<string, string[]>
}

export function buildIndex(list: string): WordIndex {
  const words = [...new Set(list.split(/\s+/).map(norm).filter((w) => w.length >= 2))]
  const byPattern = new Map<string, string[]>()
  const bySorted = new Map<string, string[]>()
  for (const w of words) {
    // push statt Kopie: grosse Gruppen (z. B. lauter verschiedene Buchstaben) würden sonst quadratisch teuer
    const p = letterPattern(w)
    const a = byPattern.get(p)
    if (a) a.push(w)
    else byPattern.set(p, [w])
    const s = [...w].sort().join('')
    const b = bySorted.get(s)
    if (b) b.push(w)
    else bySorted.set(s, [w])
  }
  return { words, byPattern, bySorted }
}

/** Wörter mit demselben Buchstabenmuster wie das Geheimwort */
export function patternMatches(cipherWord: string, idx: WordIndex, limit = 40): string[] {
  return (idx.byPattern.get(letterPattern(cipherWord)) ?? []).slice(0, limit)
}

const counts = (w: string) => {
  const c = new Array(26).fill(0)
  for (const ch of w) c[ch.charCodeAt(0) - 65]++
  return c
}

/** Genaue Anagramme und Wörter, die sich aus einem Teil der Buchstaben bilden lassen (ab 3 Buchstaben) */
export function anagrams(letters: string, idx: WordIndex, limit = 60): { exact: string[]; partial: string[] } {
  const n = norm(letters)
  if (!n) return { exact: [], partial: [] }
  const exact = (idx.bySorted.get([...n].sort().join('')) ?? []).filter((w) => w !== n)
  const have = counts(n)
  const partial = idx.words
    .filter((w) => w.length >= 3 && w.length < n.length && counts(w).every((x, i) => x <= have[i]))
    .sort((a, b) => b.length - a.length || a.localeCompare(b))
    .slice(0, limit)
  return { exact, partial }
}

/** Lücken-Suche: «?» = ein Buchstabe, «*» = beliebig viele */
export function wildcard(pattern: string, idx: WordIndex, limit = 60): string[] {
  const p = transliterate(pattern).toUpperCase().replace(/[^A-Z?*]/g, '')
  if (!p || !/[A-Z?]/.test(p)) return []
  const re = new RegExp(`^${p.replace(/\?/g, '[A-Z]').replace(/\*/g, '[A-Z]*')}$`)
  return idx.words.filter((w) => re.test(w)).slice(0, limit)
}
