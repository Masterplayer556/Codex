// Supabase-Konfiguration aus dem Build (GitHub-Secrets). Für einen Umzug (z. B. Pi) nur diese Werte ändern.
export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? ''
export const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ?? ''
export const isConfigured = () => !!SUPABASE_URL && !!SUPABASE_KEY

/** Eigener Speicherplatz für die Sitzung: andere Apps auf derselben Domain nutzen dasselbe Supabase-Projekt. */
export const AUTH_STORAGE_KEY = 'codex-auth'
