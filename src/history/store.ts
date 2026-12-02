// Lokaler Verlauf in IndexedDB (Fallback: Arbeitsspeicher). Reaktiv über subscribe/getSnapshot.
import type { HistoryEntry } from './types'

const DB = 'codex'
const STORE = 'history'
const MAX_ENTRIES = 1000

let entries: HistoryEntry[] = []

// Entfernt zu löschende IDs (offline gesammelt)
const PENDING_KEY = 'codex.pendingDeletes'
export function getPendingDeletes(): string[] {
  try {
    return JSON.parse(localStorage.getItem(PENDING_KEY) ?? '[]') as string[]
  } catch {
    return []
  }
}
function addPendingDeletes(ids: string[]) {
  if (!ids.length) return
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify([...new Set([...getPendingDeletes(), ...ids])]))
  } catch {
    /* voll */
  }
}
export function clearPendingDeletes(ids?: string[]) {
  try {
    if (!ids) localStorage.removeItem(PENDING_KEY)
    else localStorage.setItem(PENDING_KEY, JSON.stringify(getPendingDeletes().filter((x) => !ids.includes(x))))
  } catch {
    /* egal */
  }
}
/** Steigt bei clearLocal: ein laufender Sync erkennt daran, dass er seine Ergebnisse verwerfen muss */
let epoch = 0
export const historyEpoch = () => epoch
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
        let t: IDBTransaction
        try {
          t = db.transaction(STORE, mode)
        } catch {
          // iOS: «Connection to Indexed Database server lost» → beim nächsten Mal neu öffnen
          dbPromise = null
          return resolve(undefined)
        }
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
    const e = entries.find((x) => x.id === id)
    entries = entries.filter((x) => x.id !== id)
    // Immer vormerken: der Eintrag kann gerade hochgeladen werden, ohne schon als «synced» markiert zu sein
    if (e) addPendingDeletes([id])
    emit()
    await tx('readwrite', (s) => s.delete(id))
  },

  /** Löscht die angegebenen Einträge (z. B. alle gefilterten), auch entfernt beim nächsten Sync. */
  async removeMany(ids: string[]) {
    const set = new Set(ids)
    addPendingDeletes(entries.filter((x) => set.has(x.id)).map((x) => x.id))
    entries = entries.filter((x) => !set.has(x.id))
    emit()
    await tx('readwrite', (s) => {
      for (const id of ids) s.delete(id)
    })
  },

  /** Alles lokal löschen (auch entfernt beim nächsten Sync). */
  async clear() {
    await historyStore.removeMany(entries.map((e) => e.id))
  },

  /** Nur das Gerät leeren, ohne entfernt zu löschen (z. B. beim Abmelden). */
  async clearLocal() {
    epoch++
    entries = []
    clearPendingDeletes()
    emit()
    await tx('readwrite', (s) => s.clear())
  },

  /** Nach dem Sync: Liste ersetzen und speichern */
  async replaceAll(next: HistoryEntry[]) {
    const keep = new Set(next.map((e) => e.id))
    const removed = entries.filter((e) => !keep.has(e.id)).map((e) => e.id)
    entries = next.slice(0, MAX_ENTRIES)
    emit()
    await tx('readwrite', (s) => {
      for (const id of removed) s.delete(id)
      for (const e of entries) s.put(e)
    })
  },

  /** Nur Einträge markieren, die seit dem Hochladen nicht mehr geändert wurden */
  async markSynced(uploaded: HistoryEntry[]) {
    const sent = new Map(uploaded.map((u) => [u.id, u]))
    const same = (a: HistoryEntry, b: HistoryEntry) => a.time === b.time && a.input === b.input && a.output === b.output && JSON.stringify(a.params) === JSON.stringify(b.params)
    const changed: HistoryEntry[] = []
    entries = entries.map((e) => {
      const u = sent.get(e.id)
      if (!u || e.synced || !same(e, u)) return e
      const n = { ...e, synced: true }
      changed.push(n)
      return n
    })
    emit()
    await tx('readwrite', (s) => {
      for (const e of changed) s.put(e)
    })
  },

  /** Nur für Tests */
  _reset() {
    entries = []
    loaded = false
    loading = null
  },
}
