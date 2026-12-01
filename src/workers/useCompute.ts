import { useEffect, useState } from 'react'
import { compute } from './client'
import type { OpName, Ops } from './ops'

/**
 * Berechnet ein Ergebnis im Worker, mit Debounce. Veraltete Antworten werden verworfen.
 * args = null bedeutet: nichts berechnen.
 */
export function useCompute<K extends OpName>(op: K, args: Parameters<Ops[K]> | null, delay = 250) {
  const [state, setState] = useState<{ key: string; result: Awaited<ReturnType<Ops[K]>> } | null>(null)
  const key = args ? JSON.stringify(args) : ''

  useEffect(() => {
    if (!key) return
    let cancelled = false
    const timer = setTimeout(() => {
      compute(op, ...(JSON.parse(key) as Parameters<Ops[K]>)).then(
        (result) => !cancelled && setState({ key, result }),
        () => undefined,
      )
    }, delay)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [op, key, delay])

  const result = state && key ? state.result : null
  return { result, pending: !!key && state?.key !== key }
}
