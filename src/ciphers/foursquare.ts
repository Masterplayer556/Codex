// Vierquadrat (Four-square, Delastelle): zwei Alphabet-Quadrate und zwei Schlüsselquadrate, Buchstabenpaare.
import { ABC25, ABC25Q, groups, keySquare, onlyAlphabet } from './squares'

export interface FoursquareOptions {
  key1: string
  key2: string
  /** I = J (Standard) oder ohne Q */
  merge?: 'ij' | 'q'
}

const abcOf = (o: FoursquareOptions) => (o.merge === 'q' ? ABC25Q : ABC25)

function pairs(text: string, abc: string): string[] {
  let s = onlyAlphabet(text, abc)
  if (s.length % 2) s += 'X'
  return s.match(/../g) ?? []
}

export function foursquareEncrypt(text: string, o: FoursquareOptions): string {
  const abc = abcOf(o)
  const ur = keySquare(o.key1, abc)
  const ll = keySquare(o.key2, abc)
  const out = pairs(text, abc).map(([a, b]) => {
    const i = abc.indexOf(a)
    const j = abc.indexOf(b)
    const r1 = Math.floor(i / 5)
    const c1 = i % 5
    const r2 = Math.floor(j / 5)
    const c2 = j % 5
    return ur[r1 * 5 + c2] + ll[r2 * 5 + c1]
  })
  return groups(out.join(''), 4)
}

export function foursquareDecrypt(text: string, o: FoursquareOptions): string {
  const abc = abcOf(o)
  const ur = keySquare(o.key1, abc)
  const ll = keySquare(o.key2, abc)
  return pairs(text, abc)
    .map(([a, b]) => {
      const i = ur.indexOf(a)
      const j = ll.indexOf(b)
      const r1 = Math.floor(i / 5)
      const c2 = i % 5
      const r2 = Math.floor(j / 5)
      const c1 = j % 5
      return abc[r1 * 5 + c1] + abc[r2 * 5 + c2]
    })
    .join('')
}
