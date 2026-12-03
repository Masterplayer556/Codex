// «Zuletzt benutzt»: die letzten geöffneten Tools (nur lokal, keine Inhalte).
import { useSyncExternalStore } from 'react'
import { TOOLS, type ToolDef } from './registry'

const KEY = 'codex.recentTools'
const MAX = 8
const listeners = new Set<() => void>()
let cache: string[] | null = null

function read(): string[] {
  if (cache) return cache
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    cache = Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : []
  } catch {
    cache = []
  }
  return cache
}

export function pushRecent(id: string): void {
  if (!TOOLS.some((t) => t.id === id)) return
  const list = read()
  if (list[0] === id) return
  cache = [id, ...list.filter((x) => x !== id)].slice(0, MAX)
  try {
    localStorage.setItem(KEY, JSON.stringify(cache))
  } catch {
    // Speicher voll oder gesperrt: nur für diese Sitzung merken
  }
  listeners.forEach((l) => l())
}

export function clearRecent(): void {
  cache = []
  try {
    localStorage.removeItem(KEY)
  } catch {
    // egal
  }
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Zuletzt benutzte Tools, neuestes zuerst */
export function useRecent(): ToolDef[] {
  const ids = useSyncExternalStore(subscribe, read, read)
  return ids.map((id) => TOOLS.find((t) => t.id === id)).filter((t): t is ToolDef => !!t)
}

/** Nur für Tests */
export function _resetRecent(): void {
  cache = null
}
