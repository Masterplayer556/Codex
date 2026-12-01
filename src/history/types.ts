// Ein Verlaufseintrag. Das Format entspricht der späteren Supabase-Tabelle codex_history.
export interface HistoryEntry {
  id: string
  /** Zeitstempel in ms */
  time: number
  /** Tool-ID (caesar, vigenere, morse, scientific, detect …) */
  tool: string
  mode: string
  /** Startwerte zum Wiederöffnen (Eingabe und Einstellungen) */
  params: Record<string, string>
  input: string
  output: string
  /** Gast oder Hauptkonto (ab Etappe 5) */
  owner: 'guest' | 'me'
  /** Schon ins Konto synchronisiert? */
  synced: boolean
}

export const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
