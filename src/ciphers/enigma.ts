// Enigma I / M3 (Wehrmacht, Kriegsmarine): Walzen I–V, Umkehrwalze B oder C, Ringstellung, Grundstellung, Steckerbrett.
// Mit dem «Doppelschritt» der mittleren Walze. Zeichen ausser A–Z laufen unverändert durch (ohne Walzenschritt).
import { transliterate } from './alphabet'

const A = 65
export const ROTORS = {
  I: { wiring: 'EKMFLGDQVZNTOWYHXUSPAIBRCJ', notch: 'Q' },
  II: { wiring: 'AJDKSIRUXBLHWTMCQGZNPYFVOE', notch: 'E' },
  III: { wiring: 'BDFHJLCPRTXVZNYEIWGAKMUSQO', notch: 'V' },
  IV: { wiring: 'ESOVPZJAYQUIRHXLNFTGKDCMWB', notch: 'J' },
  V: { wiring: 'VZBRGITYUPSDNHLXAWMJQOFECK', notch: 'Z' },
} as const
export type RotorName = keyof typeof ROTORS
export const ROTOR_NAMES = Object.keys(ROTORS) as RotorName[]

export const REFLECTORS = {
  B: 'YRUHQSLDPXNGOKMIEBFZCWVJAT',
  C: 'FVPJIAOYEDRZXWGCTKUQSBNMHL',
} as const
export type ReflectorName = keyof typeof REFLECTORS

export interface EnigmaSettings {
  /** Walzen von links nach rechts */
  rotors: [RotorName, RotorName, RotorName]
  reflector: ReflectorName
  /** Ringstellung je Walze, 0 = A (bzw. 01) */
  rings: [number, number, number]
  /** Grundstellung (sichtbare Buchstaben im Fenster), 0 = A */
  positions: [number, number, number]
  /** Steckerverbindungen, z. B. "AB CD EF" */
  plugboard: string
}

export const DEFAULT_ENIGMA: EnigmaSettings = {
  rotors: ['I', 'II', 'III'],
  reflector: 'B',
  rings: [0, 0, 0],
  positions: [0, 0, 0],
  plugboard: '',
}

const mod = (n: number) => ((n % 26) + 26) % 26
const letterIndex = (c: string) => c.charCodeAt(0) - A

/** Steckerbrett lesen: Paare aus Buchstaben, jeder höchstens einmal. Ungültig → null. */
export function parsePlugboard(s: string): number[] | null {
  const map = Array.from({ length: 26 }, (_, i) => i)
  const pairs = s.toUpperCase().match(/[A-Z]{2}/g) ?? []
  const rest = s.toUpperCase().replace(/[A-Z]{2}/g, '').replace(/[\s,;/-]/g, '')
  if (rest) return null
  const used = new Set<number>()
  for (const p of pairs) {
    const a = letterIndex(p[0])
    const b = letterIndex(p[1])
    if (a === b || used.has(a) || used.has(b)) return null
    used.add(a)
    used.add(b)
    map[a] = b
    map[b] = a
  }
  return map
}

/** Walzenstellungen nach jedem Tastendruck weiterschalten (mit Doppelschritt) */
export function step(pos: [number, number, number], rotors: [RotorName, RotorName, RotorName]): [number, number, number] {
  const [l, m, r] = pos
  const atNotch = (i: number, p: number) => p === letterIndex(ROTORS[rotors[i]].notch)
  let nl = l
  let nm = m
  if (atNotch(1, m)) {
    nm = mod(m + 1)
    nl = mod(l + 1)
  } else if (atNotch(2, r)) nm = mod(m + 1)
  return [nl, nm, mod(r + 1)]
}

export interface EnigmaResult {
  output: string
  /** Walzenstellung nach dem Text */
  positions: [number, number, number]
}

export function enigma(text: string, s: EnigmaSettings): EnigmaResult {
  const plug = parsePlugboard(s.plugboard) ?? Array.from({ length: 26 }, (_, i) => i)
  const wiring = s.rotors.map((r) => [...ROTORS[r].wiring].map(letterIndex))
  const inverse = wiring.map((w) => {
    const inv = new Array<number>(26)
    w.forEach((v, i) => (inv[v] = i))
    return inv
  })
  const refl = [...REFLECTORS[s.reflector]].map(letterIndex)
  let pos = [...s.positions] as [number, number, number]
  let out = ''
  for (const raw of transliterate(text.normalize('NFC')).toUpperCase()) {
    const c = raw.charCodeAt(0) - A
    if (raw.length !== 1 || c < 0 || c > 25) {
      out += raw
      continue
    }
    pos = step(pos, s.rotors)
    let x = plug[c]
    // Hinweg: rechts → links
    for (let i = 2; i >= 0; i--) {
      const shift = pos[i] - s.rings[i]
      x = mod(wiring[i][mod(x + shift)] - shift)
    }
    x = refl[x]
    // Rückweg: links → rechts
    for (let i = 0; i < 3; i++) {
      const shift = pos[i] - s.rings[i]
      x = mod(inverse[i][mod(x + shift)] - shift)
    }
    out += String.fromCharCode(A + plug[x])
  }
  return { output: out, positions: pos }
}

export const letter = (i: number) => String.fromCharCode(A + mod(i))
