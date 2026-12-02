// Buchstabiertafeln: international (NATO/ICAO) und deutsch (DIN 5009:2022, Städtenamen).
import { transliterate } from '../ciphers/alphabet'

export type SpellingVariant = 'nato' | 'din'

const NATO = ['Alfa', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Juliett', 'Kilo', 'Lima', 'Mike', 'November', 'Oscar', 'Papa', 'Quebec', 'Romeo', 'Sierra', 'Tango', 'Uniform', 'Victor', 'Whiskey', 'X-ray', 'Yankee', 'Zulu']
const NATO_DIGITS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
const DIN = ['Aachen', 'Berlin', 'Chemnitz', 'Düsseldorf', 'Essen', 'Frankfurt', 'Goslar', 'Hamburg', 'Ingelheim', 'Jena', 'Köln', 'Leipzig', 'München', 'Nürnberg', 'Offenbach', 'Potsdam', 'Quickborn', 'Rostock', 'Salzwedel', 'Tübingen', 'Unna', 'Völklingen', 'Wuppertal', 'Xanten', 'Ypsilon', 'Zwickau']
const DIN_DIGITS = ['Null', 'Eins', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun']
const DIN_EXTRA: Record<string, string> = { Ä: 'Umlaut-Aachen', Ö: 'Umlaut-Offenbach', Ü: 'Umlaut-Unna', ẞ: 'Eszett' }

export function spell(text: string, v: SpellingVariant = 'nato'): string {
  const t = v === 'nato' ? transliterate(text.normalize('NFC')) : text.normalize('NFC').replace(/ß/g, 'ẞ')
  return t
    .toUpperCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) =>
      [...w]
        .map((c) => {
          const i = c.charCodeAt(0) - 65
          if (c.length === 1 && i >= 0 && i < 26) return (v === 'nato' ? NATO : DIN)[i]
          if (/[0-9]/.test(c)) return (v === 'nato' ? NATO_DIGITS : DIN_DIGITS)[Number(c)]
          if (v === 'din' && DIN_EXTRA[c]) return DIN_EXTRA[c]
          return null
        })
        .filter(Boolean)
        .join(' '),
    )
    .filter(Boolean)
    .join(' / ')
}

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '')
const LOOKUP = new Map<string, string>()
NATO.forEach((w, i) => LOOKUP.set(fold(w), String.fromCharCode(65 + i)))
DIN.forEach((w, i) => LOOKUP.set(fold(w), String.fromCharCode(65 + i)))
NATO_DIGITS.forEach((w, i) => LOOKUP.set(fold(w), String(i)))
DIN_DIGITS.forEach((w, i) => LOOKUP.set(fold(w), String(i)))
for (const [k, v] of [['alpha', 'A'], ['juliet', 'J'], ['xray', 'X'], ['whisky', 'W'], ['niner', '9'], ['umlautaachen', 'Ä'], ['umlautoffenbach', 'Ö'], ['umlautunna', 'Ü'], ['eszett', 'ß']])
  LOOKUP.set(k, v)

/** Wörter → Buchstaben; «/» trennt Wörter. Unbekannte Wörter → null (ungültig) */
export function unspell(input: string): string | null {
  const s = input.trim()
  if (!s) return ''
  const words: string[] = []
  for (const w of s.split(/\s*\/\s*/)) {
    let out = ''
    for (const token of w.split(/[\s,]+/).filter(Boolean)) {
      const c = LOOKUP.get(fold(token))
      if (!c) return null
      out += c
    }
    words.push(out)
  }
  return words.join(' ')
}
