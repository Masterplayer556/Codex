import { resetCalcStore } from '../components/calc/useCalcHistory'
import { historyStore } from '../history/store'
import { pendingCount, syncNow } from '../history/sync'
import { _resetRecipes } from '../workbench/recipes'
import { _resetCases, syncCases } from '../cases/cases'
import { signOutLocal } from './store'

/**
 * Abmelden: erst ausstehende Einträge hochladen, dann Gerät leeren, damit der nächste Gast nichts vom Hauptkonto sieht.
 * Konnte nicht alles hochgeladen werden (offline, Fehler), kommt «unsynced» zurück – erst mit force wird trotzdem geleert.
 * Eine neue Gast-Sitzung startet danach AccountSync (nicht hier, sonst entstehen zwei Gäste).
 */
export async function logout(force = false): Promise<'ok' | 'unsynced'> {
  await Promise.all([syncNow(), syncCases()])
  if (!force && pendingCount() > 0) return 'unsynced'
  // erst leeren (ein laufender Sync verwirft dann seine Ergebnisse), dann abmelden
  await historyStore.clearLocal()
  _resetRecipes()
  _resetCases()
  resetCalcStore()
  await signOutLocal()
  return 'ok'
}
