// Alphabete, Gross-/Kleinschreibung und Umlaut-Behandlung für alle Buchstaben-Chiffren.

export type UmlautMode = 'without' | 'with'

export const LATIN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
export const GERMAN = LATIN + 'ÄÖÜẞ'

/** Grossbuchstabe zu einem Zeichen (ß → ẞ statt «SS»). */
function upper(c: string): string {
  if (c === 'ß') return 'ẞ'
  const u = c.toUpperCase()
  return u.length === 1 ? u : c
}

/** Das gleiche Zeichen in der anderen Schreibweise oder null. */
export function swapCase(c: string): string | null {
  const u = upper(c)
  if (u !== c) return u
  const l = c.toLowerCase()
  return l !== c && l.length === 1 ? l : null
}

export interface Alphabet {
  chars: string[]
  size: number
  /** Zeichen → Position; swapped = in anderer Schreibweise gefunden */
  lookup: Map<string, { i: number; swapped: boolean }>
}

export function makeAlphabet(spec: string): Alphabet {
  const chars = [...new Set([...spec.normalize('NFC')])]
  const lookup = new Map<string, { i: number; swapped: boolean }>()
  chars.forEach((c, i) => lookup.set(c, { i, swapped: false }))
  chars.forEach((c, i) => {
    const s = swapCase(c)
    if (s && !lookup.has(s)) lookup.set(s, { i, swapped: true })
  })
  return { chars, size: chars.length, lookup }
}

export function charAt(a: Alphabet, i: number, swapped: boolean): string {
  const c = a.chars[i]
  return swapped ? (swapCase(c) ?? c) : c
}

export const mod = (n: number, m: number) => ((n % m) + m) % m

/** Prüft ein eigenes Alphabet. Gibt einen Fehlercode oder null zurück. */
export function validateAlphabet(spec: string): 'tooShort' | 'duplicate' | null {
  const chars = [...spec.normalize('NFC')]
  if (new Set(chars).size !== chars.length) return 'duplicate'
  if (chars.length < 2) return 'tooShort'
  return null
}

const TRANSLIT: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss', Ä: 'AE', Ö: 'OE', Ü: 'UE', ẞ: 'SS' }

/** «ohne»-Modus: Ä → AE bzw. Ae (vor Kleinbuchstaben), ß → ss. */
export function transliterate(text: string): string {
  // erst normalisieren, dann auf DEMSELBEN String nach dem Nachbarzeichen schauen (NFD-Eingaben von macOS)
  const nfc = text.normalize('NFC')
  return nfc
    .replace(/[äöüßÄÖÜẞ]/g, (ch, offset: number) => {
      const t = TRANSLIT[ch]
      if (ch === 'ẞ' || ch === ch.toLowerCase()) return t
      const next = nfc[offset + 1] ?? ''
      return next && next !== next.toUpperCase() ? t[0] + t[1].toLowerCase() : t
    })
    // andere Akzente (é, à, ç …) auf den Grundbuchstaben, damit sie nicht still verschwinden
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
}

export interface LetterOptions {
  umlaut: UmlautMode
  /** Eigenes Alphabet; leer = Standard je nach Umlautmodus */
  alphabet?: string
}

export function resolveAlphabet(o: LetterOptions): Alphabet {
  return makeAlphabet(o.alphabet && !validateAlphabet(o.alphabet) ? o.alphabet : o.umlaut === 'with' ? GERMAN : LATIN)
}

export function prepareText(text: string, o: LetterOptions): string {
  const t = text.normalize('NFC')
  return o.umlaut === 'without' ? transliterate(t) : t
}
