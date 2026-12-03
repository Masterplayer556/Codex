import { ArrowLeftRight, Calculator, Clock, Home, Layers, Lock, MoreHorizontal, NotebookPen, Settings, User, type LucideIcon } from 'lucide-react'
import type { MessageKey } from '../i18n/de'

export interface NavItem {
  id: string
  path: string
  label: MessageKey
  /** Kürzere Beschriftung in der Leiste (schmale Handys) */
  short?: MessageKey
  icon: LucideIcon
}

/** Tabs der Glas-Leiste (dazu kommt «Mehr») */
export const NAV_TABS: NavItem[] = [
  { id: 'home', path: '/', label: 'nav.home', icon: Home },
  { id: 'decoder', path: '/decoder', label: 'nav.decoder', icon: Lock },
  { id: 'convert', path: '/convert', label: 'nav.convert', short: 'nav.tab.convert', icon: ArrowLeftRight },
  { id: 'calc', path: '/calc/scientific', label: 'nav.calc', short: 'nav.tab.calc', icon: Calculator },
]

/** Schnellzugriffe im «Mehr»-Tab */
export const NAV_MORE: NavItem[] = [
  { id: 'workbench', path: '/workbench', label: 'nav.workbench', icon: Layers },
  { id: 'history', path: '/history', label: 'nav.history', icon: Clock },
  { id: 'cases', path: '/cases', label: 'nav.cases', icon: NotebookPen },
  { id: 'settings', path: '/settings', label: 'nav.settings', icon: Settings },
  { id: 'account', path: '/account', label: 'nav.account', icon: User },
]

export const MORE_ID = 'more'

/** «Mehr» ist ein eigener Tab mit Seite */
export const MORE_TAB: NavItem = { id: MORE_ID, path: '/more', label: 'nav.more', icon: MoreHorizontal }

/** Welcher Tab ist für diesen Pfad aktiv? Alles ausser den vier Tabs gehört zu «Mehr». */
export function activeNavId(segments: string[]): string {
  const first = segments[0] ?? 'home'
  return NAV_TABS.some((n) => n.id === first) ? first : MORE_ID
}

export type AreaKey = 'decoder' | 'convert' | 'calc' | 'workbench' | 'history'

/** Farbbereich der Seite (steuert Akzent- und Anzeigefarbe) */
export function areaOf(segments: string[]): AreaKey | undefined {
  const first = segments[0]
  return first === 'decoder' || first === 'convert' || first === 'calc' || first === 'workbench' || first === 'history' ? first : undefined
}
