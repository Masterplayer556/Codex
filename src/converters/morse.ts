// Morse (ITU) mit Ziffern, Satzzeichen und Umlauten.
import { transliterate, type UmlautMode } from '../ciphers/alphabet'

export const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---',
  K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
  U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--', '/': '-..-.',
  '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-',
  '+': '.-.-.', '-': '-....-', _: '..--.-', '"': '.-..-.', $: '...-..-', '@': '.--.-.',
  Ä: '.-.-', Ö: '---.', Ü: '..--', ẞ: '...--..', É: '..-..', È: '.-..-', À: '.--.-', Ñ: '--.--', Ç: '-.-..',
}

const REVERSE: Record<string, string> = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]))
// .--.- ist sowohl À als auch Å; ---- ist «CH» (nur dekodieren)
REVERSE['----'] = 'CH'

const QUOTES: Record<string, string> = { '„': '"', '“': '"', '”': '"', '«': '"', '»': '"', '‘': "'", '’': "'", '–': '-', '—': '-' }

export interface EncodeResult {
  code: string
  /** Zeichen ohne Morse-Entsprechung (werden ausgelassen) */
  unknown: string[]
}

/** Text → Morse. Buchstaben durch Leerzeichen, Wörter durch « / » getrennt. */
export function textToMorse(text: string, umlaut: UmlautMode = 'with'): EncodeResult {
  let t = text.normalize('NFC')
  if (umlaut === 'without') t = transliterate(t)
  const unknown = new Set<string>()
  const words = t
    .split(/\s+/)
    .filter(Boolean)
    .map((w) =>
      [...w]
        .map((ch) => {
          const c = QUOTES[ch] ?? (ch === 'ß' ? 'ẞ' : ch.toUpperCase())
          const code = MORSE[c]
          if (!code) unknown.add(ch)
          return code
        })
        .filter(Boolean)
        .join(' '),
    )
    .filter(Boolean)
  return { code: words.join(' / '), unknown: [...unknown] }
}

/** Vereinheitlicht verschiedene Punkt-/Strich-Zeichen. */
export function normalizeMorse(input: string): string {
  return input
    .replace(/[·•∙⋅]/g, '.')
    .replace(/[−–—_‒]/g, '-')
    .replace(/[|]/g, '/')
}

/** Morse → Text. Wörter durch «/» oder mindestens 3 Leerzeichen getrennt; unbekannte Codes werden «#». */
export function morseToText(input: string): string {
  const norm = normalizeMorse(input).trim()
  if (!norm) return ''
  return norm
    .split(/\s*\/\s*|\s{3,}|\n+/)
    .map((word) =>
      word
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((code) => REVERSE[code] ?? '#')
        .join(''),
    )
    .filter(Boolean)
    .join(' ')
}

/** Sieht die Eingabe wie Morse aus? */
export function looksLikeMorse(input: string): boolean {
  const n = normalizeMorse(input).trim()
  return n.length > 0 && /^[.\-\s/]+$/.test(n) && /[.-]/.test(n)
}

// ---------------------------------------------------------------- Zeitplan

export interface Segment {
  on: boolean
  /** Dauer in Millisekunden */
  ms: number
}

/** Länge eines Punktes in ms nach PARIS-Norm (50 Einheiten pro Wort). */
export const unitMs = (wpm: number) => 1200 / wpm

/**
 * Zeitplan für Ton/Licht: Punkt 1, Strich 3, Pause im Zeichen 1, zwischen Zeichen 3, zwischen Wörtern 7 Einheiten.
 */
export function morseTimeline(code: string, wpm: number): Segment[] {
  const u = unitMs(wpm)
  const out: Segment[] = []
  const words = normalizeMorse(code).trim().split(/\s*\/\s*|\s{3,}/).filter(Boolean)
  words.forEach((word, wi) => {
    if (wi > 0) out.push({ on: false, ms: 7 * u })
    word
      .trim()
      .split(/\s+/)
      .forEach((letter, li) => {
        if (li > 0) out.push({ on: false, ms: 3 * u })
        ;[...letter].forEach((sym, si) => {
          if (sym !== '.' && sym !== '-') return
          if (si > 0) out.push({ on: false, ms: u })
          out.push({ on: true, ms: (sym === '.' ? 1 : 3) * u })
        })
      })
  })
  return out
}

export const timelineDuration = (t: Segment[]) => t.reduce((s, x) => s + x.ms, 0)

// ---------------------------------------------------------------- Eigene Zeichen

export interface MorseSymbols {
  dot: string
  dash: string
  /** zwischen Buchstaben */
  letter: string
  /** zwischen Wörtern */
  word: string
}

export const DEFAULT_SYMBOLS: MorseSymbols = { dot: '.', dash: '-', letter: ' ', word: ' / ' }

export const isDefaultSymbols = (s: MorseSymbols) =>
  s.dot === DEFAULT_SYMBOLS.dot && s.dash === DEFAULT_SYMBOLS.dash && s.letter === DEFAULT_SYMBOLS.letter && s.word === DEFAULT_SYMBOLS.word

/** Standard-Morse («.-- / ...») in eigene Zeichen umschreiben */
export function withSymbols(code: string, s: MorseSymbols): string {
  if (isDefaultSymbols(s)) return code
  return code
    .split(' / ')
    .map((w) =>
      w
        .split(' ')
        .map((l) => [...l].map((c) => (c === '.' ? s.dot : c === '-' ? s.dash : c)).join(''))
        .join(s.letter),
    )
    .join(s.word)
}

/**
 * Eigene Zeichen zurück in Standard-Morse. Längere Zeichen gewinnen (z. B. «||» vor «|»).
 * Ist der Buchstaben-Trenner ein Leerzeichen, zählen beliebig viele Leerzeichen als ein Trenner.
 */
export function fromSymbols(input: string, s: MorseSymbols): string {
  if (isDefaultSymbols(s)) return input
  const tokens = (
    [
      [s.word, ' / '],
      [s.letter, ' '],
      [s.dot, '.'],
      [s.dash, '-'],
    ] as [string, string][]
  )
    .filter(([k]) => k.length > 0)
    .sort((a, b) => b[0].length - a[0].length)
  let out = ''
  let i = 0
  while (i < input.length) {
    const hit = tokens.find(([k]) => input.startsWith(k, i))
    if (hit) {
      out += hit[1]
      i += hit[0].length
      // Nach einem Trenner aus Leerzeichen zählen weitere Leerzeichen nicht extra
      if (!hit[0].trim()) while (i < input.length && /\s/.test(input[i])) i++
      continue
    }
    out += /\s/.test(input[i]) ? ' ' : input[i]
    i++
  }
  return out
}
