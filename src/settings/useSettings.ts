import { useContext } from 'react'
import { SettingsContext } from './context'

export function useSettings() {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings braucht <SettingsProvider>')
  return ctx
}
