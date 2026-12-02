// Playfair: Buchstabenpaare in einem 5×5-Quadrat aus Schlüsselwort und Alphabet.
import { transliterate } from './alphabet'

/** ij = J wird zu I (Standard), q = Q fällt weg */
export type PlayfairMerge = 'ij' | 'q'

export interface PlayfairOptions {
  key: string
  merge?: PlayfairMerge
}

const FULL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/** Nur A–Z, Umlaute ausgeschrieben, J→I bzw. ohne Q */
export function cleanLetters(text: string, merge: PlayfairMerge = 'ij'): string {
  const up = transliterate(text.normalize('NFC')).toUpperCase().replace(/[^A-Z]/g, '')
  return merge === 'ij' ? up.replace(/J/g, 'I') : up.replace(/Q/g, '')
}

/** 5×5-Quadrat: Schlüsselwort (ohne Doppelte), dann der Rest des Alphabets */
export function playfairSquare(key: string, merge: PlayfairMerge = 'ij'): string[] {
  const alphabet = merge === 'ij' ? FULL.replace('J', '') : FULL.replace('Q', '')
  return [...new Set([...cleanLetters(key, merge), ...alphabet])]
}

/** Klartext in Paare: gleiche Buchstaben trennt ein X (bei XX ein Q bzw. Z), ungerade Länge bekommt ein X. */
export function digraphs(text: string, merge: PlayfairMerge = 'ij'): string[] {
  const s = cleanLetters(text, merge)
  const pairs: string[] = []
  const filler = (c: string) => (c === 'X' ? (merge === 'q' ? 'Z' : 'Q') : 'X')
  let i = 0
  while (i < s.length) {
    const a = s[i]
    const b = s[i + 1]
    if (b === undefined) {
      pairs.push(a + filler(a))
      i++
    } else if (a === b) {
      pairs.push(a + filler(a))
      i++
    } else {
      pairs.push(a + b)
      i += 2
    }
  }
  return pairs
}

function transform(pairs: string[], square: string[], dir: 1 | -1): string[] {
  const pos = new Map(square.map((c, i) => [c, i]))
  const at = (r: number, c: number) => square[((r + 5) % 5) * 5 + ((c + 5) % 5)]
  return pairs.map((p) => {
    const i = pos.get(p[0])!
    const j = pos.get(p[1])!
    const [r1, c1, r2, c2] = [Math.floor(i / 5), i % 5, Math.floor(j / 5), j % 5]
    if (r1 === r2) return at(r1, c1 + dir) + at(r2, c2 + dir)
    if (c1 === c2) return at(r1 + dir, c1) + at(r2 + dir, c2)
    return at(r1, c2) + at(r2, c1)
  })
}

export function playfairEncrypt(text: string, o: PlayfairOptions): string {
  const merge = o.merge ?? 'ij'
  return transform(digraphs(text, merge), playfairSquare(o.key, merge), 1).join(' ')
}

/** Entschlüsseln. Wirft bei ungerader Buchstabenzahl oder doppeltem Buchstaben in einem Paar. */
export function playfairDecrypt(text: string, o: PlayfairOptions & { removeFillers?: boolean }): string {
  const merge = o.merge ?? 'ij'
  const s = cleanLetters(text, merge)
  if (s.length % 2) throw new Error('odd')
  const pairs: string[] = []
  for (let i = 0; i < s.length; i += 2) {
    if (s[i] === s[i + 1]) throw new Error('double')
    pairs.push(s.slice(i, i + 2))
  }
  const plain = transform(pairs, playfairSquare(o.key, merge), -1).join('')
  return o.removeFillers === false ? plain : removeFillers(plain, merge)
}

/**
 * Füllbuchstaben entfernen (Heuristik): ein Füller steht immer an zweiter Stelle eines Paares –
 * zwischen zwei gleichen Buchstaben (HELXLO → HELLO) oder ganz am Ende (… DX → … D).
 */
export function removeFillers(plain: string, merge: PlayfairMerge = 'ij'): string {
  const fillFor = (prev: string) => (prev === 'X' ? (merge === 'q' ? 'Z' : 'Q') : 'X')
  let out = ''
  for (let i = 0; i < plain.length; i++) {
    const c = plain[i]
    const prev = plain[i - 1]
    const isSecond = i % 2 === 1
    if (isSecond && c === fillFor(prev) && (plain[i + 1] === prev || i === plain.length - 1)) continue
    out += c
  }
  return out
}
