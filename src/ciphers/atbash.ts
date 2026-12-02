// Atbash: Alphabet spiegeln (A↔Z, B↔Y …). Ver- und Entschlüsseln sind dasselbe.
import { charAt, prepareText, resolveAlphabet, type LetterOptions } from './alphabet'

export function atbash(text: string, o: LetterOptions): string {
  const a = resolveAlphabet(o)
  let out = ''
  for (const ch of prepareText(text, o)) {
    const e = a.lookup.get(ch)
    out += e ? charAt(a, a.size - 1 - e.i, e.swapped) : ch
  }
  return out
}
