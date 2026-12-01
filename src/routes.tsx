import { lazy, type ReactNode } from 'react'
import type { Route } from './lib/router'
import Home from './pages/Home'
import { findTool, type AreaId } from './tools/registry'

// Alles ausser der Startseite wird erst bei Bedarf geladen
const AreaPage = lazy(() => import('./pages/AreaPage'))
const ToolPlaceholder = lazy(() => import('./pages/ToolPlaceholder'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const InfoPage = lazy(() => import('./pages/InfoPage'))
const NotFound = lazy(() => import('./pages/NotFound'))

const AREA_IDS: AreaId[] = ['decoder', 'convert', 'calc']

export function renderRoute(route: Route): ReactNode {
  const [first, second, ...rest] = route.segments
  if (!first) return <Home />
  if (rest.length > 0) return <NotFound />

  if ((AREA_IDS as string[]).includes(first)) {
    if (!second) return <AreaPage area={first as AreaId} />
    const tool = findTool(first, second)
    return tool ? <ToolPlaceholder key={tool.id} tool={tool} /> : <NotFound />
  }
  if (second) return <NotFound />

  switch (first) {
    case 'workbench':
      return <InfoPage title="nav.workbench" text="workbench.soon" />
    case 'history':
      return <InfoPage title="history.title" text="history.soon" />
    case 'settings':
      return <SettingsPage />
    case 'account':
      return <InfoPage title="account.title" text="account.soon" />
    default:
      return <NotFound />
  }
}
