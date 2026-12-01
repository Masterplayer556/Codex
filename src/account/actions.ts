import { historyStore } from '../history/store'
import { syncNow } from '../history/sync'
import { readJson } from '../lib/storage'
import { defaultSettings, SETTINGS_KEY } from '../settings/settings'
import { ensureGuestSession, signOutLocal } from './store'

/**
 * Abmelden: erst ausstehende Einträge hochladen, dann Gerät leeren,
 * damit der nächste Gast den Verlauf des Hauptkontos nicht sieht.
 */
export async function logout(): Promise<void> {
  await syncNow()
  await signOutLocal()
  await historyStore.clearLocal()
  if (readJson(SETTINGS_KEY, defaultSettings()).guestSaveHistory && (await ensureGuestSession())) await syncNow()
}
