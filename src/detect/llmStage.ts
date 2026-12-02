// Stufe 2 der Erkennung: ein kleines Sprachmodell (Mini-LLM, siehe src/lang/miniGpt.ts) bewertet die besten Kandidaten neu.
// Für die besten K Kandidaten wird das Buchstabenpaar-Modell durch das Mini-LLM ersetzt:
//   log P'(x | h) = log P(x | h) − Bigramm(Ausgabe) + MiniLLM(Ausgabe)
// Die Wahrscheinlichkeit, die diese K Kandidaten zusammen hatten, wird danach neu unter ihnen verteilt;
// alle übrigen Kandidaten behalten ihren Wert. So bleibt die Statistik die Grundlage, das Modell entscheidet unter den Favoriten.
import type { MiniGpt } from '../lang/miniGpt'
import { scoreLanguages, softmax } from '../lang/model'
import { calibrationWeight } from './calibration'
import type { Candidate, DetectStage } from './detect'

export const LLM_TOP_K = 6
/** Höchstens so viele Zeichen je Kandidat bewerten (Rechenzeit auf dem Handy) */
const MAX_CHARS = 190

const isText = (c: Candidate) => c.method !== 'number' && /\p{L}.*\p{L}/u.test(c.output)

export function llmStage(model: MiniGpt, topK = LLM_TOP_K): DetectStage {
  return {
    name: 'mini-llm',
    run: (input, candidates) => {
      const sorted = [...candidates].sort((a, b) => b.probability - a.probability)
      const top = sorted.filter(isText).slice(0, topK)
      // Ohne Konkurrenz gibt es nichts neu zu verteilen
      if (top.length < 2) return sorted.map((c) => ({ ...c, logP: Math.log(Math.max(c.probability, 1e-300)) }))
      const mass = top.reduce((s, c) => s + c.probability, 0)
      const w = calibrationWeight(input.trim())
      const scores = top.map((c) => {
        const text = c.output.slice(0, MAX_CHARS)
        const bigram = scoreLanguages(text).logP
        const llm = model.score(text).logP
        return w * (c.logP - bigram + llm)
      })
      const q = softmax(scores)
      const topIds = new Map(top.map((c, i) => [c.id, i]))
      return sorted.map((c) => {
        const i = topIds.get(c.id)
        const p = i === undefined ? c.probability : mass * q[i]
        return { ...c, logP: Math.log(Math.max(p, 1e-300)), llm: i !== undefined }
      })
    },
  }
}
