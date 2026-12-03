export type Lang = 'de' | 'en'
export type Theme = 'auto' | 'light' | 'dark'
export type AngleUnit = 'deg' | 'rad'
export type UmlautMode = 'without' | 'with'

export interface Settings {
  lang: Lang
  theme: Theme
  angle: AngleUnit
  morseWpm: number
  morseTone: number
  umlautMode: UmlautMode
  guestSaveHistory: boolean
}

export const SETTINGS_KEY = 'codex.settings'

export function defaultLang(languages: readonly string[] = typeof navigator === 'undefined' ? [] : navigator.languages): Lang {
  const first = (languages[0] ?? 'de').toLowerCase()
  return first.startsWith('en') ? 'en' : 'de'
}

export function defaultSettings(): Settings {
  return {
    lang: defaultLang(),
    theme: 'auto',
    angle: 'deg',
    morseWpm: 20,
    morseTone: 600,
    umlautMode: 'without',
    guestSaveHistory: false,
  }
}

const THEME_BG = { light: '#E6EAF1', dark: '#0B1220' } as const

export function applyDocumentSettings(s: Pick<Settings, 'theme' | 'lang'>): void {
  const root = document.documentElement
  if (s.theme === 'auto') delete root.dataset.theme
  else root.dataset.theme = s.theme
  root.lang = s.lang
  // Statusleisten-Farbe an manuelle Wahl anpassen
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    const own = m.media.includes('dark') ? THEME_BG.dark : THEME_BG.light
    m.content = s.theme === 'auto' ? own : THEME_BG[s.theme]
  })
}

/** Gemeinsame Grenzen für Morse-Tempo und Tonhöhe (Einstellungen, Morse-Seite, URL) */
export const MORSE_WPM = { min: 5, max: 50 } as const
export const MORSE_TONE = { min: 200, max: 1500 } as const
export const clampTo = (v: number, r: { min: number; max: number }, fallback: number) =>
  Number.isFinite(v) && v > 0 ? Math.min(r.max, Math.max(r.min, Math.round(v))) : fallback
