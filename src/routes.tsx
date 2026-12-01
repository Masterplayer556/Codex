import { lazy, type ReactNode } from 'react'
import type { Route } from './lib/router'
import Home from './pages/Home'
import { TOOL_PAGES } from './tools/pages'
import { findTool, type AreaId } from './tools/registry'

// Alles ausser der Startseite wird erst bei Bedarf geladen
const AreaPage = lazy(() => import('./pages/AreaPage'))
const ToolPlaceholder = lazy(() => import('./pages/ToolPlaceholder'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const InfoPage = lazy(() => import('./pages/InfoPage'))
const NotFound = lazy(() => import('./pages/NotFound'))
const HistoryPage = lazy(() => import('./pages/HistoryPage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))


const AREA_IDS: AreaId[] = ['decoder', 'convert', 'calc']

/** key: neu aufbauen, wenn sich Pfad oder Startwerte (Query) ändern */
export function renderRoute(route: Route, key = route.path): ReactNode {
  const [first, second, ...rest] = route.segments
  if (!first) return <Home />
  if (rest.length > 0) return <NotFound />

  if ((AREA_IDS as string[]).includes(first)) {
    if (!second) return <AreaPage area={first as AreaId} />
    const tool = findTool(first, second)
    if (!tool) return <NotFound />
    const Page = TOOL_PAGES[tool.id]
    return Page ? <Page key={key} /> : <ToolPlaceholder key={tool.id} tool={tool} />
  }
  if (second) return <NotFound />

  switch (first) {
    case 'workbench':
      return <InfoPage title="nav.workbench" text="workbench.soon" />
    case 'history':
      return <HistoryPage />
    case 'settings':
      return <SettingsPage />
    case 'account':
      return <AccountPage />
    default:
      return <NotFound />
  }
}
