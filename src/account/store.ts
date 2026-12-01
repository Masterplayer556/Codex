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
  let isAdmin = false
  if (client) {
    const { data } = await client.from('codex_admins').select('user_id').eq('user_id', u.id).maybeSingle()
    isAdmin = !!data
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
  const { data, error } = await client.auth.signInAnonymously()
  if (error || !data.session) return false
  set(await fromSession(data.session))
  return true
}

/** Nur für Tests */
export function _setAccountForTests(s: AccountState) {
  set(s)
}
