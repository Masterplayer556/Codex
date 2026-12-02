import { useEffect, useRef } from 'react'
import { historyStore } from '../history/store'
import { scheduleSync, syncNow } from '../history/sync'
import { useSettings } from '../settings/useSettings'
import { getClient } from './client'
import { ensureGuestSession, signOutLocal, startAccount } from './store'
import { useAccount } from './useAccount'

/** Unsichtbar: startet Konto und Sync im Hintergrund. */
export function AccountSync() {
  const account = useAccount()
  const { settings, update } = useSettings()

  // Nach dem ersten Bild starten
  useEffect(() => {
    const id = setTimeout(() => void startAccount(), 300)
    return () => clearTimeout(id)
  }, [])

  // Gast-Sitzung je nach Schalter «Verlauf speichern»
  const guestOn = settings.guestSaveHistory
  useEffect(() => {
    if (account.status === 'signedOut' && guestOn) void ensureGuestSession()
    if (account.status === 'guest' && !guestOn) {
      void signOutLocal().then(() => historyStore.clearLocal())
    }
  }, [account.status, guestOn])

  // Sync bei Anmeldung, online, sichtbar und jede Minute
  const signedIn = account.status === 'user' || account.status === 'guest'
  const userId = signedIn ? account.userId : null
  useEffect(() => {
    if (!userId) return
    void syncNow()
    const onOnline = () => void syncNow()
    const onVisible = () => document.visibilityState === 'visible' && scheduleSync(200)
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onVisible)
    const interval = setInterval(() => document.visibilityState === 'visible' && void syncNow(), 60_000)
    return () => {
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisible)
      clearInterval(interval)
    }
  }, [userId])

  // Hauptkonto: alte Codex-Gäste aufräumen (höchstens einmal am Tag, nur markierte Gäste ohne Einträge, siehe Migration)
  const isAdmin = account.status === 'user' && account.isAdmin
  useEffect(() => {
    if (!isAdmin) return
    const KEY = 'codex.guestCleanup'
    const last = Number(localStorage.getItem(KEY) ?? 0)
    if (Date.now() - last < 24 * 60 * 60 * 1000) return
    void getClient().then(async (client) => {
      if (!client) return
      const { error } = await client.rpc('codex_cleanup_guests')
      if (!error) localStorage.setItem(KEY, String(Date.now()))
    })
  }, [isAdmin])

  // Einstellungen im Konto speichern: beim Anmelden laden, danach Änderungen hochladen
  const accountUserId = account.status === 'user' ? account.userId : null
  const loadedFor = useRef<string | null>(null)
  useEffect(() => {
    if (!accountUserId) {
      loadedFor.current = null
      return
    }
    let alive = true
    void getClient().then(async (client) => {
      if (!client) return
      const { data } = await client.from('codex_settings').select('settings').eq('user_id', accountUserId).maybeSingle()
      if (!alive) return
      if (data?.settings) update(data.settings as Partial<typeof settings>)
      loadedFor.current = accountUserId
    })
    return () => {
      alive = false
    }
    // update ist stabil
  }, [accountUserId, update])

  const settingsJson = JSON.stringify(settings)
  useEffect(() => {
    if (!accountUserId || loadedFor.current !== accountUserId) return
    const id = setTimeout(() => {
      void getClient().then((client) =>
        client?.from('codex_settings').upsert({ user_id: accountUserId, settings: JSON.parse(settingsJson), updated_at: new Date().toISOString() }),
      )
    }, 1500)
    return () => clearTimeout(id)
  }, [accountUserId, settingsJson])

  return null
}
