// Fall-Notizbuch (z. B. je Geocache «GC12345»): Notizen, Variablen und gesammelte Ergebnisse.
// Lokal gespeichert; angemeldet (auch als Gast) mit codex_cases synchronisiert.
import { getClient } from '../account/client'
import { getAccount } from '../account/store'
import { newId, type HistoryEntry } from '../history/types'

export interface CaseEntry {
  id: string
  time: number
  tool: string
  mode: string
  params: Record<string, string>
  input: string
  output: string
}

export interface Case {
  id: string
  name: string
  notes: string
  /** Variablen, z. B. «A=3 B=4» (für Koordinaten-Formeln) */
  vars: string
  entries: CaseEntry[]
  updatedAt: number
  synced: boolean
}

interface Stored {
  cases: Case[]
  deleted: string[]
}

export const CASE_LIMITS = { name: 100, notes: 20000, vars: 2000, entries: 200, text: 5000 }
const KEY = 'codex.cases'

function load(): Stored {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '') as Stored
    return { cases: s.cases ?? [], deleted: s.deleted ?? [] }
  } catch {
    return { cases: [], deleted: [] }
  }
}

let state: Stored = load()
const listeners = new Set<() => void>()
function commit(next: Stored) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* voll */
  }
  listeners.forEach((l) => l())
}

export const caseStore = {
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  getSnapshot: () => state.cases,
}

/** Zuletzt geändert zuerst */
const sorted = (cs: Case[]) => [...cs].sort((a, b) => b.updatedAt - a.updatedAt)

let syncTimer: ReturnType<typeof setTimeout> | undefined
function scheduleCaseSync(delay = 1500) {
  clearTimeout(syncTimer)
  syncTimer = setTimeout(() => void syncCases(), delay)
}

function update(id: string, fn: (c: Case) => Case, delay?: number) {
  const c = state.cases.find((x) => x.id === id)
  if (!c) return
  // updatedAt streng steigend: zwei Änderungen in derselben Millisekunde bleiben unterscheidbar
  const next = { ...fn(c), updatedAt: Math.max(Date.now(), c.updatedAt + 1), synced: false }
  commit({ ...state, cases: sorted([next, ...state.cases.filter((x) => x.id !== id)]) })
  scheduleCaseSync(delay)
}

export function createCase(name: string): Case {
  const clean = name.trim().slice(0, CASE_LIMITS.name)
  const existing = state.cases.find((c) => c.name.toLowerCase() === clean.toLowerCase())
  if (existing) return existing
  const c: Case = { id: newId(), name: clean, notes: '', vars: '', entries: [], updatedAt: Date.now(), synced: false }
  commit({ ...state, cases: sorted([c, ...state.cases]) })
  scheduleCaseSync(300)
  return c
}

export const renameCase = (id: string, name: string) => {
  const clean = name.trim().slice(0, CASE_LIMITS.name)
  if (clean) update(id, (c) => ({ ...c, name: clean }))
}
export const setCaseNotes = (id: string, notes: string) => update(id, (c) => ({ ...c, notes: notes.slice(0, CASE_LIMITS.notes) }))
export const setCaseVars = (id: string, vars: string) => update(id, (c) => ({ ...c, vars: vars.slice(0, CASE_LIMITS.vars) }))

/** Ergebnis (z. B. aus dem Verlauf) zum Fall hinzufügen; dasselbe Ergebnis nur einmal */
export function addToCase(id: string, e: Omit<HistoryEntry, 'owner' | 'synced'>) {
  const entry: CaseEntry = {
    id: e.id,
    time: e.time,
    tool: e.tool,
    mode: e.mode,
    params: e.params,
    input: e.input.slice(0, CASE_LIMITS.text),
    output: e.output.slice(0, CASE_LIMITS.text),
  }
  update(id, (c) => ({ ...c, entries: [entry, ...c.entries.filter((x) => x.id !== e.id)].slice(0, CASE_LIMITS.entries) }), 300)
}

export const removeFromCase = (id: string, entryId: string) => update(id, (c) => ({ ...c, entries: c.entries.filter((x) => x.id !== entryId) }), 300)

export function deleteCase(id: string) {
  const c = state.cases.find((x) => x.id === id)
  commit({ cases: state.cases.filter((x) => x.id !== id), deleted: c ? [...new Set([...state.deleted, id])] : state.deleted })
  scheduleCaseSync(300)
}

/** Zusammenführen: neuerer Stand gewinnt; lokal Ungesendetes bleibt. */
export function mergeCases(local: Case[], remote: Case[], deleted: string[]): Case[] {
  const byId = new Map(local.filter((c) => !c.synced).map((c) => [c.id, c]))
  for (const r of remote) {
    if (deleted.includes(r.id)) continue
    const l = byId.get(r.id)
    if (!l || r.updatedAt > l.updatedAt) byId.set(r.id, r)
  }
  return sorted([...byId.values()])
}

interface Row {
  id: string
  name: string
  notes: string
  vars: string
  entries: CaseEntry[]
  updated_at: string
}

let running: Promise<void> | null = null
let again = false
export function syncCases(): Promise<void> {
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    try {
      const a = getAccount()
      if ((a.status !== 'user' && a.status !== 'guest') || (typeof navigator !== 'undefined' && !navigator.onLine)) return
      const client = await getClient()
      if (!client) return
      const toDelete = [...state.deleted]
      if (toDelete.length) {
        const { error } = await client.from('codex_cases').delete().in('id', toDelete)
        if (!error) commit({ ...state, deleted: state.deleted.filter((id) => !toDelete.includes(id)) })
      }
      const unsynced = state.cases.filter((c) => !c.synced)
      if (unsynced.length) {
        const { error } = await client.from('codex_cases').upsert(
          unsynced.map((c) => ({
            id: c.id,
            user_id: a.userId,
            name: c.name,
            notes: c.notes,
            vars: c.vars,
            entries: c.entries,
            updated_at: new Date(c.updatedAt).toISOString(),
          })),
        )
        if (!error) {
          const sent = new Map(unsynced.map((c) => [c.id, c.updatedAt]))
          commit({ ...state, cases: state.cases.map((c) => (sent.get(c.id) === c.updatedAt ? { ...c, synced: true } : c)) })
        }
      }
      const { data, error } = await client.from('codex_cases').select('id, name, notes, vars, entries, updated_at')
      if (error || !data) return
      const remote = (data as Row[]).map((r) => ({
        id: r.id,
        name: r.name,
        notes: r.notes ?? '',
        vars: r.vars ?? '',
        entries: r.entries ?? [],
        updatedAt: Date.parse(r.updated_at),
        synced: true,
      }))
      commit({ ...state, cases: mergeCases(state.cases, remote, state.deleted) })
    } finally {
      running = null
      if (again) {
        again = false
        void syncCases()
      }
    }
  })()
  return running
}

/** Fälle vom Gerät entfernen (Abmelden, Tests) */
export function _resetCases() {
  clearTimeout(syncTimer)
  commit({ cases: [], deleted: [] })
}
