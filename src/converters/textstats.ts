// Text-Statistik: Zählungen, Häufigkeiten und Kennzahlen, die beim Knacken helfen (Koinzidenzindex, Entropie).
import { transliterate } from '../ciphers/alphabet'

export interface TextStats {
  chars: number
  charsNoSpaces: number
  letters: number
  digits: number
  words: number
  sentences: number
  lines: number
  avgWordLength: number
  /** Koinzidenzindex der Buchstaben A–Z (Deutsch ≈ 0.076, Englisch ≈ 0.066, Zufall ≈ 0.038) */
  ioc: number
  /** Shannon-Entropie in Bit pro Zeichen (über alle Zeichen) */
  entropy: number
  /** Häufigste Wörter (klein geschrieben) */
  topWords: { word: string; count: number }[]
  /** Häufigste Zeichen (ohne Leerzeichen) */
  topChars: { char: string; count: number }[]
  /** Lesezeit in Minuten (200 Wörter pro Minute) */
  readingMinutes: number
}

export function textStats(text: string): TextStats {
  const t = text.normalize('NFC')
  const chars = [...t]
  const words = t.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? []
  const letters = chars.filter((c) => /\p{L}/u.test(c)).length
  const digits = chars.filter((c) => /\p{N}/u.test(c)).length
  const sentences = t.trim() ? (t.match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g) ?? []).filter((s) => /[\p{L}\p{N}]/u.test(s)).length : 0
  const az = [...transliterate(t).toUpperCase()].filter((c) => c >= 'A' && c <= 'Z')
  const counts = new Map<string, number>()
  for (const c of az) counts.set(c, (counts.get(c) ?? 0) + 1)
  const n = az.length
  let ioc = 0
  if (n > 1) for (const v of counts.values()) ioc += (v * (v - 1)) / (n * (n - 1))
  const all = new Map<string, number>()
  for (const c of chars) all.set(c, (all.get(c) ?? 0) + 1)
  let entropy = 0
  for (const v of all.values()) {
    const p = v / chars.length
    entropy -= p * Math.log2(p)
  }
  const wc = new Map<string, number>()
  for (const w of words) wc.set(w.toLowerCase(), (wc.get(w.toLowerCase()) ?? 0) + 1)
  const top = <K>(m: Map<K, number>, k: number) => [...m].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))).slice(0, k)
  return {
    chars: chars.length,
    charsNoSpaces: chars.filter((c) => !/\s/.test(c)).length,
    letters,
    digits,
    words: words.length,
    sentences,
    lines: t ? t.split('\n').length : 0,
    avgWordLength: words.length ? Math.round((words.reduce((s, w) => s + [...w].length, 0) / words.length) * 10) / 10 : 0,
    ioc: Math.round(ioc * 10000) / 10000,
    entropy: Math.round(entropy * 100) / 100,
    topWords: top(wc, 10).map(([word, count]) => ({ word, count })),
    topChars: top(new Map([...all].filter(([c]) => !/\s/.test(c))), 10).map(([char, count]) => ({ char, count })),
    readingMinutes: Math.round((words.length / 200) * 10) / 10,
  }
}
