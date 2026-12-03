// Werkbank-Rezepte: lokal gespeichert, im Konto (nicht als Gast) mit codex_recipes synchronisiert.
import { getClient } from '../account/client'
import { getAccount } from '../account/store'
import { newId } from '../history/types'
import type { Step } from './ops'

export interface Recipe {
  id: string
  name: string
  steps: Step[]
  updatedAt: number
  synced: boolean
}

interface Stored {
  recipes: Recipe[]
  deleted: string[]
}

const KEY = 'codex.recipes'

function load(): Stored {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '') as Stored
    return { recipes: s.recipes ?? [], deleted: s.deleted ?? [] }
  } catch {
    return { recipes: [], deleted: [] }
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

export const recipeStore = {
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  getSnapshot: () => state.recipes,
}

const sorted = (rs: Recipe[]) => [...rs].sort((a, b) => a.name.localeCompare(b.name, 'de'))

export function saveRecipe(name: string, steps: Step[]): Recipe {
  const existing = state.recipes.find((r) => r.name.trim().toLowerCase() === name.trim().toLowerCase())
  const r: Recipe = { id: existing?.id ?? newId(), name: name.trim().slice(0, 100), steps, updatedAt: Date.now(), synced: false }
  commit({ ...state, recipes: sorted([r, ...state.recipes.filter((x) => x.id !== r.id)]) })
  void syncRecipes()
  return r
}

export function deleteRecipe(id: string) {
  const r = state.recipes.find((x) => x.id === id)
  // Immer vormerken: auch ein lokal geändertes (synced=false) Rezept kann schon auf dem Server liegen
  commit({ recipes: state.recipes.filter((x) => x.id !== id), deleted: r ? [...new Set([...state.deleted, id])] : state.deleted })
  void syncRecipes()
}

/** Zusammenführen: neuerer Stand gewinnt; lokal Ungesendetes bleibt. */
export function mergeRecipes(local: Recipe[], remote: Recipe[], deleted: string[]): Recipe[] {
  const byId = new Map(local.filter((r) => !r.synced).map((r) => [r.id, r]))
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
  steps: Step[]
  updated_at: string
}

let running: Promise<void> | null = null
let again = false
export function syncRecipes(): Promise<void> {
  // Läuft schon ein Durchgang, danach noch einen anhängen (sonst bleibt eine neue Änderung liegen)
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    try {
      const a = getAccount()
      if (a.status !== 'user' || (typeof navigator !== 'undefined' && !navigator.onLine)) return
      const client = await getClient()
      if (!client) return
      const toDelete = [...state.deleted]
      if (toDelete.length) {
        const { error } = await client.from('codex_recipes').delete().in('id', toDelete)
        // nur die gesendeten entfernen; während der Anfrage Dazugekommene bleiben vorgemerkt
        if (!error) commit({ ...state, deleted: state.deleted.filter((id) => !toDelete.includes(id)) })
      }
      const unsynced = state.recipes.filter((r) => !r.synced)
      if (unsynced.length) {
        const { error } = await client.from('codex_recipes').upsert(
          unsynced.map((r) => ({ id: r.id, user_id: a.userId, name: r.name, steps: r.steps, updated_at: new Date(r.updatedAt).toISOString() })),
        )
        if (!error) {
          // nur markieren, was seitdem nicht neu gespeichert wurde (gleicher Zeitstempel)
          const sent = new Map(unsynced.map((r) => [r.id, r.updatedAt]))
          commit({ ...state, recipes: state.recipes.map((r) => (sent.get(r.id) === r.updatedAt ? { ...r, synced: true } : r)) })
        }
      }
      const { data, error } = await client.from('codex_recipes').select('id, name, steps, updated_at')
      if (error || !data) return
      const remote = (data as Row[]).map((r) => ({ id: r.id, name: r.name, steps: r.steps, updatedAt: Date.parse(r.updated_at), synced: true }))
      commit({ ...state, recipes: mergeRecipes(state.recipes, remote, state.deleted) })
    } finally {
      running = null
      if (again) {
        again = false
        void syncRecipes()
      }
    }
  })()
  return running
}

/** Rezepte vom Gerät entfernen (Abmelden, Tests) */
export function _resetRecipes() {
  commit({ recipes: [], deleted: [] })
}
