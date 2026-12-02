// Schlüsselwort per Wörterbuch raten: jedes Wort als Schlüssel probieren und den Klartext bewerten.
// Hilft vor allem bei kurzen Texten, bei denen die Statistik-Suche zu wenig Material hat.
import { softmax } from '../../lang/model'
import type { LetterScore } from '../../lang/quadgrams'
import { toLetters } from '../../lang/trigrams'
import { bifidDecrypt } from '../bifid'
import { columnarDecrypt } from '../columnar'
import { playfairDecrypt } from '../playfair'
import { vigenereDecrypt, type VigenereVariant } from '../vigenere'

export type KeywordCipher = 'vigenere' | 'playfair' | 'bifid' | 'columnar'

export interface KeywordParams {
  variant?: VigenereVariant
  period?: number
}

export interface KeywordCandidate {
  key: string
  text: string
  score: number
  probability: number
  lang?: string
}

export function decryptWith(cipher: KeywordCipher, text: string, key: string, p: KeywordParams = {}): string | null {
  try {
    switch (cipher) {
      case 'vigenere':
        return vigenereDecrypt(text, { key, umlaut: 'without', variant: p.variant ?? 'classic' })
      case 'playfair':
        return playfairDecrypt(text, { key, removeFillers: false })
      case 'bifid':
        return bifidDecrypt(text, { key, period: p.period ?? 0 })
      case 'columnar':
        return columnarDecrypt(text, key)
    }
  } catch {
    return null
  }
}

/** Wörter aus Listen (Leerzeichen-getrennt), A–Z, ab 3 Buchstaben, ohne Doppelte */
export function keywordList(...lists: string[]): string[] {
  const set = new Set<string>()
  for (const l of lists)
    for (const w of l.split(/\s+/)) {
      const k = w
        .toUpperCase()
        .replace(/Ä/g, 'AE')
        .replace(/Ö/g, 'OE')
        .replace(/Ü/g, 'UE')
        .replace(/ß/g, 'SS')
        .replace(/[^A-Z]/g, '')
      if (k.length >= 3) set.add(k)
    }
  return [...set]
}

export function keywordGuess(cipher: KeywordCipher, text: string, words: string[], scorers: Record<string, LetterScore>, p: KeywordParams = {}, top = 5): KeywordCandidate[] {
  const best: KeywordCandidate[] = []
  for (const key of words) {
    const plain = decryptWith(cipher, text, key, p)
    if (!plain) continue
    const letters = toLetters(plain)
    if (letters.length < 4) continue
    for (const [lang, score] of Object.entries(scorers)) {
      const s = score(letters) / letters.length
      if (best.length < top || s > best[best.length - 1].score) {
        best.push({ key, text: plain, score: s, probability: 0, lang })
        best.sort((a, b) => b.score - a.score)
        // dasselbe Wort bzw. derselbe Klartext nur einmal (z. B. FREUND = FREUNDE bei Playfair)
        const seen = new Set<string>()
        for (let i = 0; i < best.length; i++) {
          if (seen.has(best[i].key) || seen.has(best[i].text)) best.splice(i--, 1)
          else {
            seen.add(best[i].key)
            seen.add(best[i].text)
          }
        }
        if (best.length > top) best.length = top
      }
    }
  }
  const probs = softmax(best.map((b) => b.score * 8))
  return best.map((b, i) => ({ ...b, probability: probs[i] }))
}
