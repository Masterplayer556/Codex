/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseModel } from './miniGpt'

const buf = readFileSync(join(process.cwd(), 'src/lang/minigpt.bin'))
const model = parseModel(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))

describe('Mini-LLM', () => {
  it('rechnet wie PyTorch (gleiche int8-Gewichte, scripts/llm/verify.py)', () => {
    const ref: Record<string, number> = {
      'Hallo Welt': -26.551329851150513,
      'The quick brown fox jumps over the lazy dog.': -83.15274105453864,
      'KDOOR ZHOW': -36.49273094534874,
      'treffpunkt morgen um acht uhr am bahnhof 2026': -81.06599267199636,
    }
    for (const [text, logP] of Object.entries(ref)) expect(model.score(text).logP).toBeCloseTo(logP, 2)
  })

  it('Klartext ist wahrscheinlicher als Buchstabensalat', () => {
    const plain = model.score('Wir treffen uns morgen am Bahnhof').logP
    const salad = model.score('Qzr xbffqra hzf zbetra nz Onuaubs').logP
    expect(plain).toBeGreaterThan(salad + 20)
  })

  it('lange Texte in Abschnitten', () => {
    const r = model.score('a'.repeat(250))
    expect(r.chars).toBe(250)
    expect(Number.isFinite(r.logP)).toBe(true)
  })
})
