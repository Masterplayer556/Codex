import { createContext } from 'react'
import type { Settings } from './settings'

export interface SettingsApi {
  settings: Settings
  update: (patch: Partial<Settings>) => void
}

export const SettingsContext = createContext<SettingsApi | null>(null)
