import { beforeEach, describe, expect, it } from 'vitest'
import { historyStore, loadHistory } from './store'
import type { HistoryEntry } from './types'

const entry = (id: string, time: number): HistoryEntry => ({
  id,
  time,
  tool: 'caesar',
  mode: 'encrypt',
  params: { input: 'HALLO', shift: '3' },
  input: 'HALLO',
  output: 'KDOOR',
  owner: 'guest',
  synced: false,
})

beforeEach(async () => {
  await historyStore.clear()
  historyStore._reset()
})

describe('Verlauf (IndexedDB)', () => {
  it('speichert, sortiert neueste zuerst und bleibt nach Neuladen erhalten', async () => {
    await historyStore.put(entry('a', 1000))
    await historyStore.put(entry('b', 2000))
    expect(historyStore.getSnapshot().map((e) => e.id)).toEqual(['b', 'a'])
    historyStore._reset()
    expect(historyStore.getSnapshot()).toEqual([])
    await loadHistory()
    expect(historyStore.getSnapshot().map((e) => e.id)).toEqual(['b', 'a'])
  })

  it('aktualisiert Einträge mit gleicher ID', async () => {
    await historyStore.put(entry('a', 1000))
    await historyStore.put({ ...entry('a', 3000), output: 'NEU' })
    expect(historyStore.getSnapshot()).toHaveLength(1)
    expect(historyStore.getSnapshot()[0].output).toBe('NEU')
  })

  it('löscht einzelne Einträge und alles', async () => {
    await historyStore.put(entry('a', 1000))
    await historyStore.put(entry('b', 2000))
    await historyStore.remove('a')
    expect(historyStore.getSnapshot().map((e) => e.id)).toEqual(['b'])
    await historyStore.clear()
    historyStore._reset()
    await loadHistory()
    expect(historyStore.getSnapshot()).toEqual([])
  })
})
