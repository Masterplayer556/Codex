import { describe, expect, it } from 'vitest'
import { caesarEncrypt } from '../ciphers/caesar'
import { LATIN } from '../ciphers/alphabet'
import { base64Encode } from '../converters/base64'
import { OPS } from '../workbench/ops'
import { detectSync } from './detect'
import { candidateToSteps } from './toWorkbench'

const PLAIN = 'Treffpunkt morgen um acht Uhr beim alten Brunnen hinter der Kirche'
const runSteps = (input: string, steps: { op: string; params?: Record<string, string> }[]) =>
  steps.reduce((s, st) => {
    const op = OPS.find((o) => o.id === st.op)!
    return op.run(s, { ...op.defaults, ...st.params })
  }, input)

describe('Ketten und neue Verfahren (I7)', () => {
  it('Base64 → Caesar wird als Kette erkannt', () => {
    const input = base64Encode(caesarEncrypt(PLAIN, { shift: 5, umlaut: 'with', alphabet: LATIN }))
    const best = detectSync(input).candidates[0]
    expect(best.method).toBe('chain')
    expect(best.layers?.map((l) => l.method)).toEqual(['base64', 'caesar'])
    expect(best.layers?.[1].params.shift).toBe(5)
    expect(best.output).toBe(PLAIN)
    const steps = candidateToSteps(best)!
    expect(runSteps(input, steps)).toBe(PLAIN)
  })
  it('Rückwärts → Caesar (ROT13)', () => {
    const input = [...caesarEncrypt(PLAIN, { shift: 13, umlaut: 'with', alphabet: LATIN })].reverse().join('')
    const best = detectSync(input).candidates[0]
    expect(best.layers?.map((l) => l.method)).toEqual(['reverse', 'caesar'])
    expect(runSteps(input, candidateToSteps(best)!)).toBe(PLAIN)
  })
  it('rückwärts geschriebener Text', () => {
    const best = detectSync([...PLAIN].reverse().join('')).candidates[0]
    expect(best.method).toBe('reverse')
    expect(best.output).toBe(PLAIN)
  })
  it('URL-Kodierung', () => {
    const best = detectSync(encodeURIComponent('Grüsse aus Zürich, bis später!')).candidates[0]
    expect(best.method).toBe('url')
    expect(best.output).toBe('Grüsse aus Zürich, bis später!')
  })
  it('Klartext bleibt Klartext', () => {
    expect(detectSync(PLAIN).candidates[0].method).toBe('plain')
  })
})
