/// <reference types="node" />
import { appendFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseModel } from '../lang/miniGpt'
import { benchCases, report, type BenchReport } from './benchmark'
import { detect, detectSync, statisticalStage } from './detect'
import { llmStage } from './llmStage'

const cases = benchCases()

function summary(title: string, r: BenchReport): string {
  const rows = Object.entries(r.byMethod)
    .map(([m, v]) => `| ${m} | ${v.hits}/${v.total} |`)
    .join('\n')
  return `### ${title}: ${r.hits}/${r.total} (${((100 * r.hits) / r.total).toFixed(1)} %)\n\n| Verfahren | Treffer |\n|---|---|\n${rows}\n\n`
}

function publish(title: string, r: BenchReport) {
  console.log(`${title}: ${r.hits}/${r.total}`, r.misses.length ? r.misses : '')
  // In GitHub Actions als Zusammenfassung des Laufs
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary(title, r))
}

describe('Erkennungs-Benchmark (I17)', () => {
  it('Statistik', () => {
    const r = report(cases.map((bc) => ({ bc, top: detectSync(bc.input, 1).candidates[0] })))
    publish('Erkennung (Statistik)', r)
    expect(r.hits / r.total).toBeGreaterThanOrEqual(STATS_MIN)
  }, 120000)

  it('Statistik + Mini-LLM', async () => {
    const buf = readFileSync(join(process.cwd(), 'src/lang/minigpt.bin'))
    const model = parseModel(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))
    const stages = [statisticalStage, llmStage(model)]
    const results = []
    for (const bc of cases) results.push({ bc, top: (await detect(bc.input, stages, 1)).candidates[0] })
    const r = report(results)
    publish('Erkennung (Statistik + Mini-LLM)', r)
    expect(r.hits / r.total).toBeGreaterThanOrEqual(LLM_MIN)
  }, 300000)
})

/** Untergrenzen: gemessen 99,1 % (216/218) mit und ohne Mini-LLM, minus kleiner Puffer; bei Verbesserungen anheben */
const STATS_MIN = 0.97
const LLM_MIN = 0.97
