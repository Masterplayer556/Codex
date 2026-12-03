import { lazy, type ReactNode } from 'react'
import type { Route } from './lib/router'
import Home from './pages/Home'
import { TOOL_PAGES } from './tools/pages'
import { AREAS, findTool, type AreaId } from './tools/registry'

// Alles ausser der Startseite wird erst bei Bedarf geladen
const AreaPage = lazy(() => import('./pages/AreaPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const NotFound = lazy(() => import('./pages/NotFound'))
const HistoryPage = lazy(() => import('./pages/HistoryPage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))
const MorePage = lazy(() => import('./pages/MorePage'))
const CasesPage = lazy(() => import('./pages/CasesPage'))


/** Bereiche mit Übersichtsseite (die Werkbank ist selbst ein Tool) */
const AREA_IDS: AreaId[] = AREAS.filter((a) => a.id !== 'workbench').map((a) => a.id)

/** key: neu aufbauen, wenn sich Pfad oder Startwerte (Query) ändern */
export function renderRoute(route: Route, key = route.path): ReactNode {
  const [first, second, ...rest] = route.segments
  if (!first) return <Home key={key} />
  if (rest.length > 0) return <NotFound />

  if ((AREA_IDS as string[]).includes(first)) {
    if (!second) return <AreaPage area={first as AreaId} />
    const tool = findTool(first, second)
    if (!tool) return <NotFound />
    const Page = TOOL_PAGES[tool.id]
    return Page ? <Page key={key} /> : <NotFound />
  }
  if (second) return <NotFound />

  switch (first) {
    case 'workbench': {
      const Wb = TOOL_PAGES.workbench
      return <Wb key={key} />
    }
    case 'history':
      return <HistoryPage />
    case 'settings':
      return <SettingsPage />
    case 'account':
      return <AccountPage />
    case 'more':
      return <MorePage />
    case 'cases':
      return <CasesPage key={key} />
    default:
      return <NotFound />
  }
}
