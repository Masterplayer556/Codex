import { useCallback, useState } from 'react'
import { readJson, writeJson } from '../../lib/storage'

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
  exact: boolean
  ans: number | null
  ansExact: string | null
}

const DEFAULT: Stored = { history: [], exact: false, ans: null, ansExact: null }

/** Beim Abmelden: Rechner-Verlauf und Ans vom Gerät entfernen */
export function resetCalcStore() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* egal */
  }
}

/** Rechner-Zustand, der über Sitzungen erhalten bleibt (lokal). */
export function useCalcStore() {
  const [state, setState] = useState<Stored>(() => readJson(KEY, DEFAULT))
  const save = useCallback((patch: Partial<Stored>) => {
    setState((s) => {
      const next = { ...s, ...patch }
      writeJson(KEY, next)
      return next
    })
  }, [])
  const add = useCallback(
    (e: CalcEntry, ans: number | null, ansExact: string | null) =>
      setState((s) => {
        const next = { ...s, history: [e, ...s.history].slice(0, MAX), ans, ansExact }
        writeJson(KEY, next)
        return next
      }),
    [],
  )
  return { ...state, save, add }
}
