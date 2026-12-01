import { ArrowLeftRight, Calculator, Clock, Layers, Lock, Search, Settings, User, type LucideIcon } from 'lucide-react'
import type { MessageKey } from '../i18n/de'

export interface NavItem {
  id: string
  path: string
  label: MessageKey
  icon: LucideIcon
}

export const NAV_MAIN: NavItem[] = [
  { id: 'home', path: '/', label: 'nav.home', icon: Search },
  { id: 'decoder', path: '/decoder', label: 'nav.decoder', icon: Lock },
  { id: 'convert', path: '/convert', label: 'nav.convert', icon: ArrowLeftRight },
  { id: 'calc', path: '/calc/scientific', label: 'nav.calc', icon: Calculator },
  { id: 'workbench', path: '/workbench', label: 'nav.workbench', icon: Layers },
  { id: 'history', path: '/history', label: 'nav.history', icon: Clock },
]

export const NAV_BOTTOM: NavItem[] = [
  { id: 'settings', path: '/settings', label: 'nav.settings', icon: Settings },
  { id: 'account', path: '/account', label: 'nav.account', icon: User },
]

/** Welcher Leisten-Punkt ist für diesen Pfad aktiv? */
export function activeNavId(segments: string[]): string {
  return segments[0] ?? 'home'
}
