import { useEffect, useState } from 'react'
import { AbortError, computeWith } from './client'
import type { OpName, Ops } from './ops'

type State<K extends OpName> = { key: string; result?: Awaited<ReturnType<Ops[K]>>; error?: string }

/**
 * Berechnet ein Ergebnis im Worker, mit Debounce. Eine neue Eingabe (oder das Verlassen der Seite) bricht die
 * laufende Aufgabe ab – bei langen Suchen wird der Worker dafür wirklich beendet. args = null: nichts berechnen.
 */
export function useCompute<K extends OpName>(op: K, args: Parameters<Ops[K]> | null, delay = 250) {
  const [state, setState] = useState<State<K> | null>(null)
  const [progress, setProgress] = useState<{ key: string; value: unknown } | null>(null)
  const key = args ? JSON.stringify(args) : ''

  useEffect(() => {
    if (!key) return
    const ctrl = new AbortController()
    const timer = setTimeout(() => {
      computeWith({ signal: ctrl.signal, onProgress: (value) => setProgress({ key, value }) }, op, ...(JSON.parse(key) as Parameters<Ops[K]>)).then(
        (result) => !ctrl.signal.aborted && setState({ key, result }),
        (e: Error) => !ctrl.signal.aborted && !(e instanceof AbortError) && setState({ key, error: e.message || 'error' }),
      )
    }, delay)
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [op, key, delay])

  // Nur das Ergebnis genau dieser Eingabe zurückgeben (nie ein veraltetes)
  const current = state && key && state.key === key ? state : null
  return {
    result: (current?.result ?? null) as Awaited<ReturnType<Ops[K]>> | null,
    error: current?.error ?? null,
    pending: !!key && !current,
    /** Letztes fertiges Ergebnis, auch wenn es zu einer älteren Eingabe gehört (gegen Flackern beim Tippen) */
    latest: (state?.result ?? null) as Awaited<ReturnType<Ops[K]>> | null,
    progress: progress && progress.key === key && !current ? progress.value : null,
  }
}
