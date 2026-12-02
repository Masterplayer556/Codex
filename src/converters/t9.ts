// Handy-Tastatur: Multi-Tap (44 2 555 555 666 = HALLO) und T9 (42556 = hallo, mit Wörterbuch).
import { transliterate } from '../ciphers/alphabet'
import { trigramScore } from '../lang/trigrams'

export const KEYS: Record<string, string> = { '2': 'abc', '3': 'def', '4': 'ghi', '5': 'jkl', '6': 'mno', '7': 'pqrs', '8': 'tuv', '9': 'wxyz' }
const KEY_OF: Record<string, string> = {}
for (const [k, ls] of Object.entries(KEYS)) for (const l of ls) KEY_OF[l] = k
// Umlaute liegen auf der Taste ihres Grundbuchstabens
Object.assign(KEY_OF, { ä: '2', ö: '6', ü: '8', ß: '7' })

const words = (text: string) => transliterate(text.normalize('NFC')).toLowerCase().split(/\s+/).filter(Boolean)

/** Text → Multi-Tap: Buchstaben durch Leerzeichen, Wörter durch « 0 » getrennt. Ziffern: Taste so oft wie Buchstaben + 1. */
export function multitapEncode(text: string): string {
  return words(text)
    .map((w) =>
      [...w]
        .map((c) => {
          const k = KEY_OF[c]
          if (k) return k.repeat(KEYS[k].indexOf(c) + 1)
          if (/[2-9]/.test(c)) return c.repeat(KEYS[c].length + 1)
          if (c === '1') return '1'
          return ''
        })
        .filter(Boolean)
        .join(' '),
    )
    .filter(Boolean)
    .join(' 0 ')
}

/** Multi-Tap → Text. Gruppen gleicher Ziffern, Pausen als Leerzeichen; 0 = Leerzeichen. Ungültige Zeichen → null */
export function multitapDecode(input: string): string | null {
  const s = input.trim()
  if (!s) return ''
  if (/[^0-9\s,/|-]/.test(s)) return null
  let out = ''
  for (const group of s.split(/[\s,/|-]+/).filter(Boolean)) {
    // Ohne Pausen: Läufe gleicher Ziffern trennen (4433555 → 44 33 555)
    for (const run of group.match(/(\d)\1*/g) ?? []) {
      const k = run[0]
      if (k === '0') out += ' '.repeat(run.length)
      else if (k === '1') out += '1'
      else {
        const ls = KEYS[k]
        out += ls[(run.length - 1) % (ls.length + 1)] ?? k
      }
    }
  }
  return out.replace(/\s+/g, ' ').trim()
}

/** Text → T9-Ziffern, Wörter durch Leerzeichen getrennt */
export function t9Encode(text: string): string {
  return words(text)
    .map((w) => [...w].map((c) => KEY_OF[c] ?? (/\d/.test(c) ? c : '')).join(''))
    .filter(Boolean)
    .join(' ')
}

export type Dictionary = Map<string, string[]>

/** Wörterbuch: Ziffernfolge → Wörter (häufigste zuerst) */
export function buildDictionary(...lists: string[]): Dictionary {
  const dict: Dictionary = new Map()
  const seen = new Set<string>()
  // Listen abwechselnd einreihen, damit beide Sprachen vorne mitspielen
  const arrays = lists.map((l) => l.split(' '))
  const max = Math.max(...arrays.map((a) => a.length))
  for (let i = 0; i < max; i++)
    for (const a of arrays) {
      const w = a[i]
      if (!w || seen.has(w)) continue
      seen.add(w)
      const code = [...w].map((c) => KEY_OF[c] ?? '').join('')
      if (code.length !== [...w].length) continue
      const list = dict.get(code)
      if (list) list.push(w)
      else dict.set(code, [w])
    }
  return dict
}

const L = (c: string) => transliterate(c).toUpperCase().charCodeAt(0) - 65

/** Ohne Wörterbuch-Treffer: Buchstaben per Strahlsuche nach Buchstaben-Dreiergruppen wählen */
function guessWord(code: string, k = 4): string[] {
  let beam: { w: string; s: number }[] = [{ w: '', s: 0 }]
  for (const d of code) {
    const ls = KEYS[d]
    if (!ls) {
      beam = beam.map((b) => ({ w: b.w + d, s: b.s }))
      continue
    }
    const next: { w: string; s: number }[] = []
    for (const b of beam)
      for (const l of ls) {
        const w = b.w + l
        const letters = [...w].slice(-3).map(L)
        next.push({ w, s: trigramScore(letters.length >= 3 ? letters : [L('x'), ...letters]) + b.s })
      }
    beam = next.sort((a, b) => b.s - a.s).slice(0, 60)
  }
  return beam.slice(0, k).map((b) => b.w)
}

export interface T9Word {
  code: string
  /** Vorschläge, bester zuerst */
  options: string[]
  /** aus dem Wörterbuch (sonst geraten) */
  known: boolean
}

/** T9-Ziffern → Wörter. Wörter durch Leerzeichen oder 0 getrennt. Ungültige Zeichen → null */
export function t9Decode(input: string, dict: Dictionary): T9Word[] | null {
  const s = input.trim()
  if (!s) return []
  if (/[^0-9\s,/|-]/.test(s)) return null
  return s
    .split(/[\s0,/|-]+/)
    .filter(Boolean)
    .map((code) => {
      const clean = code.replace(/1/g, '')
      const hits = dict.get(clean)
      if (hits?.length) return { code, options: hits.slice(0, 6), known: true }
      return { code, options: clean ? guessWord(clean) : ['1'], known: false }
    })
}
