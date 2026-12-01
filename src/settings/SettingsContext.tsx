import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { readJson, writeJson } from '../lib/storage'
import { SettingsContext } from './context'
import { applyDocumentSettings, defaultSettings, SETTINGS_KEY, type Settings } from './settings'

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => readJson(SETTINGS_KEY, defaultSettings()))

  useEffect(() => {
    applyDocumentSettings(settings)
    writeJson(SETTINGS_KEY, settings)
  }, [settings])

  const update = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), [])
  const value = useMemo(() => ({ settings, update }), [settings, update])
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}
