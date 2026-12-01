import { useMemo } from 'react'
import { useSettings } from '../settings/useSettings'
import { translator } from './i18n'

export function useT() {
  const { settings } = useSettings()
  return useMemo(() => translator(settings.lang), [settings.lang])
}
