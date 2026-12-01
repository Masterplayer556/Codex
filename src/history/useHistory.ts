import { useEffect, useRef, useSyncExternalStore } from 'react'
import { useSettings } from '../settings/useSettings'
import { historyStore } from './store'
import { newId, type HistoryEntry } from './types'

export function useHistory(): HistoryEntry[] {
  return useSyncExternalStore(historyStore.subscribe, historyStore.getSnapshot, historyStore.getSnapshot)
}

/** Wird gerade gespeichert? (Gast: nur mit Schalter «Verlauf speichern») */
export function useHistoryEnabled(): boolean {
  return useSettings().settings.guestSaveHistory
}

export function saveEntry(e: Omit<HistoryEntry, 'id' | 'time' | 'owner' | 'synced'> & { id?: string }) {
  return historyStore.put({ id: e.id ?? newId(), time: Date.now(), owner: 'guest', synced: false, ...e })
}

interface Recording {
  tool: string
  mode: string
  input: string
  output: string
  params: Record<string, string>
}

/**
 * Speichert die Arbeit in einem Tool automatisch, sobald man kurz aufhört zu tippen.
 * Pro Besuch und Modus entsteht ein Eintrag, der beim Weitertippen aktualisiert wird.
 */
export function useHistoryRecorder(r: Recording, delay = 1500) {
  const enabled = useHistoryEnabled()
  const session = useRef<{ id: string; mode: string } | null>(null)
  // Beim Öffnen aus dem Verlauf (gleicher Inhalt) keinen doppelten Eintrag anlegen
  const initial = useRef(JSON.stringify([r.mode, r.input]))
  const key = JSON.stringify(r)

  useEffect(() => {
    if (!enabled) return
    const rec = JSON.parse(key) as Recording
    if (!rec.input.trim() || !rec.output.trim()) {
      session.current = null
      return
    }
    if (JSON.stringify([rec.mode, rec.input]) === initial.current) return
    const timer = setTimeout(() => {
      if (!session.current || session.current.mode !== rec.mode) session.current = { id: newId(), mode: rec.mode }
      void saveEntry({ id: session.current.id, ...rec })
    }, delay)
    return () => clearTimeout(timer)
  }, [enabled, key, delay])
}
