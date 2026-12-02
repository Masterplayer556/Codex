// Beaufort knacken: Geheim = Schlüssel − Klar. Mit dem «negierten» Text c' = −c gilt Klar = c' + Schlüssel,
// das ist Vigenère mit dem Schlüssel −Schlüssel. Darum reicht der Vigenère-Knacker auf dem negierten Text.
import { charAt, LATIN, makeAlphabet, mod, prepareText } from '../alphabet'
import { vigenereCrack, type VigenereCrackResult } from '../vigenere'

const A = makeAlphabet(LATIN)

function negate(text: string): string {
  let out = ''
  for (const ch of prepareText(text, { umlaut: 'without' })) {
    const e = A.lookup.get(ch)
    out += e ? charAt(A, mod(-e.i, 26), e.swapped) : ch
  }
  return out
}

export function beaufortCrack(text: string, max = 5): VigenereCrackResult {
  const r = vigenereCrack(negate(text), { umlaut: 'without' }, max)
  if (r.status !== 'ok') return r
  return {
    ...r,
    candidates: r.candidates.map((c) => ({
      ...c,
      // Vigenère-Schlüssel k'' entspricht dem Beaufort-Schlüssel −k''
      key: [...c.key].map((ch) => A.chars[mod(-(A.lookup.get(ch)?.i ?? 0), 26)]).join(''),
    })),
  }
}
