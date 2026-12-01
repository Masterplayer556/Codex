// Sync des Verlaufs mit Supabase: hochladen, löschen, herunterladen. Offline wird alles gesammelt und später nachgeholt.
import { getClient } from '../account/client'
import { getAccount } from '../account/store'
import { canUpload, fromRow, mergeRemote, toRow, type HistoryRow, type RemoteHistory } from './remote'
import { clearPendingDeletes, getPendingDeletes, historyStore, loadHistory } from './store'

const PULL_LIMIT = 500

async function supabaseRemote(): Promise<RemoteHistory | null> {
  const client = await getClient()
  if (!client) return null
  return {
    upsert: async (rows) => !(await client.from('codex_history').upsert(rows)).error,
    list: async (limit) => {
      const { data, error } = await client
        .from('codex_history')
        .select('id, owner, created_at, tool, mode, params, input, output')
        .order('created_at', { ascending: false })
        .limit(limit)
      return error ? null : (data as HistoryRow[])
    },
    remove: async (ids) => !(await client.from('codex_history').delete().in('id', ids)).error,
  }
}

export interface SyncStatus {
  state: 'idle' | 'syncing' | 'ok' | 'offline' | 'error'
  lastSync: number | null
  pending: number
}

let status: SyncStatus = { state: 'idle', lastSync: null, pending: 0 }
const listeners = new Set<() => void>()
const setStatus = (s: Partial<SyncStatus>) => {
  status = { ...status, ...s }
  listeners.forEach((l) => l())
}
export const syncStore = {
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  getSnapshot: () => status,
}

export function pendingCount(): number {
  const a = getAccount()
  return historyStore.getSnapshot().filter((e) => !e.synced && canUpload(e, a)).length + getPendingDeletes().length
}

let running: Promise<void> | null = null

/** Ein Sync-Durchlauf. remote ist in Tests ersetzbar. */
export function syncNow(remote?: RemoteHistory): Promise<void> {
  running ??= (async () => {
    try {
      await runSync(remote ?? (await supabaseRemote()))
    } finally {
      running = null
    }
  })()
  return running
}

async function runSync(remote: RemoteHistory | null): Promise<void> {
  const a = getAccount()
  if (!remote || (a.status !== 'user' && a.status !== 'guest')) return
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    setStatus({ state: 'offline', pending: pendingCount() })
    return
  }
  setStatus({ state: 'syncing' })
  await loadHistory()

  // 1. Löschungen nachholen
  const deletes = getPendingDeletes()
  if (deletes.length) {
    if (await remote.remove(deletes)) clearPendingDeletes(deletes)
  }

  // 2. Hochladen
  const toPush = historyStore.getSnapshot().filter((e) => !e.synced && canUpload(e, a))
  let ok = true
  for (let i = 0; i < toPush.length; i += 100) {
    const batch = toPush.slice(i, i + 100)
    if (await remote.upsert(batch.map((e) => toRow(e, a.userId)))) await historyStore.markSynced(batch.map((e) => e.id))
    else ok = false
  }

  // 3. Herunterladen und zusammenführen
  const rows = await remote.list(PULL_LIMIT)
  if (rows) {
    const merged = mergeRemote(historyStore.getSnapshot(), rows.map(fromRow), rows.length < PULL_LIMIT)
    await historyStore.replaceAll(merged)
  } else ok = false

  setStatus({ state: ok ? 'ok' : 'error', lastSync: ok ? Date.now() : status.lastSync, pending: pendingCount() })
}

let timer: ReturnType<typeof setTimeout> | undefined
/** Sync bald ausführen (gebündelt) */
export function scheduleSync(delay = 1500) {
  clearTimeout(timer)
  timer = setTimeout(() => void syncNow(), delay)
}
