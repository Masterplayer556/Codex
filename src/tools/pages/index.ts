import { lazy, type LazyExoticComponent, type ComponentType } from 'react'

/** Fertige Tool-Seiten (lazy). Alle anderen Tools zeigen bis zu ihrer Etappe einen Platzhalter. */
export const TOOL_PAGES: Record<string, LazyExoticComponent<ComponentType>> = {
  caesar: lazy(() => import('./CaesarPage')),
  vigenere: lazy(() => import('./VigenerePage')),
  pigpen: lazy(() => import('./PigpenPage')),
  morse: lazy(() => import('./MorsePage')),
  numbers: lazy(() => import('./NumbersPage')),
  scientific: lazy(() => import('./ScientificPage')),
  workbench: lazy(() => import('./WorkbenchPage')),
}

export const isToolReady = (id: string) => id in TOOL_PAGES
