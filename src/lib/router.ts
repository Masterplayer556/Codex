// Minimaler Hash-Router: #/pfad?a=1 – GitHub Pages liefert bei Reload kein 404.
import { useSyncExternalStore } from 'react'

export interface Route {
  path: string
  segments: string[]
  query: URLSearchParams
}

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#/, '') || '/'
  const [pathPart, queryPart = ''] = raw.split('?', 2)
  const path = '/' + pathPart.split('/').filter(Boolean).join('/')
  return { path, segments: path.split('/').filter(Boolean), query: new URLSearchParams(queryPart) }
}

export function href(path: string, query?: Record<string, string>): string {
  const q = query ? new URLSearchParams(query).toString() : ''
  return '#' + path + (q ? '?' + q : '')
}

export function navigate(path: string, query?: Record<string, string>): void {
  window.location.hash = href(path, query).slice(1)
}

function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

const getHash = () => window.location.hash

export function useHash(): string {
  return useSyncExternalStore(subscribe, getHash, () => '')
}
