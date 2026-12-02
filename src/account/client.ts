import type { SupabaseClient } from '@supabase/supabase-js'
import { AUTH_STORAGE_KEY, SUPABASE_KEY, SUPABASE_URL, isConfigured } from './config'

let clientPromise: Promise<SupabaseClient | null> | null = null

/** Supabase wird erst nach dem ersten Bild geladen (schneller Start). Ohne Konfiguration: null. */
export function getClient(): Promise<SupabaseClient | null> {
  if (!isConfigured()) return Promise.resolve(null)
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        storageKey: AUTH_STORAGE_KEY,
        persistSession: true,
        autoRefreshToken: true,
        // Hash-Routing: Supabase soll den URL-Hash nicht als Login-Antwort lesen
        detectSessionInUrl: false,
        // Face ID / Touch ID über Passkeys (in Supabase noch als «experimentell» markiert)
        experimental: { passkey: true },
      },
    }),
  )
  return clientPromise
}
