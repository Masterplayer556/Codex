import { beforeEach, describe, expect, it } from 'vitest'
import type { HistoryEntry } from '../../history/types'
import { loadSettings } from '../../settings/settings'
import { calcFromHistory } from './useCalcHistory'

const entry = (p: Partial<HistoryEntry>): HistoryEntry => ({
  id: Math.random().toString(36),
  time: 0,
  tool: 'scientific',
  mode: 'scientific',
  params: {},
  input: '1+1',
  output: '2',
  owner: 'me',
  synced: true,
  ...p,
})

describe('Rechner: Liste aus dem Verlauf', () => {
  it('nimmt nur eigene Rechnungen, neueste zuerst', () => {
    const list = calcFromHistory([
      entry({ input: '2*3', output: '6', time: 1 }),
      entry({ input: '9/3', output: '3', time: 3 }),
      entry({ input: 'gast', output: '1', time: 4, owner: 'guest' }),
      entry({ tool: 'caesar', input: 'abc', output: 'def', time: 5 }),
      entry({ input: '  ', output: '', time: 6 }),
    ])
    expect(list).toEqual([
      { expr: '9/3', result: '3', time: 3 },
      { expr: '2*3', result: '6', time: 1 },
    ])
  })

  it('höchstens 50 Einträge', () => {
    const many = Array.from({ length: 70 }, (_, i) => entry({ time: i }))
    expect(calcFromHistory(many)).toHaveLength(50)
  })
})

describe('Einstellung «Exakt»', () => {
  beforeEach(() => localStorage.clear())

  it('übernimmt den früheren Wert aus dem Rechner einmal', () => {
    localStorage.setItem('codex.calc', JSON.stringify({ history: [], exact: true }))
    expect(loadSettings().calcExact).toBe(true)
  })

  it('eine gespeicherte Einstellung gewinnt', () => {
    localStorage.setItem('codex.calc', JSON.stringify({ history: [], exact: true }))
    localStorage.setItem('codex.settings', JSON.stringify({ calcExact: false }))
    expect(loadSettings().calcExact).toBe(false)
  })

  it('Standard: aus', () => {
    expect(loadSettings().calcExact).toBe(false)
  })
})
