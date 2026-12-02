// Bacon-Chiffre: jeder Buchstabe wird eine Folge aus fünf A/B (wie 5 Bit).
// Variante 24: I/J und U/V teilen sich einen Code (Original von Francis Bacon); Variante 26: jeder Buchstabe eigen.
import { transliterate } from './alphabet'

export type BaconVariant = '24' | '26'

const LETTERS24 = 'ABCDEFGHIKLMNOPQRSTUWXYZ' // ohne J und V
const toCode = (i: number) =>
  i
    .toString(2)
    .padStart(5, '0')
    .replace(/0/g, 'A')
    .replace(/1/g, 'B')

export function baconEncode(text: string, v: BaconVariant = '26'): string {
  const words = transliterate(text.normalize('NFC')).toUpperCase().split(/\s+/).filter(Boolean)
  return words
    .map((w) =>
      [...w]
        .map((ch) => {
          if (!/[A-Z]/.test(ch)) return null
          if (v === '26') return toCode(ch.charCodeAt(0) - 65)
          const c = ch === 'J' ? 'I' : ch === 'V' ? 'U' : ch
          return toCode(LETTERS24.indexOf(c))
        })
        .filter(Boolean)
        .join(' '),
    )
    .filter(Boolean)
    .join(' / ')
}

/** A/B (auch a/b oder 0/1) in Fünfergruppen; «/» trennt Wörter. Ungültig → null */
export function baconDecode(input: string, v: BaconVariant = '26'): string | null {
  const s = input.trim()
  if (!s) return ''
  if (/[^ABab01\s/|]/.test(s)) return null
  const words = s.split(/\s*[/|]\s*/)
  const out: string[] = []
  for (const w of words) {
    const bits = w.replace(/\s/g, '').replace(/[Aa0]/g, '0').replace(/[Bb1]/g, '1')
    if (bits.length % 5) return null
    let word = ''
    for (let i = 0; i < bits.length; i += 5) {
      const n = parseInt(bits.slice(i, i + 5), 2)
      if (v === '26') {
        if (n > 25) return null
        word += String.fromCharCode(65 + n)
      } else {
        if (n > 23) return null
        word += LETTERS24[n]
      }
    }
    out.push(word)
  }
  return out.join(' ')
}
