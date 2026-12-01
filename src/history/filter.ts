import type { HistoryEntry } from './types'

export type Period = 'all' | 'today' | 'week' | 'month'
export type OwnerFilter = 'all' | 'me' | 'guest'

export interface HistoryFilter {
  text: string
  tool: string
  period: Period
  owner: OwnerFilter
}

export const EMPTY_FILTER: HistoryFilter = { text: '', tool: 'all', period: 'all', owner: 'all' }

function periodStart(p: Period, now: Date): number {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  if (p === 'today') return start.getTime()
  if (p === 'week') return start.getTime() - 6 * 86400000
  if (p === 'month') return start.getTime() - 29 * 86400000
  return -Infinity
}

/** Suche in Eingabe, Ergebnis und Tool-Bezeichnung (ohne Gross/klein) plus Filter. */
export function filterHistory(entries: HistoryEntry[], f: HistoryFilter, label: (e: HistoryEntry) => string, now = new Date()): HistoryEntry[] {
  const q = f.text.trim().toLowerCase()
  const from = periodStart(f.period, now)
  return entries.filter(
    (e) =>
      (f.tool === 'all' || e.tool === f.tool) &&
      (f.owner === 'all' || e.owner === f.owner) &&
      e.time >= from &&
      (!q || e.input.toLowerCase().includes(q) || e.output.toLowerCase().includes(q) || label(e).toLowerCase().includes(q)),
  )
}
