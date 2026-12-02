// Winkeralphabet (Semaphor): zwei Flaggen in je einer von 8 Richtungen.
// Richtungen aus Sicht des Betrachters: 0 = unten, 1 = unten links, 2 = links, 3 = oben links, 4 = oben,
// 5 = oben rechts, 6 = rechts, 7 = unten rechts.
import { transliterate } from '../ciphers/alphabet'

export type Arms = [number, number]

export const SEMAPHORE: Record<string, Arms> = {
  A: [0, 1], B: [0, 2], C: [0, 3], D: [0, 4], E: [0, 5], F: [0, 6], G: [0, 7],
  H: [1, 2], I: [1, 3], K: [1, 4], L: [1, 5], M: [1, 6], N: [1, 7],
  O: [2, 3], P: [2, 4], Q: [2, 5], R: [2, 6], S: [2, 7],
  T: [3, 4], U: [3, 5], Y: [3, 6],
  J: [4, 6], V: [4, 7],
  W: [5, 6], X: [5, 7],
  Z: [6, 7],
}
/** Zahlenzeichen (danach bedeuten A–I die Ziffern 1–9, K die 0), Buchstabenzeichen = J, Pause = beide Arme unten */
export const NUMERAL: Arms = [4, 5]
export const CANCEL: Arms = [3, 7]
export const REST: Arms = [0, 0]

const DIGIT_LETTER = 'KABCDEFGHI' // 0 → K, 1 → A …

export type SemaphoreSign = { kind: 'letter'; char: string; arms: Arms } | { kind: 'numeral'; arms: Arms } | { kind: 'space'; arms: Arms }

/** Text → Zeichenfolge. Ziffern bekommen das Zahlenzeichen davor, danach wieder J (Buchstaben). */
export function textToSemaphore(text: string): SemaphoreSign[] {
  const out: SemaphoreSign[] = []
  let numbers = false
  for (const ch of transliterate(text.normalize('NFC')).toUpperCase()) {
    if (/\s/.test(ch)) {
      if (out.length && out[out.length - 1].kind !== 'space') out.push({ kind: 'space', arms: REST })
      continue
    }
    if (/\d/.test(ch)) {
      if (!numbers) out.push({ kind: 'numeral', arms: NUMERAL })
      numbers = true
      out.push({ kind: 'letter', char: ch, arms: SEMAPHORE[DIGIT_LETTER[Number(ch)]] })
      continue
    }
    const arms = SEMAPHORE[ch]
    if (!arms) continue
    if (numbers) out.push({ kind: 'letter', char: 'J', arms: SEMAPHORE.J })
    numbers = false
    out.push({ kind: 'letter', char: ch, arms })
  }
  while (out.length && out[out.length - 1].kind === 'space') out.pop()
  return out
}

/** Armstellung → Buchstabe (Reihenfolge der Arme egal) */
export function armsToChar(a: number, b: number): string | null {
  const [x, y] = a < b ? [a, b] : [b, a]
  if (x === y) return x === 0 ? ' ' : null
  if (x === NUMERAL[0] && y === NUMERAL[1]) return '#'
  for (const [c, [p, q]] of Object.entries(SEMAPHORE)) if (p === x && q === y) return c
  return null
}

/** Endpunkt eines Arms (Länge 1) für die Zeichnung; y nach unten */
export function armVector(dir: number): [number, number] {
  const angle = (dir * Math.PI) / 4 // 0 = unten, im Uhrzeigersinn
  return [-Math.sin(angle), Math.cos(angle)]
}
