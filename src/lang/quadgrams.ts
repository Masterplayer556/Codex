// Quadgramm-Statistik (Vierergruppen A–Z) je Sprache, 4 Bit je Eintrag (~230 KB pro Datei).
// Gezählt aus Wikipedia-Artikeln und Tatoeba-Sätzen (nur die Zählungen, kein Text); ungesehene Gruppen bekommen
// den Wert 0.01/N. Die Dateien laden erst beim Knacken (Playfair, Substitution).
export type QuadLang = 'de' | 'en'

/** Wertebereich (natürlicher Log) für das Zurückrechnen der 16 Stufen */
export const QUAD_RANGE: Record<QuadLang, { lo: number; hi: number }> = {
  de: { lo: -21.834088474958328, hi: -5.648848326370678 },
  en: { lo: -21.666280599609944, hi: -5.571218188762344 },
}

export type LetterScore = (letters: ArrayLike<number>) => number

/** Datei → Tabelle log P je Vierergruppe (Index = ((a·26 + b)·26 + c)·26 + d) */
export function parseQuadgrams(buf: ArrayBuffer, lang: QuadLang): Float32Array {
  const { lo, hi } = QUAD_RANGE[lang]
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
