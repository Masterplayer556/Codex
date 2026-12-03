// Verbindet die Haupt-Eingabe einer Tool-Seite mit der Ausgabe-Karte («Als Eingabe übernehmen»),
// ohne dass jede Seite das selbst verdrahten muss. Es ist immer nur eine Tool-Seite sichtbar.
import { useSyncExternalStore } from 'react'

type Setter = (v: string) => void
let current: Setter | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** Haupt-Eingabe anmelden; liefert die Abmeldung */
export function registerMainInput(fn: Setter): () => void {
  current = fn
  emit()
  return () => {
    if (current === fn) {
      current = null
      emit()
    }
  }
}

export function useMainInput(): Setter | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
    () => null,
  )
}
