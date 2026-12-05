import { useCallback, useEffect, useState } from 'react'
import { historyStore } from '../../history/store'
import type { HistoryEntry } from '../../history/types'
import { readJson, writeJson } from '../../lib/storage'
import { useSettings } from '../../settings/useSettings'

export interface CalcEntry {
  expr: string
  result: string
  exact?: string
  time: number
}

const KEY = 'codex.calc'
const MAX = 50

interface Stored {
  history: CalcEntry[]
  ans: number | null
  ansExact: string | null
}

const DEFAULT: Stored = { history: [], ans: null, ansExact: null }

/** Beim Abmelden: Rechner-Verlauf und Ans vom Gerät entfernen */
export function resetCalcStore() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* egal */
  }
}

/**
 * Rechner-Liste aus dem Verlauf (im Konto gesichert): eigene Rechnungen, neueste zuerst.
 * So ist sie nach einer Neuinstallation (oder nach Ab- und Anmelden) wieder da.
 */
export function calcFromHistory(entries: readonly HistoryEntry[]): CalcEntry[] {
  return entries
    .filter((e) => e.tool === 'scientific' && e.owner === 'me' && e.input.trim() && e.output.trim())
    .sort((a, b) => b.time - a.time)
    .slice(0, MAX)
    .map((e) => ({ expr: e.input, result: e.output, time: e.time }))
}

function hasStored(): boolean {
  try {
    return localStorage.getItem(KEY) !== null
  } catch {
    return true
  }
}

/** Rechner-Zustand, der über Sitzungen erhalten bleibt. «Exakt» ist eine Einstellung (im Konto gesichert). */
export function useCalcStore() {
  const { settings, update } = useSettings()
  const [state, setState] = useState<Stored>(() => {
    const { history, ans, ansExact } = readJson(KEY, DEFAULT)
    return { history, ans, ansExact }
  })
  // Noch nie auf diesem Gerät gerechnet (frisch installiert): Liste aus dem Verlauf füllen, sobald er da ist
  const [fresh] = useState(() => !hasStored())
  useEffect(() => {
    if (!fresh) return
    let done = false
    const fill = () => {
      if (done || hasStored()) return
      const history = calcFromHistory(historyStore.getSnapshot())
      if (!history.length) return
      done = true
      setState((s) => {
        if (s.history.length) return s
        const next = { ...s, history }
        writeJson(KEY, next)
        return next
      })
    }
    fill()
    const unsubscribe = historyStore.subscribe(fill)
    return () => {
      unsubscribe()
    }
  }, [fresh])

  const save = useCallback(
    (patch: Partial<Stored & { exact: boolean }>) => {
      const { exact, ...rest } = patch
      if (exact !== undefined) update({ calcExact: exact })
      if (!Object.keys(rest).length) return
      setState((s) => {
        const next = { ...s, ...rest }
        writeJson(KEY, next)
        return next
      })
    },
    [update],
  )
  const add = useCallback(
    (e: CalcEntry, ans: number | null, ansExact: string | null) =>
      setState((s) => {
        const next = { ...s, history: [e, ...s.history].slice(0, MAX), ans, ansExact }
        writeJson(KEY, next)
        return next
      }),
    [],
  )
  return { ...state, exact: settings.calcExact, save, add }
}
