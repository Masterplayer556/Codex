// Konto-Zustand (Gast, angemeldet, Hauptkonto). Erweiterbar um Passkeys (Face ID): weitere signIn-Methode hier ergänzen.
import type { Session } from '@supabase/supabase-js'
import { getClient } from './client'
import { isConfigured } from './config'

export type AccountState =
  | { status: 'unconfigured' }
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'guest'; userId: string }
  | { status: 'user'; userId: string; email: string; isAdmin: boolean }

let state: AccountState = isConfigured() ? { status: 'loading' } : { status: 'unconfigured' }
const listeners = new Set<() => void>()
const set = (s: AccountState) => {
  state = s
  listeners.forEach((l) => l())
}

export const accountStore = {
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  getSnapshot: () => state,
}

export const getAccount = () => state

async function fromSession(session: Session | null): Promise<AccountState> {
  if (!session) return { status: 'signedOut' }
  const u = session.user
  if (u.is_anonymous) return { status: 'guest', userId: u.id }
  const client = await getClient()
  // Bei einem Abfragefehler (offline) den letzten bekannten Wert behalten: sonst würden neue Einträge
  // des Hauptkontos als Gast-Einträge gespeichert und später für alle Gäste sichtbar hochgeladen
  const cacheKey = `codex.isAdmin.${u.id}`
  let isAdmin = localStorage.getItem(cacheKey) === '1'
  if (client) {
    const { data, error } = await client.from('codex_admins').select('user_id').eq('user_id', u.id).maybeSingle()
    if (!error) {
      isAdmin = !!data
      try {
        localStorage.setItem(cacheKey, isAdmin ? '1' : '0')
      } catch {
        /* egal */
      }
    }
  }
  return { status: 'user', userId: u.id, email: u.email ?? '', isAdmin }
}

let started = false
/** Startet die Sitzungsüberwachung (einmal beim App-Start). */
export async function startAccount(): Promise<void> {
  if (started) return
  started = true
  const client = await getClient()
  if (!client) return
  const { data } = await client.auth.getSession()
  set(await fromSession(data.session))
  client.auth.onAuthStateChange((_event, session) => {
    // Kein await im Callback (Supabase-Empfehlung)
    setTimeout(() => void fromSession(session).then(set), 0)
  })
}

export type SignInError = 'invalid' | 'network' | 'unconfigured' | 'other'

export async function signInWithPassword(email: string, password: string): Promise<SignInError | null> {
  const client = await getClient()
  if (!client) return 'unconfigured'
  // Eine laufende Gast-Sitzung zuerst beenden
  if (state.status === 'guest') await client.auth.signOut({ scope: 'local' })
  const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password })
  if (error) {
    if (/invalid login|invalid_credentials|Invalid/i.test(error.message)) return 'invalid'
    if (/fetch|network/i.test(error.message)) return 'network'
    return 'other'
  }
  set(await fromSession(data.session))
  return null
}

export async function signOutLocal(): Promise<void> {
  const client = await getClient()
  if (!client) return
  await client.auth.signOut({ scope: 'local' })
  set({ status: 'signedOut' })
}

/** Gast-Sitzung (anonym) für den geteilten Gast-Verlauf. */
export async function ensureGuestSession(): Promise<boolean> {
  if (state.status === 'guest' || state.status === 'user') return true
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false
  const client = await getClient()
  if (!client) return false
  // Markierung «codex»: Nur so markierte Gäste darf das Aufräumen entfernen (das Projekt teilen sich mehrere Apps)
  const { data, error } = await client.auth.signInAnonymously({ options: { data: { app: 'codex' } } })
  if (error || !data.session) return false
  set(await fromSession(data.session))
  return true
}

// ---------------------------------------------------------------- Passkeys (Face ID / Touch ID)

export type PasskeyError = 'disabled' | 'unsupported' | 'cancelled' | 'notFound' | 'network' | 'unconfigured' | 'other'

export interface PasskeyInfo {
  id: string
  friendly_name?: string
  created_at: string
  last_used_at?: string
}

export const passkeySupported = () => typeof window !== 'undefined' && 'PublicKeyCredential' in window && !!navigator.credentials

function passkeyError(e: unknown): PasskeyError {
  const err = e as { code?: string; name?: string; message?: string } | null
  const code = err?.code ?? ''
  const msg = `${err?.name ?? ''} ${err?.message ?? ''}`
  if (code === 'passkey_disabled' || /passkeys are disabled/i.test(msg)) return 'disabled'
  if (code === 'webauthn_credential_not_found') return 'notFound'
  if (/NotAllowed|cancel|abort|ERROR_CEREMONY_ABORTED/i.test(msg + code)) return 'cancelled'
  if (/fetch|network/i.test(msg)) return 'network'
  return 'other'
}

/** Anmelden mit Face ID: Das Gerät zeigt die gespeicherten Passkeys, es braucht keine E-Mail. */
export async function signInWithPasskey(): Promise<PasskeyError | null> {
  if (!passkeySupported()) return 'unsupported'
  const client = await getClient()
  if (!client) return 'unconfigured'
  try {
    if (state.status === 'guest') await client.auth.signOut({ scope: 'local' })
    const { data, error } = await client.auth.signInWithPasskey()
    if (error) return passkeyError(error)
    set(await fromSession(data.session))
    return null
  } catch (e) {
    return passkeyError(e)
  }
}

/** Face ID für das angemeldete Konto einrichten */
export async function registerPasskey(): Promise<PasskeyError | null> {
  if (!passkeySupported()) return 'unsupported'
  const client = await getClient()
  if (!client) return 'unconfigured'
  try {
    const { error } = await client.auth.registerPasskey()
    return error ? passkeyError(error) : null
  } catch (e) {
    return passkeyError(e)
  }
}

export async function listPasskeys(): Promise<PasskeyInfo[] | PasskeyError> {
  const client = await getClient()
  if (!client) return 'unconfigured'
  try {
    const { data, error } = await client.auth.passkey.list()
    if (error) return passkeyError(error)
    return (data ?? []) as PasskeyInfo[]
  } catch (e) {
    return passkeyError(e)
  }
}

export async function deletePasskey(id: string): Promise<PasskeyError | null> {
  const client = await getClient()
  if (!client) return 'unconfigured'
  const { error } = await client.auth.passkey.delete({ passkeyId: id })
  return error ? passkeyError(error) : null
}

/** Nur für Tests */
export function _setAccountForTests(s: AccountState) {
  set(s)
}
