// Abbildung zwischen lokalem Verlauf und der Tabelle codex_history.
import type { AccountState } from '../account/store'
import type { HistoryEntry } from './types'

export interface HistoryRow {
  id: string
  user_id?: string
  owner: 'guest' | 'me'
  created_at: string
  tool: string
  mode: string
  params: Record<string, string>
  input: string
  output: string
}

/** Schnittstelle zur Datenbank (in Tests ersetzbar) */
export interface RemoteHistory {
  upsert: (rows: HistoryRow[]) => Promise<boolean>
  list: (limit: number) => Promise<HistoryRow[] | null>
  remove: (ids: string[]) => Promise<boolean>
}

export function toRow(e: HistoryEntry, userId: string): HistoryRow {
  return {
    id: e.id,
    user_id: userId,
    owner: e.owner,
    created_at: new Date(e.time).toISOString(),
    tool: e.tool,
    mode: e.mode,
    params: e.params,
    input: e.input.slice(0, 20000),
    output: e.output.slice(0, 20000),
  }
}

export function fromRow(r: HistoryRow): HistoryEntry {
  return {
    id: r.id,
    time: Date.parse(r.created_at),
    tool: r.tool,
    mode: r.mode,
    params: r.params ?? {},
    input: r.input,
    output: r.output,
    owner: r.owner,
    synced: true,
  }
}

/** Darf diese Sitzung den Eintrag hochladen? (entspricht den RLS-Regeln) */
export function canUpload(e: HistoryEntry, a: AccountState): boolean {
  if (a.status === 'user') return a.isAdmin
  if (a.status === 'guest') return e.owner === 'guest'
  return false
}

/** Besitzer neuer Einträge: «me» nur im Hauptkonto */
export const ownerFor = (a: AccountState): 'me' | 'guest' => (a.status === 'user' && a.isAdmin ? 'me' : 'guest')

/**
 * Führt lokale und entfernte Einträge zusammen.
 * - Lokale, noch nicht hochgeladene Einträge haben Vorrang.
 * - Hochgeladene Einträge, die entfernt fehlen (im abgedeckten Zeitraum), wurden anderswo gelöscht.
 */
export function mergeRemote(local: HistoryEntry[], remote: HistoryEntry[], complete: boolean): HistoryEntry[] {
  const byId = new Map(local.map((e) => [e.id, e]))
  const remoteIds = new Set(remote.map((r) => r.id))
  const oldest = remote.length ? Math.min(...remote.map((r) => r.time)) : Infinity
  for (const e of local) {
    if (e.synced && !remoteIds.has(e.id) && (complete || e.time >= oldest)) byId.delete(e.id)
  }
  for (const r of remote) {
    const l = byId.get(r.id)
    if (!l || l.synced) byId.set(r.id, r)
  }
  return [...byId.values()].sort((a, b) => b.time - a.time)
}
