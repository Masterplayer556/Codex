// Gemeinsame Bausteine für Quadrat-Verfahren (Bifid, Vierquadrat, Nihilist, ADFGX/ADFGVX, Trifid).
import { transliterate } from './alphabet'

export const ABC25 = 'ABCDEFGHIKLMNOPQRSTUVWXYZ' // I = J
export const ABC25Q = 'ABCDEFGHIJKLMNOPRSTUVWXYZ' // ohne Q
export const ABC36 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
export const ABC27 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ+'

/** Grossbuchstaben, Umlaute ausgeschrieben (Ä → AE) */
export const upper = (text: string) => transliterate(text.normalize('NFC')).toUpperCase()

/** Zeichen auf das Alphabet abbilden (J → I bzw. Q fällt weg); nicht enthaltene Zeichen → '' */
export function normChar(c: string, alphabet: string): string {
  if (alphabet === ABC25 && c === 'J') return 'I'
  return alphabet.includes(c) ? c : ''
}

/**
 * Schlüsselquadrat: Schlüsselwort ohne doppelte Zeichen, dann der Rest des Alphabets.
 * Ist der Schlüssel schon ein vollständiges Quadrat (alle Zeichen genau einmal), wird er so übernommen.
 */
export function keySquare(key: string, alphabet: string): string {
  const k = [...upper(key)].map((c) => normChar(c, alphabet)).filter(Boolean)
  return [...new Set([...k, ...alphabet])].join('')
}

/** Nur Zeichen des Alphabets (für Verfahren, die Paare oder Gruppen bilden) */
export function onlyAlphabet(text: string, alphabet: string): string {
  return [...upper(text)].map((c) => normChar(c, alphabet)).join('')
}

/** In Fünfergruppen ausgeben (klassische Schreibweise) */
export const groups = (s: string, n = 5) => s.match(new RegExp(`.{1,${n}}`, 'g'))?.join(' ') ?? ''

/**
 * Wendet f auf die Zeichen des Alphabets an und setzt alle anderen Zeichen (Leerzeichen, Satzzeichen)
 * an ihre alte Stelle zurück. Für Verfahren, die die Zahl der Buchstaben nicht ändern (Bifid, Trifid).
 */
export function keepLayout(text: string, alphabet: string, f: (letters: string) => string): string {
  const chars = [...upper(text)]
  const letters = chars.map((c) => normChar(c, alphabet)).join('')
  const out = [...f(letters)]
  let k = 0
  return chars.map((c) => (normChar(c, alphabet) ? out[k++] : c)).join('')
}
