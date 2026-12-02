// A1Z26: Buchstaben als Zahlen. Varianten: A=1 (Standard), A=0, rückwärts (A=26).
import { transliterate, type UmlautMode } from './alphabet'

export type A1Z26Variant = 'a1' | 'a0' | 'reverse'

const toNum = (i: number, v: A1Z26Variant) => (v === 'a0' ? i : v === 'reverse' ? 26 - i : i + 1)
const fromNum = (n: number, v: A1Z26Variant) => (v === 'a0' ? n : v === 'reverse' ? 26 - n : n - 1)

/** Text → Zahlen. Buchstaben eines Wortes mit «-», Wörter mit Leerzeichen; andere Zeichen bleiben stehen. */
export function a1z26Encode(text: string, v: A1Z26Variant = 'a1', umlaut: UmlautMode = 'without'): string {
  const t = umlaut === 'without' ? transliterate(text.normalize('NFC')) : text.normalize('NFC')
  return t
    .split(/(\s+)/)
    .map((word) => {
      if (/^\s+$/.test(word)) return ' '
      const parts: string[] = []
      for (const ch of word) {
        const i = ch.toUpperCase().charCodeAt(0) - 65
        parts.push(ch.length === 1 && i >= 0 && i < 26 && /[a-z]/i.test(ch) ? String(toNum(i, v)) : ch)
      }
      return parts.join('-')
    })
    .join('')
    .replace(/ +/g, ' ')
    .trim()
}

/** Zahlen → Text. Trenner innerhalb eines Wortes: - , . ; Wörter: Leerzeichen oder «/» (ohne «-»: nur «/» trennt Wörter). */
export function a1z26Decode(input: string, v: A1Z26Variant = 'a1'): string {
  const s = input.trim()
  if (!s) return ''
  const hasDash = s.includes('-')
  const words = hasDash ? s.split(/\s*\/\s*|\s+/) : s.split(/\s*\/\s*/)
  return words
    .map((w) =>
      w
        .split(hasDash ? /[-,.;]+/ : /[\s,.;-]+/)
        .filter(Boolean)
        .map((tok) => {
          // Satzzeichen (z. B. «!» aus «Hi!») bleiben stehen
          if (/^[^\p{L}\p{N}]+$/u.test(tok)) return tok
          if (!/^\d{1,2}$/.test(tok)) throw new Error('invalid')
          const i = fromNum(Number(tok), v)
          if (i < 0 || i > 25) throw new Error('range')
          return String.fromCharCode(65 + i)
        })
        .join(''),
    )
    .join(' ')
}
