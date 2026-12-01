// Lokaler Verlauf in IndexedDB (Fallback: Arbeitsspeicher). Reaktiv über subscribe/getSnapshot.
import type { HistoryEntry } from './types'

const DB = 'codex'
const STORE = 'history'
const MAX_ENTRIES = 1000

let entries: HistoryEntry[] = []
let loaded = false
let loading: Promise<void> | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

let dbPromise: Promise<IDBDatabase | null> | null = null
function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  dbPromise ??= new Promise((resolve) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => {
      const s = req.result.createObjectStore(STORE, { keyPath: 'id' })
      s.createIndex('time', 'time')
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => resolve(null)
    req.onblocked = () => resolve(null)
  })
  return dbPromise
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  return openDb().then(
    (db) =>
      new Promise((resolve) => {
        if (!db) return resolve(undefined)
        const t = db.transaction(STORE, mode)
        const req = fn(t.objectStore(STORE))
        t.oncomplete = () => resolve(req ? (req.result as T) : undefined)
        t.onerror = () => resolve(undefined)
        t.onabort = () => resolve(undefined)
      }),
  )
}

const sortDesc = (a: HistoryEntry[]) => a.sort((x, y) => y.time - x.time)

export function loadHistory(): Promise<void> {
  loading ??= tx<HistoryEntry[]>('readonly', (s) => s.getAll()).then((all) => {
    // Einträge, die während des Ladens dazukamen, behalten
    const byId = new Map((all ?? []).map((e) => [e.id, e]))
    for (const e of entries) byId.set(e.id, e)
    entries = sortDesc([...byId.values()])
    loaded = true
    emit()
  })
  return loading
}

export const historyStore = {
  subscribe(l: () => void) {
    listeners.add(l)
    if (!loaded) void loadHistory()
    return () => listeners.delete(l)
  },
  getSnapshot: () => entries,
  isLoaded: () => loaded,

  async put(e: HistoryEntry) {
    entries = sortDesc([e, ...entries.filter((x) => x.id !== e.id)])
    const removed = entries.slice(MAX_ENTRIES)
    entries = entries.slice(0, MAX_ENTRIES)
    emit()
    await tx('readwrite', (s) => {
      s.put(e)
      for (const r of removed) s.delete(r.id)
    })
  },

  async remove(id: string) {
    entries = entries.filter((x) => x.id !== id)
    emit()
    await tx('readwrite', (s) => s.delete(id))
  },

  async clear() {
    entries = []
    emit()
    await tx('readwrite', (s) => s.clear())
  },

  /** Nur für Tests */
  _reset() {
    entries = []
    loaded = false
    loading = null
  },
}
