// Quadgramm-Statistik (Vierergruppen A–Z, Deutsch und Englisch, gleicher Korpus wie das Mini-LLM), 4 Bit je Eintrag.
// Datei: quadgrams.bin (~230 KB), wird nur zum Knacken geladen (Playfair braucht diese Trennschärfe).
export const QUAD_LO = -17.162372924477882
export const QUAD_HI = -6.162425397841788

export type LetterScore = (letters: ArrayLike<number>) => number

/** Datei → Tabelle log P je Vierergruppe (Index = ((a·26 + b)·26 + c)·26 + d) */
export function parseQuadgrams(buf: ArrayBuffer, lo = QUAD_LO, hi = QUAD_HI): Float32Array {
  const bytes = new Uint8Array(buf)
  const out = new Float32Array(26 ** 4)
  const step = (hi - lo) / 15
  for (let i = 0; i < out.length; i++) {
    const b = bytes[i >> 1]
    out[i] = lo + (i & 1 ? b >> 4 : b & 15) * step
  }
  return out
}

export function quadgramScorer(table: Float32Array): LetterScore {
  return (l) => {
    let s = 0
    for (let i = 0; i + 3 < l.length; i++) s += table[((l[i] * 26 + l[i + 1]) * 26 + l[i + 2]) * 26 + l[i + 3]]
    return s
  }
}
