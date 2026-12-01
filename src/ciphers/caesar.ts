import { charAt, mod, prepareText, resolveAlphabet, type Alphabet, type LetterOptions } from './alphabet'
import { modelIndex, modelsFor, scoreIndices, softmax, type LangId } from '../lang/model'

export interface CaesarOptions extends LetterOptions {
  shift: number
}

export function shiftWith(text: string, a: Alphabet, shift: number): string {
  let out = ''
  for (const ch of text) {
    const e = a.lookup.get(ch)
    out += e ? charAt(a, mod(e.i + shift, a.size), e.swapped) : ch
  }
  return out
}

export function caesarEncrypt(text: string, o: CaesarOptions): string {
  return shiftWith(prepareText(text, o), resolveAlphabet(o), o.shift)
}

export function caesarDecrypt(text: string, o: CaesarOptions): string {
  return shiftWith(prepareText(text, o), resolveAlphabet(o), -o.shift)
}

export interface CaesarCandidate {
  /** Verschiebung, mit der verschlüsselt wurde */
  shift: number
  text: string
  lang: LangId
  probability: number
  logLikelihood: number
}

/**
 * Knackt Caesar: alle Verschiebungen 1…n−1 testen und nach Sprachmodell bewerten.
 * Die Prozentwerte sind die Posterior-Wahrscheinlichkeiten unter dem Modell (gleiche A-priori-Chance je Verschiebung und Sprache).
 */
export function caesarCrack(text: string, o: LetterOptions): CaesarCandidate[] {
  const prepared = prepareText(text, o)
  const a = resolveAlphabet(o)
  const models = modelsFor(o.umlaut)
  const chars = [...prepared]
  // Vorberechnung: Alphabet-Position und Modell-Index je Zeichen
  const pos = chars.map((c) => a.lookup.get(c)?.i ?? -1)
  const fixed = chars.map((c) => modelIndex(c))
  const alphaModel = a.chars.map((c) => modelIndex(c))
  const seq = new Int16Array(chars.length)

  const rows: { shift: number; logs: number[] }[] = []
  for (let shift = 1; shift < a.size; shift++) {
    for (let k = 0; k < chars.length; k++) seq[k] = pos[k] >= 0 ? alphaModel[mod(pos[k] - shift, a.size)] : fixed[k]
    rows.push({ shift, logs: models.map((m) => scoreIndices(seq, m)) })
  }
  const flat = softmax(rows.flatMap((r) => r.logs))
  return rows
    .map((r, i) => {
      const probs = flat.slice(i * models.length, (i + 1) * models.length)
      const best = probs.indexOf(Math.max(...probs))
      return {
        shift: r.shift,
        text: shiftWith(prepared, a, -r.shift),
        lang: models[best].id,
        probability: probs.reduce((x, y) => x + y, 0),
        logLikelihood: r.logs[best],
      }
    })
    .sort((x, y) => y.probability - x.probability || x.shift - y.shift)
}
