// Vigenère-Autokey knacken: Je Schlüssellänge L bestimmt jeder Schlüsselbuchstabe eine ganze «Kette» von Klartext-Stellen
// (p_j = c_j − k, p_{j+L} = c_{j+L} − p_j …). Hill Climbing über die L Buchstaben mit Trigramm-Bewertung.
import { softmax } from '../../lang/model'
import { toLetters, trigramScore } from '../../lang/trigrams'
import { vigenereDecrypt } from '../vigenere'

export interface AutokeyCandidate {
  key: string
  text: string
  probability: number
  score: number
}

const mod26 = (n: number) => ((n % 26) + 26) % 26

function decryptLetters(c: Uint8Array, key: number[], out: Uint8Array) {
  const L = key.length
  for (let i = 0; i < c.length; i++) out[i] = mod26(c[i] - (i < L ? key[i] : out[i - L]))
}

export const AUTOKEY_MIN = 40

export function autokeyCrack(text: string, maxLen = 12, max = 5): AutokeyCandidate[] | null {
  const c = toLetters(text)
  if (c.length < AUTOKEY_MIN) return null
  const out = new Uint8Array(c.length)
  const results: { key: number[]; score: number }[] = []
  for (let L = 1; L <= Math.min(maxLen, Math.floor(c.length / 4)); L++) {
    let best: { key: number[]; score: number } | null = null
    for (let restart = 0; restart < 3; restart++) {
      const key = Array.from({ length: L }, (_, i) => (restart === 0 ? 4 : (i * 7 + restart * 11) % 26))
      decryptLetters(c, key, out)
      let score = trigramScore(out)
      for (let pass = 0; pass < 6; pass++) {
        let improved = false
        for (let j = 0; j < L; j++) {
          let bestV = key[j]
          let bestS = score
          for (let v = 0; v < 26; v++) {
            if (v === bestV) continue
            key[j] = v
            decryptLetters(c, key, out)
            const s = trigramScore(out)
            if (s > bestS + 1e-9) {
              bestS = s
              bestV = v
            }
          }
          if (bestS > score + 1e-9) improved = true
          key[j] = bestV
          score = bestS
        }
        if (!improved) break
      }
      if (!best || score > best.score) best = { key: [...key], score }
    }
    // Jeder Schlüsselbuchstabe kostet ln 26 (längere Schlüssel sollen nicht automatisch gewinnen)
    if (best) results.push({ key: best.key, score: best.score - L * Math.log(26) })
  }
  const probs = softmax(results.map((r) => r.score))
  return results
    .map((r, i) => {
      const key = r.key.map((k) => String.fromCharCode(65 + k)).join('')
      return { key, text: vigenereDecrypt(text, { key, umlaut: 'without', variant: 'autokey' }), probability: probs[i], score: r.score }
    })
    .sort((a, b) => b.probability - a.probability)
    .slice(0, max)
}
